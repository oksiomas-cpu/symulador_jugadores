// Тайная комната «Мафии» → один HTML-файл для Taller de Lengua (trainers/kurs-mafia1.html).
// Запуск: node scripts/build-taller-prep.mjs <путь к trainers/kurs-mafia1.html>
import { build } from "esbuild";
import fs from "fs";
const out = process.argv[2] || "dist-taller/kurs-mafia1.html";
const r = await build({ entryPoints: ["src/taller-prep-entry.jsx"], bundle: true, minify: true, format: "iife", write: false,
  outdir: "dist-taller", jsx: "automatic", loader: { ".js": "jsx" }, define: { "process.env.NODE_ENV": '"production"' } });
const js = r.outputFiles.find((f) => f.path.endsWith(".js")).text;
const css = (r.outputFiles.find((f) => f.path.endsWith(".css")) || { text: "" }).text;
const html = `<!DOCTYPE html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Curso de verbos · La sala secreta · Mafia</title>
<!-- Собрано из репозитория symulador_jugadores (src/MafiaPrep.jsx, src/mafiaPrep.js). Правки — там, потом пересборка. -->
<style>body{margin:0}${css}</style></head>
<body><div id="root"></div><script>${js.replace(/<\/script/gi, "<\\/script")}</script></body></html>
`;
fs.mkdirSync(out.replace(/\/[^/]+$/, ""), { recursive: true });
fs.writeFileSync(out, html);
console.log("ok", out, Math.round(html.length / 1024) + " KB");
