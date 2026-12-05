// Build de Vercel (npm run build): copia sitio/ a dist/ y genera dist/config.js con API_URL.
// La URL de la API vive en una variable de entorno, no en el código.

const fs = require("fs");
const path = require("path");

const origen = path.join(__dirname, "sitio");
const destino = path.join(__dirname, "dist");

fs.rmSync(destino, { recursive: true, force: true });
fs.cpSync(origen, destino, { recursive: true });

const apiUrl = (process.env.API_URL || "").trim().replace(/\/+$/, "");
const version = (process.env.VERCEL_GIT_COMMIT_SHA || "local").slice(0, 7);

fs.writeFileSync(
  path.join(destino, "config.js"),
  `window.CONFIG = ${JSON.stringify({ API_URL: apiUrl, VERSION: version }, null, 2)};\n`
);

if (!apiUrl) {
  console.warn("[aviso] Falta la variable API_URL: el sitio se publica, pero no sabrá dónde está tu API.");
} else {
  console.log(`Sitio listo en dist/ · API_URL = ${apiUrl} · versión ${version}`);
}
