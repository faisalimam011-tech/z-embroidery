import test from 'node:test';
import assert from 'node:assert/strict';
import { getMonthRange, getShiftedMonthRange, identifyMonthFromRange, formatRangeLabel, resolveSubmittedDate } from '../src/utils/dateHelper.js';

test('getMonthRange accurately returns 1st to 30th/31st of the month', () => {
  // September 2026 (30 days)
  const sep = getMonthRange(new Date(2026, 8, 15));
  assert.equal(sep.startDate, '2026-09-01');
  assert.equal(sep.endDate, '2026-09-30');
  assert.equal(sep.monthName, 'September');
  assert.equal(sep.totalDays, 30);

  // August 2026 (31 days)
  const aug = getMonthRange(new Date(2026, 7, 10));
  assert.equal(aug.startDate, '2026-08-01');
  assert.equal(aug.endDate, '2026-08-31');
  assert.equal(aug.monthName, 'August');
  assert.equal(aug.totalDays, 31);

  // February 2024 (Leap year, 29 days)
  const febLeap = getMonthRange(new Date(2024, 1, 5));
  assert.equal(febLeap.startDate, '2024-02-01');
  assert.equal(febLeap.endDate, '2024-02-29');

  // February 2025 (Non-leap year, 28 days)
  const febNonLeap = getMonthRange(new Date(2025, 1, 5));
  assert.equal(febNonLeap.startDate, '2025-02-01');
  assert.equal(febNonLeap.endDate, '2025-02-28');
});

test('getShiftedMonthRange correctly shifts backward and forward', () => {
  // From September 2026 -> shift -1 should be August 2026
  const prevMonth = getShiftedMonthRange('2026-09-01', -1);
  assert.equal(prevMonth.startDate, '2026-08-01');
  assert.equal(prevMonth.endDate, '2026-08-31');
  assert.equal(prevMonth.monthName, 'August');

  // From September 2026 -> shift +1 should be October 2026
  const nextMonth = getShiftedMonthRange('2026-09-01', 1);
  assert.equal(nextMonth.startDate, '2026-10-01');
  assert.equal(nextMonth.endDate, '2026-10-31');
  assert.equal(nextMonth.monthName, 'October');
});

test('identifyMonthFromRange identifies complete month or returns null for partial ranges', () => {
  const fullSep = identifyMonthFromRange('2026-09-01', '2026-09-30');
  assert.ok(fullSep);
  assert.equal(fullSep.monthName, 'September');

  const partial = identifyMonthFromRange('2026-09-01', '2026-09-15');
  assert.equal(partial, null);
});

test('formatRangeLabel formats cleanly', () => {
  assert.equal(formatRangeLabel('', ''), 'All Records');
  assert.equal(formatRangeLabel('2026-09-01', '2026-09-30'), '01 Sep 2026 – 30 Sep 2026');
});

test('resolveSubmittedDate stamps the first submission and preserves its original date', () => {
  const now = new Date(2026, 9, 31, 23, 30);

  assert.equal(resolveSubmittedDate({ status: 'Submitted', previousStatus: 'Complete', now }), '2026-10-31');
  assert.equal(resolveSubmittedDate({
    status: 'Submitted',
    previousStatus: 'Submitted',
    previousSubmittedDate: '2026-10-20',
    now
  }), '2026-10-20');
  assert.equal(resolveSubmittedDate({
    status: 'In Progress',
    previousStatus: 'Submitted',
    previousSubmittedDate: '2026-10-20',
    now
  }), null);
});
