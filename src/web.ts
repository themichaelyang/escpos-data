import puppeteer from "puppeteer-core"

export async function openPage(url: string) {
  const browser = await puppeteer.launch({
    executablePath:
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    headless: false,
  })

  const page = await browser.newPage()
  await page.goto(url)

  try {
    await page.waitForSelector("#btnTermAgree", { timeout: 30000 })
    await page.click("#btnTermAgree")
    console.log("Button clicked")
  } catch (error) {
    console.error("Button not found")
  }

  return page
}
