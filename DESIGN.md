---
name: LuxeStay & LuxeStay Cloud Design System
description: Dual-brand Vietnamese hospitality design system uniting the editorial LuxeStay guest marketplace with the high-density LuxeStay Cloud PMS and platform governance shells.
colors:
  indochine-jade: "#0F766E"
  indochine-jade-hover: "#115E59"
  indochine-jade-dark: "#14B8A6"
  indochine-jade-dark-hover: "#2DD4BF"
  indochine-deep: "#0D2E28"
  reception-emerald: "#059669"
  reception-emerald-hover: "#047857"
  reception-emerald-dark: "#10B981"
  lantern-gold: "#F59E0B"
  lantern-gold-dark: "#fbbf24"
  lantern-gold-deep: "#D97706"
  sovereign-navy: "#1E3A5F"
  sovereign-navy-hover: "#172E4D"
  sovereign-blue-dark: "#3B82F6"
  governance-indigo: "#4338CA"
  governance-indigo-dark: "#818CF8"
  terracotta-warmth: "#C05621"
  terracotta-warmth-hover: "#9C4215"
  porcelain-mist: "#F8FAFC"
  surface-card: "#FFFFFF"
  surface-subtle: "#F1F5F9"
  warm-linen: "#FBF9F5"
  midnight-slate: "#0F172A"
  surface-card-dark: "#1E293B"
  surface-subtle-dark: "#273549"
  pms-canvas-dark: "#0B1120"
  governance-canvas-dark: "#090D16"
  ops-card-dark: "#111827"
  text-secondary: "#334155"
  text-muted: "#475569"
  text-muted-marketplace: "#64748B"
  text-muted-dark: "#94A3B8"
  border-subtle: "#E2E8F0"
  border-strong: "#CBD5E1"
  status-success-bg: "#ECFDF5"
  status-success-fg: "#065F46"
  status-warning-bg: "#FFFBEB"
  status-warning-fg: "#92400E"
  status-danger-bg: "#FFF1F2"
  status-danger-fg: "#9F1239"
  status-info-bg: "#EFF6FF"
  status-info-fg: "#1E40AF"
  room-occupied-bg: "#EEF2FF"
  room-occupied-fg: "#3730A3"
  focus-ring-default: "#4F46E5"
  control-invalid: "#e11d48"
  control-invalid-dark: "#fb7185"
typography:
  display:
    fontFamily: "Lora, Be Vietnam Pro, Georgia, serif"
    fontSize: "3.25rem"
    fontWeight: 700
    lineHeight: 1.12
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Plus Jakarta Sans, Be Vietnam Pro, Inter, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Plus Jakarta Sans, Be Vietnam Pro, Inter, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.015em"
  body:
    fontFamily: "Be Vietnam Pro, Plus Jakarta Sans, Inter, system-ui, -apple-system, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.625
    letterSpacing: "0em"
  label:
    fontFamily: "Be Vietnam Pro, Plus Jakarta Sans, Inter, system-ui, -apple-system, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.33
    letterSpacing: "0.02em"
  mono:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "0.02em"
rounded:
  sm: "0.5rem"
  md: "0.75rem"
  lg: "1rem"
  xl: "1rem"
  2xl: "1.5rem"
  3xl: "2rem"
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  2xl: "48px"
  touch-min: "44px"
components:
  button-primary-marketplace:
    backgroundColor: "{colors.indochine-jade}"
    textColor: "{colors.surface-card}"
    rounded: "{rounded.md}"
    padding: "10px 20px"
    height: "44px"
  button-primary-marketplace-hover:
    backgroundColor: "{colors.indochine-jade-hover}"
  button-secondary-ghost:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.text-secondary}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
    height: "44px"
  button-secondary-ghost-hover:
    backgroundColor: "{colors.surface-subtle}"
  button-pms-action:
    backgroundColor: "{colors.reception-emerald}"
    textColor: "{colors.surface-card}"
    rounded: "{rounded.md}"
    padding: "8px 14px"
    height: "44px"
  button-pms-action-hover:
    backgroundColor: "{colors.reception-emerald-hover}"
  input-form-control:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.midnight-slate}"
    rounded: "{rounded.xl}"
    padding: "8px 14px"
    height: "44px"
  chip-filter:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.text-secondary}"
    rounded: "{rounded.pill}"
    padding: "8px 14px"
    height: "44px"
  chip-filter-active:
    backgroundColor: "{colors.indochine-jade}"
    textColor: "{colors.surface-card}"
  badge-status:
    backgroundColor: "{colors.status-success-bg}"
    textColor: "{colors.status-success-fg}"
    rounded: "{rounded.pill}"
    padding: "4px 10px"
  card-property-marketplace:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.midnight-slate}"
    rounded: "{rounded.lg}"
    padding: "20px"
  card-stat-pms:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.midnight-slate}"
    rounded: "{rounded.md}"
    padding: "20px"
  nav-guest-header:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.midnight-slate}"
    height: "64px"
    padding: "0 16px"
  brand-logo:
    textColor: "{colors.midnight-slate}"
    size: "36px"
---

# Design System: LuxeStay & LuxeStay Cloud

## Overview

**Creative North Star: "The Indochine Sanctuary & Precision Desk"**

`LuxeStay` (`[data-shell="marketplace"]`) pairs a calm, welcoming Vietnamese hospitality sanctuary with `LuxeStay Cloud` (`[data-shell="pms-ops"]` and `[data-shell="governance"]`) operational desks via CSS custom properties and Tailwind tokens (`frontend/src/styles.css`, `frontend/tailwind.config.js`). Guest surfaces strictly reject flashy AI indigo or purple accents, noisy discount badges, redundant pill eyebrows above headings, fabricated social proof or reviews, and internal B2B jargon (`PMS`, `SaaS`, `Multi-tenant`, `Cloud`).

**Key Characteristics:**
- Context-switched persona shells (`marketplace`, `pms-ops`, `governance`) across Light and Dark themes (`[data-theme="dark"]`).
- Calm editorial Indochine hospitality (`Lora` display + Indochine Jade) for guests; crisp operational scannability (`Plus Jakarta Sans` + Reception Emerald) for staff.
- Flat-at-rest surface layering on Porcelain Mist and crisp card borders, elevating with structural shadows only on hover, modals, and search surfaces.
- Tactile, accessible controls (`>= 44px` touch targets, `tabular-nums` Vietnamese numerals, `2px` focus-visible rings).

## Colors

Three shells override `--brand-primary`, `--brand-accent`, and `--focus-ring` over shared Porcelain Mist (`#F8FAFC`) and Midnight Slate (`#0F172A`) neutrals (`frontend/src/styles.css`, `frontend/tailwind.config.js`):

- **Indochine Jade (`#0F766E` Light / `#115E59` Hover / `#14B8A6` Dark / `#2DD4BF` Dark Hover / `#0D2E28` Deep):** B2C `LuxeStay` marketplace primary, CTA, and focus ring (`[data-shell="marketplace"]`).
- **Reception Emerald (`#059669` Light / `#047857` Hover / `#10B981` Dark):** B2B `LuxeStay Cloud` PMS operations primary (`[data-shell="pms-ops"]`), default `--brand-primary`, and room-clean status.
- **Lantern Gold (`#F59E0B` Light / `#fbbf24` Dark / `#D97706` Deep):** 5-star ratings, `LuxeStay` wordmark accent, and VIP loyalty highlights.
- **Sovereign Navy (`#1E3A5F` Light / `#172E4D` Hover / `#3B82F6` Dark) & Governance Indigo (`#4338CA` Light / `#818CF8` Dark):** Strictly isolated to Platform SuperAdmin (`[data-shell="governance"]`).
- **Terracotta Warmth (`#C05621` / `#9C4215` Hover) & Warm Linen (`#FBF9F5`):** Global default `--brand-cta` outside marketplace overrides and heritage warmth accents.
- **Neutrals & Semantic / Room Lifecycle:** Light canvas `#F8FAFC`, card `#FFFFFF`, subtle `#F1F5F9`, borders `#E2E8F0` / `#CBD5E1`, secondary/muted inks `#334155` / `#475569` / `#64748B`. Dark surfaces use `#0F172A` / `#1E293B` / `#273549` (marketplace), `#0B1120` / `#111827` (PMS ops), `#090D16` (governance), and `#94A3B8` muted ink. Semantic & Room Lifecycle states: Clean/Success (`#ECFDF5` / `#065F46`), Dirty/Warning (`#FFFBEB` / `#92400E`), Cleaning/Info (`#EFF6FF` / `#1E40AF`), Occupied (`#EEF2FF` / `#3730A3`), Out-of-Service/Danger (`#FFF1F2` / `#9F1239`), default focus `#4F46E5`, invalid `#e11d48` / `#fb7185`.

**The Shell Boundary Rule.** Never leak `#4338CA` indigo/purple onto guest views, and never dilute `#0F766E` marketplace warmth or `#059669` PMS clarity across shells.

## Typography

Google Fonts (`frontend/src/index.html`) pair Vietnamese-native `Be Vietnam Pro` with shell-specific display faces (`frontend/src/styles.css`):

- **Display (`display`, `3.25rem` / `52px`, `700`, `1.12`):** `Lora, Be Vietnam Pro, Georgia, serif` in `marketplace` hero headlines (`frontend/src/app/features/public-booking/booking.page.ts`), stepping down cleanly on mobile (`30px` -> `48px` -> `52px`).
- **Headline & Title (`headline` `1.875rem` / `30px`, `title` `1.5rem` / `24px`, `700`):** `Plus Jakarta Sans, Be Vietnam Pro, Inter, system-ui, sans-serif` for PMS headings, page titles, and KPI values.
- **Body & Label (`body` `1rem` / `16px` `400`, `label` `0.75rem` / `12px` `600`):** `Be Vietnam Pro` default UI copy and `13px` (`.app-field-label`) form labels.
- **Mono (`mono` `0.875rem` / `14px`, `600`):** `JetBrains Mono` strictly for booking codes and PINs.

**The Vietnamese Tabular Rule.** Apply `.tabular-nums` / `.num-tabular` on `Be Vietnam Pro` (`font-variant-numeric: tabular-nums lining-nums`, `tnum` + `lnum` + `zero`) for all VND prices, hold countdown timers, and table metrics; reserve `JetBrains Mono` for booking codes and PINs.

## Layout

- **Breakpoints & Grid:** Mobile floor `360px` through Tailwind breakpoints (`640px`, `768px`, `1024px`, `1280px`, `1536px`) on a `4px` spacing scale (`xs` `4px`, `sm` `8px`, `md` `16px`, `lg` `24px`, `xl` `32px`, `2xl` `48px`) and `--touch-min: 44px`.
- **Guest Shell (`frontend/src/app/layouts/guest-layout/guest-layout.ts`):** `1280px` (`max-w-7xl`) centered container with `16px`–`32px` horizontal padding; hero uses a 12-column `7:5` editorial/search split (`frontend/src/app/features/public-booking/booking.page.ts`), flowing into 1–3 column property grids (`frontend/src/app/features/public-booking/explore-search.page.ts`).
- **Admin Shell (`frontend/src/app/layouts/admin-layout/admin-layout.ts`):** Collapsible `256px` left rail, `64px` sticky topbar with branch switcher, and `16px`–`32px` padded workspace over z-index layers (`20` sticky -> `30` header -> `45` drawer -> `65` modal -> `80` popover -> `100` toast).

## Elevation & Depth

**Flat-at-Rest, Structural on Demand:** Surfaces rest flat via tonal contrast (`#F8FAFC` canvas vs `#FFFFFF` cards vs `#F1F5F9` subtle wells) and `1px` `#E2E8F0` borders (`#CBD5E1` strong controls), activating multi-layer `--shadow-xs`, `--shadow-card`, `--shadow-luxury`, and `--shadow-floating` shadows (`frontend/src/styles.css`) only on hover, modals, drawers, and floating search bars. Motion uses `150ms`/`220ms` `cubic-bezier(0.2, 0.8, 0.2, 1)` and collapses to `0.01ms` under `prefers-reduced-motion: reduce`.

**The Flat-at-Rest Rule.** Rest static cards via tonal layering and `1px` hairline borders; deploy elevated shadows solely on hover, floating search bars, popovers, and modals.

## Shapes

Moderate rounded geometry (`8px`–`16px`) balances hospitality warmth with desk precision: `8px` (`sm`) for icon wells and pagination buttons; `12px` (`md`) for buttons, nav pills, KPI cards, and toasts; `16px` (`lg`/`xl`) for `.app-form-control` inputs, property cards, and empty-state badges; `24px`–`32px` (`2xl`/`3xl`) for hero panels; `9999px` (`pill`) for filter chips and status badges.

## Components

Refined, tactile & responsive primitives enforcing `>= 44px` touch targets, `tabular-nums`, and `2px` `:focus-visible` rings:
- **Buttons:** `button-primary-marketplace` (`#0F766E`, `12px` radius, `10px 20px`, `>= 44px`), `button-secondary-ghost` (`#FFFFFF` / `#CBD5E1` border), and `button-pms-action` (`#059669`, `8px 14px`, `>= 44px`).
- **Inputs & Filters:** `input-form-control` (`.app-form-control` in `frontend/src/styles.css` & `frontend/src/app/shared/components/form-field/form-field.component.ts`, `44px`, `16px` radius, `3px` focus halo, `#e11d48` invalid state) and `chip-filter` (`frontend/src/app/features/public-booking/components/booking-filter-bar/booking-filter-bar.component.ts`, `9999px`, `>= 44px`, active `#0F766E`).
- **Data & Cards:** `badge-status` (`frontend/src/app/shared/components/status-badge/status-badge.component.ts`, `9999px`, `6px` dot), `card-property-marketplace` (`16px` radius, `Lora` title, `tabular-nums` VND price), `card-stat-pms` (`frontend/src/app/shared/components/stat-card/stat-card.component.ts`, `12px` radius, `20px` padding), plus shared `frontend/src/app/shared/components/page-header/page-header.ts`, `frontend/src/app/shared/components/pagination/pagination.component.ts`, and `frontend/src/app/shared/components/empty-state/empty-state.component.ts`.
- **Navigation & Identity:** `nav-guest-header` (`64px` main bar, `36px` utility strip, `44px` links) and `brand-logo` (`frontend/src/app/shared/components/brand-logo/brand-logo.component.ts`, `36px` double-bezel archway + `#F59E0B` `Stay` accent).

## Do's and Don'ts

### Do:
- **Do** isolate shell accents strictly (`#0F766E` for `marketplace`, `#059669` for `pms-ops`, `#1E3A5F` / `#4338CA` for `governance`).
- **Do** enforce `>= 44px` touch targets (`--touch-min`) and `2px` `:focus-visible` rings down to `360px` viewports.
- **Do** apply `tabular-nums` on `Be Vietnam Pro` for every VND price, countdown timer, and numeric column.
- **Do** rest static cards via `#F8FAFC` / `#FFFFFF` tonal layering and `1px` borders, reserving `--shadow-luxury` / `--shadow-floating` for hover, modals, and search.
- **Do** reuse `app-brand-logo`, `app-page-header`, `app-stat-card`, `app-status-badge`, `app-pagination`, `app-empty-state`, and `app-form-field`.

### Don't:
- **Don't** leak `#4338CA` indigo/purple accents onto guest-facing `LuxeStay` marketplace surfaces.
- **Don't** expose internal B2B jargon (`PMS`, `SaaS`, `Multi-tenant`, `Cloud`) on guest-facing views.
- **Don't** add noisy discount badges, redundant pill eyebrows above headings, or fabricated social proof/reviews.
- **Don't** omit `tabular-nums` on dynamic pricing/timers or shrink interactive controls below `44px`.
- **Don't** sacrifice WCAG AA contrast when switching shells into `[data-theme="dark"]`.
