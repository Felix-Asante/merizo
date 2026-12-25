/** An error whose message is safe and useful to show to the user. */
export class UserError extends Error {}

export function getUserErrorMessage(error: unknown) {
  return error instanceof UserError
    ? error.message
    : "Something went wrong. Please try again.";
}
