import { chromium } from 'playwright-core';
import path from 'node:path';

const OUT = path.resolve('demo-assets');
const URL = 'http://localhost:5190/';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
});

// 1. Capture crisp 1440x900 2x screenshots + record clean 1440x860 demo video
const context = await browser.newContext({
  viewport: { width: 1440, height: 860 },
  deviceScaleFactor: 2,
  recordVideo: {
    dir: path.join(OUT, 'raw-video'),
    size: { width: 1440, height: 860 },
  },
});

const page = await context.newPage();
await page.goto(URL, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
await wait(1200);

// Screenshot Step 1 (initial)
await page.screenshot({ path: path.join(OUT, '01_Step1_Guest_PreStay.png') });

// Interactive video beat 1: click breakfast tile + pause so audience reads
await wait(1500);
await page.getByText('ไข่กระทะ & ครัวซองต์').click();
await wait(1200);
await page.getByText('Travel Light:').click();
await wait(900);
await page.getByText('Travel Light:').click();
await wait(1200);

// Submit Step 1 -> transitions to Step 2
await page.getByRole('button', { name: /ยืนยันให้ครัว/ }).click();
await wait(1600);

// Beat 2: Feed Nong PorDee (Banana -> Sugarcane -> Simulate Next Stay -> Lv.3!)
await page.getByText('กล้วยน้ำว้าสะเมิง').click();
await wait(1400);
await page.getByText('อ้อยอินทรีย์เชียงใหม่').click();
await wait(1400);
await page.getByRole('button', { name: /จำลองการเข้าพักรอบหน้า/ }).click();
await wait(1600);
await page.getByText('แตงโมท้องถิ่น').click();
await wait(1500);

// Redeem local Chiang Mai drip coffee
const redeemBtn = page.getByRole('button', { name: '100 pts' });
if (await redeemBtn.isVisible()) {
  await redeemBtn.click();
  await wait(1400);
}
// Screenshot Step 2 (Lv.3 Golden Elephant + Redeemed Local Coffee!)
await page.screenshot({ path: path.join(OUT, '02_Step2_Elephant_LocalSupport.png') });
await wait(1200);

// Beat 3: Go to Step 3 (Hotel Kitchen & Housekeeping + LINE)
await page.getByRole('button', { name: /ดูผลที่ครัวโรงแรม/ }).click();
await wait(1800);
await page.getByRole('button', { name: /วันฝนตก/ }).click();
await wait(1800);
await page.getByRole('button', { name: /ยี่เป็ง/ }).click();
await wait(1800);

// Approve Food-Safety Gate + Log Leftovers
await page.getByRole('button', { name: /Human Food-Safety Gate/ }).click();
await wait(1400);
await page.getByRole('button', { name: /บันทึก & ปรับพรุ่งนี้/ }).click();
await wait(1500);

// Screenshot Step 3 (Yi Peng + Chef Approved + Calibrated!)
await page.screenshot({ path: path.join(OUT, '03_Step3_Hotel_Kitchen_LINE.png') });
await wait(1200);

// Beat 4: Go to Step 4 (C03 Business Model & 14-Day Pilot)
await page.getByRole('button', { name: /4\. C03 ROI/ }).click();
await wait(1800);
await page.getByRole('button', { name: 'โรงแรมบูทีค 30 ห้อง' }).click();
await wait(1400);
await page.getByRole('button', { name: 'โรงแรมบูทีค 80 ห้อง' }).click();
await wait(1400);
await page.getByRole('button', { name: 'โรงแรมบูทีค 45 ห้อง' }).click();
await wait(1800);

// Screenshot Step 4 (45 Rooms Clean ROI + 3-Phase Pilot)
await page.screenshot({ path: path.join(OUT, '04_Step4_C03_ROI_Pilot.png') });
await wait(1800);

const videoPath = await page.video().path();
await context.close();
await browser.close();
console.log('VIDEO_RAW:', videoPath);
