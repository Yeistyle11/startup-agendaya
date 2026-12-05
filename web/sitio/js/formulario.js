import { api } from "./api.js";
import { estado } from "./estado.js";
import { $, avisar, hoyLocal, boton } from "./ui.js";

let eventos = { alGuardar() {}, alCancelar() {} };

export function iniciarFormulario(manejadores) {
  eventos = manejadores;
  dibujar();
  $("formulario").addEventListener("submit", guardar);
  ponerModo(null);
}

function crearControl(campo) {
  if (campo.tipo === "opcion") {
    const select = document.createElement("select");
    select.append(new Option("Elige una opción", ""));
    campo.opciones.forEach((o) => select.append(new Option(o, o)));
    return select;
  }
  if (campo.tipo === "parrafo") {
    const area = document.createElement("textarea");
    area.rows = 3;
    area.maxLength = 1000;
    return area;
  }
  const input = document.createElement("input");
  input.type = { fecha: "date", numero: "number" }[campo.tipo] || "text";
  if (campo.tipo === "texto") input.maxLength = 120;
  if (campo.minimo !== undefined) input.min = campo.minimo;
  if (campo.maximo !== undefined) input.max = campo.maximo;
  return input;
}

function dibujar() {
  const { meta } = estado;
  const form = $("formulario");
  form.innerHTML = "";

  for (const campo of meta.campos) {
    const etiqueta = document.createElement("label");
    etiqueta.textContent = campo.etiqueta + (campo.requerido ? " *" : "");
    const control = crearControl(campo);
    control.name = campo.nombre;
    control.required = !!campo.requerido;
    etiqueta.append(control);
    form.append(etiqueta);
  }

  if (meta.disponibilidad) {
    form.elements[meta.disponibilidad.dia].addEventListener("change", actualizarDisponibilidad);
  }

  const guardarBtn = document.createElement("button");
  guardarBtn.type = "submit";
  guardarBtn.id = "boton-guardar";
  const cancelar = boton("Cancelar", "secundario", () => {
    ponerModo(null);
    avisar("");
    eventos.alCancelar();
  });
  cancelar.id = "boton-cancelar";

  const acciones = document.createElement("div");
  acciones.className = "acciones";
  acciones.append(guardarBtn, cancelar);
  form.append(acciones);
}

// id = null → crear; id = número → editar ese registro.
export function ponerModo(id, registro) {
  const { meta } = estado;
  const form = $("formulario");
  estado.editandoId = id;
  form.reset();

  for (const campo of meta.campos) {
    const valor = registro?.[campo.nombre];
    form.elements[campo.nombre].value = valor == null ? "" : campo.tipo === "fecha" ? String(valor).slice(0, 10) : String(valor);
  }

  // Al editar una reserva antigua, el calendario debe permitir su fecha original.
  const campoFecha = meta.campos.find((c) => c.noPasado);
  if (campoFecha) {
    const original = registro ? String(registro[campoFecha.nombre]).slice(0, 10) : "";
    form.elements[campoFecha.nombre].min = original && original < hoyLocal() ? original : hoyLocal();
  }

  $("titulo-form").textContent = id ? `Editar #${id}` : meta.titulo;
  $("boton-guardar").textContent = id ? "Guardar cambios" : meta.boton;
  $("boton-cancelar").hidden = !id;
  form.closest(".tarjeta").classList.toggle("editando", !!id);
  actualizarDisponibilidad();
}

// Deshabilita las horas ya reservadas en el día elegido (excepto la del registro en edición).
async function actualizarDisponibilidad() {
  const { meta, editandoId } = estado;
  if (!meta.disponibilidad) return;
  const { dia, franja } = meta.disponibilidad;
  const form = $("formulario");
  const select = form.elements[franja];
  const fecha = form.elements[dia].value;

  const restablecer = () => {
    for (const o of select.options) {
      o.disabled = false;
      o.textContent = o.value || "Elige una opción";
    }
  };
  restablecer();
  if (!fecha) return;

  const { ok, cuerpo } = await api.disponibilidad(dia, fecha);
  if (!ok || form.elements[dia].value !== fecha) return;

  const ocupadas = new Set(cuerpo.ocupadas.filter((o) => o.id !== editandoId).map((o) => o[franja]));
  for (const o of select.options) {
    if (ocupadas.has(o.value)) {
      o.disabled = true;
      o.textContent = `${o.value} (ocupada)`;
    }
  }
  if (ocupadas.has(select.value)) select.value = "";
  if (!cuerpo.libres.length && !editandoId) avisar("Ese día ya no tiene horarios libres. Elige otra fecha.", "error");
}

async function guardar(evento) {
  evento.preventDefault();
  const datos = Object.fromEntries(new FormData(evento.target));
  const id = estado.editandoId;
  const btn = $("boton-guardar");
  btn.disabled = true;
  avisar("Guardando…");

  const { ok, cuerpo } = id ? await api.actualizar(id, datos) : await api.crear(datos);
  btn.disabled = false;

  if (ok) {
    avisar(id ? "¡Cambios guardados!" : "¡Listo! Quedó guardado en la base de datos.", "exito");
    ponerModo(null);
    eventos.alGuardar();
  } else {
    avisar(cuerpo.error || "No se pudo guardar.", "error");
    actualizarDisponibilidad(); // alguien pudo tomar la hora mientras tanto
  }
}
