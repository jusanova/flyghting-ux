// End-to-end check against a running system (backend on 8080, `npm run preview` on 4173).
// Books a round trip in three screen sizes and checks every page with axe-core (WCAG 2.2 A and AA).
//   npm run test:e2e
// Optional: BASE_URL, CHROME_PATH, SHOTS (folder for screenshots), ADMIN_EMAIL + ADMIN_PASSWORD
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import { chromium } from "playwright-core";

const BASE = process.env.BASE_URL || "http://localhost:4173";
const SHOTS = process.env.SHOTS;
const AXE = fs.readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const PASSWORD = "a long test sentence";
const SIZES = { phone: [375, 812], tablet: [768, 1024], desktop: [1440, 900] };

const browser = await chromium.launch(
  process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH, args: ["--no-sandbox"] }
    : { channel: "chrome" }
);
let current;
process.on("uncaughtException", async (e) => {
  if (SHOTS && current) await current.screenshot({ path: `${SHOTS}/failure.png` }).catch(() => {});
  console.error(e.message);
  process.exit(1);
});
const violations = [];
const problems = [];
let checked = 0;

for (const [size, [width, height]] of Object.entries(SIZES)) {
  const context = await browser.newContext({ viewport: { width, height }, locale: "en-GB", bypassCSP: true });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  current = page;
  page.on("console", (m) => {
    // Expected answers: 401/409/503 are part of the scenario
    if (m.type() === "error" && !/status of (401|409|429|503)/.test(m.text())) problems.push(`${size}: ${m.text()}`);
  });
  page.on("pageerror", (e) => problems.push(`${size}: ${e.message}`));

  const check = async (name, fullPage = false) => {
    await page.waitForTimeout(350);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${size}-${name}.png`, fullPage });
    await page.evaluate(AXE);
    const result = await page.evaluate(() =>
      window.axe.run(document, {
        runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"],
      })
    );
    checked++;
    for (const v of result.violations) {
      violations.push(`${size} ${name}: ${v.id} (${v.impact}) ${v.nodes.map((n) => n.target[0]).join(", ")}`);
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(overflow <= 0, `${size} ${name}: horizontal scrolling of ${overflow}px`);
  };
  const button = (name) => page.getByRole("button", { name, exact: true });
  const pick = async (label, code) => {
    await page.getByRole("combobox", { name: label, exact: true }).pressSequentially(code);
    await page.locator(`[role=option][aria-selected=true]:has-text("${code}")`).waitFor();
    await page.keyboard.press("Enter");
  };

  // 1. Guest: cookie choice, form errors, search by keyboard only
  await page.goto(BASE);
  await page.getByRole("region", { name: "Cookie consent" }).waitFor();
  await check("01-cookies");
  await button("Choose").click();
  await check("02-cookie-settings");
  await page.getByLabel("Preferences").check();
  await button("Save choices").click();
  await button("Search").click();
  await page.getByText("Please choose where you fly from").waitFor();
  await check("03-search-errors");

  await page.getByRole("radio", { name: "One-way" }).focus();
  await page.keyboard.press("ArrowRight");
  await pick("From", "RIX");
  await pick("To", "BRU");
  await page.waitForTimeout(400);
  await page.getByRole("button", { name: /^Departure/ }).focus();
  await page.keyboard.press("Enter");
  await page.getByText("Highlighted days have flights").waitFor();
  await check("04-calendar");
  await page.keyboard.press("Enter"); // the first bookable day already has the focus
  await page.getByRole("button", { name: /^Return/ }).focus();
  await page.keyboard.press("Enter");
  await page.getByText("Highlighted days have flights").waitFor();
  await page.keyboard.press("Enter");
  await button("Search").focus();
  await page.keyboard.press("Enter");

  // 2. Results: the choice survives a refresh and the sign-in
  await page.getByRole("heading", { name: "2. Return flight" }).waitFor();
  await page.getByText(/now:|not available right now/).waitFor();
  await page.getByRole("button", { name: /^Select flight/ }).first().click();
  await page.getByRole("button", { name: /^Selected flight/ }).waitFor();
  await page.getByRole("button", { name: /^Select flight/ }).first().click();
  await page.reload();
  await button("Sign in to book").waitFor();
  await check("05-results", true);
  await button("Sign in to book").click();

  // 3. New account
  await page.getByRole("heading", { name: "Sign in" }).waitFor();
  await check("06-login");
  await page.getByRole("link", { name: "Create an account", exact: true }).last().click();
  await page.getByRole("heading", { name: "Create an account" }).waitFor();
  await button("Create account").click();
  await page.getByText("Enter your name.").waitFor();
  await check("07-register-errors", true);
  await page.getByLabel("Full name").fill("Anna Ozoliņa");
  await page.getByLabel("Email").fill(`anna.${size}.${Date.now()}@example.com`);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await button("Create account").click();

  // 4. Booking
  await button("Continue to booking").click();
  await page.getByRole("heading", { name: "New passenger" }).waitFor();
  await button("Save passenger").click();
  await page.getByText("Enter the first name.").waitFor();
  await check("08-booking-errors", true);
  await page.getByLabel("First name").fill("Anna");
  await page.getByLabel("Last name").fill("Ozoliņa");
  await page.getByLabel("Date of birth").fill("1994-06-12");
  await page.getByLabel("Gender").selectOption("FEMALE");
  await page.getByLabel("Nationality").selectOption({ label: "Latvia" });
  await page.getByLabel("Passport number").fill("pa1234567");
  await page.getByLabel("Document expiry date").fill("2029-11-30");
  await button("Save passenger").click();
  await page.getByText("is saved and selected").waitFor();
  await button("Add to booking").click();
  await page.getByText("Passenger added.").waitFor();
  await check("09-booking-ready", true);
  await button("Remove Anna Ozoliņa").click();
  await page.getByText("was removed from the booking").waitFor();
  await page.getByRole("radio", { name: "Anna Ozoliņa" }).check();
  await button("Add to booking").click();
  await page.getByText("Passenger added.").waitFor();
  await button("Pay and confirm").click();
  await page.getByRole("heading", { name: "You are all set" }).waitFor();
  await check("10-confirmed", true);

  // 5. My bookings, cancellation with confirmation
  await page.goto(`${BASE}/bookings`);
  await page.getByRole("link", { name: "Riga to Brussels" }).waitFor();
  await check("11-my-bookings");
  await page.getByRole("link", { name: "Riga to Brussels" }).click();
  await button("Cancel this booking").click();
  await check("12-cancel-dialog");
  await page.keyboard.press("Escape");
  await page.getByRole("heading", { name: "You are all set" }).waitFor();

  // Expired session: the next action leads to sign-in with an explanation
  await page.goto(`${BASE}/bookings`);
  await page.getByRole("link", { name: "Riga to Brussels" }).waitFor();
  const saved = await context.cookies();
  await context.clearCookies({ name: "JSESSIONID" });
  await page.getByRole("link", { name: "Riga to Brussels" }).click();
  await page.getByText("Your session has ended").waitFor();
  await context.addCookies(saved);
  await page.goto(`${BASE}/bookings`);
  await page.getByRole("link", { name: "Riga to Brussels" }).waitFor();

  // 6. Sign out: private pages ask for sign-in again
  if (width < 860) await page.getByRole("button", { name: "Menu" }).click();
  if (width < 860) await check("13-menu");
  await button("Sign out").click();
  await page.getByRole("heading", { name: "Book your next flight" }).waitFor();
  await page.getByRole("heading", { name: "Recent searches" }).waitFor();
  await check("14-home", true);
  await page.goto(`${BASE}/bookings`);
  await page.getByRole("heading", { name: "Sign in" }).waitFor();

  // 7. Public pages
  for (const [name, path, heading] of [
    ["15-destinations", "/flights", "Flight destinations from Riga"],
    ["16-route", "/flights/riga-to-brussels", "Flights from Riga to Brussels"],
    ["17-privacy", "/privacy", "Privacy and cookies"],
    ["18-not-found", "/nothing-here", "Page not found"],
  ]) {
    await page.goto(BASE + path);
    await page.getByRole("heading", { name: heading, level: 1 }).waitFor();
    await page.waitForTimeout(400);
    await check(name, true);
  }

  // 8. Administrator
  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    await page.goto(`${BASE}/login?next=/admin`);
    await page.getByLabel("Email").fill(process.env.ADMIN_EMAIL);
    await page.getByLabel("Password", { exact: true }).fill(process.env.ADMIN_PASSWORD);
    await button("Sign in").click();
    await page.getByRole("heading", { name: "Administration" }).waitFor();
    await page.getByText("Latest actions", { exact: true }).waitFor();
    await check("19-admin", true);
  }
  await context.close();
  console.log(`${size}: scenario finished`);
}
await browser.close();

console.log(`${checked} page states checked, ${violations.length} accessibility violations, ${problems.length} console errors`);
for (const line of [...violations, ...problems]) console.log("  " + line);
process.exit(violations.length || problems.length ? 1 : 0);
