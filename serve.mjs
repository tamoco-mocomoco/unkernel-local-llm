// 手元で試すための静的サーバー (Node の標準ライブラリだけ)。GitHub Pages と同じく Range に答える。
//   node serve.mjs [port]        → http://localhost:8790/
// COOP/COEP は付けない (GitHub Pages は付けられないので、同じ条件で試す)。
import http from "node:http";
import { createReadStream, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL(".", import.meta.url));
const PORT = Number(process.argv[2] || 8790);
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".sh": "text/plain; charset=utf-8", ".md": "text/markdown; charset=utf-8", ".json": "application/json",
  ".wasm": "application/wasm", ".gz": "application/gzip", ".deb": "application/octet-stream", ".erofs": "application/octet-stream" };

http.createServer((req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^(\.\.[/\\])+/, "");
  let file = join(ROOT, path);
  if (path.endsWith("/")) file = join(file, "index.html");
  if (/[/\\]\.(dl|git)([/\\]|$)/.test(file)) { res.writeHead(404); return res.end(); }
  let st;
  try { st = statSync(file); } catch { res.writeHead(404); return res.end("not found"); }
  if (!st.isFile()) { res.writeHead(404); return res.end(); }
  const headers = { "Content-Type": TYPES[extname(file)] || "application/octet-stream", "Accept-Ranges": "bytes", "Cache-Control": "no-cache" };
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || "");
  let start = 0, end = st.size - 1, code = 200;
  if (m) {
    start = m[1] ? Number(m[1]) : st.size - Number(m[2]);
    end = m[1] && m[2] ? Math.min(Number(m[2]), st.size - 1) : st.size - 1;
    if (start > end || start >= st.size) { res.writeHead(416, { "Content-Range": `bytes */${st.size}` }); return res.end(); }
    code = 206; headers["Content-Range"] = `bytes ${start}-${end}/${st.size}`;
  }
  headers["Content-Length"] = end - start + 1;
  res.writeHead(code, headers);
  if (req.method === "HEAD") return res.end();
  createReadStream(file, { start, end }).pipe(res);
  console.log(code, req.method, path, m ? `${start}-${end}` : "");
}).listen(PORT, "127.0.0.1", () => console.log(`http://localhost:${PORT}/`));
