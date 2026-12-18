import { copyFile, mkdir, readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const mode = process.argv[2];

if (mode === "build") {
  const output = join(root, "out");
  await mkdir(output, { recursive: true });
  await copyFile(join(root, "index.html"), join(output, "index.html"));
  console.log("Static site generated in out/");
} else if (mode === "dev") {
  const html = await readFile(join(root, "index.html"));
  const port = Number(process.env.PORT || 3000);
  const server = createServer((request, response) => {
    const pathname = (request.url || "/").split("?")[0];
    if (request.method !== "GET" && request.method !== "HEAD") {
      response.writeHead(405, { Allow: "GET, HEAD" });
      response.end();
      return;
    }
    if (pathname !== "/" && pathname !== "/index.html") {
      response.writeHead(404);
      response.end("Not found");
      return;
    }
    response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    response.end(request.method === "HEAD" ? undefined : html);
  });
  server.listen(port, "0.0.0.0", () => {
    console.log(`Dino Rush is available at http://localhost:${port}`);
  });
} else {
  throw new Error("Usage: node scripts/site.mjs <dev|build>");
}
