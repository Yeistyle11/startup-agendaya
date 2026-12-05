import { api } from "./api.js";
import { estado } from "./estado.js";
import { ponerModo } from "./formulario.js";
import { $, avisar, diagnosticar, luz, hoyLocal, boton } from "./ui.js";

const POR_PAGINA = 20;

export function iniciarLista() {
  dibujarFiltros();
  $("cargar-mas").addEventListener("click", () => {
    estado.lista.pagina += 1;
    cargarLista(false);
  });
}

function dibujarFiltros() {
  const { meta, lista } = estado;
  const barra = $("filtros");
  barra.innerHTML = "";

  const buscar = document.createElement("input");
  buscar.type = "search";
  buscar.placeholder = `Buscar por ${meta.campos[0].etiqueta.toLowerCase()}…`;
  buscar.setAttribute("aria-label", "Buscar");
  let espera;
  buscar.addEventListener("input", () => {
    clearTimeout(espera); // debounce: una sola llamada cuando deja de escribir
    espera = setTimeout(() => {
      lista.filtros.buscar = buscar.value.trim();
      cargarLista();
    }, 300);
  });
  barra.append(buscar);

  const campoFecha = meta.campos.find((c) => c.tipo === "fecha");
  if (campoFecha) {
    const fecha = document.createElement("input");
    fecha.type = "date";
    fecha.setAttribute("aria-label", `Filtrar por ${campoFecha.etiqueta}`);
    fecha.addEventListener("change", () => {
      lista.filtros[campoFecha.nombre] = fecha.value;
      cargarLista();
    });
    barra.append(fecha);
  }

  // En una agenda, por defecto solo se muestran las próximas.
  if (meta.disponibilidad) {
    const casilla = document.createElement("input");
    casilla.type = "checkbox";
    casilla.checked = true;
    lista.filtros.desde = hoyLocal();
    casilla.addEventListener("change", () => {
      lista.filtros.desde = casilla.checked ? hoyLocal() : "";
      cargarLista();
    });
    const etiqueta = document.createElement("label");
    etiqueta.className = "casilla";
    etiqueta.append(casilla, " Solo próximas");
    barra.append(etiqueta);
  }
}

// reiniciar = false agrega la página siguiente ("Cargar más").
export async function cargarLista(reiniciar = true) {
  const { lista } = estado;
  if (reiniciar) lista.pagina = 1;
  const parametros = { pagina: lista.pagina, limite: POR_PAGINA };
  for (const [clave, valor] of Object.entries(lista.filtros)) if (valor) parametros[clave] = valor;

  const { ok, cuerpo } = await api.listar(parametros);
  if (!ok) {
    luz("db", "mal");
    diagnosticar(cuerpo.error || "No se pudieron leer los registros.");
    return;
  }
  lista.registros = reiniciar ? cuerpo.registros : lista.registros.concat(cuerpo.registros);
  lista.hayMas = cuerpo.hayMas;
  $("contador").textContent = cuerpo.total === 1 ? "1 registro" : `${cuerpo.total} registros`;
  dibujarLista();
}

function textoDetalle(registro, campos) {
  return campos
    .filter((c) => registro[c.nombre] != null)
    .map((c) => `${c.etiqueta}: ${c.tipo === "fecha" ? String(registro[c.nombre]).slice(0, 10) : registro[c.nombre]}`)
    .join(" · ");
}

export function dibujarLista() {
  const { meta, lista, editandoId } = estado;
  const ul = $("lista");
  ul.innerHTML = "";
  $("cargar-mas").hidden = !lista.hayMas;

  if (!lista.registros.length) {
    const hayFiltros = Object.entries(lista.filtros).some(([k, v]) => v && k !== "desde");
    const vacio = document.createElement("li");
    vacio.className = "vacio";
    vacio.textContent = hayFiltros ? "No hay registros con esos filtros." : "Aún no hay registros. ¡Crea el primero!";
    ul.append(vacio);
    return;
  }

  const [principal, ...resto] = meta.campos;
  for (const registro of lista.registros) {
    const item = document.createElement("li");
    item.classList.toggle("seleccionado", registro.id === editandoId);

    const texto = document.createElement("div");
    const titulo = document.createElement("strong");
    titulo.textContent = registro[principal.nombre]; // textContent: nunca se interpreta como HTML
    const detalle = document.createElement("span");
    detalle.textContent = textoDetalle(registro, resto);
    texto.append(titulo, detalle);

    const botones = document.createElement("div");
    botones.className = "botones";
    const borrar = boton("Eliminar", "peligro", () => eliminar(registro, borrar));
    botones.append(boton("Editar", "secundario", () => editar(registro.id)), borrar);

    item.append(texto, botones);
    ul.append(item);
  }
}

async function editar(id) {
  // Se pide fresco: pudo cambiar desde otro dispositivo.
  const { ok, cuerpo } = await api.obtener(id);
  if (!ok) {
    avisar(cuerpo.error || "No se pudo abrir el registro.", "error");
    cargarLista();
    return;
  }
  avisar("");
  ponerModo(id, cuerpo.registro);
  dibujarLista();
  $("formulario").scrollIntoView({ behavior: "smooth", block: "start" });
}

async function eliminar(registro, btn) {
  const nombre = registro[estado.meta.campos[0].nombre];
  if (!confirm(`¿Eliminar "${nombre}"? No se puede deshacer.`)) return;
  btn.disabled = true;
  const { ok, estado: codigo, cuerpo } = await api.eliminar(registro.id);
  if (ok || codigo === 404) {
    if (estado.editandoId === registro.id) ponerModo(null);
    avisar(`Se eliminó "${nombre}".`, "exito");
    cargarLista();
  } else {
    btn.disabled = false;
    avisar(cuerpo.error || "No se pudo eliminar.", "error");
  }
}
