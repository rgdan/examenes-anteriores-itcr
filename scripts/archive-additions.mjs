import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

export function getArchiveAdditions(archiveDir) {
  const directory = resolve(archiveDir);
  let root;
  try {
    root = execFileSync("git", ["-C", directory, "rev-parse", "--show-toplevel"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return {};
  }

  if (resolve(root) !== directory) return {};

  const shallow = execFileSync("git", ["-C", directory, "rev-parse", "--is-shallow-repository"], {
    encoding: "utf8",
  }).trim();
  if (shallow === "true") {
    throw new Error(`Archive history is shallow: ${directory}. Fetch full history to build addition dates.`);
  }

  const log = execFileSync(
    "git",
    ["-C", directory, "log", "--diff-filter=A", "--no-renames", "--format=%x00%ct%x00", "-z", "--name-only"],
    { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 },
  );

  const additions = {};
  let timestamp = null;
  for (const entry of log.split("\0")) {
    const value = entry.trim();
    if (!value) continue;
    if (/^\d+$/.test(value)) {
      timestamp = Number(value);
    } else if (timestamp !== null && value.toLowerCase().endsWith(".pdf")) {
      const date = new Date(timestamp * 1000).toISOString();
      if (!additions[value] || date < additions[value]) additions[value] = date;
    }
  }
  return additions;
}
