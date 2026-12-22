const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8");
const data = (name, kind) =>
  "data:" + kind + ";base64," + fs.readFileSync(path.join(__dirname, name)).toString("base64");
const artwork = Object.fromEntries(
  fs
    .readdirSync(path.join(__dirname, "art"))
    .filter((f) => f.endsWith(".png"))
    .map((f) => [f.slice(0, -4), data("art/" + f, "image/png")]),
);
assert.equal(Object.keys(artwork).length, 7);
let css = read("style.css").replace(
  /url\(["']?(fonts\/[\w-]+\.woff2)["']?\)/g,
  (_, f) => "url(" + data(f, "font/woff2") + ")",
);
css = css.replace(/url\(["']?art\/(night|walk)\.png["']?\)/g, (_, name) => "var(--" + name + "-img)");
const js = read("engine.js") + "\n" + read("game.js");
const prelude =
  "window.inlineGameArt=" +
  JSON.stringify(artwork) +
  ';for(const key of ["night","walk"]){const raw=atob(window.inlineGameArt[key].split(",")[1]);const bytes=new Uint8Array(raw.length);for(let j=0;j<raw.length;j++)bytes[j]=raw.charCodeAt(j);const url=URL.createObjectURL(new Blob([bytes],{type:"image/png"}));window.inlineGameArt[key]=url;document.documentElement.style.setProperty("--"+key+"-img","url("+url+")");}';
const credits = ["anton", "barlow", "ibm-plex-mono"]
  .map((n) => read("fonts/" + n + "-LICENSE.txt"))
  .join("\n");
let html = read("index.html")
  .replace(/<link\s+rel="stylesheet"\s+href="style.css"\s*\/?>/, () => "<style>" + css + "</style>")
  .replace(
    /<script src="engine.js"><\/script>\s*<script src="game.js"><\/script>/,
    () => "<script>" + prelude + "\n" + js + "</script>",
  )
  .replace("</body>", () => "<!--\n" + credits + "\n-->\n</body>");
assert(!html.includes('src="game.js"') && !html.includes('href="style.css"'));
assert.equal((html.match(/data:image\/png;base64,/g) || []).length, 7);
assert.equal((html.match(/data:font\/woff2;base64,/g) || []).length, 5);
assert(html.includes("var(--night-img)") && html.includes("var(--walk-img)"));
new Function(html.split("<script>")[1].split("</script>")[0]);
const target = path.resolve(__dirname, "../5-Percent-Left.html");
fs.writeFileSync(target, html);
console.log("Portable HTML verified", target, fs.statSync(target).size);
