-- =============================================================================
-- cleanup-k6-test-data.sql
-- Hotel SaaS Platform v2 — removal of k6 load-test tenants/properties/data
-- =============================================================================
-- WHY
--   scripts/load-tests/signalr-hub.k6.js and vnpay-checkout-ipn.k6.js (Mode 3,
--   self-contained) register throw-away partner chains through the public API:
--     * Tenant  "K6 SignalR Chain <id>"   slug k6-signalr-chain-<id>
--     * Property "K6 SignalR Branch 1/2 <id>"
--     * Tenant  "K6 VNPay Chain <id>"     slug k6-vnpay-chain-<id>
--     * Property "K6 VNPay Hotel <id>"  (+ checkout / IPN-storm reservations)
--     * Users   k6.sig.owner.*, k6.sig.rec.*, k6.vnp.owner.* @hotelsaas.local
--   Partner registration publishes the property, so these rows leak onto the
--   public storefront.
--
-- SAFETY
--   * Target selection is DOUBLE-keyed: Tenants.Slug LIKE 'k6-%-chain-%'
--     AND Tenants.Name LIKE 'K6 % Chain %'. Nothing else is touched.
--   * Section 1 is a read-only DRY RUN (SELECT only). Run it first and review.
--   * Section 2 runs inside ONE transaction that ends with ROLLBACK by default.
--     Only after the dry run has been reviewed and the owner has approved,
--     change the final ROLLBACK to COMMIT (or run section 2 and type COMMIT).
--   * A guard aborts the transaction if a target tenant owns a user whose
--     e-mail is NOT a k6 throw-away address (protects real accounts).
--   * Deletes go leaf -> root so every FK (RESTRICT / NO ACTION) is respected;
--     any unexpected reference makes PostgreSQL raise and nothing is changed.
--
-- USAGE (PostgreSQL 17, psql):
--   psql "$STAGING_DB_CONNECTION" -v ON_ERROR_STOP=1 -f deploy/sql/cleanup-k6-test-data.sql
--   (never paste credentials into this file)
-- =============================================================================

\set ON_ERROR_STOP on

-- -----------------------------------------------------------------------------
-- SECTION 1 — DRY RUN (read-only)
-- -----------------------------------------------------------------------------
\echo '== [DRY RUN] k6 target tenants =='
SELECT t."Id", t."Code", t."Name", t."Slug", t."CreatedAtUtc"
FROM "Tenants" t
WHERE t."Slug" LIKE 'k6-%-chain-%'
  AND t."Name" LIKE 'K6 % Chain %'
ORDER BY t."CreatedAtUtc";

\echo '== [DRY RUN] k6 target properties =='
SELECT p."Id", p."TenantId", p."Code", p."Name", p."Slug", p."IsPublished", p."Status"
FROM "Properties" p
JOIN "Tenants" t ON t."Id" = p."TenantId"
WHERE t."Slug" LIKE 'k6-%-chain-%'
  AND t."Name" LIKE 'K6 % Chain %'
ORDER BY p."Name";

\echo '== [DRY RUN] k6 target reservations =='
SELECT r."Id", r."TenantId", r."PropertyId", r."Status", r."CreatedAtUtc"
FROM "Reservations" r
JOIN "Tenants" t ON t."Id" = r."TenantId"
WHERE t."Slug" LIKE 'k6-%-chain-%'
  AND t."Name" LIKE 'K6 % Chain %'
ORDER BY r."CreatedAtUtc";

\echo '== [DRY RUN] users owned by / created for k6 tenants =='
SELECT u."Id", u."Email", u."TenantId",
       (u."Email" ILIKE 'k6.%@hotelsaas.local') AS is_k6_throwaway_email
FROM "Users" u
WHERE u."TenantId" IN (
        SELECT t."Id" FROM "Tenants" t
        WHERE t."Slug" LIKE 'k6-%-chain-%' AND t."Name" LIKE 'K6 % Chain %')
   OR u."Id" IN (
        SELECT ts."UserId" FROM "TenantStaffMembers" ts
        JOIN "Tenants" t ON t."Id" = ts."TenantId"
        WHERE t."Slug" LIKE 'k6-%-chain-%' AND t."Name" LIKE 'K6 % Chain %')
ORDER BY u."Email";

\echo '== [DRY RUN] row counts per table that would be deleted =='
WITH target AS (
    SELECT t."Id" FROM "Tenants" t
    WHERE t."Slug" LIKE 'k6-%-chain-%' AND t."Name" LIKE 'K6 % Chain %'
)
SELECT 'SupportAuditLogs' AS table_name, count(*) FROM "SupportAuditLogs" WHERE "TenantId" IN (SELECT "Id" FROM target)
UNION ALL SELECT 'SupportAccessGrants', count(*) FROM "SupportAccessGrants" WHERE "TenantId" IN (SELECT "Id" FROM target)
UNION ALL SELECT 'LoyaltyPointTransactions', count(*) FROM "LoyaltyPointTransactions" WHERE "TenantId" IN (SELECT "Id" FROM target)
UNION ALL SELECT 'GuestReviews', count(*) FROM "GuestReviews" WHERE "TenantId" IN (SELECT "Id" FROM target)
UNION ALL SELECT 'InvoiceItems', count(*) FROM "InvoiceItems" WHERE "InvoiceId" IN (SELECT "Id" FROM "Invoices" WHERE "TenantId" IN (SELECT "Id" FROM target))
UNION ALL SELECT 'Invoices', count(*) FROM "Invoices" WHERE "TenantId" IN (SELECT "Id" FROM target)
UNION ALL SELECT 'Payments', count(*) FROM "Payments" WHERE "TenantId" IN (SELECT "Id" FROM target)
UNION ALL SELECT 'HousekeepingTasks', count(*) FROM "HousekeepingTasks" WHERE "TenantId" IN (SELECT "Id" FROM target)
UNION ALL SELECT 'Reservations', count(*) FROM "Reservations" WHERE "TenantId" IN (SELECT "Id" FROM target)
UNION ALL SELECT 'GuestLoyaltyMemberships', count(*) FROM "GuestLoyaltyMemberships" WHERE "TenantId" IN (SELECT "Id" FROM target)
UNION ALL SELECT 'RoomTypeRateAudits', count(*) FROM "RoomTypeRateAudits" WHERE "TenantId" IN (SELECT "Id" FROM target)
UNION ALL SELECT 'RoomTypeRates', count(*) FROM "RoomTypeRates" WHERE "TenantId" IN (SELECT "Id" FROM target)
UNION ALL SELECT 'Rooms', count(*) FROM "Rooms" WHERE "TenantId" IN (SELECT "Id" FROM target)
UNION ALL SELECT 'RoomTypes', count(*) FROM "RoomTypes" WHERE "TenantId" IN (SELECT "Id" FROM target)
UNION ALL SELECT 'PropertySurchargePolicies', count(*) FROM "PropertySurchargePolicies" WHERE "TenantId" IN (SELECT "Id" FROM target)
UNION ALL SELECT 'PrintTemplateConfigs', count(*) FROM "PrintTemplateConfigs" WHERE "TenantId" IN (SELECT "Id" FROM target)
UNION ALL SELECT 'Promotions', count(*) FROM "Promotions" WHERE "TenantId" IN (SELECT "Id" FROM target)
UNION ALL SELECT 'AuditLogs', count(*) FROM "AuditLogs" WHERE "TenantId" IN (SELECT "Id" FROM target)
UNION ALL SELECT 'Notifications', count(*) FROM "Notifications" WHERE "TenantId" IN (SELECT "Id" FROM target)
UNION ALL SELECT 'AiUsageLogs', count(*) FROM "AiUsageLogs" WHERE "TenantId" IN (SELECT "Id" FROM target)
UNION ALL SELECT 'TenantStaffMembers', count(*) FROM "TenantStaffMembers" WHERE "TenantId" IN (SELECT "Id" FROM target)
UNION ALL SELECT 'AccessRoles', count(*) FROM "AccessRoles" WHERE "TenantId" IN (SELECT "Id" FROM target)
UNION ALL SELECT 'SubscriptionPayments', count(*) FROM "SubscriptionPayments" WHERE "TenantId" IN (SELECT "Id" FROM target)
UNION ALL SELECT 'Subscriptions', count(*) FROM "Subscriptions" WHERE "TenantId" IN (SELECT "Id" FROM target)
UNION ALL SELECT 'TenantContracts', count(*) FROM "TenantContracts" WHERE "TenantId" IN (SELECT "Id" FROM target)
UNION ALL SELECT 'Properties', count(*) FROM "Properties" WHERE "TenantId" IN (SELECT "Id" FROM target)
UNION ALL SELECT 'Tenants', count(*) FROM target;

-- -----------------------------------------------------------------------------
-- SECTION 2 — DELETE (transactional, ROLLBACK by default)
-- -----------------------------------------------------------------------------
BEGIN;

CREATE TEMP TABLE k6_target_tenants ON COMMIT DROP AS
SELECT t."Id"
FROM "Tenants" t
WHERE t."Slug" LIKE 'k6-%-chain-%'
  AND t."Name" LIKE 'K6 % Chain %';

-- Throw-away users: k6 e-mail AND (owned by a target tenant OR only staffed in target tenants).
CREATE TEMP TABLE k6_target_users ON COMMIT DROP AS
SELECT u."Id"
FROM "Users" u
WHERE u."Email" ILIKE 'k6.%@hotelsaas.local'
  AND (
        u."TenantId" IN (SELECT "Id" FROM k6_target_tenants)
     OR u."Id" IN (SELECT ts."UserId" FROM "TenantStaffMembers" ts
                   WHERE ts."TenantId" IN (SELECT "Id" FROM k6_target_tenants))
  )
  AND NOT EXISTS (
        SELECT 1 FROM "TenantStaffMembers" ts2
        WHERE ts2."UserId" = u."Id"
          AND ts2."TenantId" NOT IN (SELECT "Id" FROM k6_target_tenants));

-- Guard: never delete a target tenant that owns a non-k6 user account.
DO $$
DECLARE
    foreign_users integer;
BEGIN
    SELECT count(*) INTO foreign_users
    FROM "Users" u
    WHERE u."TenantId" IN (SELECT "Id" FROM k6_target_tenants)
      AND u."Id" NOT IN (SELECT "Id" FROM k6_target_users);

    IF foreign_users > 0 THEN
        RAISE EXCEPTION 'Aborting k6 cleanup: % non-k6 user(s) belong to target tenants. Review manually.', foreign_users;
    END IF;

    RAISE NOTICE 'k6 cleanup targets: % tenant(s), % user(s)',
        (SELECT count(*) FROM k6_target_tenants),
        (SELECT count(*) FROM k6_target_users);
END $$;

-- Leaf tables first.
DELETE FROM "SupportAuditLogs"         WHERE "TenantId" IN (SELECT "Id" FROM k6_target_tenants);
DELETE FROM "SupportAccessGrants"      WHERE "TenantId" IN (SELECT "Id" FROM k6_target_tenants);
DELETE FROM "LoyaltyPointTransactions" WHERE "TenantId" IN (SELECT "Id" FROM k6_target_tenants);
DELETE FROM "GuestReviews"             WHERE "TenantId" IN (SELECT "Id" FROM k6_target_tenants);
DELETE FROM "InvoiceItems"
WHERE "InvoiceId" IN (SELECT "Id" FROM "Invoices" WHERE "TenantId" IN (SELECT "Id" FROM k6_target_tenants));
DELETE FROM "Invoices"                 WHERE "TenantId" IN (SELECT "Id" FROM k6_target_tenants);
DELETE FROM "Payments"                 WHERE "TenantId" IN (SELECT "Id" FROM k6_target_tenants);
DELETE FROM "HousekeepingTasks"        WHERE "TenantId" IN (SELECT "Id" FROM k6_target_tenants);
DELETE FROM "Reservations"             WHERE "TenantId" IN (SELECT "Id" FROM k6_target_tenants);
DELETE FROM "GuestLoyaltyMemberships"  WHERE "TenantId" IN (SELECT "Id" FROM k6_target_tenants);

-- Inventory & pricing.
DELETE FROM "RoomTypeRateAudits"       WHERE "TenantId" IN (SELECT "Id" FROM k6_target_tenants);
DELETE FROM "RoomTypeRates"            WHERE "TenantId" IN (SELECT "Id" FROM k6_target_tenants);
DELETE FROM "Rooms"                    WHERE "TenantId" IN (SELECT "Id" FROM k6_target_tenants);
DELETE FROM "RoomTypes"                WHERE "TenantId" IN (SELECT "Id" FROM k6_target_tenants);
DELETE FROM "PropertySurchargePolicies" WHERE "TenantId" IN (SELECT "Id" FROM k6_target_tenants);
DELETE FROM "PrintTemplateConfigs"     WHERE "TenantId" IN (SELECT "Id" FROM k6_target_tenants);
DELETE FROM "Promotions"               WHERE "TenantId" IN (SELECT "Id" FROM k6_target_tenants);

-- Audit / notification rows scoped to the throw-away tenants (AuditLogs.PropertyId is RESTRICT).
DELETE FROM "AuditLogs"                WHERE "TenantId" IN (SELECT "Id" FROM k6_target_tenants);
DELETE FROM "Notifications"            WHERE "TenantId" IN (SELECT "Id" FROM k6_target_tenants)
                                          OR "UserId" IN (SELECT "Id" FROM k6_target_users);
DELETE FROM "AiUsageLogs"              WHERE "TenantId" IN (SELECT "Id" FROM k6_target_tenants)
                                          OR "UserId" IN (SELECT "Id" FROM k6_target_users);

-- Staff, identities, users.
DELETE FROM "TenantStaffMembers"       WHERE "TenantId" IN (SELECT "Id" FROM k6_target_tenants);
DELETE FROM "RefreshTokens"            WHERE "UserId" IN (SELECT "Id" FROM k6_target_users);
DELETE FROM "SocialIdentities"         WHERE "UserId" IN (SELECT "Id" FROM k6_target_users);
DELETE FROM "Users"                    WHERE "Id" IN (SELECT "Id" FROM k6_target_users);

-- Tenant-level configuration (RolePermissions cascade from AccessRoles; SubscriptionPayments cascade from Subscriptions).
DELETE FROM "AccessRoles"              WHERE "TenantId" IN (SELECT "Id" FROM k6_target_tenants);
DELETE FROM "SubscriptionPayments"     WHERE "TenantId" IN (SELECT "Id" FROM k6_target_tenants);
DELETE FROM "Subscriptions"            WHERE "TenantId" IN (SELECT "Id" FROM k6_target_tenants);
DELETE FROM "TenantContracts"          WHERE "TenantId" IN (SELECT "Id" FROM k6_target_tenants);

-- Roots.
DELETE FROM "Properties"               WHERE "TenantId" IN (SELECT "Id" FROM k6_target_tenants);
DELETE FROM "Tenants"                  WHERE "Id" IN (SELECT "Id" FROM k6_target_tenants);

-- Post-condition check (inside the transaction).
SELECT count(*) AS remaining_k6_tenants
FROM "Tenants" t
WHERE t."Slug" LIKE 'k6-%-chain-%' AND t."Name" LIKE 'K6 % Chain %';

-- DEFAULT: undo everything. Replace with COMMIT only after the dry run is reviewed
-- and the owner has explicitly approved running this on the target database.
ROLLBACK;
-- COMMIT;
