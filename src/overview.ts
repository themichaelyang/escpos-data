import puppeteer from "puppeteer-core"
import "bun"

const browser = await puppeteer.launch({
  executablePath:
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: false,
})

const page = await browser.newPage()
await page.goto(
  "https://download4.epson.biz/sec_pubs/pos/reference_en/escpos/commands.html",
)

try {
  await page.waitForSelector("#btnTermAgree", { timeout: 30000 })
  await page.click("#btnTermAgree")
  console.log("Button clicked")
} catch (error) {
  console.error("Button not found")
}

function table(arr: { url?: string; text?: string }[][]) {
  const headers = arr[0]!.map((header) => header.text!.trim())
  // Remove the header and the (*): "Obsolete Command" row
  return arr.slice(1, -1).map((row) => {
    return headers.reduce(
      (acc, header, index) => {
        if (index in row) {
          acc[header] = row[index]!.text!.trim()

          if (row[index]!.url) {
            acc["Link"] = row[index]!.url
          }
        }
        return acc
      },
      {} as Record<string, string>,
    )
  })
}

const rows = await page.evaluate(() => {
  return Array.from(document.querySelectorAll("tr")).map((row) =>
    Array.from(row.querySelectorAll("th, td")).map((cell) => {
      const url = cell.querySelector("a")?.href
      const text = cell.textContent
      return { url, text }
    }),
  )
})

Bun.write("data/commands.json", JSON.stringify(table(rows)))
