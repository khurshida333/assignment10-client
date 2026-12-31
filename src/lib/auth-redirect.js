// client/src/lib/auth-redirect.js
export function getRoleDashboardPath(user) {
  const roles = Array.isArray(user?.roles) ? user.roles : [];

  if (roles.includes("admin")) {
    return "/admin";
  }
  if (roles.includes("store_manager")) {
    return "/manager";
  }
  // Update "/profile" if your app uses a dedicated customer dashboard route.
  return "/profile";
}

export function getPostAuthPath(response, fromPath) {
  if (
    typeof fromPath === "string" &&
    fromPath.startsWith("/") &&
    !fromPath.startsWith("//") &&
    fromPath !== "/login" &&
    fromPath !== "/register"
  ) {
    return fromPath;
  }

  return getRoleDashboardPath(response?.data?.user);
}
