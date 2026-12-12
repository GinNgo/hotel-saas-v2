/**
 * Backward-compatible route and test barrel that re-exports `BookingStatusPageComponent`
 * under its legacy `BookingLookupPageComponent` / `BookingLookupPage` identifiers.
 */
export {
  BookingStatusPageComponent as BookingLookupPageComponent,
  BookingStatusPageComponent as BookingLookupPage,
  type StatusErrorState as LookupErrorState,
} from './booking-status.page';
