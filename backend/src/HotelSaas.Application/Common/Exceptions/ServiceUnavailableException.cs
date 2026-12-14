namespace HotelSaas.Application.Common.Exceptions;

/// <summary>
/// Ngoại lệ ném ra khi dịch vụ phụ thuộc hoặc hạ tầng xác thực tạm thời không khả dụng (HTTP 503 Service Unavailable).
/// </summary>
public sealed class ServiceUnavailableException : Exception
{
    /// <summary>
    /// Mã lỗi định danh (ví dụ: ERR_FIREBASE_UNAVAILABLE).
    /// </summary>
    public string ErrorCode { get; }

    /// <summary>
    /// Khởi tạo instance mới của <see cref="ServiceUnavailableException"/>.
    /// </summary>
    /// <param name="errorCode">Mã lỗi định danh.</param>
    /// <param name="message">Thông điệp lỗi chi tiết.</param>
    public ServiceUnavailableException(
        string errorCode = "ERR_SERVICE_UNAVAILABLE",
        string message = "Dịch vụ tạm thời không khả dụng. Vui lòng thử lại sau.")
        : base(message)
    {
        ErrorCode = errorCode;
    }
}
