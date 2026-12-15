// Local preview server that behaves like GitHub Pages:
//   /about           -> about.html
//   /campaigns       -> 301 /campaigns/  -> campaigns/index.html
//   unknown paths    -> 404.html (status 404)
// Usage: node _build/serve.js . 8080
const http = require("http"), fs = require("fs"), path = require("path");
const root = path.resolve(process.argv[2] || "."), port = +process.argv[3] || 8080;
const T = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".ttf": "font/ttf", ".mp4": "video/mp4", ".txt": "text/plain", ".xml": "application/xml" };
const isFile = (f) => { try { return fs.statSync(f).isFile(); } catch (e) { return false; } };
const isDir = (f) => { try { return fs.statSync(f).isDirectory(); } catch (e) { return false; } };

http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split("?")[0]);
  let f = path.join(root, p);
  if (!f.startsWith(root)) { r.writeHead(400); return r.end(); }
  if (isDir(f)) {
    if (!p.endsWith("/")) { r.writeHead(301, { Location: p + "/" }); return r.end(); }
    f = path.join(f, "index.html");
  } else if (!isFile(f) && isFile(f + ".html")) {
    f = f + ".html";
  }
  if (!isFile(f)) {
    r.writeHead(404, { "Content-Type": T[".html"] });
    return fs.createReadStream(path.join(root, "404.html")).pipe(r);
  }
  r.writeHead(200, { "Content-Type": T[path.extname(f)] || "application/octet-stream" });
  fs.createReadStream(f).pipe(r);
}).listen(port, () => console.log("Preview: http://localhost:" + port));
