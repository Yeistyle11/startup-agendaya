const { leerConfig } = require("./config");
const { crearApp } = require("./app");
const { crearBaseDeDatos } = require("./datos/db");
const { elegirVariante } = require("./dominio/variantes");

const config = leerConfig();
const variante = elegirVariante(config.variante);
const db = crearBaseDeDatos(config.databaseUrl);

const servidor = crearApp({ variante, db, origenesPermitidos: config.origenesPermitidos, version: config.version })
  .listen(config.puerto, "0.0.0.0", () => {
    console.log(`${variante.nombre} escuchando en el puerto ${config.puerto} (versión ${config.version})`);
    if (!db) console.warn("[aviso] Falta DATABASE_URL: la API responde pero no puede guardar datos");
  });

// Render envía SIGTERM en cada despliegue: cerramos peticiones y conexiones antes de salir.
function apagar(senal) {
  console.log(`[${senal}] apagando…`);
  servidor.close(async () => {
    await db?.cerrar().catch(() => {});
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}
process.on("SIGTERM", () => apagar("SIGTERM"));
process.on("SIGINT", () => apagar("SIGINT"));
