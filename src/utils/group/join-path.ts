/** Carries an invite code through login and signup. */
export function getJoinPath(
  code: string,
  path: "/join" | "/login" | "/signup" = "/join",
) {
  return `${path}?code=${encodeURIComponent(code)}`;
}
