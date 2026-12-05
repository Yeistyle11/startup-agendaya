import { api, siTardaLaApi, VERSION } from "./api.js";
import { estado } from "./estado.js";
import { revisarSalud } from "./salud.js";
import { iniciarFormulario } from "./formulario.js";
import { iniciarLista, cargarLista, dibujarLista } from "./lista.js";
import { $, diagnosticar } from "./ui.js";

function aplicarMarca(meta) {
  document.title = meta.nombre;
  document.documentElement.style.setProperty("--color", meta.color);
  $("icono").textContent = meta.icono;
  $("nombre").textContent = meta.nombre;
  $("eslogan").textContent = meta.eslogan;
  $("titulo-lista").textContent = meta.tituloLista;
}

async function iniciar() {
  $("versiones").textContent = `frontend ${VERSION} · API ?`;
  siTardaLaApi(() => diagnosticar("Despertando la API… En el plan gratuito de Render puede tardar hasta un minuto la primera vez."));

  if (!(await revisarSalud())) return;
  const { ok, cuerpo } = await api.meta();
  if (!ok) return;

  estado.meta = cuerpo;
  aplicarMarca(cuerpo);
  iniciarFormulario({ alGuardar: () => cargarLista(), alCancelar: dibujarLista });
  iniciarLista();
  await cargarLista();
}

iniciar();
