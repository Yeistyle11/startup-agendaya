const { Router } = require("express");
const { asincrono } = require("./middlewares/errores");
const { validarId } = require("./middlewares/validarId");

function crearRutas({ sistema, registros, variante }) {
  const r = Router();

  r.get("/", sistema.inicio);
  r.get("/salud", asincrono(sistema.salud));
  r.get("/api/meta", sistema.meta);

  r.get("/api/registros", asincrono(registros.listar));
  r.post("/api/registros", asincrono(registros.crear));
  r.get("/api/registros/:id", validarId, asincrono(registros.obtener));
  r.put("/api/registros/:id", validarId, asincrono(registros.actualizar));
  r.delete("/api/registros/:id", validarId, asincrono(registros.eliminar));

  if (variante.disponibilidad) r.get("/api/disponibilidad", asincrono(registros.disponibilidad));

  return r;
}

module.exports = { crearRutas };
