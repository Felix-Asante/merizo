export const REGEX_PATTERNS = {
  Email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  Password: /^(?=.*\p{Ll})(?=.*\p{Lu})(?=.*\d)(?=.*[^\p{L}\d\s]).{8,128}$/u,
  CharacterWithoutSpaces: /^[^\s]+$/,
  CharacterWithSpaces: /^[^\s]+$/,
  // Letters from any language, with spaces, apostrophes, hyphens and dots
  Names: /^\p{L}[\p{L}\p{M}\s.'’-]{1,49}$/u,
};

type zodIss = {
  [x: string]: unknown;
  readonly input: unknown;
  readonly code: string;
  readonly expected?: string;
};

export const INPUT_REQUIRED_INVALID_ERROR_MESSAGE = {
  error: (iss: zodIss) =>
    iss.input ? "Invalid field value" : "This field is required",
};

export const INPUT_REQUIRED_INVALID_ERROR_MESSAGE_MIN_LENGTH = {
  error: (iss: zodIss) =>
    iss.input ? `Insufficient length` : `Insufficient length`,
};

export const INPUT_REQUIRED_INVALID_ERROR_MESSAGE_MAX_LENGTH = {
  error: (iss: zodIss) =>
    iss.input ? `Exceeded maximum length` : `Exceeded maximum length`,
};
