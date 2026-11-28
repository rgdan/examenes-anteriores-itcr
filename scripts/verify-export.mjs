import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { buildCatalog } from "../lib/domain.mjs";

const payload = JSON.parse(readFileSync("index.json", "utf8"));
assert.ok(payload.items.length > 0, "Archive must contain PDFs");
const catalog = buildCatalog(payload);
let checked = 0;
function checkPage(route, locale, image, title) {
  const html = readFileSync(path.join("out", route, "index.html"), "utf8");
  assert.ok(html.includes(`lang="${locale}"`), `${route}: document language`);
  assert.ok(
    html.includes('property="og:image"'),
    `${route}: OG metadata in initial HTML`,
  );
  assert.ok(
    html.includes(
      `https://rgdan.github.io/examenes-anteriores-itcr/og/${image}`,
    ),
    `${route}: specific absolute OG image`,
  );
  assert.ok(
    html.includes('content="summary_large_image"'),
    `${route}: Twitter card`,
  );
  assert.ok(
    !html.includes('fetch("index.json"'),
    "Full catalog must not be fetched",
  );
  if (title)
    assert.ok(
      html.includes(title.replaceAll("&", "&amp;")),
      `${route}: content is pre-rendered`,
    );
  const png = readFileSync(path.join("out/og", image));
  assert.equal(png.subarray(1, 4).toString(), "PNG");
  assert.equal(png.readUInt32BE(16), 1200);
  assert.equal(png.readUInt32BE(20), 630);
  checked++;
}
for (const locale of ["es", "en"]) {
  checkPage(locale, locale, `site-${locale}.png`);
  checkPage(
    `${locale}/${locale === "es" ? "privacidad" : "privacy"}`,
    locale,
    `site-${locale}.png`,
  );
  for (const school of catalog.schools)
    checkPage(
      `${locale}/${school.slug}`,
      locale,
      `school-${locale}-${school.slug}.png`,
      school.name,
    );
  for (const course of catalog.courses)
    checkPage(
      `${locale}/${course.school}/${course.slug}`,
      locale,
      `course-${locale}-${course.school}-${course.slug}.png`,
      course.name,
    );
}
for (const item of payload.items)
  assert.ok(
    existsSync(path.join("out", item.path)),
    `Missing PDF ${item.path}`,
  );
function walk(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    assert.ok(
      ![".git", ".github", ".env", "metadata.json", "index.json"].includes(
        entry.name,
      ),
      `Private/source data in export: ${entry.name}`,
    );
    if (entry.isDirectory()) walk(path.join(directory, entry.name));
  }
}
walk("out");
console.log(
  `Verified ${checked} localized pages, their OG images, and ${payload.items.length} PDFs.`,
);
