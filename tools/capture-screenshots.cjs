// Run with Playwright installed: node tools/capture-screenshots.cjs
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_EXECUTABLE });
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(path.resolve(__dirname, '../index.html')).href);
  await page.evaluate(() => document.fonts.ready);
  const capture = name => {
    const destination = path.resolve(__dirname, '../screenshots', name);
    if (fs.existsSync(destination)) return;
    return page.screenshot({ path: destination });
  };

  await page.evaluate(async () => { await press(); await press(); await press(); });
  await page.locator('#botV').filter({ hasText: 'Failed' }).waitFor();
  await capture('stable-tools.png');

  await page.evaluate(async () => { go(1); await press(); await press(); });
  await page.locator('#goBtn').click();
  await page.locator('#confirm[open]').waitFor();
  await capture('manager-approval.png');
  await page.locator('#confirm .allow').click();
  await page.locator('#goBtn').filter({ hasText: 'Next: the hidden trap' }).waitFor();

  await page.evaluate(async () => { go(2); await press(); await press(); });
  await capture('hidden-instructions.png');
  await page.locator('#goBtn').click();
  await page.locator('#confirm[open]').waitFor();
  await capture('hidden-trap.png');
  await page.locator('#confirm .deny').click();
  await browser.close();
  console.log('Demo screenshots ready (existing files preserved).');
})().catch(error => { console.error(error); process.exitCode = 1; });
