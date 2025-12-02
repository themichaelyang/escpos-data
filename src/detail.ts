import "bun"

let commands = await Bun.file("data/commands.json").json()
