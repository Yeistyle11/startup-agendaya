export const $ = (id) => document.getElementById(id);

export function luz(pieza, estado) {
  $(`pieza-${pieza}`).querySelector(".luz").className = `luz ${estado}`;
}

export function diagnosticar(texto) {
  $("diagnostico").hidden = !texto;
  $("diagnostico").textContent = texto || "";
}

export function avisar(texto, tipo = "") {
  $("mensaje").className = `mensaje ${tipo}`;
  $("mensaje").textContent = texto;
}

export function hoyLocal() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export function boton(texto, clase, alHacerClic) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = clase;
  b.textContent = texto;
  b.addEventListener("click", alHacerClic);
  return b;
}
