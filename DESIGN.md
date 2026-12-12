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
  terracotta-warmth-hover: "#9C4221"
  warm-obsidian-canvas: "#0D1110"
  warm-obsidian-card: "#151B19"
  warm-obsidian-elevated: "#1D2522"
  warm-obsidian-subtle: "#1C2421"
  border-strong-marketplace: "#D5CBB8"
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
  button-cta-marketplace:
    backgroundColor: "{colors.terracotta-warmth}"
    textColor: "{colors.surface-card}"
    rounded: "{rounded.xl}"
    padding: "10px 20px"
    height: "44px"
  button-cta-marketplace-hover:
    backgroundColor: "{colors.terracotta-warmth-hover}"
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

<!-- impeccable:design-map -->
Name: LuxeStay & LuxeStay Cloud Design System
Colors: primary: indochine-jade #0F766E; secondary: governance-indigo #4338CA; tertiary: lantern-gold #F59E0B; neutral: porcelain-mist #F8FAFC; semantic: status-success-bg #ECFDF5 (+42 more in the sidecar)
Fonts: 'Lora' (display); 'Plus Jakarta Sans' (headline, title); 'Be Vietnam Pro' (body, label); 'JetBrains Mono' (mono)
Spacing: xs 4px, sm 8px, md 16px, lg 24px, xl 32px, 2xl 48px, touch-min 44px
Radius: sm 0.5rem, md 0.75rem, lg 1rem, xl 1rem, 2xl 1.5rem, 3xl 2rem, pill 9999px
North Star: "The Indochine Sanctuary & Precision Desk"
Rules:
- The Shell Boundary Rule. Never leak `#4338CA` indigo/purple onto guest views, and never dilute `#0F766E` marketplace warmth (Warm Linen `#FBF9F5` light / Warm Dark Obsidian `#0D1110` & `#151B19` dark) or `#059669` PMS clarity across shells.
- The Option 2A Conversion CTA Hierarchy Rule. Reserve Terracotta `--brand-cta` (`#C05621`, hover `#9C4221`, `#FFFFFF` fg `4.54:1`) exclusively for primary conversion search and hold commitment CTAs (`Tìm phòng`, `Tiếp tục giữ phòng & đặt ngay`) in Sentence case; use Indochine Jade `--brand-primary` (`#0F766E` light / `#2DD4BF` dark) for navigation, card, and auth actions; render disabled CTAs on high-contrast neutral surfaces (`--surface-subtle` + `--text-muted` + `--border-subtle`, `opacity: 1`).
- The Display Typography Rule. Use `'Lora'` (`--font-display` / `.font-display`, bundled via Google Fonts in `index.html` and `styles.css`) for marketplace editorial `<h1>` / hero display headings.
- The Vietnamese Tabular Rule. Apply `.tabular-nums` / `.num-tabular` on `Be Vietnam Pro` (`font-variant-numeric: tabular-nums lining-nums`, `tnum` + `lnum` + `zero`) for all VND prices, hold countdown timers, and table metrics; reserve `JetBrains Mono` for booking codes and P...
- The Flat-at-Rest Rule. Rest static cards via tonal layering and `1px` hairline borders; deploy elevated shadows solely on hover, floating search bars, popovers, and modals.
Don't:
- Don't leak `#4338CA` indigo/purple accents onto guest-facing `LuxeStay` marketplace surfaces.
- Don't expose internal B2B jargon (`PMS`, `SaaS`, `Multi-tenant`, `Cloud`) on guest-facing views.
- Don't add noisy discount badges, redundant pill eyebrows above headings, or fabricated social proof/reviews.
- Don't omit `tabular-nums` on dynamic pricing/timers or shrink interactive controls below `44px`.
- Don't sacrifice WCAG AA contrast when switching shells into `[data-theme="dark"]`.
Do:
- Do isolate shell accents strictly (`#0F766E` for `marketplace`, `#059669` for `pms-ops`, `#1E3A5F` / `#4338CA` for `governance`).
- (+4 more)
Map: frontend/src/styles.css
Map: frontend/tailwind.config.js
Map: frontend/src/index.html
Map: frontend/src/app/features/public-booking/booking.page.ts
Map: frontend/src/app/layouts/guest-layout/guest-layout.ts
Map: frontend/src/app/features/public-booking/explore-search.page.ts
Map: frontend/src/app/layouts/admin-layout/admin-layout.ts
Map: frontend/src/app/shared/components/form-field/form-field.component.ts
Full: .impeccable/design-full.md (read a section when you need its detail)
