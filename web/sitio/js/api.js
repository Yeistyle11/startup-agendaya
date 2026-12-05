// Cliente HTTP de la API (Render). Es el único módulo que llama fetch.
const CONFIG = window.CONFIG || { API_URL: "", VERSION: "local" };
export const API_URL = CONFIG.API_URL;
export const VERSION = CONFIG.VERSION;

let alDespertar = () => {};
export const siTardaLaApi = (fn) => (alDespertar = fn);

// El plan gratuito de Render duerme la API: si tarda, avisamos.
async function pedir(ruta, opciones = {}) {
  const aviso = setTimeout(() => alDespertar(), 3000);
  try {
    const respuesta = await fetch(API_URL + ruta, opciones);
    const cuerpo = respuesta.status === 204 ? {} : await respuesta.json().catch(() => ({}));
    return { ok: respuesta.ok, estado: respuesta.status, cuerpo };
  } finally {
    clearTimeout(aviso);
  }
}

const json = (metodo, ruta, datos) =>
  pedir(ruta, { method: metodo, headers: { "Content-Type": "application/json" }, body: JSON.stringify(datos) });

export const api = {
  salud: () => pedir("/salud"),
  meta: () => pedir("/api/meta"),
  listar: (parametros) => pedir(`/api/registros?${new URLSearchParams(parametros)}`),
  obtener: (id) => pedir(`/api/registros/${id}`),
  crear: (datos) => json("POST", "/api/registros", datos),
  actualizar: (id, datos) => json("PUT", `/api/registros/${id}`, datos),
  eliminar: (id) => pedir(`/api/registros/${id}`, { method: "DELETE" }),
  disponibilidad: (dia, fecha) => pedir(`/api/disponibilidad?${new URLSearchParams({ [dia]: fecha })}`),
};
