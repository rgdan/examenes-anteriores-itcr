import { readFile, mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import React from "react";
import { ImageResponse } from "next/og.js";
import { buildCatalog } from "../src/lib/domain.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const output = path.join(root, "public/og");
const h = React.createElement;

function textWidth(text, fontSize) {
  return [...text].reduce(
    (width, char) =>
      width +
      (/[MWmw@]/.test(char)
        ? 0.95
        : /[A-ZÁÉÍÓÚÑ]/.test(char)
          ? 0.75
          : /[ilI.,:;!| ]/.test(char)
            ? 0.32
            : 0.58) *
        fontSize,
    0,
  );
}

export function fitTitle(title, maxHeight = 310) {
  const text = title.trim().replace(/\s+/g, " ");
  for (const fontSize of [176, 160, 144, 128, 112, 96, 80, 64, 48, 40]) {
    const lines = [];
    let line = "";
    for (const word of text.split(" ")) {
      if (line && textWidth(`${line} ${word}`, fontSize) <= 1048) {
        line += ` ${word}`;
        continue;
      }
      if (line) lines.push(line);
      line = "";
      for (const char of word) {
        if (line && textWidth(line + char, fontSize) > 1048) {
          lines.push(line);
          line = "";
        }
        line += char;
      }
    }
    if (line) lines.push(line);
    if (lines.length * fontSize * 1.12 <= maxHeight) return { fontSize, lines };
    if (fontSize === 40) {
      const fixedLines = [];
      let current = "";
      for (const char of text) {
        if (current && textWidth(current + char, fontSize) > 1048) {
          fixedLines.push(current);
          current = "";
        }
        current += char;
      }
      if (current) fixedLines.push(current);
      if (fixedLines.length * fontSize * 1.12 <= maxHeight)
        return { fontSize, lines: fixedLines };
    }
  }
  throw new Error("Social image title is too long to fit");
}

export function courseSubtitle(course) {
  return `Escuela de ${course.schoolName}`;
}

export function preview(title, subtitle, type, code = "") {
  const ink = "#17191e";
  const blue = "#2349db";
  const yellow = "#dce65a";
  const paper = "#fffefa";
  const { fontSize, lines } = fitTitle(title, type === "site" ? 360 : 310);
  const canvas = {
    width: "100%", height: "100%", display: "flex", position: "relative",
    overflow: "hidden", fontFamily: "Archivo", color: ink,
    background: type === "site" ? blue : type === "school" ? yellow : "#efefe7",
  };
  const titleBlock = (top, height, color = ink) => h("div", { style: {
    display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
    position: "absolute", left: 76, top, width: 1048, height,
    color, fontSize, fontWeight: 700, lineHeight: 1.04,
    letterSpacing: "-0.045em", textAlign: "center",
  } }, ...lines.map((line, index) => h("div", { key: index }, line)));

  if (type === "site") {
    return h("div", { style: canvas },
      h("div", { style: {
        display: "flex", justifyContent: "center", position: "absolute", top: 44, width: "100%",
      } }, h("div", { style: {
        padding: "9px 24px", background: yellow, border: `4px solid ${ink}`,
        boxShadow: `6px 6px 0 ${ink}`, fontSize: 34, fontWeight: 700,
      } }, "ITCR")),
      titleBlock(132, 360, paper),
      h("div", { style: {
        display: "flex", justifyContent: "center", position: "absolute", bottom: 50,
        width: "100%", color: paper, fontSize: 30,
      } }, subtitle),
    );
  }

  if (type === "school") {
    return h("div", { style: canvas },
      h("div", { style: {
        display: "flex", alignItems: "center", justifyContent: "center",
        position: "absolute", top: 0, width: "100%", height: 88,
        color: paper, background: blue, borderBottom: `4px solid ${ink}`,
        fontSize: 30, fontWeight: 700,
      } }, "Exámenes anteriores ITCR"),
      h("div", { style: {
        display: "flex", justifyContent: "center", position: "absolute", top: 146, width: "100%",
      } }, h("div", { style: {
        padding: "8px 24px", background: paper, border: `4px solid ${ink}`,
        boxShadow: `6px 6px 0 ${ink}`, fontSize: 30, fontWeight: 700,
      } }, "Escuela")),
      titleBlock(234, 310),
    );
  }

  return h("div", { style: canvas },
    h("div", { style: {
      display: "flex", alignItems: "center", justifyContent: "center",
      position: "absolute", top: 0, width: "100%", height: 76,
      borderBottom: `4px solid ${ink}`, fontSize: 28, fontWeight: 700,
    } }, "Exámenes anteriores ITCR"),
    h("div", { style: {
      position: "absolute", left: 30, top: 102, width: 1130, height: 408,
      background: paper, border: `4px solid ${ink}`, boxShadow: `10px 10px 0 ${ink}`,
    } }),
    code ? h("div", { style: {
      display: "flex", justifyContent: "center", position: "absolute", top: 121, width: "100%",
    } }, h("div", { style: {
      padding: "5px 18px", background: yellow, border: `3px solid ${ink}`,
      boxShadow: `5px 5px 0 ${ink}`, fontSize: 32, fontWeight: 700,
    } }, code)) : null,
    titleBlock(code ? 190 : 136, code ? 308 : 362),
    h("div", { style: {
      display: "flex", alignItems: "center", justifyContent: "center",
      position: "absolute", bottom: 0, width: "100%", height: 84,
      color: paper, background: blue, borderTop: `4px solid ${ink}`,
      fontSize: 32, fontWeight: 700,
    } }, subtitle),
  );
}

async function generate() {
  const payload = JSON.parse(
    await readFile(path.join(root, ".generated/index.json"), "utf8"),
  );
  const catalog = buildCatalog(payload);
  const entries = [["site.png", "Exámenes anteriores", "Repositorio público", "site"]];
  for (const school of catalog.schools)
    entries.push([
      `school-${school.slug}.png`, school.name, "Repositorio público", "school", "Escuela",
    ]);
  for (const course of catalog.courses)
    entries.push([
      `course-${course.school}-${course.slug}.png`, course.name,
      courseSubtitle(course), "course", course.code,
    ]);
  if (
    new Set(entries.map(([name]) => name)).size !== entries.length ||
    entries.some(([name]) => !/^[a-z0-9_-]+\.png$/i.test(name))
  )
    throw new Error("Invalid or duplicate social image filename");
  await rm(output, { recursive: true, force: true });
  await mkdir(output, { recursive: true });
  const fonts = await Promise.all(
    [400, 700].map(async (weight) => ({
      name: "Archivo",
      data: await readFile(
        path.join(root, `assets/fonts/archivo-latin-${weight}-normal.woff`),
      ),
      weight,
      style: "normal",
    })),
  );
  for (const [name, title, subtitle, type, code] of entries) {
    const image = new ImageResponse(preview(title, subtitle, type, code), {
      width: 1200,
      height: 630,
      fonts,
    });
    await writeFile(
      path.join(output, name),
      Buffer.from(await image.arrayBuffer()),
    );
  }
  console.log(`Generated ${entries.length} social images.`);
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
  await generate();
