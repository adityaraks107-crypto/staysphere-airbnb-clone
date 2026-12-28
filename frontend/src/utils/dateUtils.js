import { addDays, differenceInCalendarDays, format } from 'date-fns';

/**
 * Convert a Date instance into a local YYYY-MM-DD string without UTC shift.
 */
export function toDateOnlyString(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    return '';
  }
  return format(date, 'yyyy-MM-dd');
}

/**
 * Parse a YYYY-MM-DD string into a local midnight Date.
 */
export function parseLocalDate(dateOnlyStr) {
  if (!dateOnlyStr || typeof dateOnlyStr !== 'string') return null;
  const [year, month, day] = dateOnlyStr.split('-').map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
}

/**
 * Compute night count between two Date objects or YYYY-MM-DD strings.
 */
export function countNights(checkIn, checkOut) {
  const start = typeof checkIn === 'string' ? parseLocalDate(checkIn) : checkIn;
  const end = typeof checkOut === 'string' ? parseLocalDate(checkOut) : checkOut;
  if (!start || !end) return 0;
  return Math.max(0, differenceInCalendarDays(end, start));
}

/**
 * Convert booked [checkIn, checkOut) intervals into DayPicker disabled ranges
 * covering occupied nights [checkIn, checkOut - 1 day] so same-day check-in remains open.
 */
export function toDisabledNightMatchers(bookedRanges = []) {
  return bookedRanges
    .map((range) => {
      const from = parseLocalDate(range.checkIn);
      const checkOutDate = parseLocalDate(range.checkOut);
      if (!from || !checkOutDate) return null;
      const to = addDays(checkOutDate, -1);
      if (to < from) return null;
      return { from, to };
    })
    .filter(Boolean);
}

/**
 * Check whether [checkInStr, checkOutStr) overlaps any existing [checkIn, checkOut) booking.
 */
export function findOverlappingRange(checkInStr, checkOutStr, bookedRanges = []) {
  if (!checkInStr || !checkOutStr) return null;
  return (
    bookedRanges.find(
      (existing) => checkInStr < existing.checkOut && checkOutStr > existing.checkIn
    ) || null
  );
}
