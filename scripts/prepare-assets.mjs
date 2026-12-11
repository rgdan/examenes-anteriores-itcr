import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { getArchiveAdditions } from "./archive-additions.mjs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const archiveDir = process.env.EXAMS_DIR ? path.resolve(process.env.EXAMS_DIR) : path.join(root, "exams");
const result = spawnSync(
  process.execPath,
  [path.join(root, "scripts/generate-index.js")],
  { cwd: root, stdio: "inherit" },
);
if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status || 1);

const payload = JSON.parse(
  readFileSync(path.join(root, ".generated/index.json"), "utf8"),
);
const additions = getArchiveAdditions(archiveDir);
const { items } = payload;
for (const item of items) {
  const addedAt = additions[item.path.slice("exams/".length)];
  if (addedAt) item.addedAt = addedAt;
}
writeFileSync(path.join(root, ".generated/index.json"), `${JSON.stringify(payload, null, 2)}\n`);
const publicDir = path.join(root, "public");
const targetDir = path.join(publicDir, "exams");
rmSync(targetDir, { recursive: true, force: true });
for (const item of items) {
  const segments = item.path.split("/");
  if (
    segments.shift() !== "exams" ||
    segments.some(
      (segment) => !segment || segment === "." || segment === "..",
    ) ||
    !item.path.toLowerCase().endsWith(".pdf")
  ) {
    throw new Error(`Invalid indexed PDF path: ${item.path}`);
  }
  const target = path.join(targetDir, ...segments);
  mkdirSync(path.dirname(target), { recursive: true });
  copyFileSync(path.join(archiveDir, ...segments), target);
}
mkdirSync(publicDir, { recursive: true });
copyFileSync(
  path.join(root, "assets/favicon.svg"),
  path.join(publicDir, "favicon.svg"),
);
mkdirSync(path.join(publicDir, "fonts"), { recursive: true });
copyFileSync(
  path.join(root, "assets/fonts/OFL.txt"),
  path.join(publicDir, "fonts/OFL.txt"),
);
