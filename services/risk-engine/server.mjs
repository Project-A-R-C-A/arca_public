import http from "node:http";
import { pathToFileURL } from "node:url";

import { scoreRequest, validateScoreRequest } from "./scorer.mjs";

const MAX_BODY_BYTES = 1024 * 1024;

function sendJson(res, status, payload) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    let oversized = false;

    req.on("data", (chunk) => {
      if (oversized) return;
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        oversized = true;
        reject(new Error("Payload too large"));
        return;
      }
      chunks.push(chunk);
    });

    req.on("end", () => {
      if (oversized) return;
      try {
        const raw = Buffer.concat(chunks).toString("utf-8");
        resolve(raw ? JSON.parse(raw) : null);
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });

    req.on("error", reject);
  });
}

export function createServer() {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");

    if (url.pathname === "/health") {
      if (req.method !== "GET") {
        sendJson(res, 405, { ok: false, error: "Method not allowed" });
        return;
      }
      sendJson(res, 200, { ok: true, service: "arca-risk-engine" });
      return;
    }

    if (url.pathname === "/score") {
      if (req.method !== "POST") {
        sendJson(res, 405, { ok: false, error: "Method not allowed" });
        return;
      }
      let body;
      try {
        body = await readJsonBody(req);
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : "Bad request" });
        return;
      }
      const err = validateScoreRequest(body);
      if (err) {
        sendJson(res, 400, { ok: false, error: err });
        return;
      }
      sendJson(res, 200, scoreRequest(body));
      return;
    }

    sendJson(res, 404, { ok: false, error: "Not found" });
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT ?? 8081);
  const server = createServer();
  server.listen(port, () => {
    console.log(`arca-risk-engine listening on :${port}`);
  });
}
