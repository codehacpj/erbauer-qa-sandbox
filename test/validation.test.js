import test from "node:test";
import assert from "node:assert/strict";
import { validateContact } from "../src/validation.js";

test("rejects missing name and message", () => {
  const res = validateContact({});
  assert.equal(res.valid, false);
  assert.ok(res.errors.includes("Name is required"));
  assert.ok(res.errors.includes("Message is required"));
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
