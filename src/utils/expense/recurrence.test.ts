import assert from "node:assert/strict";
import { test } from "node:test";
import { getNextDate, getNextMonthStart } from "./recurrence";

test("monthly keeps the day, and the 31st returns after a short month", () => {
  assert.equal(getNextDate("2027-01-31", "monthly", "2027-01-31"), "2027-02-28");
  assert.equal(getNextDate("2027-01-31", "monthly", "2027-02-28"), "2027-03-31");
  assert.equal(getNextDate("2026-12-05", "monthly", "2026-12-05"), "2027-01-05");
});

test("yearly handles leap days", () => {
  assert.equal(getNextDate("2028-02-29", "yearly", "2028-02-29"), "2029-02-28");
  assert.equal(getNextDate("2028-02-29", "yearly", "2031-03-01"), "2032-02-29");
});

test("weekly crosses months, and skips what's already past", () => {
  assert.equal(getNextDate("2026-12-28", "weekly", "2026-12-28"), "2027-01-04");
  assert.equal(getNextDate("2026-12-01", "weekly", "2026-12-26"), "2026-12-29");
});

test("the start of the next month", () => {
  assert.equal(getNextMonthStart("2026-12-28"), "2027-01-01");
});
