const { validar, limpiar, fechaValida } = require("../dominio/validar");
const { ErrorApp, noEncontrado, sinBaseDeDatos } = require("../dominio/errores");

const LIMITE_POR_DEFECTO = 20;
const LIMITE_MAXIMO = 100;

// Reglas de negocio del CRUD. No sabe nada de HTTP ni de SQL.
function crearRegistrosServicio(repositorio, variante) {
  const campoFecha = variante.campos.find((c) => c.tipo === "fecha");

  const repo = () => {
    if (!repositorio) throw sinBaseDeDatos();
    return repositorio;
  };

  const validarODetener = (datos) => {
    const errores = validar(variante, datos);
    if (errores.length) throw new ErrorApp(400, errores.join(". "), errores);
    return limpiar(variante, datos);
  };

  const exigirFecha = (valor, nombre) => {
    if (!fechaValida(String(valor))) throw new ErrorApp(400, `"${nombre}" debe tener el formato AAAA-MM-DD`);
    return String(valor);
  };

  return {
    async listar(consulta = {}) {
      const limite = Math.min(Math.max(parseInt(consulta.limite, 10) || LIMITE_POR_DEFECTO, 1), LIMITE_MAXIMO);
      const pagina = Math.max(parseInt(consulta.pagina, 10) || 1, 1);

      const filtros = {};
      for (const campo of variante.campos) {
        const valor = consulta[campo.nombre];
        if (valor === undefined || valor === "") continue;
        filtros[campo.nombre] = campo.tipo === "fecha" ? exigirFecha(valor, campo.etiqueta) : String(valor);
      }
      const desde = consulta.desde && campoFecha ? { campo: campoFecha.nombre, valor: exigirFecha(consulta.desde, "desde") } : null;
      const buscar = consulta.buscar ? String(consulta.buscar).slice(0, 60) : "";

      const { registros, total } = await repo().listar({ filtros, desde, buscar, limite, desplazamiento: (pagina - 1) * limite });
      return { registros, pagina, limite, total, hayMas: (pagina - 1) * limite + registros.length < total };
    },

    async obtener(id) {
      return (await repo().obtener(id)) || Promise.reject(noEncontrado());
    },

    async crear(datos) {
      const limpio = validarODetener(datos);
      return repo().crear(limpio);
    },

    async actualizar(id, datos) {
      const limpio = validarODetener(datos);
      return (await repo().actualizar(id, limpio)) || Promise.reject(noEncontrado());
    },

    async eliminar(id) {
      if (!(await repo().eliminar(id))) throw noEncontrado();
    },

    async disponibilidad(fecha) {
      const { dia, franja } = variante.disponibilidad;
      const valor = exigirFecha(fecha || "", dia);
      const filas = await repo().ocupadas(dia, franja, valor);
      const tomadas = new Set(filas.map((f) => f[franja]));
      const opciones = variante.campos.find((c) => c.nombre === franja).opciones;
      return {
        [dia]: valor,
        ocupadas: filas.map((f) => ({ id: f.id, [franja]: f[franja] })),
        libres: opciones.filter((o) => !tomadas.has(o)),
      };
    },
  };
}

module.exports = { crearRegistrosServicio };
