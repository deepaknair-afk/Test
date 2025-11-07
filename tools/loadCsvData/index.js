import puppeteer from "puppeteer";
import fs from "fs";
import path from "path";

export default async function handler(input, context) {
  const downloadDir = path.resolve("/app/node_modules/@minded-ai/mindedjs/dist/browserTask");
  const url = "https://dev.prm.deel.wtf/data-changes?country=AT&status=NOT_UPDATED";

  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();

  try {
    await page.goto(url, { waitUntil: "networkidle2", timeout: 60000 });

    // Wait for the table to load
    await page.waitForSelector("table", { timeout: 60000 });

    // Click "Generate CSV"
    const button = await page.$x("//button[contains(., 'Generate CSV')]");
    if (button.length > 0) await button[0].click();

    // Wait a few seconds for download to complete
    await new Promise((r) => setTimeout(r, 8000));

    // Find downloaded file
    const files = fs.readdirSync(downloadDir).filter(f => f.endsWith(".csv"));
    const newestFile = files
      .map(f => ({ name: f, time: fs.statSync(path.join(downloadDir, f)).mtime }))
      .sort((a, b) => b.time - a.time)[0];

    if (!newestFile) throw new Error("No CSV file found after download.");

    const filePath = path.join(downloadDir, newestFile.name);

    await browser.close();

    return {
      file_path: filePath,
      status: "✅ PRM CSV successfully downloaded."
    };
  } catch (err) {
    await browser.close();
    return {
      file_path: null,
      status: `❌ Unable to proceed: ${err.message}`
    };
  }
}
