import { describe, expect, it } from 'vitest';
import { addDays, parseExportDate, startOfWeek, toDateKey } from './dates';

describe('parseExportDate', () => {
  it('reads Hevy dates', () => {
    expect(parseExportDate('4 Jan 2024, 18:34')).toEqual(new Date(2024, 0, 4, 18, 34));
    expect(parseExportDate('15 Sept 2025, 07:05')).toEqual(new Date(2025, 8, 15, 7, 5));
  });

  it('reads Strong / ISO-like dates', () => {
    expect(parseExportDate('2024-01-04 18:34:12')).toEqual(new Date(2024, 0, 4, 18, 34, 12));
    expect(parseExportDate('2024-01-04')).toEqual(new Date(2024, 0, 4));
  });

  it('returns null for garbage', () => {
    expect(parseExportDate('')).toBeNull();
    expect(parseExportDate('yesterday-ish')).toBeNull();
    expect(parseExportDate('4 Foo 2024, 18:34')).toBeNull();
  });
});

describe('week helpers', () => {
  it('starts weeks on Monday', () => {
    expect(toDateKey(startOfWeek(new Date(2024, 0, 4, 18)))).toBe('2024-01-01'); // Thursday
    expect(toDateKey(startOfWeek(new Date(2024, 0, 7)))).toBe('2024-01-01'); // Sunday
    expect(toDateKey(startOfWeek(new Date(2024, 0, 8)))).toBe('2024-01-08'); // Monday
  });

  it('adds days across month boundaries', () => {
    expect(toDateKey(addDays(new Date(2024, 0, 29), 7))).toBe('2024-02-05');
  });
});
