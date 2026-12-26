using System;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Domain.Enums;

namespace HotelSaas.Application.Platform;

internal static class PlatformAdminAccess
{
    internal static bool IsVerifiedSuperAdmin(this ICurrentUserContext user) =>
        user.IsAuthenticated && user.UserId != Guid.Empty && user.GlobalRole == GlobalUserRole.SuperAdmin;
}
