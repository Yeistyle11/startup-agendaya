class ErrorApp extends Error {
  constructor(estado, mensaje, detalles) {
    super(mensaje);
    this.estado = estado;
    this.detalles = detalles;
  }
}

const noEncontrado = () => new ErrorApp(404, "No existe un registro con ese id");
const sinBaseDeDatos = () => new ErrorApp(503, "La API no tiene base de datos: falta DATABASE_URL en Render");

module.exports = { ErrorApp, noEncontrado, sinBaseDeDatos };
