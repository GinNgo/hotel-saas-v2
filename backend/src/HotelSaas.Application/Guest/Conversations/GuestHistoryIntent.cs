using System.Text.RegularExpressions;
using HotelSaas.Application.Common.Utils;

namespace HotelSaas.Application.Guest.Conversations;

/// <summary>Personal turns stay on the account server. They are never model context.</summary>
public enum GuestHistoryIntent { General, PriorQuestion, LastStay, Upcoming, Sensitive }

public static class GuestHistoryClassifier
{
    // Build the bounded matchers once. Every public chat turn passes through this classifier.
    private static Regex Pattern(string phrases) =>
        new(@"\b(?:" + phrases + @")\b", RegexOptions.CultureInvariant | RegexOptions.NonBacktracking);

    private static readonly Regex Sensitive = Pattern("mat khau|ma xac nhan|ma dat phong|ma don|ma pin|otp|so the|can cuoc|cccd|ho chieu|password|passcode|passport|booking code|credit card|thong tin ca nhan|so tai khoan");
    private static readonly Regex Recall = Pattern("da hoi|tung hoi|hoi gi|hoi o dau|hoi luc|hoi ve gi|da tim (cho|phong|khach san)|hoi ve (cho|phong|khach san)|hoi cho nao|hoi khach san nao|lich su (chat|tro chuyen|tu van)|tin nhan (cu|truoc|cua)|previous (message|question)|what did i ask");
    private static readonly Regex PastTurn = Pattern("lan truoc|hom qua|vua|truoc do|truoc day|luc nay|khi nay|vua roi");
    private static readonly Regex RecallVerb = Pattern("hoi|nhan|tim|noi|chat");
    private static readonly Regex Stay = Pattern("da o (dau|cho nao|khach san nao|phong nao|co so nao)|lan truoc (minh |toi |em )?o|tung o|da luu tru|tung luu tru|lich su luu tru|lan o (truoc|gan nhat)|last stay|where did i stay");
    private static readonly Regex PastStay = Pattern("lan truoc|lan gan nhat|lan cuoi|truoc day|da tra phong");
    private static readonly Regex StayVerb = Pattern("o dau|o cho|o khach san|luu tru|tra phong|o phong");
    private static readonly Regex Future = Pattern("da dat (cho|phong|o dau|khach san)|sap toi (minh |toi |em )?o dau|don (dat phong )?(sap toi|sap den|cua (toi|minh|em))|lich su dat phong|my (upcoming )?(booking|reservation)s?");
    private static readonly Regex FutureTurn = Pattern("sap toi|sap den|toi co don|minh co don|co don nao");
    private static readonly Regex FutureVerb = Pattern("dat|don|phong|luu tru");

    public static GuestHistoryIntent Detect(string question)
    {
        var q = VietnameseTextNormalizer.Normalize(question);
        if (Sensitive.IsMatch(q))
            return GuestHistoryIntent.Sensitive;
        if (Recall.IsMatch(q) ||
            PastTurn.IsMatch(q) && RecallVerb.IsMatch(q))
            return GuestHistoryIntent.PriorQuestion;
        if (Stay.IsMatch(q) ||
            PastStay.IsMatch(q) && StayVerb.IsMatch(q))
            return GuestHistoryIntent.LastStay;
        if (Future.IsMatch(q) ||
            FutureTurn.IsMatch(q) && FutureVerb.IsMatch(q))
            return GuestHistoryIntent.Upcoming;
        return GuestHistoryIntent.General;
    }
}
