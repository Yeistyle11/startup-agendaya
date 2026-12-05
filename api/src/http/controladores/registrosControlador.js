function crearRegistrosControlador(servicio, variante) {
  return {
    async listar(req, res) {
      res.json(await servicio.listar(req.query));
    },
    async obtener(req, res) {
      res.json({ registro: await servicio.obtener(req.id) });
    },
    async crear(req, res) {
      res.status(201).json({ registro: await servicio.crear(req.body) });
    },
    async actualizar(req, res) {
      res.json({ registro: await servicio.actualizar(req.id, req.body) });
    },
    async eliminar(req, res) {
      await servicio.eliminar(req.id);
      res.status(204).end();
    },
    async disponibilidad(req, res) {
      const { dia } = variante.disponibilidad;
      res.set("Cache-Control", "no-store").json(await servicio.disponibilidad(req.query[dia]));
    },
  };
}

module.exports = { crearRegistrosControlador };
