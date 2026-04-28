# BTRANS — Notas de desarrollo (estado actual)

Fecha: 2026-04-28  
Workspace:
- Backend: `E:\btrans-backend`
- Frontend: `E:\btrans-frontend`

> Este documento es un “handoff” para continuar mañana. **No incluye secretos**. Usa tus `.env` locales.

---

## 1) Cómo levantar el sistema (Windows / PowerShell)

### Backend (NestJS)

1) Asegura que el puerto `3030` esté libre (si ves `EADDRINUSE`):

```powershell
Get-NetTCPConnection -LocalPort 3030 -State Listen `
  | Select-Object -ExpandProperty OwningProcess -Unique `
  | % { Stop-Process -Id $_ -Force }
```

2) Levanta el backend:

```powershell
cd E:\btrans-backend
npm run start:dev
```

3) Healthcheck:

```powershell
Invoke-WebRequest -UseBasicParsing http://localhost:3030/api/health
```

Debe responder **200**.

### Frontend (Vite + React + TS)

1) Levanta el frontend:

```powershell
cd E:\btrans-frontend
npm run dev
```

2) Abre la URL que muestre Vite (típico `http://localhost:5173/`).

---

## 2) Variables de entorno y puertos

### Backend

- Puerto: `PORT=3030` en `btrans-backend/.env`
- CORS:
  - Se agregó `ALLOWED_ORIGINS` (CSV) y se habilitó CORS por whitelist en `src/main.ts`.
  - Valor recomendado dev: `http://localhost:5173,http://localhost:5174`
- Admin (dev):
  - El seed crea/actualiza el admin usando `ADMIN_EMAIL` y `ADMIN_PASSWORD`.

### Frontend

- `VITE_API_BASE_URL="/api"` en `btrans-frontend/.env`
- Se configuró proxy de Vite para evitar CORS (fallback dev):
  - `btrans-frontend/vite.config.ts` proxy `'/api' -> http://localhost:3030`

---

## 3) Endpoints relevantes (backend)

Base: `http://localhost:3030/api`

- Auth:
  - `POST /auth/login` → `{ accessToken }`
  - `GET /auth/me` (JWT)
- Health:
  - `GET /health`
- CRUD:
  - `GET/POST/PATCH/DELETE /trucks` (JWT)
  - `GET/POST/PATCH/DELETE /drivers` (JWT)
  - `GET/POST/PATCH/DELETE /assignments` + query `current=true` (JWT)
  - `POST/GET/PATCH/DELETE /calendar/events` (JWT)
  - `GET /parameters/global?key=...`, `GET /parameters/global/current?key=...`, `POST /parameters/global` (JWT)
- Trips:
  - `POST /trips/preview` (JWT)
  - Persistente: `POST /trips`, `GET /trips`, `GET /trips/:id`, `PATCH /trips/:id`, `POST /trips/:id/confirm`, `POST /trips/:id/close` (JWT)

---

## 4) Frontend: estado actual de UI (módulos)

La app quedó como **panel de administración**:

- **Login dedicado** (pantalla profesional)
  - Persiste token en `localStorage`
  - Al iniciar, valida token con `/auth/me`
  - Si recibe `401` en preview, fuerza logout con mensaje de sesión expirada
- Navegación (sidebar):
  - Preview
  - Camiones
  - Choferes
  - Asignaciones
  - Calendario
  - Parámetros

Archivos clave:
- Shell/UI: `src/App.tsx`, estilos `src/App.css`, `src/index.css`
- HTTP client: `src/services/http.ts`
- Env: `src/lib/env.ts`
- Token storage: `src/lib/storage.ts`

### CRUD implementados

- Trucks:
  - `src/features/trucks/*` (panel + API + types)
- Drivers:
  - `src/features/drivers/*`
- Assignments:
  - `src/features/assignments/*` (incluye filtro “solo vigentes”)
- Calendar:
  - `src/features/calendar/*` (rango start/end + filtros por truck/driver)
- Parameters:
  - `src/features/parameters/*` (list/current/set)

---

## 5) Trips Preview: alineación con documentación/Excel

### Fórmulas implementadas (backend)

En `TripsCalculatorService`:

- \(kmTotal = kmOutbound + kmReturn\)
- \(litersRequired = kmTotal / kmPerLiter\)
- \(fuelCost = litersRequired * fuelPricePerLiter\)
- \(machineAndTiresCost\):
  - **Modo Excel (por viaje)**: si llega `machineAndTiresCost`, se usa directo
  - **Modo anterior (por km)**: si no llega, se calcula \((machineCostPerKm + tiresCostPerKm) * kmTotal\)
- \(truckFixedCosts = insuranceCost + breakdownReserveCost + oilMaintenanceCost + truckMaintenanceCost + trailerMaintenanceCost\)
- \(totalCosts = fuelCost + tollsCost + viaticCost + baseSalaryCost + machineAndTiresCost + truckFixedCosts\)
- \(suggestedPrice = totalCosts * (1 + ownerProfitPct/100)\)
- \(driverPayment = suggestedPrice * (driverPct/100)\)
- \(ownerNetProfit = suggestedPrice - totalCosts - driverPayment\)

### Inputs agregados (preview)

En frontend se agregaron:
- `origin`, `destination` (en preview son opcionales; en create trip son obligatorios)
- `cargoKg`
- Gastos camión: `insuranceCost`, `breakdownReserveCost`, `oilMaintenanceCost`, `truckMaintenanceCost`, `trailerMaintenanceCost`
- **Máquina+neumáticos unificado**:
  - Se agregó selector para ingresarlo “por viaje (CLP)” o “por km (CLP/km)”.
  - Para calzar con tu planilla, usar **por viaje (CLP)** con el valor total del viaje.

### “Ver cálculo”

Se mejoró para mostrar:
- Valores sustituidos (litros, fuelCost, etc.)
- Comparación con resultados devueltos por backend.

---

## 6) Cambios en backend (resumen)

- CORS por whitelist:
  - `ALLOWED_ORIGINS` en `src/config/env.ts` y `.env.example`
  - `enableCors` en `src/main.ts`
- Seed admin:
  - Se usa `npx prisma db seed` (`prisma/seed.ts`) con `ADMIN_EMAIL/ADMIN_PASSWORD`
- Trips preview:
  - Se agregaron costos de camión y compatibilidad con `machineAndTiresCost` por viaje.
- Persistencia de trips:
  - Se agregaron conceptos nuevos de costos (INSURANCE, etc.) en `trips.service.ts` al crear costos.

---

## 7) Problemas comunes y solución rápida

### A) `Failed to fetch` en login
Causa típica: CORS o backend caído.  
Solución: backend arriba + CORS configurado (o usar proxy Vite).

### B) `HTTP 400: property X should not exist`
Causa: estás pegándole a un backend viejo sin DTO actualizado, y el backend tiene `whitelist + forbidNonWhitelisted`.  
Solución: matar procesos viejos y levantar uno solo.

### C) `EADDRINUSE :::3030`
Causa: otro proceso está usando 3030.  
Solución: matar listener (ver sección 1).

### D) Montos sobredimensionados (Excel vs sistema)
Causa principal detectada: ingresar un costo “por viaje” pero tratarlo como “por km” (multiplicación por kmTotal).  
Solución: usar modo **por viaje** y/o `machineAndTiresCost` en backend.

---

## 8) Próximos pasos recomendados (mañana)

1) Trips persistentes (UI):
   - Pantalla para `POST /api/trips` (requiere driverId, truckId, origin, destination, tripType, etc.)
   - Lista `GET /api/trips` y detalle `GET /api/trips/:id`
   - Acciones `confirm` y `close`
2) Parametrización real (según PDF):
   - Mover costos a parámetros por camión (y globales) y precargar en UI al seleccionar camión
3) Excel parity:
   - Aclarar/implementar “% por carga (chofer)” como monto fijo/variable (hoy solo existe `driverPct`)

