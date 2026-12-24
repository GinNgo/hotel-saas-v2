using HotelSaas.Application.Auth.Commands.ChangePassword;
using HotelSaas.Application.Auth.Commands.ConfirmEmail;
using HotelSaas.Application.Auth.Commands.ForgotPassword;
using HotelSaas.Application.Auth.Commands.LinkSocialAccount;
using HotelSaas.Application.Auth.Commands.Login;
using HotelSaas.Application.Auth.Commands.RefreshToken;
using HotelSaas.Application.Auth.Commands.Register;
using HotelSaas.Application.Auth.Commands.ResendConfirmation;
using HotelSaas.Application.Auth.Commands.ResetPassword;
using HotelSaas.Application.Auth.Commands.ResetPasswordByPhone;
using HotelSaas.Application.Auth.Commands.RevokeToken;
using HotelSaas.Application.Auth.Commands.SwitchContext;
using HotelSaas.Application.Auth.Commands.UnlinkSocialAccount;
using HotelSaas.Application.Auth.Commands.UpdateDisplayName;
using HotelSaas.Application.Auth.Queries.GetSocialIdentities;
using HotelSaas.Application.Common.Interfaces;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace HotelSaas.WebApi.Controllers;

/// <summary>
/// Handles user authentication operations including registration, email confirmation, login,
/// token refresh, and token revocation.
/// </summary>
[ApiController]
[Route("api/auth")]
[Produces("application/json")]
[EnableRateLimiting("auth")]
public sealed class AuthController : ControllerBase
{
    private readonly IMediator _mediator;

    /// <summary>
    /// Initializes a new instance of <see cref="AuthController"/>.
    /// </summary>
    /// <param name="mediator">MediatR mediator for dispatching commands.</param>
    public AuthController(IMediator mediator)
    {
        _mediator = mediator;
    }

    /// <summary>
    /// Registers a new user account on the platform.
    /// </summary>
    /// <param name="command">Registration details including email, password, and full name.</param>
    /// <param name="cancellationToken">Cancellation token.</param>
    /// <returns>The newly created user's confirmation notice.</returns>
    /// <response code="201">User registered successfully.</response>
    /// <response code="400">Validation errors in the request body.</response>
    /// <response code="409">A user with the given email already exists.</response>
    [HttpPost("register")]
    [ProducesResponseType(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Register(
        [FromBody] RegisterCommand command,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(command, cancellationToken);
        return StatusCode(StatusCodes.Status201Created, new { success = true, data = result, userId = result.UserId, message = result.Message });
    }

    /// <summary>
    /// Confirms and activates a user's account using an email verification token.
    /// </summary>
    /// <param name="command">Verification token payload.</param>
    /// <param name="cancellationToken">Cancellation token.</param>
    /// <returns>Confirmation result message.</returns>
    /// <response code="200">Email confirmed successfully.</response>
    /// <response code="400">Token is invalid or expired.</response>
    /// <response code="404">User not found.</response>
    [HttpPost("confirm-email")]
    [AllowAnonymous]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ConfirmEmail(
        [FromBody] ConfirmEmailCommand command,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(command, cancellationToken);
        return Ok(new { success = true, data = result });
    }

    /// <summary>
    /// Direct URL confirmation fallback for link clicks.
    /// </summary>
    [HttpGet("confirm-email")]
    [AllowAnonymous]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ConfirmEmailGet(
        [FromQuery] string token,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(new ConfirmEmailCommand(token), cancellationToken);
        return Ok(new { success = true, data = result });
    }

    /// <summary>
    /// Registers a new hotel partner, creates tenant enterprise and primary property branch.
    /// </summary>
    /// <param name="command">Partner registration payload including owner credentials and hotel location details.</param>
    /// <param name="cancellationToken">Cancellation token.</param>
    /// <returns>Created partner tenant, branch, and owner summary.</returns>
    /// <response code="201">Partner registered successfully.</response>
    /// <response code="400">Validation errors in the request body.</response>
    /// <response code="409">Email already in use.</response>
    [AllowAnonymous]
    [HttpPost("partner-register")]
    [ProducesResponseType(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> PartnerRegister(
        [FromBody] HotelSaas.Application.Auth.Commands.RegisterPartner.RegisterPartnerCommand command,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(command, cancellationToken);
        return StatusCode(StatusCodes.Status201Created, new { success = true, data = result });
    }

    /// <summary>
    /// Authenticates a user with a unified identifier (email, phone number, or username) and password.
    /// </summary>
    /// <param name="command">Login credentials.</param>
    /// <param name="cancellationToken">Cancellation token.</param>
    /// <returns>JWT access token and refresh token pair.</returns>
    /// <response code="200">Login successful.</response>
    /// <response code="400">Validation errors in the request body.</response>
    /// <response code="401">Invalid credentials.</response>
    [HttpPost("login")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> Login(
        [FromBody] LoginCommand command,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(command, cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Authenticates or links a user via Google Social Login (Google Identity Services / OAuth).
    /// Management-only sign-in requires existing access. Guest sign-in can create a customer.
    /// </summary>
    [HttpPost("google-login")]
    [AllowAnonymous]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GoogleLogin(
        [FromBody] HotelSaas.Application.Auth.Commands.GoogleLogin.GoogleLoginCommand command,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(command, cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Legacy social login endpoint. Permanently disabled to prevent unauthorized account takeover.
    /// Use /api/auth/google-login with verified OAuth / GSI tokens instead.
    /// </summary>
    [HttpPost("social-login")]
    [AllowAnonymous]
    [ProducesResponseType(StatusCodes.Status503ServiceUnavailable)]
    public Task<IActionResult> SocialLogin(
        [FromBody] object? payload = null,
        CancellationToken cancellationToken = default)
    {
        return Task.FromResult<IActionResult>(StatusCode(StatusCodes.Status503ServiceUnavailable,
            new { code = "SOCIAL_LOGIN_DISABLED", message = "Direct social login is permanently disabled for security. Use /api/auth/google-login with a verified provider token." }));
    }

    /// <summary>
    /// Authenticates or links a user via Firebase SMS Phone OTP (Google Identity Platform).
    /// </summary>
    [HttpPost("verify-phone-firebase")]
    [AllowAnonymous]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> VerifyPhoneFirebase(
        [FromBody] HotelSaas.Application.Auth.Commands.VerifyPhoneFirebase.VerifyPhoneFirebaseCommand command,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(command, cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Exchanges a valid refresh token for a new access/refresh token pair.
    /// </summary>
    /// <param name="command">The expired access token and current refresh token.</param>
    /// <param name="cancellationToken">Cancellation token.</param>
    /// <returns>New JWT access token and refresh token pair.</returns>
    /// <response code="200">Token refreshed successfully.</response>
    /// <response code="400">Validation errors in the request body.</response>
    /// <response code="401">Invalid or expired refresh token.</response>
    [HttpPost("refresh-token")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> RefreshToken(
        [FromBody] RefreshTokenCommand command,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(command, cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Revokes a refresh token to prevent further use. Requires authentication.
    /// </summary>
    /// <param name="command">The refresh token to revoke.</param>
    /// <param name="cancellationToken">Cancellation token.</param>
    /// <returns>Confirmation of revocation.</returns>
    /// <response code="200">Token revoked successfully.</response>
    /// <response code="400">Validation errors in the request body.</response>
    /// <response code="401">User is not authenticated.</response>
    [HttpPost("revoke-token")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> RevokeToken(
        [FromBody] RevokeTokenCommand command,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(command, cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Switches the active working property context and issues updated scoped tokens. Requires authentication.
    /// </summary>
    /// <param name="command">The target property identifier.</param>
    /// <param name="cancellationToken">Cancellation token.</param>
    /// <returns>New scoped JWT and refresh tokens.</returns>
    /// <response code="200">Context switched successfully.</response>
    /// <response code="400">Invalid property identifier.</response>
    /// <response code="401">User is not authenticated.</response>
    /// <response code="403">User is not authorized for the target property.</response>
    [HttpPost("switch-context")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> SwitchContext(
        [FromBody] SwitchContextCommand command,
        CancellationToken cancellationToken)
    {
        var deadline = User.FindFirst(IJwtService.SessionExpiryClaim)?.Value;
        if (deadline is not null)
        {
            if (!long.TryParse(deadline, out var unixSeconds) ||
                unixSeconds <= DateTimeOffset.UtcNow.ToUnixTimeSeconds() ||
                unixSeconds > DateTimeOffset.MaxValue.ToUnixTimeSeconds())
            {
                return Unauthorized();
            }

            command = command with { SessionExpiresAtUtc = DateTimeOffset.FromUnixTimeSeconds(unixSeconds).UtcDateTime };
        }

        var result = await _mediator.Send(command, cancellationToken);
        return Ok(new { success = true, data = result });
    }

    /// <summary>
    /// Gets the list of valid available tenant and property memberships/contexts for the current authenticated user.
    /// Used during login/bootstrap for users with multiple branches to select their working context.
    /// </summary>
    /// <param name="cancellationToken">Cancellation token.</param>
    /// <returns>A list of valid memberships and branch contexts.</returns>
    /// <response code="200">Returns list of valid contexts.</response>
    /// <response code="401">User is not authenticated.</response>
    [HttpGet("me/memberships")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> GetMyMemberships(CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(new HotelSaas.Application.Auth.Queries.GetMyMemberships.GetMyMembershipsQuery(), cancellationToken);
        return Ok(new { success = true, data = result });
    }

    /// <summary>
    /// Updates the display name of the currently authenticated user (e.g., post-OTP onboarding).
    /// </summary>
    /// <param name="command">The updated display name (2 to 100 characters).</param>
    /// <param name="cancellationToken">Cancellation token.</param>
    /// <returns>The updated display name.</returns>
    [HttpPatch("me/display-name")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> UpdateDisplayName(
        [FromBody] UpdateDisplayNameCommand command,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(command, cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Requests a password reset link for an account by email.
    /// Always returns HTTP 200 to prevent account enumeration.
    /// </summary>
    /// <param name="command">Email and optional client origin URL.</param>
    /// <param name="cancellationToken">Cancellation token.</param>
    /// <returns>Generic acknowledgement.</returns>
    [HttpPost("forgot-password")]
    [AllowAnonymous]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> ForgotPassword(
        [FromBody] ForgotPasswordCommand command,
        CancellationToken cancellationToken)
    {
        var origin = !string.IsNullOrWhiteSpace(command.AppUrl)
            ? command.AppUrl
            : Request.Headers.Origin.FirstOrDefault();
        var result = await _mediator.Send(new ForgotPasswordCommand(command.Email, origin), cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Completes password reset or staff invitation password setup using a signed reset token.
    /// </summary>
    /// <param name="command">Signed reset token and new strong password.</param>
    /// <param name="cancellationToken">Cancellation token.</param>
    /// <returns>Password reset confirmation.</returns>
    [HttpPost("reset-password")]
    [AllowAnonymous]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> ResetPassword(
        [FromBody] ResetPasswordCommand command,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(command, cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Resets an account's password after verifying phone ownership via Firebase SMS OTP.
    /// Clears lockout state and revokes all active refresh tokens for security.
    /// </summary>
    /// <param name="command">Verified Firebase ID token and new strong password.</param>
    /// <param name="cancellationToken">Cancellation token.</param>
    /// <returns>Password reset confirmation.</returns>
    [HttpPost("reset-password-phone")]
    [AllowAnonymous]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> ResetPasswordByPhone(
        [FromBody] ResetPasswordByPhoneCommand command,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(command, cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Changes the password for the currently authenticated user after verifying the current password.
    /// </summary>
    /// <param name="command">Current and new password.</param>
    /// <param name="cancellationToken">Cancellation token.</param>
    /// <returns>Change password confirmation.</returns>
    [HttpPost("change-password")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> ChangePassword(
        [FromBody] ChangePasswordCommand command,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(command, cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Resends an email verification link either for the authenticated user or anonymously by email.
    /// </summary>
    /// <param name="command">Optional email and client origin URL.</param>
    /// <param name="cancellationToken">Cancellation token.</param>
    /// <returns>Resend confirmation acknowledgement.</returns>
    [HttpPost("resend-confirmation")]
    [AllowAnonymous]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> ResendConfirmation(
        [FromBody] ResendConfirmationCommand? command,
        CancellationToken cancellationToken)
    {
        var origin = !string.IsNullOrWhiteSpace(command?.AppUrl)
            ? command.AppUrl
            : Request.Headers.Origin.FirstOrDefault();
        var result = await _mediator.Send(new ResendConfirmationCommand(command?.Email, origin), cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Lists external social identities linked to the authenticated user's account.
    /// </summary>
    /// <param name="cancellationToken">Cancellation token.</param>
    /// <returns>Linked social accounts and whether the user has a local password.</returns>
    [HttpGet("social-accounts")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> GetSocialAccounts(CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(new GetSocialIdentitiesQuery(), cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Links a verified Google social account to the authenticated user.
    /// </summary>
    /// <param name="command">Verified provider ID token and provider name.</param>
    /// <param name="cancellationToken">Cancellation token.</param>
    /// <returns>The linked social identity summary.</returns>
    [HttpPost("social-accounts/link")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> LinkSocialAccount(
        [FromBody] LinkSocialAccountCommand command,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(command, cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Unlinks an external social provider from the authenticated user's account.
    /// Fails if removing the provider would leave the user with no authentication method.
    /// </summary>
    /// <param name="provider">Social provider name (e.g., Google).</param>
    /// <param name="cancellationToken">Cancellation token.</param>
    /// <returns>Unlink confirmation.</returns>
    [HttpDelete("social-accounts/{provider}")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UnlinkSocialAccount(
        [FromRoute] string provider,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(new UnlinkSocialAccountCommand(provider), cancellationToken);
        return Ok(result);
    }
}
