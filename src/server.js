import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
const html = await readFile(new URL("./index.html", import.meta.url), "utf8");
createServer((req, res) => { res.writeHead(200, { "content-type": "text/html" }); res.end(html); })
  .listen(process.env.PORT || 4173, () => console.log("Kolo Wallet dev server on http://localhost:4173"));
