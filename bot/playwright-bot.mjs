// The real thing: a Playwright script with the same selectors as the on-stage "Selector bot".
// Run it in a second window during Act 1 to prove the on-stage bot isn't rigged.
//
//   npm install playwright && npx playwright install chromium
//   node bot/playwright-bot.mjs
//
// Then apply chaos (shuffle, Hindi, popup...) on the stage and run it again.
import { chromium } from 'playwright';

const URL = process.env.STAGE_URL || 'http://localhost:3000';
const browser = await chromium.launch({ headless: false, slowMo: 400 });
const page = await browser.newPage();
page.setDefaultTimeout(3000);
await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 15000 });

const steps = [
  ['click #nav-leave',           () => page.click('#nav-leave')],
  ['fill #leave-start',          () => page.fill('#leave-start', '2026-12-22')],
  ['fill #leave-end',            () => page.fill('#leave-end', '2026-12-24')],
  ['fill #leave-reason',         () => page.fill('#leave-reason', 'Family function')],
  ['click text=Submit request',  () => page.click('text=Submit request')],
];

// Note: this browser has its own copy of the page, so apply chaos in THIS window
// (press 1 to 5 on the page) or set it up before running.
console.log('Press 1-5 in the bot window now to add chaos. Starting in 5 seconds...');
await page.waitForTimeout(5000);

for (const [i, [label, run]] of steps.entries()) {
  try { await run(); console.log(`  ✓ step ${i + 1}: ${label}`); }
  catch (e) { console.log(`  ✗ step ${i + 1}: ${label}\n    ${e.message.split('\n')[0]}`); break; }
}
await page.waitForTimeout(3000);
await browser.close();
