import { api, API_URL, VERSION } from "./api.js";
import { $, luz, diagnosticar } from "./ui.js";

export async function revisarSalud() {
  if (!API_URL) {
    luz("api", "mal");
    diagnosticar("Falta API_URL. En Vercel: Settings → Environment Variables → API_URL = la dirección de tu API en Render. Luego vuelve a desplegar (Redeploy).");
    return false;
  }
  try {
    const { cuerpo } = await api.salud();
    luz("api", "ok");
    $("versiones").textContent = `frontend ${VERSION} · API ${cuerpo.version}`;
    const conectada = cuerpo.baseDeDatos === "conectada";
    luz("db", conectada ? "ok" : "mal");
    diagnosticar(conectada ? "" : `La API responde, pero la base de datos no: ${cuerpo.baseDeDatos}. Revisa DATABASE_URL en Render.`);
    return true;
  } catch {
    luz("api", "mal");
    diagnosticar(`No se pudo llamar la API en ${API_URL}. Causas comunes: API_URL mal escrita, la API aún no termina de desplegar en Render, o CORS_ORIGIN en Render no coincide con ${location.origin}.`);
    return false;
  }
}
