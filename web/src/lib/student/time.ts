export const STUDENT_NOW = Date.now();

export function hoursAgoISO(hours: number): string {
  return new Date(STUDENT_NOW - hours * 3_600_000).toISOString();
}

export function daysAgoISO(days: number): string {
  return new Date(STUDENT_NOW - days * 86_400_000).toISOString();
}

export function daysFromISO(days: number): string {
  return new Date(STUDENT_NOW + days * 86_400_000).toISOString();
}