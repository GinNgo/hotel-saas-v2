using System.Globalization;
using System.Runtime.CompilerServices;
using System.Text.RegularExpressions;
using HotelSaas.Application.Ai.DTOs;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Utils;
using HotelSaas.Application.Public.DTOs;
using HotelSaas.Application.Public.Queries.GetPublicProperties;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using Microsoft.EntityFrameworkCore;

[assembly: InternalsVisibleTo("HotelSaas.Application.Tests")]

namespace HotelSaas.Application.Ai.Common;

/// <summary>
/// Applies the privacy and deterministic search rules shared by the AI endpoints.
/// </summary>
/// <remarks>Only current user input and recognized follow-up turns contribute search criteria.</remarks>
internal static class AiHelper
{
    private const int MaxPromptLength = 500;
    private const int MaxHistoryTurns = 6;
    private const string Redacted = "[redacted]";
    private const string LocationEnd = @"(?=\s+(?:cho|voi|duoi|toi da|ngan sach|muc gia|gia|tu(?=\s*(?:ngay|\d))|ngay|hom nay|toi nay|cuoi tuan|nhan phong|tra phong|for|under|from|on|next|co|thi|nhe)\b|\s+\d+\s*(?:nguoi|khach|guests?|dem)\b|[,;!?]|$)";

    private static readonly Regex Email = new(
        @"[\p{L}\p{Nd}.!#$%&'*+/=?^_{}|~\-]+@[\p{L}\p{Nd}-]+(?:\.[\p{L}\p{Nd}-]+)+",
        RegexOptions.CultureInvariant | RegexOptions.NonBacktracking);

    private static readonly Regex PersonalNumber = new(
        @"(?<date>(?<![\p{Nd}/-])(?:\d{4}-\d{2}-\d{2}|\d{1,2}-\d{1,2}-\d{4})(?![\p{Nd}/-]))|" +
        @"(?<![\p{Nd}/])(?:\+[\p{Zs}]*)?(?:\(\p{Nd}{1,4}\)|\p{Nd})(?:[\p{Zs}().-]*\p{Nd}){6,}(?!\p{Nd})",
        RegexOptions.CultureInvariant);

    private static readonly Regex StayDate = new(
        @"(?<![\d/])(?<date>\d{4}-\d{2}-\d{2}|\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|hom nay|toi nay|dem nay|ngay mai|toi mai|ngay kia|hom kia|cuoi tuan(?: nay| sau| toi)?|today|tonight|tomorrow|this weekend|next weekend)(?![\d/])",
        RegexOptions.CultureInvariant);

    /// <summary>
    /// Resolves Vietnam's business timezone using the platform's available timezone identifiers.
    /// </summary>
    /// <returns>The timezone for Ho Chi Minh City, with a fixed UTC+07 fallback.</returns>
    internal static TimeZoneInfo ResolveVietnamTimeZone()
    {
        return TimeZoneInfo.TryFindSystemTimeZoneById("Asia/Ho_Chi_Minh", out var vnTz)
            ? vnTz
            : (TimeZoneInfo.TryFindSystemTimeZoneById("SE Asia Standard Time", out var seTz)
                ? seTz
                : TimeZoneInfo.CreateCustomTimeZone("Asia/Ho_Chi_Minh", TimeSpan.FromHours(7), "ICT", "ICT"));
    }

    /// <summary>
    /// Gets the business date used to resolve relative Vietnamese booking dates.
    /// </summary>
    /// <param name="utcNow">An optional instant for deterministic evaluation.</param>
    /// <returns>The date in Ho Chi Minh City at the supplied or current instant.</returns>
    internal static DateOnly GetVietnamToday(DateTimeOffset? utcNow = null)
    {
        var vietnamTime = TimeZoneInfo.ConvertTime(utcNow ?? DateTimeOffset.UtcNow, ResolveVietnamTimeZone());
        return DateOnly.FromDateTime(vietnamTime.DateTime);
    }

    /// <summary>
    /// Removes sensitive contact and identification data and caps a user prompt at 500 characters.
    /// </summary>
    /// <param name="prompt">The untrusted user text.</param>
    /// <returns>The trimmed and safely bounded text for extraction, provider requests and telemetry.</returns>
    /// <remarks>Redact before truncation so a number or email spanning the limit cannot be partially exposed.</remarks>
    internal static string SanitizePrompt(string? prompt) => Truncate(RedactPersonalData(prompt).Trim(), MaxPromptLength);

    /// <summary>
    /// Restricts conversation context to six recent recognized turns and sanitizes each turn.
    /// </summary>
    /// <param name="history">Prior turns in chronological order.</param>
    /// <returns>Sanitized user and assistant messages in their original order.</returns>
    /// <remarks>Client-controlled system and tool roles are discarded before context can reach the provider.</remarks>
    internal static IReadOnlyList<AiChatHistoryMessage> SanitizeHistory(IEnumerable<AiChatHistoryMessage>? history)
    {
        if (history is null)
        {
            return [];
        }

        return history
            .Where(turn => turn is not null && !string.IsNullOrWhiteSpace(turn.Content))
            .Select(turn => new { Role = turn.Role?.Trim().ToLowerInvariant(), turn.Content })
            .Where(turn => turn.Role is "user" or "assistant" or "model")
            .TakeLast(MaxHistoryTurns)
            .Select(turn => new AiChatHistoryMessage
            {
                Role = turn.Role == "model" ? "assistant" : turn.Role,
                Content = SanitizePrompt(turn.Content)
            })
            .ToArray();
    }

    /// <summary>
    /// Attempts to record scoped and privacy-scrubbed usage for the completed AI workflow.
    /// </summary>
    /// <param name="context">The application database context.</param>
    /// <param name="currentUser">The current user used for optional actor attribution.</param>
    /// <param name="tenantId">The verified tenant to which the usage belongs.</param>
    /// <param name="feature">The AI workflow name.</param>
    /// <param name="prompt">The user prompt, scrubbed again at persistence.</param>
    /// <param name="response">The reply, scrubbed again at persistence.</param>
    /// <param name="modelUsed">The provider model or deterministic fallback identifier.</param>
    /// <param name="cancellationToken">The caller's cancellation token.</param>
    /// <param name="inputTokens">Input tokens reported by the provider.</param>
    /// <param name="outputTokens">Output tokens reported by the provider.</param>
    /// <param name="durationMs">The measured duration of the AI workflow in milliseconds.</param>
    /// <param name="isSuccess">Whether the AI workflow completed successfully with the recorded model.</param>
    /// <returns>A task that completes after the best-effort write.</returns>
    /// <remarks>Unsupported test database sets and persistence errors must not replace the user-facing reply.</remarks>
    internal static async Task TryRecordAiUsageAsync(
        IApplicationDbContext context,
        ICurrentUserContext currentUser,
        Guid tenantId,
        string feature,
        string prompt,
        string response,
        string modelUsed,
        CancellationToken cancellationToken,
        int inputTokens = 0,
        int outputTokens = 0,
        long durationMs = 0,
        bool isSuccess = true)
    {
        cancellationToken.ThrowIfCancellationRequested();
        if (tenantId == Guid.Empty)
        {
            return;
        }

        try
        {
            var usageLogs = context.AiUsageLogs;
            if (usageLogs is null)
            {
                return;
            }

            usageLogs.Add(new AiUsageLog
            {
                Id = Guid.NewGuid(),
                TenantId = tenantId,
                UserId = currentUser.UserId != Guid.Empty ? currentUser.UserId : null,
                Feature = feature,
                Prompt = SanitizePrompt(prompt),
                Response = RedactPersonalData(response),
                ModelUsed = modelUsed,
                InputTokens = inputTokens,
                OutputTokens = outputTokens,
                DurationMs = (int)Math.Clamp(durationMs, 0L, int.MaxValue),
                IsSuccess = isSuccess,
                CreatedAtUtc = DateTime.UtcNow
            });
            await context.SaveChangesAsync(cancellationToken);
        }
        catch (Exception ex) when (ex is DbUpdateException or InvalidOperationException or NotSupportedException or NotImplementedException)
        {
            // Usage persistence is best-effort, including contexts without telemetry support.
        }
    }

    /// <summary>
    /// Identifies an explicit follow-up that may reuse criteria from prior user messages.
    /// </summary>
    /// <param name="latestMessage">The current user message.</param>
    /// <returns>True when the wording refers to the existing search or changes one of its criteria.</returns>
    internal static bool IsFollowUp(string latestMessage)
    {
        var normalized = VietnameseTextNormalizer.Normalize(latestMessage);
        return Regex.IsMatch(normalized,
            @"^(?:cho\s+)?\d+\s*(?:khach|nguoi|guests?)[.!?]*$|" +
            @"^(?:hom nay|toi nay|dem nay|ngay mai|toi mai|tonight|tomorrow)(?:[,\s]+(?:o\s+)?\d+\s*(?:dem|nights?))?[.!?]*$|" +
            @"^(?:con|the con|vay neu|neu|van|them|duoi|toi da|ngan sach|toi thieu|ngay mai|tomorrow|what about|and|same)\b|" +
            @"\b(?:thi sao|doi sang|doi thanh|chuyen sang|thay bang|giu nguyen|o do|gan do|gan noi do|quanh do|cho do|noi do|khu vuc do|phong do|khach san do|re hon|instead|same place|change to|near there|nearby)\b");
    }

    /// <summary>
    /// Extracts current-turn criteria and fills missing fields from the latest applicable user turns.
    /// </summary>
    /// <param name="locationService">The optional local location catalog.</param>
    /// <param name="latestMessage">The current user message, which takes priority for every explicit field.</param>
    /// <param name="history">Prior turns in chronological order.</param>
    /// <param name="completeStay">Whether to default an open arrival to a one-night stay.</param>
    /// <returns>The deterministic search criteria with a validated default overnight stay if applicable.</returns>
    /// <remarks>Destination components travel together, and an explicit new search ends inheritance.</remarks>
    internal static AiSmartExtractedFiltersDto ExtractConversationCriteria(
        ILocationLookupService? locationService,
        string latestMessage,
        IReadOnlyList<AiChatHistoryMessage>? history = null,
        bool completeStay = true)
    {
        var latest = SanitizePrompt(latestMessage);
        var today = GetVietnamToday();
        var criteria = ExtractTurn(locationService, latest, VietnameseTextNormalizer.Normalize(latest), today);
        if (IsFollowUp(latest))
        {
            foreach (var turn in SanitizeHistory(history).Reverse())
            {
                if (turn.Role != "user" || string.Equals(turn.Content, latest, StringComparison.Ordinal))
                {
                    continue;
                }

                var previousText = turn.Content!;
                var prior = ExtractTurn(locationService, previousText, VietnameseTextNormalizer.Normalize(previousText), today);
                InheritMissing(criteria, prior);
                if (!IsFollowUp(previousText))
                {
                    break;
                }
            }
        }

        if (completeStay)
        {
            CompleteStay(criteria);
        }

        return criteria;
    }

    /// <summary>
    /// Extracts deterministic filters for a stand-alone public property search.
    /// </summary>
    /// <param name="locationService">The optional local location catalog.</param>
    /// <param name="rawQuery">The sanitized natural-language query.</param>
    /// <param name="normQuery">The query normalized for diacritics-insensitive matching.</param>
    /// <param name="completeStay">Whether to default an open arrival to a one-night stay.</param>
    /// <returns>Public property query filters derived from the current input.</returns>
    /// <remarks>Structured locations suppress text matching, and landmark proximity takes precedence over the enclosing zone.</remarks>
    internal static AiSmartExtractedFiltersDto ExtractSmartSearchCriteria(
        ILocationLookupService? locationService,
        string rawQuery,
        string normQuery,
        bool completeStay = true)
    {
        var criteria = ExtractTurn(locationService, rawQuery, normQuery, GetVietnamToday());
        if (completeStay)
        {
            CompleteStay(criteria);
        }

        return criteria;
    }

    /// <summary>
    /// Redacts identifiers with reusable patterns while preserving ordinary stay dates and prices.
    /// </summary>
    /// <param name="text">Text that may contain personal data.</param>
    /// <returns>Text with email addresses and phone, identity or payment account numbers replaced.</returns>
    private static string RedactPersonalData(string? text)
    {
        if (string.IsNullOrWhiteSpace(text))
        {
            return string.Empty;
        }

        var emailSafe = Email.Replace(text, Redacted);
        return PersonalNumber.Replace(emailSafe, match =>
        {
            if (match.Groups["date"].Success)
            {
                return match.Value;
            }

            var digitCount = match.Value.Count(char.IsDigit);
            return digitCount >= 9 || match.Value.StartsWith('+') ? Redacted : match.Value;
        });
    }

    /// <summary>
    /// Limits UTF-16 text length without splitting a surrogate pair at the boundary.
    /// </summary>
    /// <param name="text">The already scrubbed text.</param>
    /// <param name="maxLength">The maximum number of UTF-16 code units.</param>
    /// <returns>A valid prefix within the limit.</returns>
    private static string Truncate(string text, int maxLength)
    {
        if (text.Length <= maxLength)
        {
            return text;
        }

        return text[..(char.IsHighSurrogate(text[maxLength - 1]) ? maxLength - 1 : maxLength)];
    }

    /// <summary>
    /// Parses a single turn without merging dates or search history.
    /// </summary>
    /// <param name="locationService">The optional catalog for known locations.</param>
    /// <param name="rawQuery">Sanitized input with its original spelling.</param>
    /// <param name="normQuery">Diacritics-insensitive input.</param>
    /// <param name="today">The Vietnamese business date.</param>
    /// <returns>The explicit filters, plus any stay end derived from an explicit night count.</returns>
    private static AiSmartExtractedFiltersDto ExtractTurn(
        ILocationLookupService? locationService,
        string rawQuery,
        string normQuery,
        DateOnly today)
    {
        var criteria = new AiSmartExtractedFiltersDto();
        if (Regex.IsMatch(normQuery, @"\b(?:theo gio|hourly|\d+h|vai tieng)\b"))
        {
            criteria.RentalType = RentalType.Hourly;
        }
        else if (Regex.IsMatch(normQuery, @"\b(?:qua dem|overnight)\b"))
        {
            criteria.RentalType = RentalType.Overnight;
        }
        else if (Regex.IsMatch(normQuery, @"\b(?:theo ngay|daily)\b"))
        {
            criteria.RentalType = RentalType.Daily;
        }

        if (Regex.IsMatch(normQuery, @"\b(?:nha nghi|motel|guesthouse)\b")) criteria.PropertyTypes.Add(PropertyType.Motel);
        if (Regex.IsMatch(normQuery, @"\b(?:khach san|hotel)\b")) criteria.PropertyTypes.Add(PropertyType.Hotel);
        if (Regex.IsMatch(normQuery, @"\bhomestay\b")) criteria.PropertyTypes.Add(PropertyType.Homestay);
        if (Regex.IsMatch(normQuery, @"\b(?:resort|nghi duong)\b")) criteria.PropertyTypes.Add(PropertyType.Resort);
        if (Regex.IsMatch(normQuery, @"\b(?:villa|biet thu)\b")) criteria.PropertyTypes.Add(PropertyType.Villa);
        if (Regex.IsMatch(normQuery, @"\b(?:view bien|huong bien)\b")) criteria.Amenities.Add("View biển");
        if (Regex.IsMatch(normQuery, @"\bbon tam\b")) criteria.Amenities.Add("Bồn tắm nằm");
        if (Regex.IsMatch(normQuery, @"\bban cong\b")) criteria.Amenities.Add("Ban công");
        if (Regex.IsMatch(normQuery, @"\b(?:ho boi|be boi)\b")) criteria.Amenities.Add("Hồ bơi");
        if (Regex.IsMatch(normQuery, @"\b(?:an sang|buffet)\b")) criteria.Amenities.Add("Bao gồm ăn sáng");

        var guestMatch = Regex.Match(normQuery, @"\b(\d+)\s*(?:nguoi|khach|nguoi lon|ng|guests?|people)\b(?!\s+san\b)");
        if (guestMatch.Success && int.TryParse(guestMatch.Groups[1].Value, out var guests) && guests > 0)
        {
            criteria.MinGuests = guests;
        }
        else if (Regex.IsMatch(normQuery, @"\b(?:cap doi|phong doi|couple)\b"))
        {
            criteria.MinGuests = 2;
        }
        else if (Regex.IsMatch(normQuery, @"\b(?:gia dinh|family)\b"))
        {
            criteria.MinGuests = 4;
        }

        // A distance bound ("dưới 1 km") must not become a budget of one đồng.
        var priceQuery = Regex.Replace(normQuery,
            @"\b\d+(?:[.,]\d+)?\s*(?:km|m|met|kilomet)\b", " ");
        criteria.MaxPrice = ParsePrice(priceQuery,
            @"\b(?:duoi|toi da|khong qua|ngan sach|gia tam|tam|under|max(?:imum)?|budget(?: of)?)");
        criteria.MinPrice = ParsePrice(priceQuery, @"\b(?:gia tu|it nhat|toi thieu|at least|min(?:imum)?)");
        // A shared unit applies to both ends of “7 đến 8 triệu”. Require a currency unit
        // at the end so a stay interval or a range of guest counts is never a budget.
        var range = Regex.Match(priceQuery,
            $@"(?<![\d/.,-])(?<low>{PriceAmount})\s*(?<lowUnit>{PriceUnit})?\s*(?:den|toi|[-–])\s*(?<high>{PriceAmount})\s*(?<highUnit>{PriceUnit})(?!\p{{L}})");
        if (range.Success)
        {
            var unit = range.Groups["highUnit"].Value;
            criteria.MinPrice = ToVnd(range.Groups["low"].Value, range.Groups["lowUnit"].Success ? range.Groups["lowUnit"].Value : unit);
            criteria.MaxPrice = ToVnd(range.Groups["high"].Value, unit);
        }
        if (criteria.MaxPrice is null && Regex.IsMatch(normQuery, @"\b(?:gia re|tiet kiem|binh dan)\b"))
        {
            criteria.MaxPrice = criteria.RentalType == RentalType.Hourly ? 150000m : 450000m;
        }

        ExtractDestination(locationService, rawQuery, normQuery, criteria);
        ExtractDates(normQuery, today, criteria);
        return criteria;
    }

    private const string PriceAmount = @"\d+(?:[.,]\d+)*";
    private const string PriceUnit = "trieu|tr|nghin|ngan|k|vnd|dong|d|₫";

    /// <summary>
    /// Converts a named VND price bound and its optional unit to a positive amount.
    /// </summary>
    /// <param name="query">The normalized user input.</param>
    /// <param name="prefix">A pattern identifying the requested bound.</param>
    /// <returns>The bound in VND if the request expresses one.</returns>
    private static decimal? ParsePrice(string query, string prefix)
    {
        var price = Regex.Match(query, prefix +
            $@"\s*[:=]?\s*(?<amount>{PriceAmount})(?:\s*(?<unit>{PriceUnit}))?(?![\p{{L}}\d]|[.,]\d)" +
            @"(?!\s*(?:km|m|met|kilomet|khach|nguoi|dem|gio|tieng|phong|ngay|sao|guests?|nights?)\b)");
        return price.Success ? ToVnd(price.Groups["amount"].Value, price.Groups["unit"].Value) : null;
    }

    private static decimal? ToVnd(string amount, string unit)
    {
        var multiplier = unit switch { "k" or "nghin" or "ngan" => 1000m, "trieu" or "tr" => 1000000m, _ => 1m };
        amount = multiplier > 1 ? amount.Replace(',', '.') : amount.Replace(".", "").Replace(",", "");
        if (!decimal.TryParse(amount, NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture, out var value) ||
            value <= 0 || value > decimal.MaxValue / 1000000m)
        {
            return null;
        }

        return value * multiplier;
    }

    /// <summary>
    /// Resolves catalog destinations before considering a separately identified location phrase.
    /// </summary>
    /// <param name="locationService">The optional local location catalog.</param>
    /// <param name="rawQuery">The original sanitized query.</param>
    /// <param name="normQuery">The normalized query.</param>
    /// <param name="criteria">The criteria to populate.</param>
    /// <remarks>A full sentence is never used as a destination search keyword.</remarks>
    private static void ExtractDestination(
        ILocationLookupService? locationService,
        string rawQuery,
        string normQuery,
        AiSmartExtractedFiltersDto criteria)
    {
        var district = Regex.Match(normQuery, @"\b(?<district>(?:quan|huyen|thi xa)\s+[\p{L}\d]+(?:\s+[\p{L}\d]+){0,2}?)" + LocationEnd);
        if (district.Success)
        {
            criteria.District = district.Groups["district"].Value;
        }

        // Catalog aliases use whitespace boundaries, including before city names in "Hồ Gươm, Hà Nội".
        var landmark = locationService?.FindLandmark(rawQuery)
            ?? locationService?.FindLandmark(Regex.Replace(normQuery, @"[\s,;:!?.()]+", " ").Trim());
        if (landmark is not null)
        {
            criteria.LandmarkSlug = landmark.Slug;
            criteria.LandmarkName = landmark.Name;
            criteria.TouristZoneSlug = landmark.TouristZoneSlug;
            criteria.DestinationName = landmark.Name;
            criteria.ProvinceCode = landmark.ProvinceCode;
            var distance = Regex.Match(normQuery, @"\b(\d+(?:[.,]\d+)?)\s*(km|m|met|kilomet)\b");
            criteria.MaxDistanceMeters = 3000.0;
            if (distance.Success && double.TryParse(distance.Groups[1].Value.Replace(',', '.'),
                    NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture, out var value))
            {
                var meters = distance.Groups[2].Value is "km" or "kilomet" ? value * 1000 : value;
                if (meters > 0 && double.IsFinite(meters))
                {
                    criteria.MaxDistanceMeters = meters;
                }
            }
            return;
        }

        var location = Regex.Match(normQuery, @"\b(?:o|tai|gan|quanh|sang|den|in|near)\s+(?<place>[\p{L}][\p{L}\d .-]{1,49}?)" + LocationEnd);
        var locationKeyword = location.Success ? location.Groups["place"].Value.Trim() : null;
        if (locationKeyword is not null && Regex.IsMatch(locationKeyword,
            @"^(?:dau|day|do|gan toi|toi|minh|gps|vi tri|them|there|me|tu|ngay|hom|dem|mai|cuoi tuan|nhan|tra|today|tomorrow|weekend)\b"))
        {
            locationKeyword = null;
        }

        var zone = locationService?.FindTouristZone(rawQuery);
        var province = locationService?.GetProvinces()
            .Select(p => new { Province = p, Name = PublicPropertyMappingHelper.NormalizeProvinceTitle(p.Name) })
            .Where(candidate => candidate.Name.Length > 0 && Regex.IsMatch(normQuery, @"\b" + Regex.Escape(candidate.Name) + @"\b"))
            .OrderByDescending(candidate => candidate.Name.Length)
            .Select(candidate => candidate.Province)
            .FirstOrDefault();
        if (locationService is not null)
        {
            if (province is null && Regex.IsMatch(normQuery, @"\b(?:tp\s*hcm|hcm|sai gon|saigon)\b"))
            {
                province = locationService.GetProvinceByCode("79");
            }

            // A recognized city intentionally uses its entire province, unless a more specific tourist zone was named.
            if (province is null)
            {
                var destinationTitle = locationKeyword ?? Regex.Replace(normQuery, @"^(?:con|the con)\s+|(?:\s+thi sao)?[?.!]+$", "").Trim();
                var aliasedProvince = PublicPropertyMappingHelper.FindProvinceByTitleOrAlias(locationService, destinationTitle);
                if (locationKeyword is not null)
                {
                    zone ??= locationService.FindTouristZone(locationKeyword);
                }

                province = zone is null ? aliasedProvince : null;
            }

            var normalizedZone = VietnameseTextNormalizer.Normalize(zone?.Name);
            if (zone is not null && (province is null ||
                (normalizedZone.Length > 0 && normQuery.Contains(normalizedZone, StringComparison.Ordinal) &&
                 normalizedZone != PublicPropertyMappingHelper.NormalizeProvinceTitle(province.Name))))
            {
                criteria.TouristZoneSlug = zone.Slug;
                criteria.ProvinceCode = zone.ProvinceCode;
                criteria.DestinationName = zone.Name;
                return;
            }

            if (province is not null)
            {
                criteria.ProvinceCode = province.Code;
                criteria.DestinationName = province.Name;
                return;
            }
        }

        if (locationKeyword is not null && !Regex.IsMatch(locationKeyword, @"^(?:phong|khach san|nha nghi|bao nhieu|may gio|bao gio|dem|sang|chieu)\b"))
        {
            criteria.DestinationKeyword = locationKeyword;
            criteria.DestinationName = locationKeyword;
        }
    }

    /// <summary>
    /// Reads explicit and relative date expressions and assigns their booking roles.
    /// </summary>
    /// <param name="query">The normalized query.</param>
    /// <param name="today">The Vietnamese business date.</param>
    /// <param name="criteria">The extracted stay to populate.</param>
    private static void ExtractDates(string query, DateOnly today, AiSmartExtractedFiltersDto criteria)
    {
        var previousEnd = 0;
        foreach (Match match in StayDate.Matches(query))
        {
            var dateText = match.Groups["date"].Value;
            var date = ParseStayDate(dateText, today);
            var prefix = query[previousEnd..match.Index];
            previousEnd = match.Index + match.Length;
            if (!date.HasValue)
            {
                continue;
            }

            if (Regex.IsMatch(prefix, @"\b(?:tra phong|check[- ]?out|den|toi|through|until)\s*(?:ngay\s*)?$")
                && !Regex.IsMatch(dateText, @"^(?:toi|tonight)\b") &&
                (criteria.CheckIn.HasValue || Regex.IsMatch(prefix, @"\b(?:tra phong|check[- ]?out)\b")))
            {
                criteria.CheckOut = date;
            }
            else if (!criteria.CheckIn.HasValue || Regex.IsMatch(prefix, @"\b(?:nhan phong|check[- ]?in)\s*(?:ngay\s*)?$"))
            {
                criteria.CheckIn = date;
            }
            else if (!criteria.CheckOut.HasValue)
            {
                criteria.CheckOut = date;
            }
        }

        var nights = Regex.Match(query, @"\b(\d{1,3})\s*(?:dem|nights?)\b");
        if (criteria.CheckIn is DateOnly start && criteria.CheckOut is null &&
            nights.Success && int.TryParse(nights.Groups[1].Value, out var stayLength) &&
            stayLength > 0 && DateOnly.MaxValue.DayNumber - start.DayNumber >= stayLength)
        {
            criteria.CheckOut = start.AddDays(stayLength);
        }
    }

    /// <summary>
    /// Converts a recognized date expression to a calendar date.
    /// </summary>
    /// <param name="text">A single matched normalized date expression.</param>
    /// <param name="today">The Vietnamese business date used for relative dates and missing years.</param>
    /// <returns>The parsed date, if valid.</returns>
    private static DateOnly? ParseStayDate(string text, DateOnly today)
    {
        switch (text)
        {
            case "hom nay" or "toi nay" or "dem nay" or "today" or "tonight":
                return today;
            case "ngay mai" or "toi mai" or "tomorrow":
                return today.AddDays(1);
            case "ngay kia" or "hom kia":
                return today.AddDays(2);
            case "cuoi tuan" or "cuoi tuan nay" or "this weekend" or "cuoi tuan sau" or "cuoi tuan toi" or "next weekend":
                var untilSaturday = ((int)DayOfWeek.Saturday - (int)today.DayOfWeek + 7) % 7;
                return today.AddDays(untilSaturday + (text is "cuoi tuan sau" or "cuoi tuan toi" or "next weekend" ? 7 : 0));
        }

        string[] completeFormats = ["yyyy-MM-dd", "d/M/yyyy", "d-M-yyyy", "d/M/yy", "d-M-yy"];
        if (DateOnly.TryParseExact(text, completeFormats, CultureInfo.InvariantCulture, DateTimeStyles.None, out var fullDate))
        {
            return fullDate;
        }

        return DateOnly.TryParseExact($"{text.Replace('-', '/')}/{today.Year}", "d/M/yyyy",
            CultureInfo.InvariantCulture, DateTimeStyles.None, out var partialDate)
            ? partialDate >= today ? partialDate : partialDate.AddYears(1)
            : null;
    }

    /// <summary>
    /// Fills only absent criteria, keeping the current destination and compatible stay dates.
    /// </summary>
    /// <param name="criteria">Latest criteria, already merged with any nearer user turns.</param>
    /// <param name="prior">Earlier criteria that may supply missing values.</param>
    private static void InheritMissing(AiSmartExtractedFiltersDto criteria, AiSmartExtractedFiltersDto prior)
    {
        if (criteria.ProvinceCode is null && criteria.DestinationKeyword is null &&
            criteria.LandmarkSlug is null && criteria.TouristZoneSlug is null && criteria.District is null)
        {
            criteria.ProvinceCode = prior.ProvinceCode;
            criteria.DestinationName = prior.DestinationName;
            criteria.DestinationKeyword = prior.DestinationKeyword;
            criteria.District = prior.District;
            criteria.LandmarkSlug = prior.LandmarkSlug;
            criteria.LandmarkName = prior.LandmarkName;
            criteria.TouristZoneSlug = prior.TouristZoneSlug;
            criteria.MaxDistanceMeters = prior.MaxDistanceMeters;
        }

        criteria.MinGuests ??= prior.MinGuests;
        criteria.MinPrice ??= prior.MinPrice;
        criteria.MaxPrice ??= prior.MaxPrice;
        criteria.RentalType ??= prior.RentalType;
        if (criteria.PropertyTypes.Count == 0) criteria.PropertyTypes = prior.PropertyTypes;
        if (criteria.Amenities.Count == 0) criteria.Amenities = prior.Amenities;

        if (prior.CheckIn.HasValue && (!criteria.CheckOut.HasValue || prior.CheckIn < criteria.CheckOut))
        {
            criteria.CheckIn ??= prior.CheckIn;
        }

        if (prior.CheckOut.HasValue && (!criteria.CheckIn.HasValue || criteria.CheckIn < prior.CheckOut))
        {
            criteria.CheckOut ??= prior.CheckOut;
        }
    }

    /// <summary>
    /// Turns an arrival date without departure into a one-night booking search.
    /// </summary>
    /// <param name="criteria">The extracted booking filters.</param>
    /// <remarks>Explicit departure dates remain intact for caller validation.</remarks>
    internal static void CompleteStay(AiSmartExtractedFiltersDto criteria)
    {
        if (criteria.CheckIn is DateOnly start && start < DateOnly.MaxValue && criteria.CheckOut is null)
        {
            criteria.CheckOut = start.AddDays(1);
        }
    }
}
