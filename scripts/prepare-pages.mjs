import { copyFile, mkdir, stat, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const outDir = resolve("dist/client");
await mkdir(outDir, { recursive: true });
const candidates = ["index.html", "_shell.html"];
let shell = null;
for (const candidate of candidates) {
 try {
   await stat(resolve(outDir, candidate));
   shell = resolve(outDir, candidate);
   break;
 } catch (error) {
   if (error?.code !== "ENOENT") throw error;
 }
}
if (!shell) throw new Error("Không tìm thấy index.html hoặc _shell.html trong dist/client.");
if (shell.endsWith("_shell.html")) {
 await copyFile(shell, resolve(outDir, "index.html"));
}
await copyFile(resolve(outDir, "index.html"), resolve(outDir, "404.html"));
await writeFile(resolve(outDir, ".nojekyll"), "");
