import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanAmountInput, formatMoney } from "./money";

test("formats in the group's currency", () => {
  assert.equal(formatMoney(45, "MAD"), "MAD\u00a045.00");
  assert.equal(formatMoney(1234.5, "USD"), "$1,234.50");
  assert.equal(formatMoney(100, "JPY"), "¥100");
  assert.equal(formatMoney(33.33, "JPY"), "¥33.33");
  assert.equal(formatMoney(45), "45.00");
  assert.equal(formatMoney(45, "not-a-code"), "45.00");
});

test("amount fields accept a comma and unfinished amounts", () => {
  assert.equal(cleanAmountInput("12,5"), "12.5");
  assert.equal(cleanAmountInput("12."), "12.");
  assert.equal(cleanAmountInput(""), "");
  for (const text of ["1,2,3", "1.234", "-5", "abc"]) {
    assert.equal(cleanAmountInput(text), null, text);
  }
  assert.equal(cleanAmountInput("12,5", 0), null);
});
