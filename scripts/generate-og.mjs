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
  return [course.schoolName, course.code].filter(Boolean).join(" · ");
}

export function preview(title, subtitle, type) {
  const site = type === "site";
  const { fontSize, lines } = site
    ? { fontSize: 110, lines: title.split(" ") }
    : fitTitle(title);
  return h(
    "div",
    {
      style: {
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        overflow: "hidden",
        background: site ? "#191b1e" : "#f8f9fa",
        color: site ? "#f8f9fa" : "#24272c",
        fontFamily: "Archivo",
      },
    },
    !site
      ? h(
          "div",
          {
            style: {
              display: "flex",
              position: "absolute",
              top: 56,
              left: 76,
              fontSize: 25,
              color: "#365e9a",
            },
          },
          "Exámenes anteriores ITCR",
        )
      : null,
    h(
      "div",
      {
        style: {
          display: "flex",
          position: "absolute",
          top: site ? 120 : 164,
          left: 76,
          width: 1048,
          flexDirection: "column",
          fontSize,
          fontWeight: 700,
          letterSpacing: "-0.04em",
          lineHeight: 1.06,
        },
      },
      ...lines.map((line, index) =>
        h("div", { key: index, style: { display: "flex" } }, line),
      ),
    ),
    site
      ? h(
          "div",
          {
            style: {
              display: "flex",
              position: "absolute",
              bottom: 65,
              left: 76,
              fontSize: 28,
              color: "#aeb5be",
            },
          },
          subtitle,
        )
      : null,
    h(
      "div",
      {
        style: {
          display: "flex",
          position: "absolute",
          bottom: 0,
          right: 0,
          width: site ? 336 : "100%",
          height: site ? 164 : 132,
          padding: site ? "0 56px" : "0 76px",
          alignItems: "center",
          justifyContent: site ? "center" : "flex-start",
          background: "#365e9a",
          color: "#ffffff",
          fontSize: site ? 76 : 34,
          fontWeight: 700,
          letterSpacing: site ? "-0.04em" : "-0.015em",
        },
      },
      site ? "ITCR" : subtitle,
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
        locale === "es" ? "Exámenes anteriores" : "Past exams",
        "school",
      ]);
    for (const course of catalog.courses)
      entries.push([
        `course-${locale}-${course.school}-${course.slug}.png`,
        course.name,
        courseSubtitle(course),
        "course",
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
  for (const [name, title, subtitle, type] of entries) {
    const image = new ImageResponse(preview(title, subtitle, type), {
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
