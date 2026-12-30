import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validateContact } from "./validation.js";
import { createRateLimiter } from "./rateLimit.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, "..", "public");

function positiveNumber(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export function createServer(options = {}) {
  const limiter = createRateLimiter({
    limit: positiveNumber(process.env.CONTACT_RATE_LIMIT, 3),
    windowMs: positiveNumber(process.env.CONTACT_RATE_WINDOW_MS, 10000),
    ...options.rateLimit,
  });

  return http.createServer((req, res) => {
    if (req.method === "GET" && (req.url === "/" || req.url === "/index.html")) {
      const html = fs.readFileSync(path.join(PUBLIC_DIR, "index.html"), "utf8");
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(html);
      return;
    }

    if (req.method === "POST" && req.url === "/api/contact") {
      const limit = limiter.check(req.socket.remoteAddress || "unknown");
      const jsonHeaders = {
        "Content-Type": "application/json",
        "X-RateLimit-Remaining": String(limit.remaining),
      };

      if (!limit.allowed) {
        req.resume();
        res.writeHead(429, { ...jsonHeaders, "Retry-After": String(limit.retryAfterSec) });
        res.end(
          JSON.stringify({ valid: false, errors: ["Too many requests. Please try again later."] })
        );
        return;
      }

      let body = "";
      req.on("data", (chunk) => {
        body += chunk;
      });
      req.on("end", () => {
        try {
          const parsed = JSON.parse(body || "{}");
          const result = validateContact(parsed);
          if (!result.valid) {
            res.writeHead(400, jsonHeaders);
            res.end(JSON.stringify(result));
            return;
          }
          res.writeHead(200, jsonHeaders);
          res.end(JSON.stringify({ ok: true, received: parsed }));
        } catch {
          res.writeHead(400, jsonHeaders);
          res.end(JSON.stringify({ valid: false, errors: ["Invalid JSON"] }));
        }
      });
      return;
    }

    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("Not found");
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 3000;
  createServer().listen(port, () => {
    console.log(`Server listening on http://localhost:${port}`);
  });
}
