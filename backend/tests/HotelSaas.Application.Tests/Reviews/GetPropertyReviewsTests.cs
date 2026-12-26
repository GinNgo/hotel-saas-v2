using System.Reflection;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Reviews.Queries.GetPropertyReviews;
using HotelSaas.Application.Tests.Public;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Tests.Reviews;

public sealed class GetPropertyReviewsTests
{
    private readonly Property _property;
    private readonly RoomType _deluxe;
    private readonly RoomType _suite;
    private readonly List<GuestReview> _reviews = [];
    private readonly GetPropertyReviewsQueryHandler _handler;

    public GetPropertyReviewsTests()
    {
        var tenant = new Tenant { Id = Guid.NewGuid(), Status = TenantStatus.Active };
        _property = new Property
        {
            Id = Guid.NewGuid(), TenantId = tenant.Id, Tenant = tenant, Slug = "test-hotel",
            ReviewStatus = PropertyReviewStatus.Approved,
            IsPublished = true, Status = PropertyStatus.Active
        };
        _deluxe = RoomTypeFor("Deluxe");
        _suite = RoomTypeFor("Suite");

        var db = DispatchProxy.Create<IApplicationDbContext, ReviewsContext>();
        var proxy = (ReviewsContext)db;
        proxy.Tenants = new GetPublicPropertiesSyntheticTests.TestAsyncDbSet<Tenant>([tenant]);
        proxy.Properties = new GetPublicPropertiesSyntheticTests.TestAsyncDbSet<Property>([_property]);
        proxy.Reviews = new GetPublicPropertiesSyntheticTests.TestAsyncDbSet<GuestReview>(_reviews);
        _handler = new GetPropertyReviewsQueryHandler(db);
    }

    [Fact]
    public async Task CombinedFilters_KeepGlobalScoresAndRoomOptions_AndReturnOrderedPhotos()
    {
        var chosen = Review(_deluxe, 5, 2);
        chosen.CleanlinessRating = 4;
        chosen.OwnerReply = "Cảm ơn";
        var textOnly = Review(_deluxe, 5);
        textOnly.CleanlinessRating = 2;
        Review(_suite, 5, 1);
        Review(_deluxe, 1, 1);
        Review(RoomTypeFor("Private"), 1, 2).IsPublished = false;

        var result = await _handler.Handle(
            new GetPropertyReviewsQuery(" TEST-HOTEL ", RoomTypeId: _deluxe.Id, Rating: 5, WithPhotos: true), default);

        Assert.Equal(4, result.TotalReviews);
        Assert.Equal(4, result.AverageRating);
        Assert.Equal(3, result.CleanlinessAverage);
        Assert.Equal(4, result.LocationAverage);
        Assert.Equal(3, result.RatingDistribution[5]);
        Assert.Equal(1, result.RatingDistribution[1]);
        Assert.Equal(new[] { _deluxe.Id, _suite.Id }, result.RoomTypes.Select(t => t.Id));
        Assert.Equal(1, result.MatchedReviews);
        var review = Assert.Single(result.Reviews);
        Assert.Equal(chosen.Id, review.Id);
        Assert.Equal("Cảm ơn", review.OwnerReply);
        Assert.Equal("N*** An", review.GuestName);
        Assert.Equal(_deluxe.Id, review.RoomTypeId);
        Assert.Equal(_deluxe.Name, review.RoomTypeName);
        Assert.Equal(chosen.Photos.OrderBy(p => p.Position).Select(p => p.Id), review.PhotoIds);
        Assert.Equal(review.PhotoIds, result.GalleryPhotoIds);
    }

    [Fact]
    public async Task PageAndGallery_AreStableAtTiedDates_GalleryIsIndependentOfPage()
    {
        var tiedDate = DateTime.UtcNow;
        for (var i = 0; i < 6; i++)
        {
            Review(_suite, 4, 3).CreatedAtUtc = tiedDate;
        }
        var latest = Review(_deluxe, 4, 1);
        latest.CreatedAtUtc = tiedDate.AddDays(1);
        var sorted = _reviews.OrderByDescending(r => r.CreatedAtUtc).ThenByDescending(r => r.Id).ToArray();

        var query = new GetPropertyReviewsQuery(_property.Id.ToString(), Page: 2, PageSize: 2);
        var result = await _handler.Handle(query, default);
        Assert.Equal(7, result.MatchedReviews);
        Assert.Equal(sorted.Skip(2).Take(2).Select(r => r.Id), result.Reviews.Select(r => r.Id));
        Assert.Equal(sorted.SelectMany(r => r.Photos.OrderBy(p => p.Position)).Take(12).Select(p => p.Id),
            result.GalleryPhotoIds);

        var beyond = await _handler.Handle(query with { Page = int.MaxValue }, default);
        Assert.Empty(beyond.Reviews);
        Assert.Equal(7, beyond.MatchedReviews);
        Assert.Equal(result.GalleryPhotoIds, beyond.GalleryPhotoIds);

        var first = await _handler.Handle(query with { Page = -1, PageSize = 0 }, default);
        Assert.Equal(latest.Id, Assert.Single(first.Reviews).Id);
    }

    [Fact]
    public async Task Filters_ExcludeOtherBranchesAndTenants_IncludingMismatchedPhotoMetadata()
    {
        Review(_deluxe, 5, 1).TenantId = Guid.NewGuid();
        Review(_deluxe, 5, 1).Reservation!.PropertyId = Guid.NewGuid();
        Review(_deluxe, 5, 1).Reservation!.TenantId = Guid.NewGuid();
        Review(_deluxe, 5, 1).Reservation!.Room!.PropertyId = Guid.NewGuid();
        Review(_deluxe, 5, 1).Reservation!.Room!.TenantId = Guid.NewGuid();
        _suite.PropertyId = Guid.NewGuid();
        Review(_suite, 5, 1);
        var safe = Review(_deluxe, 4, 1);
        safe.Photos.Single().TenantId = Guid.NewGuid();
        var query = new GetPropertyReviewsQuery(_property.Slug);

        var all = await _handler.Handle(query, default);
        Assert.Equal(1, all.TotalReviews);
        Assert.Equal(_deluxe.Id, Assert.Single(all.RoomTypes).Id);
        Assert.Equal(safe.Id, Assert.Single(all.Reviews).Id);
        Assert.Empty(all.Reviews[0].PhotoIds);
        Assert.Empty(all.GalleryPhotoIds);

        foreach (var filter in new[] { query with { WithPhotos = true }, query with { RoomTypeId = _suite.Id } })
        {
            var result = await _handler.Handle(filter, default);
            Assert.Equal(1, result.TotalReviews);
            Assert.Equal(0, result.MatchedReviews);
            Assert.Empty(result.Reviews);
            Assert.Empty(result.GalleryPhotoIds);
        }
    }

    [Fact]
    public async Task NoPublishedReviews_LeavesScoresAtZeroAndGalleryEmpty()
    {
        Review(_deluxe, 4, 1).IsPublished = false;
        var result = await _handler.Handle(new GetPropertyReviewsQuery(_property.Slug), default);
        Assert.Equal(0, result.TotalReviews);
        Assert.Equal(0, result.AverageRating);
        Assert.Equal(0, result.MatchedReviews);
        Assert.All(result.RatingDistribution.Values, count => Assert.Equal(0, count));
        Assert.Empty(result.GalleryPhotoIds);
        Assert.Empty(result.RoomTypes);
        Assert.Empty(result.Reviews);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(6)]
    public async Task InvalidRating_RejectsOutOfRangeStars(int rating)
    {
        var query = new GetPropertyReviewsQuery(_property.Slug, Rating: rating);
        var error = await Assert.ThrowsAsync<BadRequestException>(() => _handler.Handle(query, default));
        Assert.Equal("ERR_INVALID_RATING", error.ErrorCode);
    }

    [Fact]
    public async Task NonPublicProperty_IsNotDiscoverableByIdOrSlug()
    {
        Review(_suite, 5, 2);
        _property.IsPublished = false;
        await Assert.ThrowsAsync<NotFoundException>(() =>
            _handler.Handle(new GetPropertyReviewsQuery(_property.Id.ToString()), default));
        _property.IsPublished = true;
        _property.Tenant!.Status = TenantStatus.Suspended;
        await Assert.ThrowsAsync<NotFoundException>(() =>
            _handler.Handle(new GetPropertyReviewsQuery(_property.Slug), default));
    }

    private RoomType RoomTypeFor(string name) => new()
    {
        Id = Guid.NewGuid(), Name = name, TenantId = _property.TenantId, PropertyId = _property.Id
    };

    private GuestReview Review(RoomType type, int rating, int photoCount = 0)
    {
        var room = new Room
        {
            Id = Guid.NewGuid(), PropertyId = _property.Id, TenantId = _property.TenantId,
            RoomTypeId = type.Id, RoomType = type
        };
        var reservation = new Reservation
        {
            Id = Guid.NewGuid(), GuestName = "Nguyễn Văn An", TenantId = room.TenantId,
            PropertyId = room.PropertyId, RoomId = room.Id, Room = room
        };
        var review = new GuestReview
        {
            Id = Guid.NewGuid(), TenantId = room.TenantId, ReservationId = reservation.Id,
            Reservation = reservation, OverallRating = rating, IsPublished = true
        };
        for (var i = photoCount - 1; i >= 0; i--)
        {
            review.Photos.Add(new GuestReviewPhoto
            {
                Id = Guid.NewGuid(), GuestReviewId = review.Id, TenantId = review.TenantId, Position = i
            });
        }
        _reviews.Add(review);
        return review;
    }

    public class ReviewsContext : DispatchProxy
    {
        public DbSet<Tenant> Tenants { get; set; } = null!;
        public DbSet<Property> Properties { get; set; } = null!;
        public DbSet<GuestReview> Reviews { get; set; } = null!;

        protected override object? Invoke(MethodInfo? method, object?[]? args) => method?.Name switch
        {
            "get_Properties" => Properties,
            "get_Tenants" => Tenants,
            "get_Subscriptions" => new GetPublicPropertiesSyntheticTests.TestAsyncDbSet<Subscription>([]),
            "get_GuestReviews" => Reviews,
            _ => throw new NotSupportedException(method?.Name)
        };
    }
}
