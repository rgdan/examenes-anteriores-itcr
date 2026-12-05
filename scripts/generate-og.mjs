import { readFile, mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import React from "react";
import { ImageResponse } from "next/og.js";
import { buildCatalog } from "../lib/domain.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const output = path.join(root, "public/og");
const h = React.createElement;

function textWidth(text, fontSize) {
  return [...text].reduce(
    (width, char) =>
      width +
      (/[MW@]/.test(char)
        ? 0.95
        : /[A-ZÁÉÍÓÚÑ]/.test(char)
          ? 0.78
          : /[ilI.,:;!| ]/.test(char)
            ? 0.35
            : 0.68) *
        fontSize,
    0,
  );
}

export function fitTitle(title) {
  const text = title.trim().replace(/\s+/g, " ");
  for (const fontSize of [82, 68, 58, 48, 40]) {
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
    if (lines.length * fontSize * 1.12 <= 280) return { fontSize, lines };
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
      if (fixedLines.length * fontSize * 1.12 <= 280)
        return { fontSize, lines: fixedLines };
    }
  }
  throw new Error("Social image title is too long to fit");
}

export function courseSubtitle(course) {
  return `Escuela de ${course.schoolName}`;
}

export function preview(title, subtitle, type, code = "") {
  const canvas = {
    width: "100%", height: "100%", display: "flex", position: "relative",
    overflow: "hidden", fontFamily: "Archivo", color: "#17191e",
  };
  const ink = "#17191e";
  if (type === "site") {
    return h("div", { style: { ...canvas, background: "#2349db" } },
      h("div", { style: {
        position: "absolute", left: 54, top: 48, padding: "10px 18px",
        background: "#dce65a", border: `4px solid ${ink}`,
        boxShadow: `6px 6px 0 ${ink}`, fontSize: 24, fontWeight: 700,
      } }, "ITCR · REPOSITORIO PÚBLICO"),
      h("div", { style: {
        display: "flex", flexDirection: "column", position: "absolute", left: 54, top: 157,
        color: "#fffefa", fontSize: 100, fontWeight: 700, lineHeight: 1.02,
        letterSpacing: "-0.05em",
      } }, ...title.split(" ").map((line, index) => h("div", { key: index }, line))),
      h("div", { style: {
        position: "absolute", left: 54, bottom: 65, padding: "12px 18px",
        background: "#fffefa", border: `4px solid ${ink}`,
        boxShadow: `6px 6px 0 ${ink}`, fontSize: 28, fontWeight: 700,
      } }, "PDF · Acceso público"),
      h("div", { style: {
        display: "flex", flexDirection: "column", position: "absolute", left: 820, top: 112,
        width: 312, height: 398, padding: 30, background: "#fffefa",
        border: `4px solid ${ink}`, boxShadow: `14px 14px 0 ${ink}`, transform: "rotate(5deg)",
      } },
        h("div", { style: { fontSize: 44, fontWeight: 700 } }, "EXAMEN"),
        h("div", { style: { height: 4, background: ink, marginTop: 22, marginBottom: 30 } }),
        ...[215, 180, 225, 150].map((width, index) => h("div", { key: index, style: {
          width, height: 7, marginBottom: 24, background: ink,
        } })),
        h("div", { style: {
          width: 108, height: 66, marginTop: 8, background: "#dce65a", border: `4px solid ${ink}`,
        } }),
      ),
    );
  }

  const { fontSize, lines } = fitTitle(title);
  return h("div", { style: { ...canvas, background: "#efefe7" } },
    h("div", { style: {
      position: "absolute", left: 0, top: 0, width: "100%", height: 76,
      background: "#2349db", borderBottom: `4px solid ${ink}`,
    } }),
    h("div", { style: {
      position: "absolute", left: 54, top: 20, color: "#fffefa", fontSize: 27, fontWeight: 700,
    } }, "EXÁMENES ANTERIORES ITCR"),
    h("div", { style: {
      position: "absolute", left: 34, top: 98, width: 1128, height: 408,
      background: "#fffefa", border: `4px solid ${ink}`, boxShadow: `10px 10px 0 ${ink}`,
    } }),
    code ? h("div", { style: {
      position: "absolute", left: 54, top: 108, padding: "7px 16px", background: "#dce65a",
      border: `3px solid ${ink}`, boxShadow: `5px 5px 0 ${ink}`,
      fontSize: 30, fontWeight: 700,
    } }, code) : null,
    h("div", { style: {
      display: "flex", flexDirection: "column", position: "absolute", left: 54,
      top: code ? 187 : 142, width: 1048, fontSize, fontWeight: 700,
      lineHeight: 1.06, letterSpacing: "-0.04em",
    } }, ...lines.map((line, index) => h("div", { key: index }, line))),
    h("div", { style: {
      position: "absolute", left: 54, bottom: 104, width: 1092, height: 4, background: ink,
    } }),
    h("div", { style: {
      position: "absolute", left: 54, bottom: 42, fontSize: 30, fontWeight: 700,
    } }, subtitle),
    h("div", { style: {
      position: "absolute", right: 54, bottom: 35, padding: "8px 14px",
      background: "#dce65a", border: `4px solid ${ink}`, boxShadow: `5px 5px 0 ${ink}`,
      fontSize: 22, fontWeight: 700,
    } }, type === "course" ? "Materia" : "Escuela"),
  );
}

async function generate() {
  const payload = JSON.parse(
    await readFile(path.join(root, "index.json"), "utf8"),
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
