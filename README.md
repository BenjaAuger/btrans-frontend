# BTRANS Frontend

Frontend del proyecto BTRANS (React + TypeScript con Vite).

## Configuración

1) Instalar dependencias:

```bash
npm install
```

2) Variables de entorno:

- Copia `.env.example` a `.env` y ajusta `VITE_API_BASE_URL`.

> Dev recomendado: usar `VITE_API_BASE_URL="/api"` y el proxy de Vite redirige a `http://localhost:3030` para evitar problemas de CORS.

## Ejecutar

```bash
npm run dev
```

## Qué incluye

- **Auth (login)**: `POST /api/auth/login` + `GET /api/auth/me`
- **Camiones**: CRUD (JWT requerido)
- **Choferes**: CRUD + asignación a camión + defaults de costos (JWT requerido)
- **Parámetros**: listado, set, vigente y borrado de parámetros globales (JWT requerido)
- **Viajes**:
  - **Preview**: `POST /api/trips/preview`
  - **Crear viaje** (UI dedicada)
  - **Historial de viajes** con filtros (UI dedicada)

## Notas

- Este frontend asume que el backend expone endpoints bajo `/api/*`.
- No commitear `.env` (mantener `.env.example` como referencia).
