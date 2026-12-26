using System.Text.RegularExpressions;
using HotelSaas.Application.Ai.DTOs;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Utils;
using HotelSaas.Application.Public.DTOs;

namespace HotelSaas.Application.Ai.Common;

/// <summary>Answers social and sightseeing questions locally before invoking booking tools.</summary>
public static class DestinationAdvice
{
    private static string Words(string text) =>
        Regex.Replace(VietnameseTextNormalizer.Normalize(text), @"[^\p{L}\d]+", " ").Trim();

    public static bool IsSmallTalk(string prompt) => SmallTalk(prompt) != null;

    internal static AiConciergeResponse? SmallTalk(string prompt)
    {
        var text = Words(prompt);
        // Match a whole social turn, so a greeting followed by a search still reaches inventory.
        if (Regex.IsMatch(text, @"^(?:(?:xin chao|chao|hi|hello|hey) )?(?:(?:ban|cau|em|anh|chi|may) (?:la ai|ten (?:la )?gi|(?:co the )?lam (?:duoc )?gi|co phai (?:la )?(?:ai|bot) khong)|ten (?:cua )?ban la gi|gioi thieu (?:ve )?ban than|who are you|what is your name|what can you do)(?: vay| the| nhi| di| nao| ha| a| nhe| nha)*$"))
        {
            return Local("Greeting", "Mình là trợ lý AI của LuxeStay. Mình giúp bạn chọn điểm đến và tìm phòng nhé!");
        }

        if (Regex.IsMatch(text, @"^(?:xin chao|chao|alo|hi|hello|hey|good morning|good evening)(?: ban| em| anh| chi| luxestay| ai| ad| bot)?(?: oi| nhe| a| nha)?$"))
        {
            return Local("Greeting", "Chào bạn! Mình có thể giúp gì cho chuyến đi của bạn?");
        }

        return text is "cam on" or "cam on ban" or "cam on nhe" or "thank you" or "thanks"
            ? Local("Greeting", "Rất vui được giúp bạn!")
            : null;
    }

    internal static bool RefersToPlace(string prompt) =>
        Regex.IsMatch(Words(prompt), @"\b(?:gan do|gan noi do|quanh do|o do|cho do|noi do|khu vuc do|near there|nearby)\b");

    private static bool IsSightseeing(string text) =>
        Regex.IsMatch(text, @"\b(?:du lich|tham quan|di choi|di dau|choi gi|co gi|bien nao|bai nao|tam bien|bai tam|ngam canh|diem den|dia diem|diem nao|nen di|di bien|nen ghe|gioi thieu|hinh anh|xem anh|cho xem hinh|o dau|what to see|where to go|which beach)\b")
        && !Regex.IsMatch(text, @"\b(?:phong|khach san|resort|villa|homestay|cho o|luu tru|gia|chinh sach|dat cho|nhan tra|check in|check out|hotel|rooms?|stay)\b");

    internal static AiConciergeResponse? Reply(
        ILocationLookupService? locations, string prompt, AiSmartExtractedFiltersDto latest,
        IReadOnlyList<AiChatHistoryMessage> history)
    {
        var text = Words(prompt);
        if (!IsSightseeing(text) && !(latest.LandmarkName is { } name &&
            (text == Words(name) || text is "my khe" or "bien my khe" or "my khe beach")))
        {
            return null;
        }

        var place = locations is null ? null : SelectLandmark(locations, text, latest);
        if (place is null && latest.ProvinceCode is null && RefersToPlace(text))
        {
            place = PreviousSuggestion(locations, history);
        }

        if (place is null)
        {
            return Local("Clarification", latest.ProvinceCode is null
                ? "Bạn muốn khám phá thành phố hoặc khu vực nào?"
                : "Mình chưa có địa điểm phù hợp trong danh mục. Bạn muốn tìm hiểu khu vực nào khác?");
        }

        var answer = place.Slug switch
        {
            "bai-bien-my-khe" => "Bạn thử ghé biển Mỹ Khê trên đường Võ Nguyên Giáp, Đà Nẵng nhé. Buổi sáng sớm rất hợp để đi dạo trên cát và ngắm bình minh.",
            "pho-co-hoi-an" => "Bạn có thể dạo phố cổ Hội An vào cuối chiều rồi ngắm đèn lồng khi trời tối.",
            "ho-hoan-kiem" => "Bạn có thể bắt đầu bằng một vòng đi bộ quanh Hồ Gươm ở trung tâm Hà Nội.",
            "cho-dem-da-lat" => "Bạn thử ghé chợ đêm Đà Lạt trên đường Nguyễn Thị Minh Khai để dạo phố và tìm món ăn vặt nhé.",
            "bai-bien-tran-phu" => "Bạn có thể đi dạo dọc bãi biển Trần Phú ngay trong thành phố Nha Trang.",
            _ when place.Address is not null => $"Bạn có thể ghé {place.Name} ở {place.Address}.",
            _ => $"Bạn thử ghé {place.Name} nhé."
        };
        var result = Local("DestinationAdvice", answer);
        ApplyLandmark(result.ExtractedFilters, place);
        result.DetectedCriteria.City = place.Name;
        return result;
    }

    internal static LandmarkDto? PreviousSuggestion(ILocationLookupService? locations, IReadOnlyList<AiChatHistoryMessage> history)
    {
        if (locations is null)
        {
            return null;
        }

        foreach (var turn in history.Reverse())
        {
            if (turn.Role != "user" || turn.Content is not { } question)
            {
                continue;
            }

            var text = Words(question);
            var criteria = AiHelper.ExtractConversationCriteria(locations, question, completeStay: false);
            if (IsSightseeing(text) && (criteria.ProvinceCode != null || !RefersToPlace(text)))
            {
                return SelectLandmark(locations, text, criteria);
            }

            if (criteria.ProvinceCode != null || !AiHelper.IsFollowUp(text))
            {
                break;
            }
        }

        return null;
    }

    private static LandmarkDto? SelectLandmark(ILocationLookupService locations, string text, AiSmartExtractedFiltersDto criteria)
    {
        if (criteria.LandmarkSlug is { } slug)
        {
            return locations.GetLandmarkBySlug(slug);
        }

        if (criteria.ProvinceCode is null)
        {
            return null;
        }

        var beach = Regex.IsMatch(text, @"\b(?:bien|bai tam|beach)\b");
        return locations.GetLandmarks(criteria.ProvinceCode, criteria.TouristZoneSlug)
            .Where(place => beach ? place.Category == "Beach" : place.Category != "Airport")
            .OrderBy(place => place.PopularSearchRank)
            .FirstOrDefault();
    }

    internal static void ApplyLandmark(AiSmartExtractedFiltersDto filters, LandmarkDto place)
    {
        filters.LandmarkSlug = place.Slug;
        filters.LandmarkName = place.Name;
        filters.ProvinceCode = place.ProvinceCode;
        filters.TouristZoneSlug = place.TouristZoneSlug;
        filters.DestinationKeyword = null;
        filters.DestinationName = place.Name;
        filters.MaxDistanceMeters ??= 3_000;
    }

    // The existing LuxeStay gallery contains regional illustrations, not photos of the landmarks.
    // Never substitute a different city's image or a provider-supplied URL.
    internal static List<AiDestinationImage> Images(string? slug) => slug switch
    {
        "bai-bien-my-khe" => [new(slug, "/images/danang-ocean-suites.webp", "Minh họa khu vực ven biển Mỹ Khê, Đà Nẵng", "LuxeStay", true)],
        "bai-bien-tran-phu" => [new(slug, "/images/nhatrang-grand-hotel.webp", "Minh họa khu vực ven biển Trần Phú, Nha Trang", "LuxeStay", true)],
        "pho-co-ha-noi" => [new(slug, "/images/hanoi-old-quarter-hotel.webp", "Minh họa khu phố cổ Hà Nội", "LuxeStay", true)],
        _ => []
    };

    private static AiConciergeResponse Local(string intent, string reply) =>
        new() { Intent = intent, Reply = reply, ModelUsed = "local-catalog", IsFallback = false };
}
