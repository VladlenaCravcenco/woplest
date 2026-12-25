import { defineConfig } from "vite";
import { cpSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { localHttps } from "./local-https.mjs";
export default defineConfig(({command})=>({
  server:command==="serve"?{host:"127.0.0.1",port:5174,https:localHttps()}:undefined,
  publicDir: false,
  build: { rolldownOptions: { input: "app/index.html" } },
  plugins: [
    {
      name: "woplest-static",
      apply: "build",
      writeBundle(_, bundle) {
        for (const p of [
          "admin",
          "icons",
          "img",
          "terms",
          "privacy",
          "app/supabase.js",
          "index.html",
          "404.html",
          "manifest.webmanifest",
          "_headers",
          "Inter-LICENSE.txt",
        ])
          cpSync(p, "dist/" + p, { recursive: true });
        const files = Object.keys(bundle)
          .filter((k) => k.startsWith("assets/"))
          .map((k) => "/" + k);
        const sw = readFileSync("sw.js", "utf8");
        const page = readFileSync("dist/app/index.html", "utf8");
        const version = createHash("sha256")
          .update(page + files.join() + sw)
          .update(readFileSync("app/supabase.js"))
          .digest("hex")
          .slice(0, 12);
        writeFileSync(
          "dist/app/index.html",
          page.replace("__BUILD__", version),
        );
        writeFileSync(
          "dist/sw.js",
          sw
            .replace("__BUILD__", version)
            .replace("/* assets */", JSON.stringify(files).slice(1, -1)),
        );
      },
    },
  ],
}));
