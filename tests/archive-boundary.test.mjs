import assert from "node:assert/strict";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";

for (const kind of ["file", "directory", "cycle", "root"]) {
  test(`asset preparation rejects an archive ${kind} symlink before publishing`, () => {
    const root = mkdtempSync(path.join(tmpdir(), "exam-boundary-"));
    try {
      mkdirSync(path.join(root, "scripts"));
      for (const script of ["generate-index.js", "prepare-assets.mjs"])
        copyFileSync(
          new URL(`../scripts/${script}`, import.meta.url),
          path.join(root, "scripts", script),
        );
      mkdirSync(path.join(root, "outside"));
      writeFileSync(path.join(root, "outside/private.txt"), "private marker");
      mkdirSync(path.join(root, "assets"));
      mkdirSync(path.join(root, ".generated"));
      writeFileSync(path.join(root, "assets/favicon-neo.svg"), "icon");
      writeFileSync(path.join(root, ".generated/index.json"), "previous index");
      if (kind === "root") {
        symlinkSync("outside", path.join(root, "exams"));
      } else {
        const course = path.join(root, "exams/mate/calculo");
        mkdirSync(course, { recursive: true });
        const target =
          kind === "file"
            ? "../../../outside/private.txt"
            : kind === "directory"
              ? "../../../outside"
              : ".";
        symlinkSync(
          target,
          path.join(course, kind === "file" ? "P1_IS_2025_E.pdf" : "linked"),
        );
      }
      const result = spawnSync(
        process.execPath,
        [path.join(root, "scripts/prepare-assets.mjs")],
        { encoding: "utf8" },
      );
      assert.notEqual(result.status, 0);
      assert.match(
        result.stderr,
        /Symbolic links are not allowed in the exam archive/,
      );
      assert.equal(
        readFileSync(path.join(root, ".generated/index.json"), "utf8"),
        "previous index",
      );
      assert.equal(existsSync(path.join(root, "public")), false);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
}
