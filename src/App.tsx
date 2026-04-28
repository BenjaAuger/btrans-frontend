import { useEffect, useMemo, useState } from 'react';
import { authLogin, authMe } from './features/auth/api';
import { AssignmentsPanel } from './features/assignments/AssignmentsPanel';
import { CalendarPanel } from './features/calendar/CalendarPanel';
import { DriversPanel } from './features/drivers/DriversPanel';
import { ParametersPanel } from './features/parameters/ParametersPanel';
import { TrucksPanel } from './features/trucks/TrucksPanel';
import { tripPreview } from './features/trips/api';
import type { TripPreviewRequest, TripPreviewResponse } from './features/trips/types';
import type { AuthMeResponse } from './features/auth/types';
import { clearToken, loadToken, saveToken } from './lib/storage';
import { HttpError } from './services/http';
import './index.css';
import './App.css';

function toNumber(value: string): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

export default function App() {
  const [token, setToken] = useState(() => loadToken() ?? '');
  const [me, setMe] = useState<AuthMeResponse | null>(null);
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [view, setView] = useState<
    'preview' | 'trucks' | 'drivers' | 'assignments' | 'calendar' | 'parameters'
  >('preview');
  const [form, setForm] = useState<TripPreviewRequest>({
    origin: '',
    destination: '',
    kmOutbound: 120,
    kmReturn: 120,
    kmPerLiter: 2.5,
    fuelPricePerLiter: 1512,
    tollsCost: 0,
    viaticCost: 0,
    baseSalaryCost: 0,
    machineCostPerKm: 0,
    tiresCostPerKm: 0,
    ownerProfitPct: 35,
    driverPct: 8,
    cargoKg: 0,
    insuranceCost: 0,
    breakdownReserveCost: 0,
    oilMaintenanceCost: 0,
    truckMaintenanceCost: 0,
    trailerMaintenanceCost: 0,
  });

  const [booting, setBooting] = useState(true);
  const [authLoading, setAuthLoading] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [result, setResult] = useState<TripPreviewResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const kmTotal = useMemo(() => form.kmOutbound + form.kmReturn, [form]);
  const showKg = form.cargoKg !== undefined;
  const [showMath, setShowMath] = useState(false);
  const [machineCostsUnit, setMachineCostsUnit] = useState<'perTrip' | 'perKm'>(
    'perTrip',
  );
  const machineAndTiresCostPerKm = form.machineCostPerKm + form.tiresCostPerKm;
  const machineAndTiresCostPerTrip =
    form.machineAndTiresCost ?? 0;
  const [truckCostsUnit, setTruckCostsUnit] = useState<'perTrip' | 'perKm'>(
    'perTrip',
  );

  const tokenTrimmed = token.trim();
  const isAuthed = Boolean(tokenTrimmed) && me !== null;

  useEffect(() => {
    const t = tokenTrimmed;
    if (!t) {
      setBooting(false);
      return;
    }
    setAuthLoading(true);
    setError(null);
    setMe(null);
    authMe(t)
      .then((profile) => {
        setMe(profile);
      })
      .catch(() => {
        clearToken();
        setToken('');
        setMe(null);
      })
      .finally(() => {
        setAuthLoading(false);
        setBooting(false);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthLoading(true);
    setError(null);
    setMe(null);
    try {
      const { accessToken } = await authLogin({
        email: loginForm.email.trim(),
        password: loginForm.password,
      });
      saveToken(accessToken);
      setToken(accessToken);
      const profile = await authMe(accessToken);
      setMe(profile);
      setLoginForm((s) => ({ ...s, password: '' }));
    } catch (err) {
      if (err instanceof HttpError) {
        setError(`HTTP ${err.status}: ${JSON.stringify(err.body)}`);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Error desconocido');
      }
    } finally {
      setAuthLoading(false);
    }
  }

  function onLogout() {
    clearToken();
    setToken('');
    setMe(null);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPreviewLoading(true);
    setError(null);
    setResult(null);
    try {
      const truckCostsMultiplier = truckCostsUnit === 'perKm' ? kmTotal : 1;
      const machineCostsMultiplier = machineCostsUnit === 'perKm' ? kmTotal : 1;
      const req: TripPreviewRequest = {
        ...form,
        origin: form.origin?.trim() || undefined,
        destination: form.destination?.trim() || undefined,
        // Mandamos el costo de máquina+neumáticos como en el Excel (por viaje),
        // pero mantenemos soporte por km si se selecciona.
        machineAndTiresCost:
          machineCostsUnit === 'perTrip'
            ? machineAndTiresCostPerTrip
            : machineAndTiresCostPerKm * machineCostsMultiplier,
        machineCostPerKm: 0,
        tiresCostPerKm: 0,
        insuranceCost: form.insuranceCost * truckCostsMultiplier,
        breakdownReserveCost: form.breakdownReserveCost * truckCostsMultiplier,
        oilMaintenanceCost: form.oilMaintenanceCost * truckCostsMultiplier,
        truckMaintenanceCost: form.truckMaintenanceCost * truckCostsMultiplier,
        trailerMaintenanceCost: form.trailerMaintenanceCost * truckCostsMultiplier,
      };
      const res = await tripPreview(req, tokenTrimmed || undefined);
      setResult(res);
    } catch (err) {
      if (err instanceof HttpError) {
        if (err.status === 401) {
          onLogout();
          setError('Sesión expirada o token inválido. Vuelve a iniciar sesión.');
          return;
        }
        setError(`HTTP ${err.status}: ${JSON.stringify(err.body)}`);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Error desconocido');
      }
    } finally {
      setPreviewLoading(false);
    }
  }

  if (booting) {
    return (
      <div className="loginWrap">
        <div className="loginCard">
          <h1 className="loginTitle">BTRANS</h1>
          <p className="loginDesc">Cargando sesión…</p>
        </div>
      </div>
    );
  }

  if (!isAuthed) {
    return (
      <div className="loginWrap">
        <div className="loginCard">
          <h1 className="loginTitle">Iniciar sesión</h1>
          <p className="loginDesc">
            Accede con tu cuenta de administrador para gestionar módulos.
          </p>

          <form onSubmit={onLogin} style={{ display: 'grid', gap: 12 }}>
            <div className="field">
              <div className="label">Email</div>
              <input
                className="input"
                value={loginForm.email}
                onChange={(e) =>
                  setLoginForm((s) => ({ ...s, email: e.target.value }))
                }
                placeholder="admin@btrans.local"
                autoComplete="username"
              />
            </div>
            <div className="field">
              <div className="label">Password</div>
              <input
                className="input"
                value={loginForm.password}
                onChange={(e) =>
                  setLoginForm((s) => ({ ...s, password: e.target.value }))
                }
                type="password"
                autoComplete="current-password"
              />
            </div>

            <button className="btn" type="submit" disabled={authLoading}>
              {authLoading ? 'Ingresando…' : 'Ingresar'}
            </button>

            {error && <div className="errorBox">{error}</div>}
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="appShell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brandTitle">BTRANS</div>
          <div className="brandSubtitle">Panel de administración</div>
        </div>

        <div className="nav">
          <button
            type="button"
            className={`navBtn ${view === 'preview' ? 'navBtnActive' : ''}`}
            onClick={() => setView('preview')}
          >
            Preview de cálculo
          </button>
          <button
            type="button"
            className={`navBtn ${view === 'trucks' ? 'navBtnActive' : ''}`}
            onClick={() => setView('trucks')}
          >
            Camiones
          </button>
          <button
            type="button"
            className={`navBtn ${view === 'drivers' ? 'navBtnActive' : ''}`}
            onClick={() => setView('drivers')}
          >
            Choferes
          </button>
          <button
            type="button"
            className={`navBtn ${view === 'assignments' ? 'navBtnActive' : ''}`}
            onClick={() => setView('assignments')}
          >
            Asignaciones
          </button>
          <button
            type="button"
            className={`navBtn ${view === 'calendar' ? 'navBtnActive' : ''}`}
            onClick={() => setView('calendar')}
          >
            Calendario
          </button>
          <button
            type="button"
            className={`navBtn ${view === 'parameters' ? 'navBtnActive' : ''}`}
            onClick={() => setView('parameters')}
          >
            Parámetros
          </button>
        </div>

        <div className="sidebarFooter">
          <div className="chip">{me.email}</div>
          <button type="button" className="btn btnSecondary" onClick={onLogout}>
            Cerrar sesión
          </button>
        </div>
      </aside>

      <main className="main">
        <div className="pageHeader">
          <div>
            <h1 className="pageTitle">
              {view === 'preview' && 'Preview'}
              {view === 'trucks' && 'Camiones'}
              {view === 'drivers' && 'Choferes'}
              {view === 'assignments' && 'Asignaciones'}
              {view === 'calendar' && 'Calendario'}
              {view === 'parameters' && 'Parámetros'}
            </h1>
            <p className="pageHint">
              {view === 'preview' && 'Prueba rápida del cálculo vía API.'}
              {view === 'trucks' && 'CRUD de camiones (JWT requerido).'}
              {view === 'drivers' && 'CRUD de choferes (JWT requerido).'}
              {view === 'assignments' && 'Asignación chofer ↔ camión con vigencia.'}
              {view === 'calendar' && 'Eventos por rango y recursos.'}
              {view === 'parameters' && 'Parámetros globales (list/current/set).'}
            </p>
          </div>
          <div className="chip">API: {tokenTrimmed ? 'Conectado' : 'Sin token'}</div>
        </div>

        {view === 'preview' && (
          <form onSubmit={onSubmit} style={{ display: 'grid', gap: 12 }}>
            <section
              style={{
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 12,
                padding: 16,
              }}
            >
              <h2 style={{ marginTop: 0, fontSize: 16 }}>Trip preview</h2>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <label style={{ display: 'grid', gap: 6 }}>
                  <span style={{ fontSize: 12, opacity: 0.8 }}>Origen</span>
                  <input
                    value={form.origin ?? ''}
                    onChange={(e) => setForm((s) => ({ ...s, origin: e.target.value }))}
                    style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                  />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  <span style={{ fontSize: 12, opacity: 0.8 }}>Destino</span>
                  <input
                    value={form.destination ?? ''}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, destination: e.target.value }))
                    }
                    style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                  />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  <span style={{ fontSize: 12, opacity: 0.8 }}>KM ida</span>
                  <input
                    value={form.kmOutbound}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, kmOutbound: toNumber(e.target.value) }))
                    }
                    type="number"
                    min={0}
                    style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                  />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  <span style={{ fontSize: 12, opacity: 0.8 }}>KM vuelta</span>
                  <input
                    value={form.kmReturn}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, kmReturn: toNumber(e.target.value) }))
                    }
                    type="number"
                    min={0}
                    style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                  />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  <span style={{ fontSize: 12, opacity: 0.8 }}>Peso carga (kg)</span>
                  <input
                    value={showKg ? form.cargoKg ?? 0 : 0}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, cargoKg: toNumber(e.target.value) }))
                    }
                    type="number"
                    min={0}
                    style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                  />
                </label>
              </div>
              <p style={{ margin: '8px 0 0 0', opacity: 0.8 }}>
                KM total: <strong>{kmTotal}</strong>
              </p>
            </section>

            <section
              style={{
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 12,
                padding: 16,
              }}
            >
              <h2 style={{ marginTop: 0, fontSize: 16 }}>Costos / Parámetros</h2>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 10 }}>
                <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 12, opacity: 0.9 }}>
                  <input
                    type="radio"
                    name="machineCostsUnit"
                    checked={machineCostsUnit === 'perTrip'}
                    onChange={() => setMachineCostsUnit('perTrip')}
                  />
                  Gastos máquina+neumáticos por viaje (CLP)
                </label>
                <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 12, opacity: 0.9 }}>
                  <input
                    type="radio"
                    name="machineCostsUnit"
                    checked={machineCostsUnit === 'perKm'}
                    onChange={() => setMachineCostsUnit('perKm')}
                  />
                  Gastos máquina+neumáticos por km (CLP/km)
                </label>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                <label style={{ display: 'grid', gap: 6 }}>
                  <span style={{ fontSize: 12, opacity: 0.8 }}>Rendimiento (km/l)</span>
                  <input
                    value={form.kmPerLiter}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, kmPerLiter: toNumber(e.target.value) }))
                    }
                    type="number"
                    min={0}
                    step="0.01"
                    style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                  />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  <span style={{ fontSize: 12, opacity: 0.8 }}>Precio petróleo (CLP/l)</span>
                  <input
                    value={form.fuelPricePerLiter}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        fuelPricePerLiter: toNumber(e.target.value),
                      }))
                    }
                    type="number"
                    min={0}
                    style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                  />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  <span style={{ fontSize: 12, opacity: 0.8 }}>Peajes (CLP)</span>
                  <input
                    value={form.tollsCost}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, tollsCost: toNumber(e.target.value) }))
                    }
                    type="number"
                    min={0}
                    style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                  />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  <span style={{ fontSize: 12, opacity: 0.8 }}>Viático (CLP)</span>
                  <input
                    value={form.viaticCost}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, viaticCost: toNumber(e.target.value) }))
                    }
                    type="number"
                    min={0}
                    style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                  />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  <span style={{ fontSize: 12, opacity: 0.8 }}>Sueldo base chofer (CLP)</span>
                  <input
                    value={form.baseSalaryCost}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        baseSalaryCost: toNumber(e.target.value),
                      }))
                    }
                    type="number"
                    min={0}
                    style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                  />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  <span style={{ fontSize: 12, opacity: 0.8 }}>
                    Gastos máquina + neumáticos ({machineCostsUnit === 'perKm' ? 'CLP/km' : 'CLP'})
                  </span>
                  <input
                    value={machineCostsUnit === 'perKm' ? machineAndTiresCostPerKm : machineAndTiresCostPerTrip}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        ...(machineCostsUnit === 'perKm'
                          ? { machineCostPerKm: toNumber(e.target.value), tiresCostPerKm: 0 }
                          : { machineAndTiresCost: toNumber(e.target.value) }),
                      }))
                    }
                    type="number"
                    min={0}
                    style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                  />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  <span style={{ fontSize: 12, opacity: 0.8 }}>% ganancia dueño</span>
                  <input
                    value={form.ownerProfitPct}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        ownerProfitPct: toNumber(e.target.value),
                      }))
                    }
                    type="number"
                    min={0}
                    max={100}
                    style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                  />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  <span style={{ fontSize: 12, opacity: 0.8 }}>% chofer</span>
                  <input
                    value={form.driverPct}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, driverPct: toNumber(e.target.value) }))
                    }
                    type="number"
                    min={0}
                    max={100}
                    style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                  />
                </label>
              </div>
            </section>

            <section
              style={{
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 12,
                padding: 16,
              }}
            >
              <h2 style={{ marginTop: 0, fontSize: 16 }}>Gastos camión</h2>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 10 }}>
                <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 12, opacity: 0.9 }}>
                  <input
                    type="radio"
                    name="truckCostsUnit"
                    checked={truckCostsUnit === 'perTrip'}
                    onChange={() => setTruckCostsUnit('perTrip')}
                  />
                  Valores por viaje (CLP)
                </label>
                <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 12, opacity: 0.9 }}>
                  <input
                    type="radio"
                    name="truckCostsUnit"
                    checked={truckCostsUnit === 'perKm'}
                    onChange={() => setTruckCostsUnit('perKm')}
                  />
                  Valores por km (CLP/km) — se multiplican por \(kmTotal\)
                </label>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                <label style={{ display: 'grid', gap: 6 }}>
                  <span style={{ fontSize: 12, opacity: 0.8 }}>
                    Seguro ({truckCostsUnit === 'perKm' ? 'CLP/km' : 'CLP'})
                  </span>
                  <input
                    value={form.insuranceCost}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, insuranceCost: toNumber(e.target.value) }))
                    }
                    type="number"
                    min={0}
                    style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                  />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  <span style={{ fontSize: 12, opacity: 0.8 }}>
                    Caja pana / averías ({truckCostsUnit === 'perKm' ? 'CLP/km' : 'CLP'})
                  </span>
                  <input
                    value={form.breakdownReserveCost}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, breakdownReserveCost: toNumber(e.target.value) }))
                    }
                    type="number"
                    min={0}
                    style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                  />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  <span style={{ fontSize: 12, opacity: 0.8 }}>
                    Mantención aceite ({truckCostsUnit === 'perKm' ? 'CLP/km' : 'CLP'})
                  </span>
                  <input
                    value={form.oilMaintenanceCost}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, oilMaintenanceCost: toNumber(e.target.value) }))
                    }
                    type="number"
                    min={0}
                    style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                  />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  <span style={{ fontSize: 12, opacity: 0.8 }}>
                    Mantención camión ({truckCostsUnit === 'perKm' ? 'CLP/km' : 'CLP'})
                  </span>
                  <input
                    value={form.truckMaintenanceCost}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, truckMaintenanceCost: toNumber(e.target.value) }))
                    }
                    type="number"
                    min={0}
                    style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                  />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  <span style={{ fontSize: 12, opacity: 0.8 }}>
                    Mantención rampa ({truckCostsUnit === 'perKm' ? 'CLP/km' : 'CLP'})
                  </span>
                  <input
                    value={form.trailerMaintenanceCost}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, trailerMaintenanceCost: toNumber(e.target.value) }))
                    }
                    type="number"
                    min={0}
                    style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                  />
                </label>
              </div>
            </section>

            <button
              type="submit"
              disabled={previewLoading || !tokenTrimmed}
              style={{
                padding: 12,
                borderRadius: 12,
                border: '1px solid rgba(255,255,255,0.2)',
                background: previewLoading || !tokenTrimmed ? '#222' : '#111',
                cursor: previewLoading || !tokenTrimmed ? 'not-allowed' : 'pointer',
              }}
            >
              {previewLoading ? 'Calculando…' : 'Calcular preview'}
            </button>

            {error && (
              <div style={{ color: '#ff8a8a', whiteSpace: 'pre-wrap' }}>{error}</div>
            )}

            {result && (
              <section
                style={{
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: 12,
                  padding: 16,
                }}
              >
                <h2 style={{ marginTop: 0, fontSize: 16 }}>Resultado</h2>
                <div style={{ display: 'grid', gap: 6, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}>
                  <div>Litros requeridos: {result.litersRequired}</div>
                  <div>Total costos: {result.totals.totalCosts}</div>
                  <div>Cobro sugerido: {result.totals.suggestedPrice}</div>
                  <div>Pago chofer: {result.totals.driverPayment}</div>
                  <div>Ganancia neta dueño: {result.totals.ownerNetProfit}</div>
                </div>

                <div style={{ marginTop: 12 }}>
                  <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 12, opacity: 0.9 }}>
                    <input
                      type="checkbox"
                      checked={showMath}
                      onChange={(e) => setShowMath(e.target.checked)}
                    />
                    Ver cálculo matemático
                  </label>
                </div>

                {showMath && (
                  <div style={{ marginTop: 10, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 12, opacity: 0.95, display: 'grid', gap: 6 }}>
                    {(() => {
                      const liters = kmTotal / form.kmPerLiter;
                      const fuelCost = liters * form.fuelPricePerLiter;
                      const machineCostsMultiplier = machineCostsUnit === 'perKm' ? kmTotal : 1;
                      const machineAndTiresCost =
                        machineCostsUnit === 'perTrip'
                          ? machineAndTiresCostPerTrip
                          : machineAndTiresCostPerKm * machineCostsMultiplier;
                      const truckMultiplier = truckCostsUnit === 'perKm' ? kmTotal : 1;
                      const truckFixedCosts =
                        (form.insuranceCost +
                          form.breakdownReserveCost +
                          form.oilMaintenanceCost +
                          form.truckMaintenanceCost +
                          form.trailerMaintenanceCost) * truckMultiplier;
                      const totalCosts =
                        fuelCost +
                        form.tollsCost +
                        form.viaticCost +
                        form.baseSalaryCost +
                        machineAndTiresCost +
                        truckFixedCosts;
                      const suggestedPrice =
                        totalCosts * (1 + form.ownerProfitPct / 100);
                      const driverPayment =
                        suggestedPrice * (form.driverPct / 100);
                      const ownerNetProfit =
                        suggestedPrice - totalCosts - driverPayment;
                      return (
                        <>
                          <div>
                            litersRequired = {kmTotal} / {form.kmPerLiter} ={' '}
                            {liters.toFixed(3)}
                          </div>
                          <div>
                            fuelCost = {liters.toFixed(3)} * {form.fuelPricePerLiter}{' '}
                            = {Math.round(fuelCost)}
                          </div>
                          <div>
                            machineAndTiresCost = {machineAndTiresCostPerKm} * {kmTotal}{' '}
                            = {Math.round(machineAndTiresCost)}
                          </div>
                          <div>
                            truckFixedCosts = (insurance+breakdown+oil+truck+trailer){' '}
                            * {truckMultiplier} = {Math.round(truckFixedCosts)}
                          </div>
                          <div>
                            totalCosts = fuel + tolls + viatic + baseSalary + machineAndTires + truckFixedCosts ={' '}
                            {Math.round(totalCosts)}
                          </div>
                          <div>
                            suggestedPrice = totalCosts * (1 + {form.ownerProfitPct}/100) ={' '}
                            {Math.round(suggestedPrice)}
                          </div>
                          <div>
                            driverPayment = suggestedPrice * ({form.driverPct}/100) ={' '}
                            {Math.round(driverPayment)}
                          </div>
                          <div>
                            ownerNetProfit = suggestedPrice - totalCosts - driverPayment ={' '}
                            {Math.round(ownerNetProfit)}
                          </div>
                          {result && (
                            <div style={{ marginTop: 6, opacity: 0.85 }}>
                              backend.totalCosts={result.totals.totalCosts} | backend.suggestedPrice={result.totals.suggestedPrice} | backend.driverPayment={result.totals.driverPayment}
                            </div>
                          )}
                        </>
                      );
                    })()}
                    <div>kmTotal = kmOutbound + kmReturn = {form.kmOutbound} + {form.kmReturn} = {kmTotal}</div>
                  </div>
                )}
              </section>
            )}
          </form>
        )}

        {view === 'trucks' && <TrucksPanel token={token} />}
        {view === 'drivers' && <DriversPanel token={token} />}
        {view === 'assignments' && <AssignmentsPanel token={token} />}
        {view === 'calendar' && <CalendarPanel token={token} />}
        {view === 'parameters' && <ParametersPanel token={token} />}
      </main>
    </div>
  );
}
