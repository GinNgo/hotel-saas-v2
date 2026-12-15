using System;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Models;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Auth.Commands.UpdateDisplayName;

/// <summary>
/// Updates only the authenticated user's <see cref="Domain.Entities.User.FullName"/>.
/// </summary>
public sealed class UpdateDisplayNameCommandHandler
    : IRequestHandler<UpdateDisplayNameCommand, ApiResponse<UpdateDisplayNameResponse>>
{
    private readonly IApplicationDbContext _context;
    private readonly ICurrentUserContext _currentUserContext;

    /// <summary>
    /// Initializes a new instance of <see cref="UpdateDisplayNameCommandHandler"/>.
    /// </summary>
    public UpdateDisplayNameCommandHandler(
        IApplicationDbContext context,
        ICurrentUserContext currentUserContext)
    {
        _context = context ?? throw new ArgumentNullException(nameof(context));
        _currentUserContext = currentUserContext ?? throw new ArgumentNullException(nameof(currentUserContext));
    }

    /// <inheritdoc />
    public async Task<ApiResponse<UpdateDisplayNameResponse>> Handle(
        UpdateDisplayNameCommand request,
        CancellationToken cancellationToken)
    {
        if (!_currentUserContext.IsAuthenticated || _currentUserContext.UserId == Guid.Empty)
        {
            throw new UnauthorizedAccessException("Yêu cầu đăng nhập để cập nhật tên hiển thị.");
        }

        var user = await _context.Users
            .IgnoreQueryFilters()
            .FirstOrDefaultAsync(u => u.Id == _currentUserContext.UserId, cancellationToken);

        if (user is null || !user.IsActive)
        {
            throw new UnauthorizedAccessException("Tài khoản không tồn tại hoặc đã bị vô hiệu hóa.");
        }

        user.FullName = request.FullName.Trim();
        user.UpdatedAtUtc = DateTime.UtcNow;

        await _context.SaveChangesAsync(cancellationToken);

        return ApiResponse.Ok(
            new UpdateDisplayNameResponse(user.FullName),
            "Cập nhật tên hiển thị thành công.");
    }
}
