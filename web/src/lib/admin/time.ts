export const ADMIN_NOW = Date.now();

export function daysAgoISO(days: number): string {
  return new Date(ADMIN_NOW - days * 86_400_000).toISOString();
}

export function addDaysISO(days: number): string {
  return new Date(ADMIN_NOW + days * 86_400_000).toISOString();
}

export function startOfTodayISO(): string {
  const date = new Date(ADMIN_NOW);
  date.setHours(0, 0, 0, 0);
  return date.toISOString();
}