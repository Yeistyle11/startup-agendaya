// Composición de la API: arma las capas  rutas → controladores → servicios → repositorio → PostgreSQL.
//
//   GET    /salud                 estado de la API y de la base (health check de Render)
//   GET    /api/meta              nombre, colores y campos de la variante
//   GET    /api/registros         lista paginada (?pagina, ?limite, ?buscar, ?desde, ?<campo>)
//   GET    /api/registros/:id
//   POST   /api/registros
//   PUT    /api/registros/:id
//   DELETE /api/registros/:id
//   GET    /api/disponibilidad    solo variantes con agenda (AgendaYa): ?fecha=AAAA-MM-DD

const express = require("express");
const cors = require("cors");
const { crearRepositorio } = require("./datos/registrosRepositorio");
const { crearRegistrosServicio } = require("./servicios/registrosServicio");
const { crearRegistrosControlador } = require("./http/controladores/registrosControlador");
const { crearSistemaControlador } = require("./http/controladores/sistemaControlador");
const { crearRutas } = require("./http/rutas");
const { rutaNoEncontrada, manejarErrores } = require("./http/middlewares/errores");

// `repositorio` se puede inyectar (pruebas); por defecto se arma sobre `db`.
function crearApp({ variante, db, repositorio = db ? crearRepositorio(db, variante) : null, origenesPermitidos = [], version = "local" }) {
  const servicio = crearRegistrosServicio(repositorio, variante);

  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "20kb" }));
  app.use(
    cors({
      origin: origenesPermitidos.length ? origenesPermitidos : "*",
      methods: ["GET", "POST", "PUT", "DELETE"],
      maxAge: 86400,
    })
  );

  app.use(
    crearRutas({
      variante,
      sistema: crearSistemaControlador({ variante, db, origenesPermitidos, version }),
      registros: crearRegistrosControlador(servicio, variante),
    })
  );

  app.use(rutaNoEncontrada);
  app.use(manejarErrores);
  return app;
}

module.exports = { crearApp };
