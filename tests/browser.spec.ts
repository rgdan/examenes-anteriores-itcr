import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
import { buildCatalog, buildCourse } from "../src/lib/domain.mjs";

const base = "/examenes-anteriores-itcr";
const payload = JSON.parse(readFileSync(".generated/index.json", "utf8"));
const catalog = buildCatalog(payload);
const course = catalog.courses.find((item) =>
  buildCourse(payload, item.school, item.slug)!.exams.some(
    (exam) => exam.statement,
  ),
)!;
const courseUrl = `${base}/${course.school}/${course.slug}/`;

test("pre-rendered browsing, normalized search, real PDFs and metadata", async ({
  page,
  request,
}) => {
  const errors: string[] = [];
  const requests: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (request) => requests.push(request.url()));
  await page.goto(`${base}/`);
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute(
    "href", `${base}/favicon.svg`,
  );
  expect((await request.get(`${base}/favicon.svg`)).status()).toBe(200);
  await expect(page.locator(".brand")).toContainText("Exámenes anteriores");
  await expect(page.locator(".brand img")).toHaveCount(0);
  await expect(page.locator(".course-row")).toHaveCount(catalog.courses.length);
  await page
    .getByRole("searchbox")
    .fill(
      course.code ||
        course.name.normalize("NFD").replace(/[\u0300-\u036f]/g, ""),
    );
  await page.locator(".course-main").filter({ hasText: course.name }).click();
  await expect(page).toHaveURL(courseUrl);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(course.name);
  await expect(page.locator(".exam-section[open]")).toHaveCount(0);
  await expect(page.locator(".course-heading")).not.toContainText("documentos PDF");
  await expect(page.locator(".exam-row")).toHaveCount(
    buildCourse(payload, course.school, course.slug)!.exams.length,
  );
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    new RegExp(`course-${course.school}-${course.slug}\\.png$`),
  );
  await page.locator(".exam-section > summary").first().click();
  const pdf = page.locator("a.doc-link:visible").first();
  expect(
    (await request.get((await pdf.getAttribute("href"))!)).headers()[
      "content-type"
    ],
  ).toBe("application/pdf");
  await pdf.click();
  await expect(page.locator(".pdf-dialog[open]")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".pdf-dialog[open]")).toHaveCount(0);
  await expect(pdf).toBeFocused();
  await page.goBack();
  await expect(page.getByRole("searchbox")).toBeVisible();
  expect(requests.some((url) => url.endsWith("/index.json"))).toBe(false);
  expect(errors).toEqual([]);
});

test("appearance persists with Spanish-only settings", async ({
  page,
}) => {
  await page.goto(courseUrl);
  await expect(
    page.getByRole("link", { name: "English", exact: true }),
  ).toHaveCount(0);
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  const gear = page.locator(".settings-menu summary");
  await expect(gear).toHaveAccessibleName("Ajustes");
  await expect(gear).toHaveText("");
  await expect(gear.locator("svg")).toHaveCount(1);
  await page.locator(".settings-menu summary").click();
  await expect(page.locator(".settings-panel a")).toHaveCount(0);
  await expect(page.locator(".site-footer").getByRole("link", { name: "Privacidad", exact: true })).toBeVisible();
  await page.locator(".theme-options label").filter({ hasText: "Oscuro" }).click();
  await expect(page.getByRole("radio", { name: "Oscuro", exact: true })).toBeChecked();
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(36, 38, 44)",
  );
  await page.reload();
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(36, 38, 44)",
  );
  await page.locator(".settings-menu summary").click();
  await page.locator(".theme-options label").filter({ hasText: "Sistema" }).click();
  await expect(page.getByRole("radio", { name: "Sistema", exact: true })).toBeChecked();
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(36, 38, 44)",
  );
  expect(
    await page.evaluate(() =>
      localStorage.getItem("examenes-anteriores-itcr:appearance"),
    ),
  ).toBeNull();
  await page.locator(".theme-options label").filter({ hasText: "Claro" }).click();
  await expect(page.getByRole("radio", { name: "Claro", exact: true })).toBeChecked();
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(239, 239, 231)",
  );
  await page.getByRole("radio", { name: "Claro", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "Oscuro", exact: true })).toBeChecked();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("radio", { name: "Claro", exact: true })).toBeChecked();
});

test("parcial filtering spans years, updates counts, and restores the full archive", async ({ page }) => {
  const subject = catalog.courses
    .map((item) => buildCourse(payload, item.school, item.slug)!)
    .find((item) => item.exams.some((exam) => exam.parcial === "S") &&
      item.exams.some((exam) => exam.parcial === "RP"))!;
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto(`${base}/${subject.school}/${subject.slug}/`);
  const filter = page.getByLabel("Mostrar", { exact: true });
  const disclosure = page.locator(".exam-filter-disclosure > summary");
  await expect(filter).toBeHidden();
  await expect(disclosure).toHaveAccessibleName("Filtrar exámenes");
  await expect(disclosure).toHaveText("");
  await expect(disclosure.locator("svg")).toBeVisible();
  const target = (await disclosure.boundingBox())!;
  expect(target.width).toBeGreaterThanOrEqual(44);
  expect(target.height).toBeGreaterThanOrEqual(44);
  await disclosure.focus();
  await page.keyboard.press("Enter");
  await expect(filter).toBeVisible();
  const narrowFilter = (await filter.boundingBox())!;
  expect(narrowFilter.height).toBeGreaterThanOrEqual(44);
  await filter.focus();
  const partials = [...new Set(subject.exams.map((exam) => exam.parcial))]
    .sort((a, b) => a.localeCompare(b, "es", { numeric: true }));
  expect(await filter.locator("option").evaluateAll((options) =>
    options.map((option) => (option as HTMLOptionElement).value))).toEqual(["", ...partials]);
  for (const partial of partials) {
    await filter.selectOption(partial);
    const expected = subject.exams.filter((exam) => exam.parcial === partial).length;
    await expect(page.locator(".exam-row:visible")).toHaveCount(expected);
    expect(await page.locator(".exam-row:visible").evaluateAll((rows, partial) =>
      rows.every((row) => row.getAttribute("data-partial") === partial), partial)).toBe(true);
    for (const year of await page.locator(".exam-section:visible").all()) {
      const visible = await year.locator(".exam-row:visible").count();
      expect(visible).toBeGreaterThan(0);
      await expect(year.locator("[data-exam-count]")).toHaveText(
        `${visible} ${visible === 1 ? "examen" : "exámenes"}`,
      );
    }
    await expect(page.locator(".course-exams [role=status]")).toHaveText(
      `${expected} ${expected === 1 ? "examen" : "exámenes"}`,
    );
    await expect(filter).toBeFocused();
  }
  await expect(disclosure).toContainText("Suficiencia");
  await disclosure.click();
  await expect(filter).toBeHidden();
  await expect(page.locator(".exam-row:visible")).toHaveCount(subject.exams.filter((exam) => exam.parcial === "S").length);
  await disclosure.click();
  expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()).violations).toEqual([]);
  await filter.selectOption("");
  await expect(page.locator(".exam-row:not([hidden])")).toHaveCount(subject.exams.length);
  await expect(page.locator(".exam-section[hidden], .exam-period[hidden], .professor-section[hidden]")).toHaveCount(0);
  await expect(page.locator(".exam-section[open]")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await expect(filter).toBeVisible();
  await expect(disclosure).toBeVisible();
  const heading = (await page.locator(".professor-heading").first().boundingBox())!;
  const funnel = (await disclosure.boundingBox())!;
  expect(funnel.x).toBeGreaterThanOrEqual(heading.x + heading.width);
  expect(Math.abs(funnel.y - heading.y)).toBeLessThan(2);
  await disclosure.click();
  await expect(filter).toBeHidden();
  await disclosure.click();
  await expect(filter).toBeVisible();
  const compactFilter = (await filter.boundingBox())!;
  expect(compactFilter.width).toBeLessThan(240);
  expect(compactFilter.height).toBeLessThan(44);
});

test("blocked storage preserves browsing and temporary appearance choices", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("Storage blocked", "SecurityError");
      },
    });
  });
  await page.goto(`${base}/`);
  await page.locator(".settings-menu summary").click();
  await page.locator(".theme-options label").filter({ hasText: "Oscuro" }).click();
  await expect(page.getByRole("radio", { name: "Oscuro", exact: true })).toBeChecked();
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(36, 38, 44)",
  );
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: "La apariencia no se pudo guardar" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await page.locator(".course-main").first().click();
  await page.locator(".exam-section > summary").first().click();
  await expect(page.locator("a.doc-link:visible").first()).toBeVisible();
});

test("visible school navigation, legacy links and narrow layouts", async ({
  page,
}) => {
  await page.goto(`${base}/`);
  const navigation = page.locator(".school-navigation");
  await expect(navigation.getByRole("link")).toHaveCount(
    catalog.schools.length,
  );
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    if (width <= 600) {
      await expect(page.locator(".school-picker > button")).toBeVisible();
      await expect(navigation).toBeHidden();
    } else {
      for (const link of await navigation.getByRole("link").all())
        await expect(link).toBeVisible();
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await navigation
    .getByRole("link", { name: course.schoolName, exact: true })
    .click();
  await expect(
    navigation.getByRole("link", { name: course.schoolName, exact: true }),
  ).toHaveAttribute("aria-current", "location");
  await page.goto(`${base}/#/${course.school}/${course.slug}`);
  await expect(page).toHaveURL(courseUrl);
  for (const width of [320, 390, 768]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.goto(`${base}/#/unknown_school/unknown_course`);
  await expect(page).toHaveURL(`${base}/`);
});

test("phone navigation, settings and exam actions fit touch layouts and larger text", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 360, height: 780 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  try {
    for (const width of [320, 360, 390, 600, 768]) {
      await page.setViewportSize({ width, height: 780 });
      await page.goto(`${base}/`);
      const nav = page.getByRole("navigation", { name: "Escuelas", exact: true });
      const links = nav.getByRole("link");
      if (width <= 600) {
        await page.locator(".school-picker > button").tap();
        const menu = (await page.locator(".school-picker [popover]").boundingBox())!;
        expect(menu.x).toBeGreaterThanOrEqual(0);
        expect(menu.x + menu.width).toBeLessThanOrEqual(width + 1);
        expect(menu.y + menu.height).toBeLessThanOrEqual(780);
        if (width === 390) {
          expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()).violations).toEqual([]);
          await page.screenshot({ path: "docs/images/v2-menu-mobile.png", animations: "disabled" });
        }
        await page.locator(".school-picker [popover] a").last().tap();
        await expect(page.locator(".school-picker > button")).toContainText(catalog.schools.at(-1)!.name);
        await page.locator(".school-picker > button").tap();
        await page.keyboard.press("Escape");
        await expect(page.locator(".school-picker > button")).toBeFocused();
      } else {
        await links.last().tap();
      }
      await expect(page).not.toHaveURL(`${base}/`);
      await page.locator(".navigation-bar").getByRole("link", { name: "Inicio", exact: true }).tap();
      await expect(page).toHaveURL(`${base}/`);
      await page.locator(".settings-menu > summary").tap();
      const panel = await page.locator(".settings-panel").boundingBox();
      expect(panel!.x).toBeGreaterThanOrEqual(0);
      expect(panel!.x + panel!.width).toBeLessThanOrEqual(width);
      await page.addStyleTag({ content: "html { font-size: 150%; }" });
      expect(await page.locator(".theme-options span").evaluateAll((segments) =>
        segments.every((segment) => segment.scrollWidth <= segment.clientWidth),
      )).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.goto(courseUrl);
      await expect(page.locator(".exam-section[open]")).toHaveCount(0);
      await page.locator(".exam-section").filter({ has: page.locator(".doc-link.primary") }).first().locator("summary").tap();
      await expect(page.locator(".exam-actions a:visible").first()).toBeVisible();
      await page.addStyleTag({ content: "html { font-size: 150%; }" });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      if (course.isDefunct) {
        const status = (await page.locator(".course-status .retired-label").boundingBox())!;
        expect(status.x + status.width).toBeLessThanOrEqual(width);
      }
      for (const link of await page.locator(".exam-actions a:visible").all()) {
        const box = (await link.boundingBox())!;
        expect(box.height).toBeGreaterThanOrEqual(44);
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(width + 1);
      }
    }
  } finally {
    await context.close();
  }
});

test("preview serves the root and rejects paths outside its export", async ({
  request,
}) => {
  expect((await request.get(`${base}/`)).status()).toBe(200);
  expect((await request.get(`${base}/%2e%2e%2fpackage.json`)).status()).toBe(
    403,
  );
  expect((await request.get(`${base}/%ZZ`)).status()).toBe(400);
  expect((await request.post(`${base}/`)).status()).toBe(405);
  expect((await request.get(`${base}/index.json`)).status()).toBe(404);
  expect((await request.get(`${base}/.generated/index.json`)).status()).toBe(404);
  expect((await request.get(`${base}/es/`)).status()).toBe(404);
  expect((await request.get(`${base}/en/`)).status()).toBe(404);
  expect((await request.get(`${base}/en/${course.school}/${course.slug}/`)).status()).toBe(404);
  const missing = await request.get(`${base}/missing-course/`);
  expect(missing.status()).toBe(404);
  expect(await missing.text()).toContain("No encontrado.");
  expect(
    await (await request.head(`${base}/missing-course/`)).body(),
  ).toHaveLength(0);
});

test("static HTML is useful without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto(`http://127.0.0.1:3000${base}/`);
  await expect(page.locator(".course-row")).toHaveCount(catalog.courses.length);
  await page.locator(".school-picker > button").click();
  await expect(page.getByRole("navigation", { name: "Escuelas", exact: true })).toBeVisible();
  await page.locator(".school-picker [popover] a").last().click();
  await page.locator(".course-main").first().click();
  await expect(page.getByLabel("Mostrar", { exact: true })).toBeHidden();
  await page.locator(".exam-section > summary").first().click();
  await expect(page.locator("a.doc-link").first()).toBeVisible();
  await context.close();
});

test("accessible themes, privacy, and representative screenshots", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(`${base}/`);
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    expect(
      (
        await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
          .analyze()
      ).violations,
    ).toEqual([]);
    await page.screenshot({
      path: `docs/images/v2-${colorScheme}.png`,
      animations: "disabled",
    });
  }
  await page.emulateMedia({ colorScheme: "light" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "docs/images/v2-mobile.png", animations: "disabled" });
  await page.goto(courseUrl);
  await page.locator(".exam-section").filter({ has: page.locator(".doc-link.primary") }).first().locator("summary").click();
  await page.screenshot({ path: "docs/images/v2-course-mobile.png", animations: "disabled" });
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze()
    ).violations,
  ).toEqual([]);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.locator(".exam-section[open] > summary").hover();
  expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()).violations).toEqual([]);
  await page.screenshot({ path: "docs/images/v2-course-dark.png", animations: "disabled" });
  expect(await page.locator(".course-heading h1").evaluate((node) => parseFloat(getComputedStyle(node).fontSize))).toBeLessThanOrEqual(48);
  await page.goto(`${base}/fisica/`);
  expect(await page.locator(".school-heading h1").evaluate((node) => parseFloat(getComputedStyle(node).fontSize))).toBeLessThanOrEqual(48);
  await expect(page.locator(".course-row").first()).toBeInViewport({ ratio: 1 });
  expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()).violations).toEqual([]);
  await page.screenshot({ path: "docs/images/v2-school-dark.png", animations: "disabled" });
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto(`${base}/privacidad/`);
  await expect(
    page.getByRole("heading", { name: "Preferencia de apariencia" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "escríbeme por Telegram", exact: true }),
  ).toBeVisible();
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze()
    ).violations,
  ).toEqual([]);
});


test("discontinued courses keep their exams and link to the current materia", async ({ page }) => {
  const previous = catalog.courses.filter(item => payload.subjectMetadata[item.id]?.successorCourseCode);
  for (const item of previous) {
    const course = buildCourse(payload, item.school, item.slug)!;
    const successor = course.successor!;
    for (const width of [320, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`${base}/${item.school}/${item.slug}/`);
      await expect(page.locator(".course-status")).toContainText("Materia descontinuada");
      await expect(page.locator(".exam-row")).toHaveCount(course.exams.length);
      const link = page.locator(".course-status a");
      await expect(link).toHaveAccessibleName(`Materia vigente ${successor.name} ${successor.code}`);
      await expect(link.locator("strong")).toHaveText(successor.name);
      await expect(link.locator(".successor-code")).toHaveText(successor.code);
      const target = (await link.boundingBox())!;
      expect(target.height).toBeGreaterThanOrEqual(44);
      if (width === 320) {
        await page.addStyleTag({ content: "html { font-size: 150%; }" });
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      expect(await link.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
      await link.focus();
      await expect(link).toBeFocused();
      await link.click();
      await expect(page).toHaveURL(`${base}/${successor.school}/${successor.slug}/`);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(successor.name);
    }
  }
});
