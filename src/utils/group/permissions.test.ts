import assert from "node:assert/strict";
import { test } from "node:test";
import { canRemoveMember, isGroupAdmin } from "./permissions";

const owner = { id: "o", role: "owner" };
const admin = { id: "a", role: "admin" };
const admin2 = { id: "b", role: "admin" };
const member = { id: "m", role: "member" };

test("who can remove whom", () => {
  assert.ok(canRemoveMember(owner, admin));
  assert.ok(canRemoveMember(owner, member));
  assert.ok(canRemoveMember(admin, member));
  assert.ok(!canRemoveMember(admin, admin2));
  assert.ok(!canRemoveMember(admin, owner));
  assert.ok(!canRemoveMember(member, member));
  assert.ok(!canRemoveMember(member, { id: "x", role: "member" }));
  assert.ok(!canRemoveMember(owner, owner));
});

test("only owners and admins are admins", () => {
  assert.ok(isGroupAdmin("owner") && isGroupAdmin("admin"));
  assert.ok(!isGroupAdmin("member") && !isGroupAdmin("administrator"));
});
