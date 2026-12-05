import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { buildCatalog } from "../src/lib/domain.mjs";

const payload = JSON.parse(readFileSync(".generated/index.json", "utf8"));
assert.ok(payload.items.length > 0, "Archive must contain PDFs");
const catalog = buildCatalog(payload);
let checked = 0;
function checkPage(route, image, title) {
  const html = readFileSync(path.join("out", route, "index.html"), "utf8");
  assert.ok(html.includes('lang="es"'), `${route}: document language`);
  assert.ok(
    html.includes('href="/examenes-anteriores-itcr/favicon-neo.svg"'),
    `${route}: current local favicon`,
  );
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
  assert.ok(!html.includes("/examenes-anteriores-itcr/es/"), `${route}: no locale-prefixed links`);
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
const images = ["site.png"];
checkPage("", "site.png");
checkPage("privacidad", "site.png");
for (const school of catalog.schools) {
  const image = `school-${school.slug}.png`;
  images.push(image);
  checkPage(school.slug, image, school.name);
}
for (const course of catalog.courses) {
  const image = `course-${course.school}-${course.slug}.png`;
  images.push(image);
  checkPage(`${course.school}/${course.slug}`, image, course.name);
}
assert.ok(!existsSync("out/es"), "Locale-prefixed routes must not be exported");
assert.ok(!existsSync("out/en"), "English routes must not be exported");
assert.deepEqual(readdirSync("out/og").sort(), images.sort(), "Unexpected or missing OG images");
for (const item of payload.items)
  assert.ok(
    existsSync(path.join("out", item.path)),
    `Missing PDF ${item.path}`,
  );
function walk(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    assert.ok(
      ![".git", ".github", ".env", ".generated", "metadata.json", "index.json"].includes(
        entry.name,
      ),
      `Private/source data in export: ${entry.name}`,
    );
    if (entry.isDirectory()) walk(path.join(directory, entry.name));
  }
}
walk("out");
console.log(
  `Verified ${checked} Spanish pages, ${images.length} OG images, and ${payload.items.length} PDFs.`,
);
