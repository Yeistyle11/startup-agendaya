// Toda la configuración sale de variables de entorno (Render); nunca del código.
function leerConfig(env = process.env) {
  return {
    variante: env.VARIANTE,
    databaseUrl: env.DATABASE_URL,
    origenesPermitidos: (env.CORS_ORIGIN || "")
      .split(",")
      .map((o) => o.trim().replace(/\/+$/, ""))
      .filter(Boolean),
    version: (env.RENDER_GIT_COMMIT || "local").slice(0, 7),
    puerto: Number(env.PORT || 3000),
  };
}

module.exports = { leerConfig };
