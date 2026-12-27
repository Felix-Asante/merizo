const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateGroupCode(length = 7): string {
  // Math.random could be predicted, and the code lets people ask to join
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (byte) => CHARS[byte % CHARS.length]).join("");
}
