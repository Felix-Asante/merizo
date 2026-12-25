import assert from "node:assert/strict";
import { test } from "node:test";
import { profileNameSchema, resetPasswordSchema } from "./auth-validation";

const nameOk = (name: string) => profileNameSchema.safeParse({ name }).success;
const passwordOk = (password: string) =>
  resetPasswordSchema.safeParse({ password, confirmPassword: password }).success;

test("names from any language are accepted", () => {
  for (const name of ["Al", "José Núñez", "محمد علي", "李小龙", "O’Brien", "Anne-Marie", "J. Doe", "प्रिया"]) {
    assert.ok(nameOk(name), name);
  }
  for (const name of ["", "A", "http://x.co", "<b>Bob</b>", "a".repeat(51)]) {
    assert.ok(!nameOk(name), name);
  }
});

test("any symbol works in a password", () => {
  for (const password of ["Passw0rd!", "Passw0rd#", "Pass-w0rd", "Pass w0rd_"]) {
    assert.ok(passwordOk(password), password);
  }
  for (const password of ["Pa0!", "password1!", "PASSWORD1!", "Password!", "Passw0rds"]) {
    assert.ok(!passwordOk(password), password);
  }
});
