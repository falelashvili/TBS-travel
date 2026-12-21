const fs = require("node:fs");
const path = require("node:path");

// Publish only browser files. Keep the tour database behind the API.
fs.mkdirSync("dist", { recursive: true });
for (const file of [
  "index.html", "admin.html", "styles.css", "motion.css", "preview.css",
  "admin.css", "search-data.js", "travel-ui.js", "motion.js", "preview.js",
  "water.js", "admin.js", "assets", "photo-credits.txt"
]) {
  fs.cpSync(file, path.join("dist", file), { recursive: true });
}