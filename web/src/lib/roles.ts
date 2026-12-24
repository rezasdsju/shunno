export function isAdminRole(role?: string | null): boolean {
  return role === "admin" || role === "administrator";
}

export function getApiRole(role?: string | null): "admin" | "student" {
  return isAdminRole(role) ? "admin" : "student";
}

export function getDashboardRoute(role?: string | null): string {
  return isAdminRole(role) ? "/admin" : "/dashboard/student";
}

export function getProfileRoute(role?: string | null): string {
  return isAdminRole(role) ? "/admin/profile" : "/dashboard/student/profile";
}
