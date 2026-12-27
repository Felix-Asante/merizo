import assert from "node:assert/strict";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, test } from "node:test";
import { sendEmails } from "./index";

const message = {
  to: "a@example.com",
  subject: "Hello",
  heading: "Hi <b>there</b>",
  body: "Body",
  action: { label: "Open", url: "https://app.test/join?code=A&x=1" },
  footer: "Footer",
};
const env = process.env as Record<string, string | undefined>;
const original = { fetch: globalThis.fetch, cwd: process.cwd(), env: env.NODE_ENV };

afterEach(() => {
  globalThis.fetch = original.fetch;
  process.chdir(original.cwd);
  if (original.env === undefined) delete env.NODE_ENV;
  else env.NODE_ENV = original.env;
});

test("development writes to temp/emails.log and never calls Resend", async () => {
  env.NODE_ENV = "development";
  globalThis.fetch = () => assert.fail("should not send");
  const dir = await mkdtemp(join(tmpdir(), "email-"));
  process.chdir(dir);
  await sendEmails([message]);
  await sendEmails([message]);
  const log = await readFile(join(dir, "temp/emails.log"), "utf8");
  assert.equal(log.split("To: a@example.com").length, 3);
  assert.match(log, /https:\/\/app\.test\/join\?code=A&x=1/);
});

test("production sends one Resend batch with escaped HTML", async () => {
  Object.assign(env, { NODE_ENV: "production", RESEND_API_KEY: "key", EMAIL_FROM: "M <m@app.test>" });
  const calls: [string, RequestInit][] = [];
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    calls.push([url, init]);
    return Response.json({ data: [] });
  }) as typeof fetch;
  await sendEmails([message, { ...message, to: "b@example.com" }]);
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], "https://api.resend.com/emails/batch");
  const headers = new Headers(calls[0][1].headers);
  assert.equal(headers.get("authorization"), "Bearer key");
  const sent = JSON.parse(String(calls[0][1].body));
  assert.deepEqual(sent.map((e: { to: string }) => e.to), ["a@example.com", "b@example.com"]);
  assert.equal(sent[0].from, "M <m@app.test>");
  assert.ok(!sent[0].html.includes("<b>"));
});

test("a Resend failure is reported", async () => {
  Object.assign(env, { NODE_ENV: "production", RESEND_API_KEY: "key" });
  globalThis.fetch = (async () => Response.json({ name: "validation_error", message: "bad key" }, { status: 401 })) as typeof fetch;
  await assert.rejects(sendEmails([message]), /Resend validation_error: bad key/);
});
