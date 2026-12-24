using HotelSaas.Application.Common.Models;
using HotelSaas.Application.Subscriptions.Queries.GetCurrentSubscription;
using MediatR;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace HotelSaas.WebApi.Authorization;

[AttributeUsage(AttributeTargets.Method)]
public sealed class RequireAdvancedReportsAttribute : Attribute, IAsyncActionFilter
{
    public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
    {
        var sender = context.HttpContext.RequestServices.GetRequiredService<ISender>();
        var features = await sender.Send(new GetSubscriptionFeaturesQuery(), context.HttpContext.RequestAborted);
        if (!features.HasAdvancedReports)
        {
            context.Result = new ObjectResult(ApiResponse.Fail("ERR_PLAN_FEATURE_REQUIRED",
                "Tính năng AI yêu cầu gói Pro hoặc Enterprise có báo cáo nâng cao.")) { StatusCode = 403 };
            return;
        }
        await next();
    }
}
