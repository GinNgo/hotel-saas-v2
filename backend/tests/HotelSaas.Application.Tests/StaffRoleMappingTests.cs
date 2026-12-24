using HotelSaas.Application.Staff;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using Xunit;

namespace HotelSaas.Application.Tests;

public sealed class StaffRoleMappingTests
{
    [Theory]
    [InlineData("MANAGER", StaffRole.Housekeeper, StaffRole.Manager)]
    [InlineData("HOUSEKEEPER", StaffRole.Manager, StaffRole.Housekeeper)]
    [InlineData("RECEPTIONIST", StaffRole.Manager, StaffRole.Receptionist)]
    [InlineData("OWNER", StaffRole.Receptionist, StaffRole.Owner)]
    public void SystemRoleSupersedesStaleOccupation(string code, StaffRole previous, StaffRole expected)
    {
        var role = new AccessRole { Code = code, IsSystemRole = true };
        Assert.Equal(expected, StaffRoleMapping.Resolve(role, previous));
    }

    [Fact]
    public void CustomCodeDoesNotPromoteOccupation()
    {
        var role = new AccessRole { Code = "OWNER", IsSystemRole = false };
        Assert.Equal(StaffRole.Housekeeper, StaffRoleMapping.Resolve(role, StaffRole.Housekeeper));
    }
}
