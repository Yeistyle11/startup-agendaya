function crearSistemaControlador({ variante, db, origenesPermitidos, version }) {
  return {
    inicio(req, res) {
      res.json({ mensaje: `API de ${variante.nombre}. Prueba /salud o /api/registros` });
    },

    // Siempre 200: la API está viva aunque la base falle (así Render no la reinicia en bucle).
    async salud(req, res) {
      let baseDeDatos = "sin configurar (falta DATABASE_URL)";
      if (db) {
        try {
          await db.consultar("select 1");
          baseDeDatos = "conectada";
        } catch (err) {
          baseDeDatos = `sin conexión: ${err.message}`;
        }
      }
      res.set("Cache-Control", "no-store").json({
        estado: "ok",
        variante: variante.id,
        version,
        baseDeDatos,
        cors: origenesPermitidos.length ? origenesPermitidos : "abierto a cualquier origen",
      });
    },

    meta(req, res) {
      const { tabla: _tabla, orden: _orden, ...publico } = variante;
      res.set("Cache-Control", "public, max-age=300").json(publico);
    },
  };
}

module.exports = { crearSistemaControlador };
