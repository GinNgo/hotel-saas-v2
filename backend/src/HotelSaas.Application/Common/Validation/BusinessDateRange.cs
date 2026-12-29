using HotelSaas.Application.Common.Exceptions;

namespace HotelSaas.Application.Common.Validation;

internal static class BusinessDateRange
{
    // A Vietnam business day can start on the previous UTC date and end at the next local midnight.
    public static void EnsureSupportedBounds(DateOnly? from, DateOnly? to)
    {
        if (from == DateOnly.MinValue || to == DateOnly.MaxValue)
        {
            throw new BadRequestException("ERR_INVALID_DATE_RANGE", "Khoảng thời gian nằm ngoài phạm vi hỗ trợ.");
        }
    }
}
