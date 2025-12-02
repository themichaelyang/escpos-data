import puppeteer from "puppeteer-core"

let browserInstance: any = null

export async function getBrowser() {
  if (!browserInstance) {
    browserInstance = await puppeteer.launch({
      executablePath: process.env.CHROME_PATH,
      headless: false,
    })
  }
  return browserInstance
}

export async function openPage(url: string) {
  const browser = await getBrowser()

  const page = await browser.newPage()
  console.log(`Visiting ${url}`)
  await page.goto(url)

  try {
    await page.waitForSelector("#btnTermAgree", { timeout: 30000 })
    await page.click("#btnTermAgree")
    console.log("Button clicked")
  } catch (error) {
    console.error("Button not found")
  }

  return { browser, page }
}
