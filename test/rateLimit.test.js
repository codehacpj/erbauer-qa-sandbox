import test from "node:test";
import assert from "node:assert/strict";
import { createRateLimiter } from "../src/rateLimit.js";

function clock(start = 1000) {
  let t = start;
  return { now: () => t, advance: (ms) => { t += ms; } };
}

test("defaults to 3 requests per 10 seconds", () => {
  const c = clock();
  const limiter = createRateLimiter({ now: c.now });
  for (let i = 0; i < 3; i++) assert.equal(limiter.check("a").allowed, true);
  assert.equal(limiter.check("a").allowed, false);
  c.advance(9999);
  assert.equal(limiter.check("a").allowed, false);
  c.advance(1);
  assert.equal(limiter.check("a").allowed, true);
});

test("allows up to the limit and blocks the next call", () => {
  const limiter = createRateLimiter({ limit: 2, now: clock().now });
  assert.equal(limiter.check("a").allowed, true);
  assert.equal(limiter.check("a").allowed, true);
  assert.equal(limiter.check("a").allowed, false);
  assert.equal(limiter.check("a").allowed, false);
});

test("remaining counts down to 0 and never goes negative", () => {
  const limiter = createRateLimiter({ now: clock().now });
  assert.equal(limiter.check("a").remaining, 2);
  assert.equal(limiter.check("a").remaining, 1);
  assert.equal(limiter.check("a").remaining, 0);
  assert.equal(limiter.check("a").remaining, 0);
  assert.equal(limiter.check("a").remaining, 0);
});

test("resets after the window", () => {
  const c = clock();
  const limiter = createRateLimiter({ limit: 1, windowMs: 5000, now: c.now });
  assert.equal(limiter.check("a").allowed, true);
  assert.equal(limiter.check("a").allowed, false);
  c.advance(5000);
  const res = limiter.check("a");
  assert.equal(res.allowed, true);
  assert.equal(res.remaining, 0);
});

test("keys are independent", () => {
  const limiter = createRateLimiter({ limit: 1, now: clock().now });
  assert.equal(limiter.check("a").allowed, true);
  assert.equal(limiter.check("a").allowed, false);
  assert.equal(limiter.check("b").allowed, true);
});

test("retryAfterSec is the time left in the window, at least 1", () => {
  const c = clock();
  const limiter = createRateLimiter({ limit: 1, windowMs: 10000, now: c.now });
  assert.equal(limiter.check("a").retryAfterSec, 0);
  assert.equal(limiter.check("a").retryAfterSec, 10);
  c.advance(2500);
  assert.equal(limiter.check("a").retryAfterSec, 8);
  c.advance(7400);
  assert.equal(limiter.check("a").retryAfterSec, 1);
});
