const { ErrorApp } = require("../../dominio/errores");

function validarId(req, res, next) {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) return next(new ErrorApp(400, "El id debe ser un número entero positivo"));
  req.id = id;
  next();
}

module.exports = { validarId };
