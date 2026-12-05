// La variable VARIANTE (Render) decide cuál idea de negocio se usa.

const variantes = {
  agendaya: require("./agendaya"),
  antojo: require("./antojo"),
  parcero: require("./parcero"),
  huellitas: require("./huellitas"),
};

const PREDETERMINADA = "agendaya";

function elegirVariante(nombre) {
  const id = String(nombre || "").trim().toLowerCase();
  if (!id) {
    console.warn(`[aviso] No definiste VARIANTE. Uso "${PREDETERMINADA}". Opciones: ${Object.keys(variantes).join(", ")}`);
    return variantes[PREDETERMINADA];
  }
  if (!variantes[id]) {
    throw new Error(`VARIANTE="${nombre}" no existe. Opciones: ${Object.keys(variantes).join(", ")}`);
  }
  return variantes[id];
}

module.exports = { variantes, elegirVariante };
