
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { randomUUID } = require("node:crypto");

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, "data");
const DATA_FILE = path.join(DATA_DIR, "monitors.json");

fs.mkdirSync(DATA_DIR, { recursive: true });

if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, "[]");
}

let monitors = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
const histories = new Map();
let checking = false;

function save() {
  fs.writeFileSync(DATA_FILE, JSON.stringify(monitors, null, 2));
}

function safeMonitor(m) {
  return {
    id: m.id,
    name: m.name,
    url: m.url,
    status: m.status,
    responseTime: m.responseTime,
    lastChecked: m.lastChecked,
    uptimeChecks: m.uptimeChecks,
    totalChecks: m.totalChecks,
    history: histories.get(m.id) || []
  };
}

function send(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Cache-Control": "no-store"
  });
  res.end(JSON.stringify(data));
}

async function readBody(req) {
  let body = "";
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 10000) {
      throw new Error("Request body too large");
    }
  }
  return JSON.parse(body || "{}");
}

function validateUrl(value) {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol)
      && !url.username
      && !url.password;
  } catch {
    return false;
  }
}

async function checkMonitor(m) {
  const started = Date.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  let status = "down";
  let responseTime = null;
  let error = null;

  try {
    const response = await fetch(m.url, {
      method: "GET",
      signal: controller.signal,
      redirect: "error",
      headers: {
        "User-Agent": "APIWatch/1.0"
      }
    });

    responseTime = Date.now() - started;
    status = response.ok ? "up" : "down";

    if (!response.ok) {
      error = `HTTP ${response.status}`;
    }

    // Do not download potentially large response bodies.
    await response.body?.cancel();
  } catch (err) {
    error = err.name === "AbortError"
      ? "Request timed out"
      : err.message;
  } finally {
    clearTimeout(timeout);
  }

  m.status = status;
  m.responseTime = responseTime;
  m.lastChecked = new Date().toISOString();
  m.totalChecks += 1;

  if (status === "up") {
    m.uptimeChecks += 1;
  }

  const history = histories.get(m.id) || [];

  history.unshift({
    time: m.lastChecked,
    status,
    responseTime,
    error
  });

  histories.set(m.id, history.slice(0, 50));
  save();

  return safeMonitor(m);
}

async function checkAll() {
  if (checking) return;
  checking = true;

  try {
    for (const monitor of monitors) {
      await checkMonitor(monitor);
    }
  } finally {
    checking = false;
  }
}

function serveStatic(req, res) {
  const pathname = new URL(req.url, "http://localhost").pathname;
  const requested = pathname === "/" ? "/index.html" : pathname;
  const file = path.resolve(ROOT, "public", "." + requested);
  const publicDir = path.resolve(ROOT, "public") + path.sep;

  if (!file.startsWith(publicDir)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }

  const types = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json"
  };

  fs.readFile(file, (err, content) => {
    if (err) {
      res.writeHead(404);
      return res.end("Not found");
    }

    res.writeHead(200, {
      "Content-Type": types[path.extname(file)] || "application/octet-stream"
    });
    res.end(content);
  });
}

const server = http.createServer(async (req, res) => {
  const pathname = new URL(req.url, "http://localhost").pathname;

  if (pathname.startsWith("/api/")) {
    try {
      if (req.method === "GET" && pathname === "/api/monitors") {
        return send(res, 200, monitors.map(safeMonitor));
      }

      if (req.method === "POST" && pathname === "/api/monitors") {
        const body = await readBody(req);
        const name = String(body.name || "").trim();
        const url = String(body.url || "").trim();

        if (!name || name.length > 80) {
          return send(res, 400, { error: "Enter a name (1–80 characters)." });
        }

        if (!validateUrl(url)) {
          return send(res, 400, { error: "Enter a valid HTTP or HTTPS URL." });
        }

        if (monitors.some(m => m.url === url)) {
          return send(res, 409, { error: "This URL is already monitored." });
        }

        const monitor = {
          id: randomUUID(),
          name,
          url,
          status: "pending",
          responseTime: null,
          lastChecked: null,
          uptimeChecks: 0,
          totalChecks: 0
        };

        monitors.push(monitor);
        save();

        const result = await checkMonitor(monitor);
        return send(res, 201, result);
      }

      const checkMatch = pathname.match(/^\/api\/monitors\/([^/]+)\/check$/);
      if (req.method === "POST" && checkMatch) {
        const monitor = monitors.find(m => m.id === checkMatch[1]);
        if (!monitor) return send(res, 404, { error: "Monitor not found." });
        return send(res, 200, await checkMonitor(monitor));
      }

      const deleteMatch = pathname.match(/^\/api\/monitors\/([^/]+)$/);
      if (req.method === "DELETE" && deleteMatch) {
        const index = monitors.findIndex(m => m.id === deleteMatch[1]);
        if (index === -1) return send(res, 404, { error: "Monitor not found." });

        const [removed] = monitors.splice(index, 1);
        histories.delete(removed.id);
        save();
        return send(res, 200, { success: true });
      }

      return send(res, 404, { error: "API route not found." });
    } catch (err) {
      console.error(err);
      return send(res, 500, { error: "Internal server error." });
    }
  }

  serveStatic(req, res);
});

server.listen(PORT, () => {
  console.log(`APIWatch running at http://localhost:${PORT}`);
});

// Check all saved APIs once per minute.
setInterval(() => {
  checkAll().catch(console.error);
}, 60_000);
