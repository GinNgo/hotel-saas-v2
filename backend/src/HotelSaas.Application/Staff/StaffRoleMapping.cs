using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;

namespace HotelSaas.Application.Staff;

public static class StaffRoleMapping
{
    // Custom permission sets retain a separate occupational category.
    public static StaffRole Resolve(AccessRole role, StaffRole occupation) =>
        Resolve(role.IsSystemRole ? role.Code : null, occupation);

    public static StaffRole Resolve(string? systemCode, StaffRole occupation) =>
        systemCode?.ToUpperInvariant() switch
        {
            "OWNER" => StaffRole.Owner,
            "MANAGER" => StaffRole.Manager,
            "RECEPTIONIST" => StaffRole.Receptionist,
            "HOUSEKEEPER" => StaffRole.Housekeeper,
            _ => occupation
        };
}
