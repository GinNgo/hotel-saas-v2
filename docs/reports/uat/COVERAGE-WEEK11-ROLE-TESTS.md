# Độ phủ kiểm thử tuần 11 của đề tài 578

Ngày 25/12/2026, cả bốn phân hệ Backend đều vượt **70% độ phủ dòng và nhánh** trong lần chạy cục bộ với bộ test đã chọn. Phân hệ đặt phòng có độ phủ nhánh thấp nhất, đạt 71,76%. Cần chạy lại toàn bộ CI để xác nhận trên bản tích hợp.

## Backend

Hai lần chạy Release trên .NET 10 dùng cùng phạm vi [M18](../COVERAGE-M18-BACKEND-WEEK10.md) gồm 182 tệp. Số ca đạt tăng từ 666 lên 1.069, gồm 943 ca Application, 4 ca Domain và 122 ca WebApi ở lần sau. Cả hai lần đều không có ca lỗi hay bị bỏ qua trong tập đã chọn.

| Phân hệ | Dòng trước | Dòng sau | Nhánh trước | Nhánh sau | Số nhánh được kiểm tra sau bổ sung |
| --- | ---: | ---: | ---: | ---: | ---: |
| Đặt phòng | 61,60% | 79,38% | 46,00% | 71,76% | 2.554/3.559 |
| Định giá và ưu đãi | 51,72% | 96,40% | 42,66% | 88,30% | 385/436 |
| Thanh toán, hóa đơn và ca thu ngân | 49,73% | 88,50% | 32,97% | 77,22% | 1.766/2.287 |
| Cách ly dữ liệu và phân quyền | 42,71% | 84,30% | 24,97% | 73,99% | 711/961 |
| **Tổng** | **54,51%** | **84,37%** | **38,89%** | **74,78%** | **5.416/7.243** |

403 ca bổ sung gồm 172 ca đặt và quản lý phòng, 40 ca định giá và ưu đãi, 106 ca thanh toán và hóa đơn, 85 ca kiểm soát truy cập. Số nhánh đã chạy tăng từ 2.817 lên 5.416, số dòng đã chạy tăng từ 7.858 lên 12.164 trên 14.417 dòng. [Công cụ tổng hợp](../../../scripts/coverage/m18.py) loại bản sao báo cáo và lấy số nhánh được chạy cao nhất cho mỗi điều kiện trong ba báo cáo Coverlet, tránh cộng trùng khi nhiều dự án kiểm tra cùng mã.

**Giới hạn so sánh.** Mốc CI 60,19% ngày 16/12 có 6.588 nhánh và chạy bộ test khác. Không dùng mốc đó để tính mức tăng cục bộ. Kết quả này chỉ phản ánh kiểm thử tự động. Việc nghiệm thu Staging, xác thực SMS và chuyển tiền cần minh chứng riêng.

## Frontend

Hai mốc Vitest V8 lúc 09h29 và 10h28 ngày 25/12 (giờ Việt Nam) đều đạt 111/111 tệp. Số ca đạt tăng từ 1.455 lên 1.504. Độ phủ dòng tăng từ 69,78% lên **74,01%** (31.750/42.898) và độ phủ nhánh tăng từ 61,29% lên **63,41%** (16.531/26.067). Mốc 10h28 dùng mã cục bộ, theo báo cáo coverage-summary.json.

| Màn hình | Nhánh trước | Nhánh sau | Số nhánh đã chạy sau bổ sung |
| --- | ---: | ---: | ---: |
| Đặt phòng | 55,79% | 72,64% | 940/1.294 |
| Buồng phòng | 45,99% | 81,64% | 387/474 |
| Phê duyệt hoàn tiền | 32,90% | 84,83% | 263/310 |

## Chạy lại bộ kiểm thử sau bổ sung

Dùng PowerShell 7 từ thư mục gốc với .NET 10, Python 3, Node.js 24 và các phụ thuộc Frontend đã cài bằng `npm --prefix frontend ci`. Mỗi lần chạy dùng một thư mục mới cho ba báo cáo Cobertura. Bộ lọc bên dưới khớp với lần đo Backend sau bổ sung. Dự án Domain chạy toàn bộ.

```powershell
$ErrorActionPreference = 'Stop'
$results = Join-Path ([IO.Path]::GetTempPath()) ('m18-' + [guid]::NewGuid())
$filters = @{
    Application = @'
.GuestHoldRescheduleAndSmartLockTests. .PlatformAndGovernanceWave3Tests.
.GetPublicPropertiesSyntheticTests. .GeoProximityAndSmartFilterTests.
.GeoSearchAndFuzzyPerfectionTests. .PromotionAndRateSplittingTests. .PromotionPricingTests.
.GenerateVietQrQueryHandlerTests. .InvoiceHandlersTests. .GetPrintableInvoiceTests.
.HousekeepingAndCheckoutInvoiceTests. .GuestProfileValidationRulesTests.
.AuthStaffAndChainHqWave3Tests. .CashierShiftHandlersTests. .CashierShiftReconciliationCalculatorTests.
.SepayWebhookTests. .ReservationBookingCoreTests. .ReservationHoldTests.
.RoomStatusTransitionValidatorTests. .T04A_StaffCancellationTests.
.UpdateRoomStatusCommandValidatorTests. .StaffRoleMappingTests. .FuzzyPropertyMatcherTests.
.TouristZoneAndLandmarkDiscoveryTests. .SmartLockHandlersTests. .SmartLockLifecycleRegressionTests.
.SmartLockPinMaskerAndValidationTests. .GuestDirectoryAndNotesTests.
.GuestLoyaltyIsolationAndIdorTests. .GroupAnalyticsTests. .GetPropertyReviewsTests. .GuestReviewTests.
.RevenueSummaryAndAiSummaryTests. .ServiceCatalogTests. .PlatformUsersManagementTests.
.Wave11AuditCompletenessTests. .RefundWorkflowBranchTests. BranchWriteScopeTests.
CashierAdjustmentTests. CashierGatewayTests. CashierInvoiceTests. CashierScopeAndReportingTests.
OccupancyRecommendationTests. PromotionManagementTests. QuoteBoundaryTests. ReservationDeskTests.
StaffRoleBoundaryTests. SupportGrantVisibilityTests.
'@
    WebApi = @'
.ReportsAndAiSecurityTests. .ExperienceSafetyTests. .GuestPortalAndAiControllerUnitTests.
.AuthControllerTests. .LocationsAndAiChatTests. .UnconfiguredIntegrationSafetyTests.
.TenantRequestBoundaryTests.
'@
}
dotnet build backend/HotelSaas.slnx -c Release
if ($LASTEXITCODE) { throw 'Build failed' }
foreach ($name in 'Application', 'Domain', 'WebApi') {
    $project = "backend/tests/HotelSaas.$name.Tests"
    $options = @('--no-build', '-c', 'Release', '--collect', 'XPlat Code Coverage',
                 '--results-directory', $results, '--logger', "trx;LogFileName=$name.trx")
    if ($filters[$name]) {
        $pattern = ($filters[$name].Trim() -split '\s+' | ForEach-Object { "FullyQualifiedName~$_" }) -join '|'
        $options += @('--filter', $pattern)
    }
    dotnet test $project @options
    if ($LASTEXITCODE) { throw "$name failed" }
}
python scripts/coverage/m18.py $results
if ($LASTEXITCODE) { throw 'M18 aggregation failed' }
npm --prefix frontend run test -- --watch=false --coverage --coverage-reporters=text-summary --coverage-reporters=json-summary --coverage-reporters=json
```

Để xác nhận trên toàn bộ Backend, chạy bước `Run tests with coverage` của [quy trình CI](../../../.github/workflows/ci.yml) rồi tổng hợp ba tệp Cobertura của riêng lượt đó.
