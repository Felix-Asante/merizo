import type { ErrorEvent } from "@sentry/nextjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { UserError } from "@/utils/errors/user-error";
import { cleanReport } from ".";

const report = (value: string, more = {}) =>
  cleanReport({ type: undefined, exception: { values: [{ value }] }, ...more }, {});
const text = (value: string) => report(value)?.exception?.values?.[0].value;

test("expected messages aren't reported", () => {
  const event: ErrorEvent = { type: undefined };
  const originalException = new UserError("Your password is incorrect");
  assert.equal(cleanReport(event, { originalException }), null);
});

test("personal data is taken out of messages", () => {
  assert.equal(
    text('Failed query: insert into "expense" values ($1)\nparams: Gift\nfor Bo,42'),
    'Failed query: insert into "expense" values ($1)',
  );
  assert.equal(
    text('invalid input syntax for type uuid: "Gift for Bo"'),
    "invalid input syntax for type uuid: [removed]",
  );
  assert.equal(
    text("Can't send to bo@example.com (http://localhost/join?code=ABC)"),
    "Can't send to [email] ([link]",
  );
  assert.equal(
    text("Cannot read properties of undefined (reading 'id')"),
    "Cannot read properties of undefined (reading 'id')",
  );
});

test("the page address is cut to its first part", () => {
  const url = "https://example.com/join/ABC?code=ABC";
  const event = report("x", {
    request: { url },
    user: { email: "bo@example.com" },
    exception: { values: [{ stacktrace: { frames: [{ filename: url, abs_path: url }] } }] },
  });
  assert.equal(event?.tags?.page, "/join");
  assert.doesNotMatch(JSON.stringify(event), /ABC|bo@/);
});
