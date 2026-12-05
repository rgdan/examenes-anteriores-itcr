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

export function courseSubtitle(course, locale = "es") {
  return `${locale === "es" ? "Escuela de" : "School of"} ${course.schoolName}`;
}

export function preview(title, subtitle, type, code = "") {
  const canvas = {
    width: "100%", height: "100%", display: "flex",
    position: "relative", overflow: "hidden", fontFamily: "Archivo",
  };
  if (type === "site") {
    return h("div", { style: { ...canvas, background: "#191b1e", color: "#f8f9fa" } },
      h("div", { style: {
        position: "absolute", top: 54, left: 64,
        fontSize: 34, fontWeight: 700, color: "#9bbbe8", letterSpacing: "-0.04em",
      } }, "ITCR"),
      h("div", { style: {
        display: "flex", flexDirection: "column", position: "absolute",
        top: 168, left: 64, fontSize: 98, fontWeight: 700,
        lineHeight: 1.02, letterSpacing: "-0.05em",
      } }, ...title.split(" ").map((line, index) => h("div", { key: index }, line))),
      h("div", { style: {
        position: "absolute", left: 64, bottom: 64,
        fontSize: 29, color: "#aeb5be",
      } }, subtitle),
      h("div", { style: {
        position: "absolute", left: 831, top: 80, width: 435, height: 640,
        background: "#365e9a", transform: "rotate(13deg)",
      } }),
      h("div", { style: {
        position: "absolute", left: 793, top: 100, width: 435, height: 610,
        background: "#c8d7eb", transform: "rotate(3deg)",
      } }),
      h("div", { style: {
        display: "flex", flexDirection: "column", position: "absolute",
        left: 790, top: 108, width: 435, height: 610, padding: 44,
        background: "#f8f9fa", color: "#365e9a", transform: "rotate(-9deg)",
      } },
        h("div", { style: { fontSize: 76, fontWeight: 700, letterSpacing: "-0.05em" } }, "Examen"),
        h("div", { style: { height: 2, background: "#9eacc0", marginTop: 24, marginBottom: 40 } }),
        ...[290, 238, 278, 185].map((width, index) => h("div", { key: index, style: {
          width, height: 6, marginBottom: 24, background: "#b8c2d0",
        } })),
        h("div", { style: {
          width: "100%", height: 124, marginTop: 20, border: "2px solid #9eacc0",
        } }),
      ),
    );
  }

  const { fontSize, lines } = fitTitle(title);
  return h("div", { style: { ...canvas, background: "#365e9a", color: "#24272c" } },
    h("div", { style: {
      position: "absolute", left: 42, top: 42, width: 1144, height: 566,
      background: "#9bbbe8", transform: "rotate(1.5deg)",
    } }),
    h("div", { style: {
      display: "flex", position: "absolute", left: 28, top: 32, width: 1144, height: 566,
      background: "#f8f9fa", transform: "rotate(-1.5deg)",
    } },
      h("div", { style: {
        position: "absolute", left: 52, top: 32,
        fontSize: 26, color: "#626a74",
      } }, "Exámenes anteriores ITCR"),
      code ? h("div", { style: {
        position: "absolute", left: 52, top: 90,
        fontSize: 64, fontWeight: 700, color: "#365e9a", letterSpacing: "-0.04em",
      } }, code) : null,
      h("div", { style: {
        display: "flex", flexDirection: "column", position: "absolute",
        left: 52, top: code ? 180 : 152, width: 1040,
        fontSize, fontWeight: 700, lineHeight: 1.06, letterSpacing: "-0.04em",
      } }, ...lines.map((line, index) => h("div", { key: index }, line))),
      h("div", { style: {
        position: "absolute", left: 52, bottom: 90, width: 1040,
        height: 2, background: "#cfd5de",
      } }),
      h("div", { style: {
        position: "absolute", left: 52, bottom: 34, width: 1040,
        fontSize: 32, fontWeight: 700, color: "#365e9a",
      } }, subtitle),
      h("svg", { width: 80, height: 80, viewBox: "0 0 80 80",
        style: { position: "absolute", right: 0, top: 0 } },
        h("path", { d: "M0 0H80V80Z", fill: "#365e9a" }),
        h("path", { d: "M0 0V80H80Z", fill: "#dbe5f2" }),
      ),
    ),
  );
}

async function generate() {
  const payload = JSON.parse(
    await readFile(path.join(root, "index.json"), "utf8"),
  );
  const catalog = buildCatalog(payload);
  const entries = [];
  for (const locale of ["es", "en"]) {
    entries.push([
      `site-${locale}.png`,
      locale === "es" ? "Exámenes anteriores" : "Past exams",
      locale === "es" ? "Repositorio público" : "Public archive",
      "site",
    ]);
    for (const school of catalog.schools)
      entries.push([
        `school-${locale}-${school.slug}.png`,
        school.name,
        locale === "es" ? "Repositorio público" : "Public archive",
        "school",
        locale === "es" ? "Escuela" : "School",
      ]);
    for (const course of catalog.courses)
      entries.push([
        `course-${locale}-${course.school}-${course.slug}.png`,
        course.name,
        courseSubtitle(course, locale),
        "course",
        course.code,
      ]);
  }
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
