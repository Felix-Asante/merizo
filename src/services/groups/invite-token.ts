import { createHash, randomBytes } from "node:crypto";

/** Only the hash is stored, so reading the database doesn't give access. */
export const hashInviteToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

export function createInviteToken() {
  const token = randomBytes(32).toString("base64url");
  return { token, tokenHash: hashInviteToken(token) };
}
