using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.RoomTypes.Queries.GetRoomTypePhoto;

public sealed record GetRoomTypePhotoQuery(Guid Id, bool Staff) : IRequest<byte[]>;

public sealed class GetRoomTypePhotoQueryHandler(IApplicationDbContext context)
    : IRequestHandler<GetRoomTypePhotoQuery, byte[]>
{
    public async Task<byte[]> Handle(GetRoomTypePhotoQuery request, CancellationToken cancellationToken)
    {
        var rooms = context.RoomTypes.AsNoTracking();
        if (!request.Staff)
            rooms = rooms.IgnoreQueryFilters().Where(rt => rt.Property != null &&
                rt.Property.TenantId == rt.TenantId && rt.Property.IsPublished &&
                rt.Property.Status == PropertyStatus.Active && rt.Property.Tenant != null &&
                rt.Property.Tenant.Status == TenantStatus.Active);

        var bytes = await rooms.SelectMany(rt => rt.Photos)
            .Where(photo => photo.Id == request.Id)
            .Select(photo => photo.Image).SingleOrDefaultAsync(cancellationToken);
        return bytes ?? throw new NotFoundException("Không tìm thấy ảnh hạng phòng.");
    }
}
