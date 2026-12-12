# WCAG 2.1 AA audit — Week 10

## Scope and method

- Date: 2026-12-12.
- Environment: Staging (`https://luxustay.duckdns.org`).
- Pages: Dashboard, Reports, Rates, Room Types, Promotions, and B2C Booking.
- Browser: headless Chrome, viewport 1365 × 900.
- Automated scan: axe-core 4.14.1, WCAG 2.0/2.1 Level A and AA rules.
- Manual spot checks: document language/title and headings; visible image alternatives and control names; first eight Tab stops on each page and whether a visible focus outline appeared.

The automated scan did not create or change application data. No form errors or dialogs were triggered. Contrast items returned as `incomplete` by axe require manual color sampling and are not counted as automated violations. [axe-core package and rule coverage](https://www.npmjs.com/package/axe-core).

## Automated results

| Page | Color contrast violations | Label-in-name mismatches | Contrast checks needing review | HTTP errors |
| :--- | ---: | ---: | ---: | ---: |
| Dashboard | 1 | 2 | 1 | 0 |
| Reports | 2 | 3 | 17 | 0 |
| Rates | 2 | 5 | 7 | 0 |
| Room Types | 1 | 2 | 8 | 0 |
| Promotions | 1 | 2 | 1 | 0 |
| B2C Booking | 0 | 2 | 28 | 0 |

The `label-content-name-mismatch` rule reports visible text that is not included in an interactive element's accessible name. Axe identified affected controls in the shared admin navigation/actions and on B2C Booking (language and location controls). These are potential WCAG 2.5.3 Label in Name failures and need element-by-element review.

## Findings

### Contrast

- A shared white-on-green badge is reported at **3.76:1**, below the **4.5:1** threshold for normal text. It appears on Dashboard, Reports, Rates, Room Types, and Promotions.
- Reports has another 3.76:1 text/control finding in the date-range filter.
- Rates has muted 11 px text at **4.42:1**, just below 4.5:1.
- Axe also returned contrast candidates requiring manual review on all pages; the audit did not manually calculate all those combinations.

### Page titles

All five authenticated admin routes retain the generic browser title `LuxeStay — Đặt phòng khách sạn, resort & homestay`, also used by B2C Booking. The title does not identify the current admin page. This is a manual finding under WCAG 2.4.2 (Page Titled).

### Keyboard and names

- On each page, the first eight Tab stops showed a visible outline. The sequence began with “Đến nội dung chính,” then moved through the navigation and, on B2C Booking, its header actions.
- This spot check does not cover every focusable element, keyboard operation, dialog focus management, or form error recovery.
- No visible input lacked a programmatic label in this scan; no rendered image lacked an `alt` attribute; no visible button or link had an empty accessible name. The label-in-name mismatches above still require correction or a documented exception.
- Each page had `lang="vi"` and one visible `h1`.

## Status by requested check

| Check | Status | Notes |
| :--- | :--- | :--- |
| Text contrast | **Fail / incomplete** | Automated violations on five pages; more candidates require manual review. |
| Keyboard operation | **Partial** | First eight Tab stops checked on each page; dialogs and full-page operation not checked. |
| Focus visibility | **Partial pass** | Visible outline on the first eight Tab stops on all six pages. |
| ARIA and accessible names | **Fail / partial** | Label-in-name mismatches on all six pages; no empty names or unlabeled inputs found in the rendered views. |
| Error messages and validation | **Not checked** | No form errors were triggered. |
| Confirmation dialogs | **Not checked** | No dialog was opened. |
| Page title and language | **Fail / pass** | `lang="vi"` and one `h1` on each page; admin pages use the generic B2C title. |

## Conclusion

This is a limited audit of six Staging pages at one desktop viewport. It found accessibility issues and leaves several manual checks incomplete. **It does not establish WCAG 2.1 AA conformance** for these pages or the whole application. The findings are recorded for follow-up; no application code was changed during this audit.
