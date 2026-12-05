// Prueba contra un PostgreSQL real. Solo corre si existe TEST_DATABASE_URL (en CI se omite).
//   TEST_DATABASE_URL=postgresql://postgres@localhost:5432/postgres npm test
const { test, before, after } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { crearApp } = require("../src/app");
const { crearBaseDeDatos } = require("../src/datos/db");
const { variantes } = require("../src/dominio/variantes");

const URL_BD = process.env.TEST_DATABASE_URL;
const opciones = { skip: !URL_BD && "sin TEST_DATABASE_URL" };

let db;
let servidor;
let url;
before(async () => {
  if (!URL_BD) return;
  db = crearBaseDeDatos(URL_BD);
  await db.consultar(fs.readFileSync(path.join(__dirname, "../../db/agendaya.sql"), "utf8"));
  servidor = crearApp({ variante: variantes.agendaya, db }).listen(0);
  await new Promise((r) => servidor.once("listening", r));
  url = `http://127.0.0.1:${servidor.address().port}`;
});
after(async () => {
  servidor?.close();
  await db?.cerrar();
});

const pedir = async (metodo, ruta, cuerpo) => {
  const r = await fetch(url + ruta, {
    method: metodo,
    headers: cuerpo ? { "Content-Type": "application/json" } : {},
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  return { estado: r.status, cuerpo: r.status === 204 ? null : await r.json() };
};

test("PostgreSQL: el SQL de la Misión 1 crea 3 reservas ordenadas por fecha y hora", opciones, async () => {
  const { cuerpo } = await pedir("GET", "/api/registros");
  assert.strictEqual(cuerpo.total, 3);
  assert.deepStrictEqual(cuerpo.registros.map((r) => r.hora), ["9:00", "10:00", "15:00"]);
});

test("PostgreSQL: CRUD completo, regla de horario único y trigger de edición", opciones, async () => {
  const base = { cliente: "Prueba", servicio: "Barba", fecha: "2099-06-01", hora: "9:00" };
  const creada = await pedir("POST", "/api/registros", base);
  assert.strictEqual(creada.estado, 201);
  const id = creada.cuerpo.registro.id;
  assert.strictEqual(typeof id, "number");

  assert.strictEqual((await pedir("POST", "/api/registros", base)).estado, 409);

  const editada = await pedir("PUT", `/api/registros/${id}`, { ...base, hora: "17:00", nota: "Llega tarde" });
  assert.strictEqual(editada.cuerpo.registro.hora, "17:00");
  assert.ok(editada.cuerpo.registro.actualizado_en, "el trigger debe llenar actualizado_en");

  const disp = await pedir("GET", "/api/disponibilidad?fecha=2099-06-01");
  assert.deepStrictEqual(disp.cuerpo.ocupadas.map((o) => o.hora), ["17:00"]);

  const busqueda = await pedir("GET", "/api/registros?buscar=prue&servicio=Barba");
  assert.strictEqual(busqueda.cuerpo.total, 1);

  assert.strictEqual((await pedir("DELETE", `/api/registros/${id}`)).estado, 204);
  assert.strictEqual((await pedir("GET", `/api/registros/${id}`)).estado, 404);
});
