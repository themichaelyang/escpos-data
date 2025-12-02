import puppeteer from "puppeteer-core"
import { openPage } from "./web"
import "bun"

let { browser, page } = await openPage(
  "https://download4.epson.biz/sec_pubs/pos/reference_en/escpos/commands.html",
)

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

const arr = table(rows)
const filename = "data/commands.json"
Bun.write(filename, JSON.stringify(arr))
console.log(`${arr.length} commands written to ${filename}`)
