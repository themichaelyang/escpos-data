import "bun"
import { openPage } from "./web"
import { sleep } from "bun"

type CommandOverview = {
  Link: string
  Command: string
  Description: string
  Category: string
  [key: string]: string | Object
}

const commands: Array<CommandOverview> =
  await Bun.file("data/commands.json").json()

let filesWritten = 0
const browsers: any[] = []

process.on("SIGINT", async () => {
  console.log("\nClosing browsers...")
  for (const browser of browsers) {
    await browser.close()
  }
  process.exit(0)
})

let results = commands.slice(10, 20).map(async (command) => {
  const url = command["Link"]

  console.log(`Handling [${command["Command"]}]: ${command["Description"]}`)

  await sleep(Math.random() * 5000)
  const { browser, page } = await openPage(url)
  browsers.push(browser)

  let parsed = await page.evaluate(() => {
    let getTitle = (el: Element) =>
      el.querySelector("h2")!.textContent.slice(1, -1) // trim surrounding brackets
    let getContent = (el: Element) => el.querySelectorAll(":scope > *:not(h2)") // get only immediate children to prevent dupes

    const sectionElements = document.querySelectorAll(".Header2")
    const sections = Array.from(sectionElements).map((el) => {
      return {
        title: getTitle(el),
        content: getContent(el),
      }
    })

    const parseFormatTable = (table: Element) => {
      const rows = Array.from(table.querySelectorAll("tr"))

      return rows.map((row) => {
        const cells = Array.from(row.querySelectorAll("td"))

        // First cell is the type (ASCII, Hex, Decimal)
        const type = cells[0]?.textContent?.trim() || ""

        // Rest of the cells are the format
        const format = cells
          .slice(1)
          .map((cell) => {
            const text = cell.textContent?.trim() || ""

            // Skip empty cells and nbsp
            if (text === "" || text === "\u00A0") return null

            // Check if this is a parameter
            const hasParameter = cell.querySelector(".parameter") !== null
            if (hasParameter) return { parameter: text }

            // Prefix hex values with 0x
            if (type === "Hex") return "0x" + text
            // Convert decimal to number
            if (type === "Decimal") return parseInt(text, 10)

            return text
          })
          .filter((item) => item !== null) // Remove nulls (empty cells)

        return {
          type,
          format,
        }
      })
    }

    return sections.map((section) => {
      let out: any = {
        title: section.title,
        content: Array.from(section.content)
          .map((el) => el.innerHTML)
          .join("\n")
          .replace(/\n\s\s\s+/g, "\n"),
      }

      if (section.title == "Format") {
        const table = Array.from(section.content).find((el) => {
          return el.querySelector("table") !== null
        })

        if (table === undefined) throw new Error("Table not found")
        out["formats"] = parseFormatTable(table)
      }

      if (section.title == "Name") {
        out["content"] = Array.from(section.content)
          .map((el) => el.textContent)
          .join("\n")
          .trim()
      }

      return out
    })
  })

  command["Details"] = parsed

  // Sanitize filename by replacing slashes
  const sanitizeFilename = (name: string) => {
    return name.replace(/\//g, " or ")
  }

  let fileName = `data/command/${sanitizeFilename(command["Category"])}/${sanitizeFilename(command["Description"])}.json`
  console.log(`Writing to ${fileName}`)

  let file = await Bun.write(fileName, JSON.stringify(command))
  await browser.close()

  filesWritten += 1
  console.log(`${filesWritten} files written`)

  return file
})

await Promise.all(results)
console.log(`Done! ${filesWritten} total files written`)
process.exit(0)
