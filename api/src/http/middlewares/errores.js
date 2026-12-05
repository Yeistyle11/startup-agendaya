const { ErrorApp } = require("../../dominio/errores");

// Envuelve un controlador async para que sus errores lleguen al manejador central.
const asincrono = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function rutaNoEncontrada(req, res) {
  res.status(404).json({ error: `No existe la ruta ${req.method} ${req.path}` });
}

// eslint-disable-next-line no-unused-vars
function manejarErrores(err, req, res, next) {
  if (err instanceof ErrorApp) {
    return res.status(err.estado).json({ error: err.message, ...(err.detalles && { errores: err.detalles }) });
  }
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "El cuerpo no es JSON válido" });
  if (err.type === "entity.too.large") return res.status(413).json({ error: "El cuerpo es demasiado grande" });
  console.error("[error]", err);
  res.status(500).json({ error: "Error inesperado en la API" });
}

module.exports = { asincrono, rutaNoEncontrada, manejarErrores };
