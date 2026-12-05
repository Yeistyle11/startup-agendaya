// Reglas de validación de un registro. Lista vacía = el registro está bien.
// En la Misión 4 se rompe este archivo a propósito para ver cómo GitHub Actions frena el despliegue.

function fechaValida(texto) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
  const d = new Date(`${texto}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === texto;
}

// Render corre en UTC: "hoy" se calcula en la zona del negocio.
function hoyEn(zona = process.env.ZONA_HORARIA || "America/Bogota") {
  return new Intl.DateTimeFormat("en-CA", { timeZone: zona }).format(new Date());
}

const vacio = (valor) => valor === undefined || valor === null || String(valor).trim() === "";

function validar(variante, datos, opciones = {}) {
  const errores = [];
  const entrada = datos || {};

  for (const campo of variante.campos) {
    const valor = entrada[campo.nombre];

    if (vacio(valor)) {
      if (campo.requerido) errores.push(`"${campo.etiqueta}" es obligatorio`);
      continue;
    }

    if (campo.tipo === "texto" && String(valor).length > 120) {
      errores.push(`"${campo.etiqueta}" admite máximo 120 caracteres`);
    }
    if (campo.tipo === "parrafo" && String(valor).length > 1000) {
      errores.push(`"${campo.etiqueta}" admite máximo 1000 caracteres`);
    }
    if (campo.tipo === "opcion" && !campo.opciones.includes(valor)) {
      errores.push(`"${campo.etiqueta}" debe ser una de: ${campo.opciones.join(", ")}`);
    }
    if (campo.tipo === "fecha") {
      if (!fechaValida(String(valor))) {
        errores.push(`"${campo.etiqueta}" debe ser una fecha real con formato AAAA-MM-DD`);
      } else if (campo.noPasado && String(valor) < (opciones.hoy || hoyEn())) {
        errores.push(`"${campo.etiqueta}" no puede estar en el pasado`);
      }
    }
    if (campo.tipo === "numero") {
      const n = Number(valor);
      if (!Number.isInteger(n)) errores.push(`"${campo.etiqueta}" debe ser un número entero`);
      else if (campo.minimo !== undefined && n < campo.minimo) errores.push(`"${campo.etiqueta}" debe ser mínimo ${campo.minimo}`);
      else if (campo.maximo !== undefined && n > campo.maximo) errores.push(`"${campo.etiqueta}" debe ser máximo ${campo.maximo}`);
    }
  }

  return errores;
}

// Deja solo los campos conocidos de la variante, ya normalizados.
function limpiar(variante, datos) {
  const limpio = {};
  for (const campo of variante.campos) {
    const valor = (datos || {})[campo.nombre];
    if (vacio(valor)) continue;
    limpio[campo.nombre] = campo.tipo === "numero" ? Number(valor) : String(valor).trim();
  }
  return limpio;
}

module.exports = { validar, limpiar, fechaValida, hoyEn };
