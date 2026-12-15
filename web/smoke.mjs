import { preview } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4198, strictPort: true },
});
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 } });
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e);
    console.error(e);
  });
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  // Seed only the served test copy. All turns still go through the UI.
  await page.route("**/assets/index-*.js", async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      body: (await response.text()).replace(
        "Game(CampusRandom())",
        "Game(CampusRandom(2))",
      ),
    });
  });
  await page.goto("http://127.0.0.1:4198");
  const shot = async (name) => page.screenshot({ path: name + ".jpg" });
  const press = async (k) => page.keyboard.press(k);
  await page
    .locator("button")
    .first()
    .waitFor({ timeout: 20000 })
    .catch(async () => {
      console.log(await page.locator("main").innerText());
      await shot("error");
      throw Error("loading");
    });
  async function panelFits() {
    const bounds = await page.locator("main").boundingBox();
    const view = page.viewportSize();
    assert.ok(bounds && view && bounds.x >= -1 && bounds.y >= -1 &&
      bounds.x + bounds.width <= view.width + 1 && bounds.y + bounds.height <= view.height + 1,
      "Journal must fit inside the viewport");
  }
  assert.equal(await page.locator("main button").count(),5);
  assert.equal(await page.locator("main").getAttribute("data-phase"),"character_selection");
  assert.ok(await page.locator("canvas").isVisible());
  const canvas=await page.locator("canvas").evaluate(c=>({width:c.width,height:c.height}));
  assert.ok(canvas.width>400 && canvas.height>300,"Renderer should have a usable framebuffer");
  await panelFits();
  await shot("intro");
  await page.setViewportSize({width:640,height:560});
  await panelFits();
  await shot("intro-narrow");
  await page.setViewportSize({width:960,height:640});
  await press("5");
  await page.locator("aside .area-name").waitFor();
  assert.match(await page.locator("aside").innerText(),/16 knowledge/);
  assert.equal(await page.locator("header .knowledge-track").count(),1);
  await panelFits();
  await press("r");
  assert.match(await page.locator("header").innerText(), /8\/8/);
  await shot("walk");
  await page.keyboard.down("w");
  await page.waitForFunction(
    () => document.querySelector("button").textContent.includes("Debate"),
    null,
    { timeout: 12000 },
  );
  await page.keyboard.up("w");
  await press("e");
  assert.equal(await page.locator("main").getAttribute("data-phase"),"combat");
  await panelFits();
  await shot("fight");
  await press("u");
  assert.match(await page.locator("header").innerText(), /9\/8/);
  await page.waitForFunction(() =>
    document.querySelector("button").textContent.includes("Debate"),
  );
  // Play actual random encounters, retreating from tougher students.
  const result = await page.evaluate(() => {
    const click = (k) =>
      document.querySelector('[data-key="' + k + '"]').click();
    for (let i = 0; i < 500; i++) {
      const title = document.querySelector("h2")?.textContent || "";
      if (title.includes("Professor")) return title;
      if (title.includes("Rekt")) return title;
      const k = Number(
        document.querySelector("header").textContent.match(/(\d+)\//)[1],
      );
      const hp = Number(title.match(/\d+/)?.[0]);
      click(!hp ? "e" : hp <= Math.max(1, Math.floor(k / 4)) ? "a" : "f");
    }
    return "timeout";
  });
  console.log(result, errors);
  assert.match(result, /Professor/);
  assert.equal(await page.locator("main").getAttribute("data-phase"),"boss_combat");
  await panelFits();
  await shot("boss");
  await press("u");
  assert.match(await page.locator("main").innerText(), /THE END/);

  await page.locator('[data-key="reset"]').click();
  await press("1");
  await page.keyboard.down("w");
  await page.waitForFunction(() =>
    document.querySelector("button").textContent.includes("Debate"),
  );
  await page.waitForFunction(() =>
    document.querySelector("button").textContent.includes("Explore"),
  );
  await page.keyboard.up("w");
  await page.keyboard.down("a");
  await page
    .waitForFunction(
      () => document.querySelector("button").textContent.includes("Borrow"),
      null,
      { timeout: 8000 },
    )
    .catch(async (err) => {
      await shot("stuck");
      throw err;
    });
  await page.keyboard.up("a");
  await press("e");
  assert.equal(await page.locator("main").getAttribute("data-phase"),"book_selection");
  await panelFits();
  await shot("library");
  await press("3");
  await press("b");
  assert.match(await page.locator("main").innerText(), /Deutsch/);
  console.log("Library and ending passed");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.httpServer.close();
}
