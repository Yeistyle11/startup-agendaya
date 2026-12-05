const { traducirErrorPg } = require("./erroresPg");

// Única capa que escribe SQL. Los nombres de tabla y columnas vienen de la variante
// (código propio); los valores del usuario siempre van como parámetros $1, $2…
function crearRepositorio(db, variante) {
  const tabla = variante.tabla;
  const columnas = variante.campos.map((c) => c.nombre);
  const orden = variante.orden || "creado_en desc, id desc";

  const consultar = async (sql, valores) => {
    try {
      return await db.consultar(sql, valores);
    } catch (err) {
      throw traducirErrorPg(err, variante);
    }
  };

  return {
    async listar({ filtros = {}, desde, buscar, limite, desplazamiento }) {
      const condiciones = [];
      const valores = [];
      const agregar = (sql, valor) => {
        valores.push(valor);
        condiciones.push(sql.replace("?", `$${valores.length}`));
      };

      for (const [campo, valor] of Object.entries(filtros)) agregar(`${campo} = ?`, valor);
      if (desde) agregar(`${desde.campo} >= ?`, desde.valor);
      if (buscar) agregar(`${columnas[0]} ilike ?`, `%${buscar.replace(/[\\%_]/g, "\\$&")}%`);

      const where = condiciones.length ? `where ${condiciones.join(" and ")}` : "";
      valores.push(limite, desplazamiento);

      // count(*) over() trae el total en la misma consulta.
      const { rows } = await consultar(
        `select *, count(*) over() as total from ${tabla} ${where} order by ${orden} limit $${valores.length - 1} offset $${valores.length}`,
        valores
      );
      const total = rows.length ? Number(rows[0].total ?? rows.length) : 0;
      return { registros: rows.map(({ total: _t, ...fila }) => fila), total };
    },

    async obtener(id) {
      const { rows } = await consultar(`select * from ${tabla} where id = $1`, [id]);
      return rows[0] || null;
    },

    async crear(datos) {
      const cols = Object.keys(datos);
      const { rows } = await consultar(
        `insert into ${tabla} (${cols.join(", ")}) values (${cols.map((_, i) => `$${i + 1}`).join(", ")}) returning *`,
        cols.map((c) => datos[c])
      );
      return rows[0];
    },

    // Reemplazo completo: los campos opcionales ausentes quedan en null.
    async actualizar(id, datos) {
      const asignaciones = columnas.map((c, i) => `${c} = $${i + 1}`);
      const { rows } = await consultar(
        `update ${tabla} set ${asignaciones.join(", ")} where id = $${columnas.length + 1} returning *`,
        [...columnas.map((c) => datos[c] ?? null), id]
      );
      return rows[0] || null;
    },

    async eliminar(id) {
      const { rows } = await consultar(`delete from ${tabla} where id = $1 returning id`, [id]);
      return rows.length > 0;
    },

    async ocupadas(campoDia, campoFranja, dia) {
      const { rows } = await consultar(`select id, ${campoFranja} from ${tabla} where ${campoDia} = $1`, [dia]);
      return rows;
    },
  };
}

module.exports = { crearRepositorio };
