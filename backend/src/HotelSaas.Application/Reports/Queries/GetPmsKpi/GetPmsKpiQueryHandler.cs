using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Validation;
using HotelSaas.Application.Reports.Common;
using HotelSaas.Application.Reports.DTOs;
using HotelSaas.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Reports.Queries.GetPmsKpi;

public sealed class GetPmsKpiQueryHandler : IRequestHandler<GetPmsKpiQuery, PmsKpiDto>
{
    private readonly IApplicationDbContext _context;
    private readonly ICurrentUserContext _currentUser;

    public GetPmsKpiQueryHandler(IApplicationDbContext context, ICurrentUserContext currentUser)
    {
        _context = context ?? throw new ArgumentNullException(nameof(context));
        _currentUser = currentUser ?? throw new ArgumentNullException(nameof(currentUser));
    }

    public Task<PmsKpiDto> Handle(GetPmsKpiQuery request, CancellationToken cancellationToken)
    {
        ReportScopeHelper.EnsureTenantId(_currentUser);
        ReportScopeHelper.ResolveScopedPropertyId(_currentUser, request.PropertyId);
        BusinessDateRange.EnsureSupportedBounds(request.FromDate, request.ToDate);
        return PeriodKpis.LoadAsync(_context, _currentUser, request, cancellationToken);
    }
}
