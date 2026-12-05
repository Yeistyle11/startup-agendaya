# Startup en 3 horas · Plantilla

Plantilla del taller **«Cero servidores, cero excusas»** del curso Estud-IA · Arquitectura en la nube, nivel intermedio.

Una app completa en tres plataformas administradas: la página en **Vercel**, la API en **Render** y la base de datos en **Supabase**, con pruebas y despliegue automático en **GitHub Actions**.

```
Navegador ──HTTPS──▶ Vercel (web/) ──JSON──▶ Render (api/) ──SQL──▶ Supabase (db/)
                         ▲                        ▲
                     cada push          solo si pasan las pruebas
                         └──────── GitHub ────────┘
```

## Cuatro ideas en una sola plantilla

La variable de entorno `VARIANTE` (en Render) decide qué app eres:

| `VARIANTE` | App | Tabla | Archivo SQL |
|---|---|---|---|
| `agendaya` | Reservas para un negocio local | `reservas` | `db/agendaya.sql` |
| `antojo` | Pedidos de un emprendimiento de comida | `pedidos` | `db/antojo.sql` |
| `parcero` | Tutorías entre estudiantes | `tutorias` | `db/parcero.sql` |
| `huellitas` | Mascotas en adopción | `mascotas` | `db/huellitas.sql` |

El frontend no sabe cuál eres: le pregunta a la API en `/api/meta` y arma el formulario con esa respuesta.

## Carpetas

| Carpeta | Qué es | Dónde se despliega | Configuración |
|---|---|---|---|
| `db/` | Un SQL por variante: tabla, regla del negocio, RLS y datos de ejemplo | Supabase → SQL Editor | — |
| `api/` | Node.js + Express. Rutas `/salud`, `/api/meta`, `/api/registros` | Render · Root Directory `api` | `VARIANTE`, `DATABASE_URL`, `CORS_ORIGIN` |
| `web/` | HTML, CSS y JavaScript sin frameworks | Vercel · Root Directory `web` | `API_URL` |
| `mision-4/` | Workflow de GitHub Actions con 5 espacios por completar | `.github/workflows/ci.yml` | Secreto `RENDER_DEPLOY_HOOK` |

## Arquitectura de la API (por capas)

```
api/src/
├── server.js                    arranque y apagado ordenado
├── app.js                       composición: rutas → controladores → servicios → repositorio
├── config.js                    variables de entorno
├── http/
│   ├── rutas.js
│   ├── controladores/           traducen HTTP ↔ servicio
│   └── middlewares/             validación de :id y manejo central de errores
├── servicios/                   reglas del negocio (validar, paginar, filtrar)
├── datos/                       PostgreSQL: pool, repositorio (único lugar con SQL) y errores de pg
└── dominio/                     variantes, validaciones y errores de la aplicación
```

El frontend (`web/sitio/js/`) usa módulos ES: `api.js` (cliente HTTP), `formulario.js`, `lista.js`, `salud.js`, `ui.js`, `estado.js` y `main.js`.

## Endpoints

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/salud` | Estado de la API y la base de datos |
| GET | `/api/meta` | Nombre, colores y campos de la variante |
| GET | `/api/registros` | Lista paginada: `?pagina`, `?limite` (máx. 100), `?buscar`, `?desde=AAAA-MM-DD`, `?<campo>=valor` |
| GET | `/api/registros/:id` | Un registro |
| POST | `/api/registros` | Crear |
| PUT | `/api/registros/:id` | Reemplazar |
| DELETE | `/api/registros/:id` | Eliminar |
| GET | `/api/disponibilidad?fecha=AAAA-MM-DD` | Solo AgendaYa: horas ocupadas y libres |

Reglas de AgendaYa: no hay dos reservas el mismo día a la misma hora (en crear y editar), no se reserva en el pasado (zona `America/Bogota`, configurable con `ZONA_HORARIA`) y la fecha debe existir.

## Probar en tu computador (opcional)

```bash
cd api
npm ci
npm test                                   # pruebas unitarias y CRUD, sin base de datos
TEST_DATABASE_URL="postgresql://postgres@localhost:5432/postgres" npm test   # + integración con PostgreSQL real
VARIANTE=agendaya DATABASE_URL="postgresql://…" npm start
```

```bash
cd web
API_URL=http://localhost:3000 npm run build   # genera dist/
npx serve dist
```

> Misión 4: el archivo a romper a propósito ahora es `api/src/dominio/validar.js` (`return errores;` → `return [];`).
