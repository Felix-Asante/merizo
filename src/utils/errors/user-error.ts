/** An error whose message is safe and useful to show to the user. */
export class UserError extends Error {
  // Error reports check this: `instanceof` fails there, Next bundles them apart
  name = "UserError";
}

export function getUserErrorMessage(error: unknown) {
  return error instanceof UserError
    ? error.message
    : "Something went wrong. Please try again.";
}
