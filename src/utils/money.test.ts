import assert from "node:assert/strict";
import { test } from "node:test";
import { formatMoney } from "./money";

test("formats in the group's currency", () => {
  assert.equal(formatMoney(45, "MAD"), "MAD\u00a045.00");
  assert.equal(formatMoney(1234.5, "USD"), "$1,234.50");
  assert.equal(formatMoney(100, "JPY"), "¥100");
  assert.equal(formatMoney(33.33, "JPY"), "¥33.33");
  assert.equal(formatMoney(45), "45.00");
  assert.equal(formatMoney(45, "not-a-code"), "45.00");
});
