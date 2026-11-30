import { createRequire } from "node:module";
import { copyFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const root = dirname(fileURLToPath(import.meta.url));
const packageDirectory = dirname(require.resolve("@mercuryworkshop/epoxy-transport"));
const source = join(packageDirectory, "index.js");
const destination = join(root, "static", "assets", "lib", "vendor-net.js");

await mkdir(dirname(destination), { recursive: true });
await copyFile(source, destination);

console.log("Built Neural browser transport bundle.");
