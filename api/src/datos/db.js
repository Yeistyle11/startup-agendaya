const { Pool, types } = require("pg");

// DATE llega como texto "2026-12-24", sin zona horaria.
types.setTypeParser(1082, (valor) => valor);
// BIGINT (ids, count) como número: pg los entrega como texto por defecto.
types.setTypeParser(20, (valor) => Number(valor));

const esLocal = (url) => /@(localhost|127\.0\.0\.1)[:/]/.test(url);

function crearBaseDeDatos(urlConexion) {
  if (!urlConexion) return null;

  const pool = new Pool({
    connectionString: urlConexion,
    ssl: esLocal(urlConexion) ? false : { rejectUnauthorized: false }, // Supabase exige SSL
    max: 3, // límite del plan gratuito
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 8_000,
    statement_timeout: 10_000,
    keepAlive: true,
  });

  // Sin esto, un corte de la base de datos tumba la API.
  pool.on("error", (err) => console.error("[base de datos]", err.message));

  return {
    consultar: (sql, valores) => pool.query(sql, valores),
    cerrar: () => pool.end(),
  };
}

module.exports = { crearBaseDeDatos };
