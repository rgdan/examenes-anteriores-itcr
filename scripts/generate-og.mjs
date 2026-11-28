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

function preview(title, subtitle) {
  const { fontSize, lines } = fitTitle(title);
  return h(
    "div",
    {
      style: {
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        background: "#fafafa",
        color: "#191919",
        fontFamily: "Geist",
      },
    },
    h(
      "div",
      {
        style: {
          display: "flex",
          position: "absolute",
          top: 62,
          left: 76,
          alignItems: "center",
          gap: 18,
          fontSize: 25,
        },
      },
      "EXÁMENES ANTERIORES ITCR",
    ),
    h(
      "div",
      {
        style: {
          display: "flex",
          position: "absolute",
          top: 157,
          left: 76,
          width: 1048,
          flexDirection: "column",
          alignItems: "flex-start",
          gap: 15,
        },
      },
      h("div", { style: { width: 1048, height: 2, background: "#9d2438" } }),
      h(
        "div",
        {
          style: {
            display: "flex",
            flexDirection: "column",
            fontSize,
            letterSpacing: "-0.035em",
            lineHeight: 1.12,
          },
        },
        ...lines.map((line, index) =>
          h("div", { key: index, style: { display: "flex" } }, line),
        ),
      ),
      subtitle
        ? h(
            "div",
            {
              style: {
                display: "flex",
                fontSize: 29,
                color: "#9d2438",
                lineHeight: 1.25,
                maxHeight: 75,
                overflow: "hidden",
              },
            },
            subtitle,
          )
        : null,
    ),
    h(
      "div",
      {
        style: {
          display: "flex",
          position: "absolute",
          bottom: 62,
          left: 76,
          fontSize: 22,
          color: "#626262",
        },
      },
      "rgdan.github.io/examenes-anteriores-itcr",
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
      "Instituto Tecnológico de Costa Rica",
    ]);
    for (const school of catalog.schools)
      entries.push([
        `school-${locale}-${school.slug}.png`,
        school.name,
        locale === "es" ? "Escuela · ITCR" : "School · ITCR",
      ]);
    for (const course of catalog.courses)
      entries.push([
        `course-${locale}-${course.school}-${course.slug}.png`,
        course.name,
        courseSubtitle(course),
      ]);
  }
  if (
    new Set(entries.map(([name]) => name)).size !== entries.length ||
    entries.some(([name]) => !/^[a-z0-9_-]+\.png$/i.test(name))
  )
    throw new Error("Invalid or duplicate social image filename");
  await rm(output, { recursive: true, force: true });
  await mkdir(output, { recursive: true });
  const font = await readFile(
    path.join(
      root,
      "node_modules/next/dist/compiled/@vercel/og/Geist-Regular.ttf",
    ),
  );
  for (const [name, title, subtitle] of entries) {
    const image = new ImageResponse(preview(title, subtitle), {
      width: 1200,
      height: 630,
      fonts: [{ name: "Geist", data: font, weight: 400, style: "normal" }],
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
