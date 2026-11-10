/**
 * Date helper utilities for Monthly filtering and Navigation
 */

export const formatDateStr = (d) => {
  if (!d) return '';
  const dateObj = d instanceof Date ? d : new Date(d);
  if (isNaN(dateObj.getTime())) return '';
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Stamp the local calendar date when a work order first becomes Submitted.
 * Later edits to an already-submitted order preserve its original date.
 */
export const resolveSubmittedDate = ({
  status,
  previousStatus,
  previousSubmittedDate,
  now = new Date()
}) => {
  if (status !== 'Submitted') return null;
  if (previousStatus === 'Submitted' && previousSubmittedDate) return previousSubmittedDate;
  return formatDateStr(now);
};

/**
 * Returns the exact 1st-to-last day range for a given month & year
 * @param {Date|string} refDate - Reference date (defaults to current date)
 */
export const getMonthRange = (refDate = new Date()) => {
  const d = refDate instanceof Date ? refDate : new Date(refDate);
  const year = d.getFullYear();
  const month = d.getMonth(); // 0-indexed

  const start = new Date(year, month, 1);
  const end = new Date(year, month + 1, 0); // last day of month

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const shortMonthNames = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
  ];

  return {
    startDate: formatDateStr(start),
    endDate: formatDateStr(end),
    year,
    monthIndex: month,
    monthName: monthNames[month],
    shortMonthName: shortMonthNames[month],
    totalDays: end.getDate()
  };
};

/**
 * Shift month by offset (-1 for last month, +1 for next month)
 */
export const getShiftedMonthRange = (currentStartDate, offset = 0) => {
  let refDate = new Date();
  if (currentStartDate) {
    const parts = currentStartDate.split('-');
    if (parts.length === 3) {
      refDate = new Date(Number(parts[0]), Number(parts[1]) - 1, 1);
    }
  }
  const targetDate = new Date(refDate.getFullYear(), refDate.getMonth() + offset, 1);
  return getMonthRange(targetDate);
};

/**
 * Checks if the given range is a full calendar month (1st to 28th-31st of same month/year)
 */
export const identifyMonthFromRange = (startDate, endDate) => {
  if (!startDate || !endDate) return null;
  const startParts = startDate.split('-').map(Number);
  const endParts = endDate.split('-').map(Number);

  if (startParts.length !== 3 || endParts.length !== 3) return null;
  const [sYear, sMonth, sDay] = startParts;
  const [eYear, eMonth, eDay] = endParts;

  if (sYear !== eYear || sMonth !== eMonth || sDay !== 1) return null;

  // Check if eDay is the last day of sMonth
  const lastDay = new Date(sYear, sMonth, 0).getDate();
  if (eDay !== lastDay) return null;

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const shortMonthNames = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
  ];

  return {
    year: sYear,
    monthIndex: sMonth - 1,
    monthName: monthNames[sMonth - 1],
    shortMonthName: shortMonthNames[sMonth - 1],
    totalDays: lastDay
  };
};

/**
 * Creates a full-month date range from explicit month index (0-indexed) and year
 */
export const getMonthRangeFromParts = (monthIndex, year) => {
  return getMonthRange(new Date(year, monthIndex, 1));
};

/**
 * Pretty formats a date range for display
 * e.g. "01 Sep – 30 Sep 2026"
 */
export const formatRangeLabel = (startDate, endDate) => {
  if (!startDate && !endDate) return 'All Records';
  if (!startDate) return `Till ${endDate}`;
  if (!endDate) return `From ${startDate}`;

  const formatSingle = (str) => {
    const [y, m, d] = str.split('-');
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const mIdx = Number(m) - 1;
    return `${d} ${monthNames[mIdx] || m} ${y}`;
  };

  return `${formatSingle(startDate)} – ${formatSingle(endDate)}`;
};
