using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Staff.DTOs;
using HotelSaas.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Staff;

internal static class RoleGrants
{
    internal static async Task<Dictionary<Guid, PermissionFunction>> ValidateAsync(
        IApplicationDbContext context, IReadOnlyList<RolePermissionInput> permissions, CancellationToken cancellationToken)
    {
        var ids = permissions.Select(p => p.FunctionId).Distinct().ToList();
        var functions = await context.PermissionFunctions.AsNoTracking()
            .Where(f => ids.Contains(f.Id))
            .ToDictionaryAsync(f => f.Id, cancellationToken);

        var assigned = new HashSet<Guid>();
        foreach (var permission in permissions)
        {
            var mask = permission.ToActionMask();
            if (mask == 0 || !functions.TryGetValue(permission.FunctionId, out var function)) continue;

            if (!function.IsActive || (mask & function.SupportedActionMask) != mask)
                throw new BadRequestException("ERR_UNSUPPORTED_PERMISSION",
                    $"Chức năng {function.Code} không hỗ trợ quyền đã chọn.");

            if (!assigned.Add(function.Id))
                throw new BadRequestException("ERR_DUPLICATE_PERMISSION",
                    $"Chức năng {function.Code} chỉ được phân quyền một lần.");
        }
        return functions;
    }
}
