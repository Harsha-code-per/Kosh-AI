import { COMPLIANCE_RULES } from "./rules.ts";

const dayMs = 86_400_000;

export function dateString(year: number, month: number, day: number) {
  // UTC with explicit year avoids Date.UTC interpreting years 0–99 as 1900–1999.
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return date.toISOString().slice(0, 10);
}

export function dateMs(date: string): number {
  const value = Date.parse(`${date}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(value) || new Date(value).toISOString().slice(0, 10) !== date) {
    throw new RangeError("Expected a calendar date in YYYY-MM-DD format");
  }
  return value;
}

export const addDays = (date: string, days: number) => new Date(dateMs(date) + days * dayMs).toISOString().slice(0, 10);
export const dayDifference = (later: string, earlier: string) => (dateMs(later) - dateMs(earlier)) / dayMs;

export function addMonths(date: string, months: number) {
  dateMs(date);
  const [year, month, day] = date.split("-").map(Number);
  const lastDay = Number(dateString(year, month + months + 1, 0).slice(-2));
  return dateString(year, month + months, Math.min(day, lastDay));
}

export function financialYearEnd(date: string) {
  dateMs(date);
  const { month, day } = COMPLIANCE_RULES.financialYear;
  const year = Number(date.slice(0, 4));
  const cutoff = dateString(year, month, day);
  return date <= cutoff ? cutoff : dateString(year + 1, month, day);
}
