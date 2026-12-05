const { ErrorApp } = require("../dominio/errores");

// Traduce errores de PostgreSQL a errores de la aplicación con mensajes entendibles.
function traducirErrorPg(err, variante) {
  if (err instanceof ErrorApp || !err.code) return err;
  console.error("[base de datos]", err.code, err.message);

  switch (err.code) {
    case "23505":
      return new ErrorApp(409, variante.mensajeDuplicado || "Ese registro ya existe");
    case "22007":
    case "22008":
      return new ErrorApp(400, "La fecha no es válida");
    case "22P02":
    case "23502":
    case "23514":
      return new ErrorApp(400, "Algún dato no cumple las reglas de la base de datos");
    case "42P01":
      return new ErrorApp(500, `La tabla "${variante.tabla}" no existe. ¿Ejecutaste db/${variante.id}.sql en Supabase? ¿VARIANTE en Render coincide con tu idea?`);
    case "28P01":
      return new ErrorApp(500, "Supabase rechazó la contraseña. Revisa DATABASE_URL en Render.");
    default:
      return new ErrorApp(500, `Error de la base de datos: ${err.message}`);
  }
}

module.exports = { traducirErrorPg };
