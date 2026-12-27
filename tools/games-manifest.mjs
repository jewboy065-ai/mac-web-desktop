// Writes games/manifest.json: the files, sizes and short hashes of every downloadable game (read by js/games.js).
// Run it after adding or changing anything in games/:  node tools/games-manifest.mjs   (--check only reports whether it is current)
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const sha = (b) => crypto.createHash("sha1").update(b).digest("hex").slice(0, 10);
const walk = (d) => fs.readdirSync(path.join(root, d), { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))
  .flatMap((e) => (e.name.startsWith(".") ? [] : e.isDirectory() ? walk(d + "/" + e.name) : [d + "/" + e.name]));
const games = {};
const add = (id, files) => {
  const f = files.map((p) => { const b = fs.readFileSync(path.join(root, p)); return [p, b.length, sha(b)]; });
  games[id] = { v: sha(f.map((x) => x.join(":")).join("\n")), size: f.reduce((a, x) => a + x[1], 0), files: f };
};
for (const e of fs.readdirSync(path.join(root, "games"), { withFileTypes: true })) {
  if (!e.isDirectory()) continue;
  const files = walk("games/" + e.name);
  if (e.name === "arcade") files.forEach((p) => add("game-" + path.basename(p, ".html"), [p]));          // one file per game
  else if (e.name === "minecraft") files.forEach((p) => add("minecraft-" + path.basename(p, ".html"), [p])); // one file per version
  else if (e.name !== "melon") add(e.name, files);                                                        // melon: fetched through the server's mirror
}
const out = "{\n" + Object.keys(games).sort().map((k) => JSON.stringify(k) + ":" + JSON.stringify(games[k])).join(",\n") + "\n}\n";
const file = path.join(root, "games/manifest.json");
const old = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
if (process.argv.includes("--check")) { console.log(old === out ? "games/manifest.json is current" : "games/manifest.json is out of date: run node tools/games-manifest.mjs"); process.exit(old === out ? 0 : 1); }
fs.writeFileSync(file, out);
console.log(Object.keys(games).length + " games, " + (Object.values(games).reduce((a, g) => a + g.size, 0) / 1e6).toFixed(0) + " MB");
