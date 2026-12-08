# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Guests (`marketplace` shell, `/booking/*`):** Travelers in Vietnam booking short-stay (hourly) or overnight hotel, motel, homestay, and resort stays on mobile or desktop browsers. Includes both unauthenticated guests managing bookings via `LookupToken` and registered members tracking loyalty points, promotions, and stay history.
- **Branch Operations Staff (`pms-ops` shell):**
  - **Receptionists & Cashiers:** Front-desk staff working primarily on desktop workstations under time pressure (`<= 2 min` check-in/check-out target) handling walk-in reservations, room assignment, check-in/out, counter cash/VietQR reconciliation, invoice printing, and authorized deposit refunds.
  - **Housekeeping Staff:** On-floor staff using mobile web browsers to claim room-cleaning tasks and advance room status (`Dirty -> Cleaning -> Clean`) within branch turnover windows.
- **Property Managers (`pms-ops` shell):** Branch managers configuring room types, physical rooms, date-effective rate plans, surcharges/taxes, promotions, cancellation policies, refund approvals, guest review responses, and branch operational reports.
- **Tenant Owners (`pms-ops` shell):** Independent or multi-branch hospitality operators registering partner organizations, managing multiple properties across Vietnam, assigning branch-scoped staff permissions via Bitmask RBAC, managing SaaS subscriptions, granting time-bounded technical support access (`SupportAccessGrant`), and reviewing chain-wide KPIs.
- **Platform SuperAdmins (`governance` shell):** SaaS platform administrators overseeing tenant lifecycle, property publication approvals, subscription plans/quotas, platform banners, audit logs, and strictly time-bounded support sessions.

## Product Purpose

A multi-tenant hospitality SaaS platform uniting an internal Property Management System (PMS), a public B2C online booking marketplace, and platform governance on a single real-time database. Success means zero double-bookings or duplicate refunds under concurrency, fast front-desk and online reservation flows (`<= 3 min` online hold, `<= 2 min` counter check-in/out), strict cross-tenant/cross-branch data isolation, and transparent payment, cancellation, and refund reconciliation.

## Positioning

Unlike standalone PMS tools or external OTAs that synchronize room counts asynchronously, the platform operates front-desk counter workflows and B2C online booking on **one shared real-time physical room inventory** supporting **both hourly and overnight stays** on the same physical rooms. Inventory integrity is enforced at the PostgreSQL transaction layer with 15-minute online holds, mandatory housekeeping turnover buffers (`>= 30 min`), date-effective rate snapshots locked at booking time, fail-closed `TenantId`/`PropertyId` isolation, and branch-scoped Bitmask RBAC aligned with Vietnam's 2-tier (34 provinces/cities + commune/ward) administrative structure.

## Operating Context

- **Primary Market & Locale:** Vietnam hospitality market; Vietnamese (`vi-VN`) primary interface language, Vietnamese Dong (`VND`) currency formatting, and `Asia/Ho_Chi_Minh` business timezone.
- **Front-Desk & Floor Rituals:** Desktop counter workflows for rapid check-in/out, printable/PDF invoices and stay vouchers with lookup QR codes (`/print/invoice/:id`, `/print/voucher/:token`, `/print/contract/:id`), software-managed Smart Lock PIN lifecycles, automated night-audit `NoShow` handling, and real-time `SignalR` notifications across front desk, cashier, and housekeeping.
- **Guest Booking Journey:** Province/commune, GPS radius, and OpenStreetMap property discovery; grounded Vietnamese AI concierge room search; 15-minute reservation hold; automated 24/7 VietQR bank-transfer deposit confirmation via SePay webhook; and self-service booking lookup, cancellation, or rescheduling.
- **Academic & Staging Environment:** Developed as HCMUTE Software Engineering Capstone Project **Topic 578** (`https://luxustay.duckdns.org`), evaluated against functional correctness, concurrency/security invariants, CI/CD quality gates, k6 load targets (`P95 <= 300 ms`), and structured observability (Prometheus/Loki/Grafana).

## Capabilities and Constraints

- **Established Codebase:** `.NET 10` (Clean Architecture + CQRS + MediatR), `PostgreSQL 17`, `SignalR`, and `Angular 22` standalone signals SPA (`PrimeNG 22`, `Tailwind CSS 3.4`, `Chart.js`).
- **Confirmed Payment Architecture:**
  - **B2C Online Checkout:** Uses **VietQR bank transfer with automated SePay webhook reconciliation** (supporting platform-wide or per-property SePay API key configuration and live SignalR payment confirmation). **VNPay Sandbox is disabled on the B2C checkout UI** (`showVnpay = false` in `booking-hold.page.ts`), while VNPay `HMAC-SHA512` IPN handlers remain in backend integration/test coverage for academic traceability.
  - **Counter & Refunds:** Front-desk cash and VietQR cashier reconciliation; policy-driven cancellation fee calculation and two-step refund approval/disbursement guarded by PostgreSQL advisory locks (`pg_advisory_xact_lock`).
- **Grounded AI Concierge:** Vietnamese natural-language room search and dynamic pricing suggestions query live database availability and active rate tables — never fabricate rooms, prices, or policies.
- **Multi-Tenant Security Invariants:** Fail-closed `TenantId` and `PropertyId` scoping via middleware, EF Core global query filters, and `TenantPropertySaveChangesInterceptor`; platform admins cannot access operational tenant data without an active, tenant-issued `SupportAccessGrant`.
- **Explicitly Out of Scope:**
  - Two-way external OTA synchronization (Booking.com, Agoda, Traveloka, Channel Managers).
  - Native iOS/Android mobile applications and offline-first operation.
  - Physical IoT door-lock hardware integration (PIN lifecycle is software-managed only).
  - International card gateways (e.g., Stripe) and direct General Department of Taxation e-invoice issuance (PDF invoices serve internal accounting and guest stay verification).
- **Open Academic Alignment Items:** Final instructor confirmation on submission portal rubric details and exact KPI timing boundaries (`Q-01`, `Q-03` in `docs/reports/YEU-CAU-DE-TAI-578-HCMUTE.md`).

## Brand Commitments

- **Context-Separated Dual Brand Architecture:**
  - **`LuxeStay` (B2C Guest Marketplace):** Consumer-facing hospitality booking brand across `/booking/*` and guest authentication/lookup flows. Voice is welcoming, clear, trustworthy Vietnamese hospitality — **never** expose internal B2B/engineering terminology (`PMS`, `SaaS`, `Multi-tenant`, `Tenant`, `RBAC`, `Cloud`) in guest-facing headers, taglines, badges, or copy.
  - **`LuxeStay Cloud` (B2B PMS & Platform Governance):** Operator-facing brand for hotel owners, branch managers, front-desk/housekeeping staff (`pms-ops`), and platform administrators (`governance`), paired with academic attribution to **Hotel SaaS Platform v2 (HCMUTE Topic 578)** where appropriate in governance and documentation contexts.
- **Existing Assets:** Shared vector monogram & wordmark component (`frontend/src/app/shared/components/brand-logo/brand-logo.component.ts`) and curated property/destination media catalog.

## Evidence on Hand

- **Verified Repository Artifacts:** SRS/SDD/ADR documentation (`docs/srs/`, `docs/sdd/`), Topic 578 scope & requirement matrices (`docs/reports/PHAM-VI-DE-TAI-578-HCMUTE.md`, `docs/reports/YEU-CAU-DE-TAI-578-HCMUTE.md`), live staging deployment (`https://luxustay.duckdns.org`), automated cross-branch security and concurrency test suites (`backend/tests/`), and k6 load-test scripts (`scripts/load-tests/`).
- **Strict Non-Fabrication Rules:**
  - No commercial customer testimonials, press endorsements, partner hotel counts, or commercial GMV/booking volume claims exist — future UI and copy must **never** invent social proof, fake partner logos, or fake guest reviews.
  - Load-testing and synthetic QA fixtures (such as `K6 SignalR/VNPay Chain` or unaccented seed test tenants) are test artifacts, never public storefront content, and must remain excluded from guest-facing discovery surfaces.

## Product Principles

1. **Audience Boundary Discipline:** Keep guest discovery effortless and hospitality-focused under `LuxeStay`, while reserving operational density, branch/tenant switchers, and SaaS terminology strictly for `LuxeStay Cloud`.
2. **Single-Truth Inventory & Pricing Honesty:** Every displayed room count, hourly/overnight quote, GPS distance, surcharge, and cancellation rule must reflect real database state and booking-time snapshot rules — never approximate or silently clear user selections.
3. **Operational Speed Under Pressure:** Front-desk desktop workflows and mobile housekeeping queues prioritize scannability, minimal steps, and immediate real-time state updates over decorative chrome.
4. **Fail-Closed Trust & Auditability:** Make branch/tenant context, RBAC permissions, hold countdowns, VietQR/SePay payment confirmation states, and refund approvals unmistakable at every step.

## Accessibility & Inclusion

- Responsive across desktop front-desk monitors (`>= 1280px`) and mobile viewports down to `360px` width (critical for guest mobile booking and housekeeping staff phones).
- Keyboard-navigable controls with visible focus rings, skip-to-content links (`#booking-content`, `#admin-main-content`), semantic landmarks, and WCAG AA contrast compliance across both light and dark themes.
