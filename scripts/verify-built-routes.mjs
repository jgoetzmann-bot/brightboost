// Validate actual split chunks on a cold, throttled connection. No API or account is needed.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { JSDOM } from "jsdom";
import { chromium } from "playwright";
import { preview } from "vite";

// Check the exact bytes available to a crawler without a JavaScript runtime.
const read = (file) => readFile("dist/" + file, "utf8");
const catalog = JSON.parse(await read("games.json"));
const guide = await read("llms.txt");
const sitemap = await read("sitemap.xml");
assert.equal(new Set(catalog.games.map((game) => game.url)).size, 4);
for (const { url, language, levels, requiresAccount } of catalog.games) {
  const { pathname, origin } = new URL(url);
  assert.equal(origin, "https://brightboost.org");
  assert.equal(requiresAccount, false);
  assert(guide.includes(url) && sitemap.includes("<loc>" + url + "</loc>"));
  const home = JSDOM.fragment(
    await read(language === "es" ? "es/index.html" : "index.html"),
  );
  const doc = JSDOM.fragment(await read(pathname.slice(1) + "/index.html"));
  assert.equal(
    doc.querySelector('link[rel="canonical"]')?.getAttribute("href"),
    url,
  );
  const schema = JSON.parse(doc.querySelector("#bb-game-schema").textContent);
  assert.equal(schema.inLanguage, language);
  assert.deepEqual(
    levels.map((level) => level.play),
    [url, url + "?band=g3_5"],
  );
  for (const { play, teaches } of levels) {
    const link = 'a[href="' + play.slice(origin.length) + '"]';
    assert(
      home.querySelector(link) && doc.querySelector(link),
      "Missing static link to " + play,
    );
    assert(
      doc.querySelector("main").textContent.includes(teaches) &&
        schema.teaches.includes(teaches),
    );
  }
}
console.log(
  "PASS bilingual catalog, schema, grade links and objectives without JavaScript",
);

const server = await preview({
  configFile: false,
  logLevel: "silent",
  preview: { host: "127.0.0.1", port: 0 },
});
const host = "http://127.0.0.1:" + server.httpServer.address().port;
let browser;
try {
  browser = await chromium.launch();
  async function fresh() {
    const context = await browser.newContext({ locale: "en-US" });
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    const session = await context.newCDPSession(page);
    await session.send("Network.enable");
    await session.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: 100,
      downloadThroughput: 200000,
      uploadThroughput: 100000,
    });
    return { context, page };
  }
  const coveUrl = "/try?game=qubit_cove";
  const tankUrl = "/try?band=g3_5";
  const featured = "/games/qubit-cove";
  const upper = featured + "?band=g3_5";
  const grove = "/games/lantern-grove";
  const urls = [
    upper,
    grove,
    "/",
    "/student-login",
    "/teacher-login",
    "/class-login",
    "/student/dashboard",
    "/try",
    coveUrl,
    tankUrl,
  ];
  for (const url of urls) {
    const { context, page } = await fresh();
    const requests = [];
    const errors = [];
    page.on("request", (r) => {
      if (r.url().includes("/assets/"))
        requests.push(new URL(r.url()).pathname);
    });
    page.on("pageerror", (e) => errors.push(e.message));
    // A school network can block external fonts; the featured game must still open.
    if (url === "/") {
      await page.addInitScript(() => {
        let sawMain = false;
        window.lostPrerenderedMain = false;
        new MutationObserver(() => {
          if (document.querySelector("#root main")) sawMain = true;
          else if (sawMain) window.lostPrerenderedMain = true;
        }).observe(document, { subtree: true, childList: true });
      });
      await page.route("https://fonts.googleapis.com/**", (route) =>
        route.abort("failed"),
      );
    }
    await page.goto(host + url, { waitUntil: "domcontentloaded" });
    const loaded = (pattern) => requests.some((path) => pattern.test(path));
    const coveEngine = /\/QubitCoveGame-[^/]+\.js$/;
    const tankEngine = /\/TankTrekGame-[^/]+\.js$/;
    const playTank = async () => {
      const start = page.getByRole("button", { name: /start mission/i });
      await start.waitFor();
      assert(
        !loaded(tankEngine),
        "The Tank Trek briefing must not load the maze",
      );
      await start.click();
      await page
        .getByRole("button", { name: "Forward", exact: true })
        .waitFor();
      assert(loaded(tankEngine), "Start Mission must load the maze");
      if (url === "/try" || url === tankUrl) {
        await page.setViewportSize({ width: 375, height: 667 });
        const buttons = page.getByRole("button", {
          name: /^(Forward|Turn Left|Turn Right)$/,
        });
        const boxes = await buttons.evaluateAll((nodes) =>
          nodes.map((node) => node.getBoundingClientRect().toJSON()),
        );
        assert.equal(boxes.length, 3);
        assert(
          boxes.every(
            (b) =>
              b.top === boxes[0].top &&
              b.left >= 0 &&
              b.right <= 375 &&
              b.width >= 44 &&
              b.height >= 44,
          ),
          "Keep all three tap targets on one row on phones",
        );
      }
    };

    if (url === "/" || url === coveUrl || url === upper) {
      if (url === "/") await page.locator("h1#hero-heading").waitFor();
      await page
        .getByRole("img", { name: "Qubit Cove island playground" })
        .waitFor();
      await page.getByRole("button", { name: "Jump", exact: true }).waitFor();
      assert(
        loaded(coveEngine),
        "The featured game must load its playable island",
      );
      assert(
        !loaded(tankEngine),
        "Qubit Cove must not download the Tank Trek maze",
      );
      if (url === "/") {
        assert.equal(
          await page.evaluate(() => window.lostPrerenderedMain),
          false,
          "The public content must remain visible while the first route downloads",
        );
        const fullScreen = page.getByRole("link", {
          name: "Open in full screen",
          exact: true,
        });
        assert.equal(await fullScreen.getAttribute("href"), featured);
        await page.getByRole("button", { name: "Grades 3–5" }).click();
        assert.equal(await fullScreen.getAttribute("href"), upper);
        await page.getByRole("button", { name: /Lantern Grove/ }).click();
        await page.locator(".lg-wild").first().waitFor();
        assert.equal(
          await fullScreen.getAttribute("href"),
          grove + "?band=g3_5",
        );
        assert.equal(await page.locator(".qc-game").count(), 0);
        assert(
          !loaded(tankEngine),
          "Changing featured games must not load Tank Trek",
        );
      }
      if (url === upper) {
        assert.equal(
          await page
            .getByRole("button", { name: "Grades 3–5" })
            .getAttribute("aria-pressed"),
          "true",
        );
      }
    } else if (url === grove) {
      await page.locator(".lg-wild").first().waitFor();
      assert(
        !loaded(coveEngine) && !loaded(tankEngine),
        "Lantern Grove loads independently",
      );
    } else if (url === "/try" || url === tankUrl) {
      await playTank();
      assert(
        !loaded(coveEngine),
        "Tank Trek shared links must not load Qubit Cove",
      );
    } else {
      if (url === "/class-login")
        await page.getByPlaceholder("ABC123").waitFor();
      if (url === "/teacher-login")
        await page.getByPlaceholder("teacher@school.com").waitFor();
      if (url === "/student-login" || url === "/student/dashboard") {
        await page.getByPlaceholder("Email address").waitFor();
        assert.equal(new URL(page.url()).pathname, "/student-login");
      }
      assert(
        !loaded(coveEngine) && !loaded(tankEngine),
        "Login must not load either game",
      );
    }
    const wrong = requests.filter((path) =>
      /\/(?:TeacherDashboard|GotchaGearsGame|RhymeRideGame|QuantumQuestGame|BiomeBuddy|Waterworks)-/.test(
        path,
      ),
    );
    assert.deepEqual(wrong, []);
    assert.deepEqual(errors, []);
    console.log("PASS constrained", url, "=>", new URL(page.url()).pathname);
    await context.close();
  }
  const { context, page } = await fresh();
  const failure = "**/assets/TeacherLogin-*.js";
  await page.route(failure, (route) => route.abort("failed"));
  await page.goto(host + "/teacher-login", { waitUntil: "domcontentloaded" });
  await page
    .getByRole("alert")
    .getByText(/couldn’t load this page/)
    .waitFor();
  await page.unroute(failure);
  await page.getByRole("button", { name: "Reload page" }).click();
  await page.getByPlaceholder("teacher@school.com").waitFor();
  console.log(
    "PASS failed route chunk shows recovery; Reload restores Teacher Login",
  );
  await context.close();
} finally {
  try {
    await browser?.close();
  } finally {
    await new Promise((resolve, reject) =>
      server.httpServer.close((error) => (error ? reject(error) : resolve())),
    );
  }
}
