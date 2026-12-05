// CRUD completo por HTTP con un repositorio en memoria (sin Supabase).
const { test, before, after } = require("node:test");
const assert = require("node:assert");
const { crearApp } = require("../src/app");
const { variantes } = require("../src/dominio/variantes");
const { ErrorApp } = require("../src/dominio/errores");

const agendaya = variantes.agendaya;

function repositorioEnMemoria() {
  let filas = [];
  let siguienteId = 1;
  const choca = (d, id) => filas.some((f) => f.id !== id && f.fecha === d.fecha && f.hora === d.hora);
  return {
    async listar({ filtros, desde, buscar, limite, desplazamiento }) {
      let r = filas.filter((f) => Object.entries(filtros).every(([k, v]) => f[k] === v));
      if (desde) r = r.filter((f) => f[desde.campo] >= desde.valor);
      if (buscar) r = r.filter((f) => f.cliente.toLowerCase().includes(buscar.toLowerCase()));
      return { registros: r.slice(desplazamiento, desplazamiento + limite), total: r.length };
    },
    async obtener(id) {
      return filas.find((f) => f.id === id) || null;
    },
    async crear(d) {
      if (choca(d)) throw new ErrorApp(409, agendaya.mensajeDuplicado);
      const fila = { id: siguienteId++, nota: null, ...d };
      filas.push(fila);
      return fila;
    },
    async actualizar(id, d) {
      const i = filas.findIndex((f) => f.id === id);
      if (i < 0) return null;
      if (choca(d, id)) throw new ErrorApp(409, agendaya.mensajeDuplicado);
      filas[i] = { id, nota: null, ...d };
      return filas[i];
    },
    async eliminar(id) {
      const antes = filas.length;
      filas = filas.filter((f) => f.id !== id);
      return filas.length < antes;
    },
    async ocupadas(dia, franja, valor) {
      return filas.filter((f) => f[dia] === valor).map((f) => ({ id: f.id, [franja]: f[franja] }));
    },
  };
}

let servidor;
let url;
before(async () => {
  servidor = crearApp({ variante: agendaya, db: { consultar: async () => ({ rows: [] }) }, repositorio: repositorioEnMemoria() }).listen(0);
  await new Promise((r) => servidor.once("listening", r));
  url = `http://127.0.0.1:${servidor.address().port}`;
});
after(() => servidor.close());

async function pedir(metodo, ruta, cuerpo) {
  const r = await fetch(url + ruta, {
    method: metodo,
    headers: cuerpo ? { "Content-Type": "application/json" } : {},
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  return { estado: r.status, cuerpo: r.status === 204 ? null : await r.json() };
}

const reserva = (extra = {}) => ({ cliente: "Ana", servicio: "Corte", fecha: "2099-01-10", hora: "9:00", ...extra });

test("CRUD: crear, leer, actualizar y borrar una reserva", async () => {
  const creada = await pedir("POST", "/api/registros", reserva());
  assert.strictEqual(creada.estado, 201);
  const id = creada.cuerpo.registro.id;

  const leida = await pedir("GET", `/api/registros/${id}`);
  assert.strictEqual(leida.cuerpo.registro.cliente, "Ana");

  const editada = await pedir("PUT", `/api/registros/${id}`, reserva({ cliente: "Ana María", hora: "10:00" }));
  assert.strictEqual(editada.estado, 200);
  assert.strictEqual(editada.cuerpo.registro.hora, "10:00");

  assert.strictEqual((await pedir("DELETE", `/api/registros/${id}`)).estado, 204);
  assert.strictEqual((await pedir("GET", `/api/registros/${id}`)).estado, 404);
});

test("no permite dos reservas el mismo día a la misma hora (crear y editar)", async () => {
  await pedir("POST", "/api/registros", reserva({ fecha: "2099-02-01", hora: "11:00" }));
  const duplicada = await pedir("POST", "/api/registros", reserva({ cliente: "Beto", fecha: "2099-02-01", hora: "11:00" }));
  assert.strictEqual(duplicada.estado, 409);

  const otra = await pedir("POST", "/api/registros", reserva({ cliente: "Beto", fecha: "2099-02-01", hora: "14:00" }));
  const choque = await pedir("PUT", `/api/registros/${otra.cuerpo.registro.id}`, reserva({ cliente: "Beto", fecha: "2099-02-01", hora: "11:00" }));
  assert.strictEqual(choque.estado, 409);
});

test("PUT inválido responde 400 y PUT/DELETE de un id inexistente 404", async () => {
  assert.strictEqual((await pedir("PUT", "/api/registros/1", { cliente: "" })).estado, 400);
  assert.strictEqual((await pedir("PUT", "/api/registros/9999", reserva({ fecha: "2099-05-05" }))).estado, 404);
  assert.strictEqual((await pedir("DELETE", "/api/registros/9999")).estado, 404);
});

test("un id que no es número responde 400", async () => {
  assert.strictEqual((await pedir("GET", "/api/registros/abc")).estado, 400);
});

test("lista paginada con filtros y búsqueda", async () => {
  for (const hora of ["9:00", "10:00", "11:00"]) {
    await pedir("POST", "/api/registros", reserva({ cliente: `Pagina ${hora}`, fecha: "2099-03-03", hora }));
  }
  const pagina = await pedir("GET", "/api/registros?fecha=2099-03-03&limite=2");
  assert.strictEqual(pagina.cuerpo.registros.length, 2);
  assert.strictEqual(pagina.cuerpo.total, 3);
  assert.strictEqual(pagina.cuerpo.hayMas, true);

  const busqueda = await pedir("GET", "/api/registros?buscar=pagina%2011");
  assert.strictEqual(busqueda.cuerpo.total, 1);

  assert.strictEqual((await pedir("GET", "/api/registros?fecha=03-03-2099")).estado, 400);
});

test("disponibilidad muestra horas ocupadas y libres del día", async () => {
  await pedir("POST", "/api/registros", reserva({ fecha: "2099-04-04", hora: "15:00" }));
  const { estado, cuerpo } = await pedir("GET", "/api/disponibilidad?fecha=2099-04-04");
  assert.strictEqual(estado, 200);
  assert.deepStrictEqual(cuerpo.ocupadas.map((o) => o.hora), ["15:00"]);
  assert.ok(!cuerpo.libres.includes("15:00"));
  assert.strictEqual((await pedir("GET", "/api/disponibilidad")).estado, 400);
});

test("JSON mal formado y rutas inexistentes responden JSON", async () => {
  const r = await fetch(`${url}/api/registros`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{malo" });
  assert.strictEqual(r.status, 400);
  assert.strictEqual((await pedir("GET", "/no-existe")).estado, 404);
});
