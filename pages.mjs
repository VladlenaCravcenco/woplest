// Подгоняет готовую сборку под адрес вида https://имя.github.io/репозиторий/ (GitHub Pages).
// Обычную сборку для корня домена не меняет: запускается только из npm run build:pages.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
const base = "/woplest";
const rooted =
  /(["'`(])\/(?=(?:app|admin|assets|icons|img|privacy|terms)(?:\/|["'`])|sw\.js|manifest\.webmanifest)/g;
for (const file of readdirSync("dist", { recursive: true })) {
  if (!/\.(html|js|css|webmanifest)$/.test(file) || file === "app/supabase.js")
    continue;
  const path = "dist/" + file;
  let text = readFileSync(path, "utf8").replace(rooted, `$1${base}/`);
  if (file.endsWith(".html"))
    text = text
      .replaceAll('href="/"', `href="${base}/"`)
      .replaceAll("/^\\/img\\/", `/^\\${base}\\/img\\/`)
      .replace(/<head>/, '<head><meta name="robots" content="noindex">');
  if (file.endsWith(".webmanifest"))
    text = text.replace(/("scope":\s*)"\/"/, `$1"${base}/"`);
  writeFileSync(path, text);
}
