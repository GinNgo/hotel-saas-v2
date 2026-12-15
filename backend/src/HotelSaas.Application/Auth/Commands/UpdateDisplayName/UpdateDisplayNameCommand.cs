using HotelSaas.Application.Common.Models;
using MediatR;

namespace HotelSaas.Application.Auth.Commands.UpdateDisplayName;

/// <summary>
/// Response returned after updating the authenticated user's display name.
/// </summary>
/// <param name="FullName">The updated full display name.</param>
public sealed record UpdateDisplayNameResponse(string FullName);

/// <summary>
/// Command to update the currently authenticated user's display name (e.g., after first-time Phone OTP onboarding).
/// </summary>
/// <param name="FullName">The desired display name (2 to 100 characters).</param>
public sealed record UpdateDisplayNameCommand(
    string FullName) : IRequest<ApiResponse<UpdateDisplayNameResponse>>;
