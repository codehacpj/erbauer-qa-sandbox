import test from "node:test";
import assert from "node:assert/strict";
import { validateContact } from "../src/validation.js";

test("rejects missing name and message", () => {
  const res = validateContact({});
  assert.equal(res.valid, false);
  assert.ok(res.errors.includes("Name is required"));
  assert.ok(res.errors.includes("Message is required"));
  assert.ok(res.errors.includes("Email is required"));
});

const base = { name: "Jane Doe", message: "Hello there!" };

test("rejects empty email", () => {
  const res = validateContact({ ...base, email: "" });
  assert.equal(res.valid, false);
  assert.deepEqual(res.errors, ["Email is required"]);
});

test("rejects whitespace-only email", () => {
  const res = validateContact({ ...base, email: "   " });
  assert.equal(res.valid, false);
  assert.deepEqual(res.errors, ["Email is required"]);
});

test("rejects missing, null and non-string email", () => {
  for (const email of [undefined, null, 42]) {
    const res = validateContact({ ...base, email });
    assert.equal(res.valid, false);
    assert.deepEqual(res.errors, ["Email is required"]);
  }
});

test("rejects malformed emails", () => {
  for (const email of ["not-an-email", "a@b", "a b@c.com"]) {
    const res = validateContact({ ...base, email });
    assert.equal(res.valid, false);
    assert.deepEqual(res.errors, ["Email is invalid"]);
  }
});

test("accepts email with surrounding whitespace", () => {
  const res = validateContact({ ...base, email: "  jane@example.com  " });
  assert.equal(res.valid, true);
});

test("accepts valid contact submission", () => {
  const res = validateContact({
    name: "Jane Doe",
    email: "jane@example.com",
    message: "Hello there!"
  });
  assert.equal(res.valid, true);
  assert.deepEqual(res.errors, []);
});
