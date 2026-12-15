using HotelSaas.Application.Common.Models;
using MediatR;

namespace HotelSaas.Application.Auth.Commands.ResetPasswordByPhone;

/// <summary>
/// Command to reset a user's password after verifying ownership of their phone number via Firebase SMS OTP.
/// </summary>
/// <param name="FirebaseIdToken">Cryptographic Firebase ID token obtained after client SMS OTP verification.</param>
/// <param name="NewPassword">The new strong password to assign.</param>
public sealed record ResetPasswordByPhoneCommand(
    string FirebaseIdToken,
    string NewPassword) : IRequest<ApiResponse<object?>>;
