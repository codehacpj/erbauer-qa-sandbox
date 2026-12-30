import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "../src/server.js";

async function start(options) {
  const server = createServer(options);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  return {
    base: `http://127.0.0.1:${port}`,
    close: () => new Promise((resolve) => {
      server.closeAllConnections?.();
      server.close(resolve);
    }),
  };
}

function post(base, body) {
  return fetch(`${base}/api/contact`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

const valid = { name: "Ann", email: "ann@example.com", message: "Hello" };

test("limits POST /api/contact and reports remaining on 200, 400 and 429", async () => {
  const s = await start({ rateLimit: { limit: 2, windowMs: 60000 } });
  try {
    const ok = await post(s.base, valid);
    assert.equal(ok.status, 200);
    assert.equal(ok.headers.get("x-ratelimit-remaining"), "1");

    const bad = await post(s.base, {});
    assert.equal(bad.status, 400);
    assert.equal(bad.headers.get("x-ratelimit-remaining"), "0");

    const limited = await post(s.base, valid);
    assert.equal(limited.status, 429);
    assert.equal(limited.headers.get("x-ratelimit-remaining"), "0");
    const retry = Number(limited.headers.get("retry-after"));
    assert.ok(retry >= 1 && retry <= 60);
    assert.deepEqual(await limited.json(), {
      valid: false,
      errors: ["Too many requests. Please try again later."],
    });
  } finally {
    await s.close();
  }
});

test("invalid JSON returns 400 with the header and counts toward the limit", async () => {
  const s = await start({ rateLimit: { limit: 2, windowMs: 60000 } });
  try {
    const bad = await post(s.base, "{not json");
    assert.equal(bad.status, 400);
    assert.equal(bad.headers.get("x-ratelimit-remaining"), "1");
    await post(s.base, valid);
    const limited = await post(s.base, valid);
    assert.equal(limited.status, 429);
  } finally {
    await s.close();
  }
});

test("defaults allow 3 requests then limit the 4th", async () => {
  const s = await start();
  try {
    const remaining = [];
    for (let i = 0; i < 3; i++) {
      const res = await post(s.base, valid);
      assert.equal(res.status, 200);
      remaining.push(res.headers.get("x-ratelimit-remaining"));
    }
    assert.deepEqual(remaining, ["2", "1", "0"]);
    const limited = await post(s.base, valid);
    assert.equal(limited.status, 429);
  } finally {
    await s.close();
  }
});

test("GET / is never limited and has no rate limit header", async () => {
  const s = await start({ rateLimit: { limit: 1, windowMs: 60000 } });
  try {
    for (let i = 0; i < 5; i++) {
      const res = await fetch(`${s.base}/`);
      assert.equal(res.status, 200);
      assert.equal(res.headers.get("x-ratelimit-remaining"), null);
      await res.text();
    }
  } finally {
    await s.close();
  }
});

test("each server has its own limiter", async () => {
  const a = await start({ rateLimit: { limit: 1, windowMs: 60000 } });
  const b = await start({ rateLimit: { limit: 1, windowMs: 60000 } });
  try {
    assert.equal((await post(a.base, valid)).status, 200);
    assert.equal((await post(a.base, valid)).status, 429);
    assert.equal((await post(b.base, valid)).status, 200);
  } finally {
    await a.close();
    await b.close();
  }
});
