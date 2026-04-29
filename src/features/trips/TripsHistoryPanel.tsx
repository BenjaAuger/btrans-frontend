import { useEffect, useMemo, useState } from 'react';
import { HttpError } from '../../services/http';
import { listDrivers } from '../drivers/api';
import type { Driver } from '../drivers/types';
import { listTrucks } from '../trucks/api';
import type { Truck } from '../trucks/types';
import { deleteTrip, getTrip, listTrips, updateTrip } from './api';
import type { TripDetail, TripListItem, TripPreviewRequest } from './types';

function toPrintableMoney(value: string | number): string {
  const n = typeof value === 'string' ? Number(value) : value;
  if (!Number.isFinite(n)) return String(value);
  return Math.round(n).toLocaleString('es-CL');
}

function toNumber(value: string | number | null | undefined): number | null {
  if (value == null) return null;
  const n = typeof value === 'string' ? Number(value) : value;
  return Number.isFinite(n) ? n : null;
}

function getCostAmount(trip: TripDetail, concept: string): number {
  const found = trip.costs.find((c) => c.concept === concept);
  const n = toNumber(found?.amount);
  return n == null ? 0 : n;
}

export function TripsHistoryPanel({ token }: { token: string }) {
  const tokenTrimmed = token.trim();
  const canUseApi = tokenTrimmed.length > 0;

  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [trucks, setTrucks] = useState<Truck[]>([]);
  const [items, setItems] = useState<TripListItem[]>([]);

  const [filters, setFilters] = useState({
    driverId: '',
    truckId: '',
    destination: '',
    status: '',
    startAt: '',
    endAt: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [editOpen, setEditOpen] = useState(false);
  const [editTripId, setEditTripId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<
    null | (TripPreviewRequest & { origin: string; destination: string; tripType: 'RECURRENT' | 'OCCASIONAL' })
  >(null);
  const [editSaving, setEditSaving] = useState(false);

  const numericFields: Array<{ key: keyof TripPreviewRequest; label: string }> = [
    { key: 'kmOutbound', label: 'KM ida' },
    { key: 'kmReturn', label: 'KM vuelta' },
    { key: 'kmPerLiter', label: 'Rendimiento (km/l)' },
    { key: 'fuelPricePerLiter', label: 'Precio combustible (CLP/l)' },
    { key: 'tollsCost', label: 'Peajes (CLP)' },
    { key: 'viaticCost', label: 'Viático (CLP)' },
    { key: 'baseSalaryCost', label: 'Sueldo base (CLP)' },
    { key: 'machineAndTiresCost', label: 'Máquina+neumáticos (CLP por viaje)' },
    { key: 'ownerProfitPct', label: '% ganancia dueño' },
    { key: 'driverPct', label: '% chofer' },
    { key: 'driverCargoCost', label: 'Extra por carga chofer (CLP)' },
    { key: 'insuranceCost', label: 'Seguro (CLP)' },
    { key: 'breakdownReserveCost', label: 'Reserva averías (CLP)' },
    { key: 'oilMaintenanceCost', label: 'Mantención aceite (CLP)' },
    { key: 'truckMaintenanceCost', label: 'Mantención tracto (CLP)' },
    { key: 'trailerMaintenanceCost', label: 'Mantención rampla (CLP)' },
  ];

  async function bootstrap() {
    if (!canUseApi) return;
    setLoading(true);
    setError(null);
    try {
      const [d, t] = await Promise.all([listDrivers(tokenTrimmed), listTrucks(tokenTrimmed)]);
      setDrivers(d);
      setTrucks(t);
    } catch (err) {
      if (err instanceof HttpError) {
        setError(`HTTP ${err.status}: ${JSON.stringify(err.body)}`);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Error desconocido');
      }
    } finally {
      setLoading(false);
    }
  }

  async function refresh() {
    if (!canUseApi) return;
    setLoading(true);
    setError(null);
    try {
      const res = await listTrips(
        {
          driverId: filters.driverId.trim() || undefined,
          truckId: filters.truckId.trim() || undefined,
          destination: filters.destination.trim() || undefined,
          status: filters.status.trim() || undefined,
          startAt: filters.startAt.trim() || undefined,
          endAt: filters.endAt.trim() || undefined,
          take: 200,
        },
        tokenTrimmed,
      );
      setItems(res);
    } catch (err) {
      if (err instanceof HttpError) {
        setError(`HTTP ${err.status}: ${JSON.stringify(err.body)}`);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Error desconocido');
      }
    } finally {
      setLoading(false);
    }
  }

  async function openEdit(tripId: string) {
    if (!canUseApi) return;
    setError(null);
    setEditSaving(false);
    try {
      const trip = await getTrip(tripId, tokenTrimmed);

      const kmPerLiter = toNumber(trip.truck.kmPerLiter) ?? 1;
      const fuelCost = getCostAmount(trip, 'FUEL');
      const litersRequired = trip.kmTotal > 0 ? trip.kmTotal / kmPerLiter : 0;
      const fuelPricePerLiter = litersRequired > 0 ? fuelCost / litersRequired : 0;

      const machineAndTiresCost = getCostAmount(trip, 'MACHINE_AND_TIRES');

      const ownerProfitPct = toNumber(trip.summary?.ownerProfitPct) ?? 0;
      const driverPct = toNumber(trip.summary?.driverPct) ?? 0;

      setEditTripId(tripId);
      setEditForm({
        origin: trip.origin,
        destination: trip.destination,
        tripType: trip.tripType,
        kmOutbound: trip.kmOutbound,
        kmReturn: trip.kmReturn,
        kmPerLiter,
        fuelPricePerLiter,
        tollsCost: getCostAmount(trip, 'TOLLS'),
        viaticCost: getCostAmount(trip, 'VIATIC'),
        baseSalaryCost: getCostAmount(trip, 'BASE_SALARY'),
        machineAndTiresCost,
        ownerProfitPct,
        driverPct,
        cargoKg: trip.cargoKg ?? undefined,
        driverCargoCost: getCostAmount(trip, 'DRIVER_CARGO_COST'),
        insuranceCost: getCostAmount(trip, 'INSURANCE'),
        breakdownReserveCost: getCostAmount(trip, 'BREAKDOWN_RESERVE'),
        oilMaintenanceCost: getCostAmount(trip, 'OIL_MAINTENANCE'),
        truckMaintenanceCost: getCostAmount(trip, 'TRUCK_MAINTENANCE'),
        trailerMaintenanceCost: getCostAmount(trip, 'TRAILER_MAINTENANCE'),
      });
      setEditOpen(true);
    } catch (err) {
      if (err instanceof HttpError) {
        setError(`HTTP ${err.status}: ${JSON.stringify(err.body)}`);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Error desconocido');
      }
    }
  }

  async function saveEdit() {
    if (!canUseApi || !editTripId || !editForm) return;
    setEditSaving(true);
    setError(null);
    try {
      await updateTrip(editTripId, editForm, tokenTrimmed);
      setEditOpen(false);
      setEditTripId(null);
      setEditForm(null);
      await refresh();
    } catch (err) {
      if (err instanceof HttpError) {
        setError(`HTTP ${err.status}: ${JSON.stringify(err.body)}`);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Error desconocido');
      }
    } finally {
      setEditSaving(false);
    }
  }

  async function onDeleteTrip(tripId: string) {
    if (!canUseApi) return;
    const ok = window.confirm('¿Eliminar este viaje? Esta acción no se puede deshacer.');
    if (!ok) return;

    setLoading(true);
    setError(null);
    try {
      await deleteTrip(tripId, tokenTrimmed);
      // Si estabas editando el mismo viaje, cierra el panel
      if (editTripId === tripId) {
        setEditOpen(false);
        setEditTripId(null);
        setEditForm(null);
      }
      await refresh();
    } catch (err) {
      if (err instanceof HttpError) {
        setError(`HTTP ${err.status}: ${JSON.stringify(err.body)}`);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Error desconocido');
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void bootstrap().then(() => refresh());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tokenTrimmed]);

  const driverOptions = useMemo(() => drivers, [drivers]);
  const truckOptions = useMemo(() => trucks, [trucks]);

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <section style={{ border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, padding: 16 }}>
        <h2 style={{ marginTop: 0, fontSize: 16 }}>Historial de viajes</h2>

        {!canUseApi && (
          <div style={{ opacity: 0.8 }}>Necesitas un JWT para ver el historial.</div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginTop: 10 }}>
          <label style={{ display: 'grid', gap: 6 }}>
            <span style={{ fontSize: 12, opacity: 0.8 }}>Chofer</span>
            <select
              value={filters.driverId}
              onChange={(e) => setFilters((s) => ({ ...s, driverId: e.target.value }))}
              disabled={!canUseApi || loading}
              style={{ padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0f0f0f', color: '#fff' }}
            >
              <option value="">Todos</option>
              {driverOptions.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.rut})
                </option>
              ))}
            </select>
          </label>

          <label style={{ display: 'grid', gap: 6 }}>
            <span style={{ fontSize: 12, opacity: 0.8 }}>Camión</span>
            <select
              value={filters.truckId}
              onChange={(e) => setFilters((s) => ({ ...s, truckId: e.target.value }))}
              disabled={!canUseApi || loading}
              style={{ padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0f0f0f', color: '#fff' }}
            >
              <option value="">Todos</option>
              {truckOptions.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.model} ({t.patent})
                </option>
              ))}
            </select>
          </label>

          <label style={{ display: 'grid', gap: 6 }}>
            <span style={{ fontSize: 12, opacity: 0.8 }}>Destino contiene</span>
            <input
              value={filters.destination}
              onChange={(e) => setFilters((s) => ({ ...s, destination: e.target.value }))}
              disabled={!canUseApi || loading}
              placeholder="Ej: Santiago"
              style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
            />
          </label>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginTop: 10 }}>
          <label style={{ display: 'grid', gap: 6 }}>
            <span style={{ fontSize: 12, opacity: 0.8 }}>Estado</span>
            <select
              value={filters.status}
              onChange={(e) => setFilters((s) => ({ ...s, status: e.target.value }))}
              disabled={!canUseApi || loading}
              style={{ padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0f0f0f', color: '#fff' }}
            >
              <option value="">Todos</option>
              <option value="DRAFT">DRAFT</option>
              <option value="CONFIRMED">CONFIRMED</option>
              <option value="CANCELLED">CANCELLED</option>
            </select>
          </label>

          <label style={{ display: 'grid', gap: 6 }}>
            <span style={{ fontSize: 12, opacity: 0.8 }}>Desde (ISO)</span>
            <input
              value={filters.startAt}
              onChange={(e) => setFilters((s) => ({ ...s, startAt: e.target.value }))}
              disabled={!canUseApi || loading}
              placeholder="2026-04-29T00:00:00.000Z"
              style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
            />
          </label>

          <label style={{ display: 'grid', gap: 6 }}>
            <span style={{ fontSize: 12, opacity: 0.8 }}>Hasta (ISO)</span>
            <input
              value={filters.endAt}
              onChange={(e) => setFilters((s) => ({ ...s, endAt: e.target.value }))}
              disabled={!canUseApi || loading}
              placeholder="2026-04-29T23:59:59.999Z"
              style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
            />
          </label>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 12 }}>
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={loading || !canUseApi}
            style={{
              padding: '10px 12px',
              borderRadius: 12,
              border: '1px solid rgba(255,255,255,0.2)',
              background: loading || !canUseApi ? '#222' : '#111',
              cursor: loading || !canUseApi ? 'not-allowed' : 'pointer',
            }}
          >
            {loading ? 'Cargando…' : 'Aplicar filtros'}
          </button>
          <div style={{ opacity: 0.75, fontSize: 12, alignSelf: 'center' }}>
            {items.length} viaje(s)
          </div>
        </div>

        {error && <div style={{ marginTop: 10, color: '#ff8a8a', whiteSpace: 'pre-wrap' }}>{error}</div>}
      </section>

      <section style={{ border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, padding: 16 }}>
        <h3 style={{ margin: 0, fontSize: 14, opacity: 0.9 }}>Listado</h3>

        <div style={{ marginTop: 12, overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ textAlign: 'left', fontSize: 12, opacity: 0.8 }}>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>Fecha</th>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>Chofer</th>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>Camión</th>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>Origen</th>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>Destino</th>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>KM</th>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>Cobro sugerido</th>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>Total costos</th>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }} />
              </tr>
            </thead>
            <tbody>
              {items.map((t) => (
                <tr key={t.id}>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    {new Date(t.createdAt).toLocaleString('es-CL')}
                  </td>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    {t.driver.name}
                  </td>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    {t.truck.model} ({t.truck.patent})
                  </td>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>{t.origin}</td>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>{t.destination}</td>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>{t.kmTotal}</td>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    {t.summary ? toPrintableMoney(t.summary.suggestedPrice) : ''}
                  </td>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    {t.summary ? toPrintableMoney(t.summary.totalCosts) : ''}
                  </td>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        onClick={() => void openEdit(t.id)}
                        disabled={!canUseApi || loading}
                        style={{
                          padding: '8px 10px',
                          borderRadius: 10,
                          border: '1px solid rgba(255,255,255,0.2)',
                          background: '#111',
                          cursor: !canUseApi || loading ? 'not-allowed' : 'pointer',
                        }}
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDeleteTrip(t.id)}
                        disabled={!canUseApi || loading}
                        style={{
                          padding: '8px 10px',
                          borderRadius: 10,
                          border: '1px solid rgba(255,255,255,0.2)',
                          background: '#1a0f0f',
                          cursor: !canUseApi || loading ? 'not-allowed' : 'pointer',
                        }}
                      >
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={9} style={{ padding: 10, opacity: 0.7 }}>
                    {canUseApi ? 'Sin viajes.' : 'Ingresa con JWT.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {editOpen && editForm && (
        <section style={{ border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, padding: 16 }}>
          <h3 style={{ margin: 0, fontSize: 14, opacity: 0.9 }}>Editar viaje</h3>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginTop: 12 }}>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>Origen</span>
              <input
                value={editForm.origin}
                onChange={(e) => setEditForm((s) => (s ? { ...s, origin: e.target.value } : s))}
                disabled={editSaving}
                style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
              />
            </label>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>Destino</span>
              <input
                value={editForm.destination}
                onChange={(e) => setEditForm((s) => (s ? { ...s, destination: e.target.value } : s))}
                disabled={editSaving}
                style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
              />
            </label>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>Tipo</span>
              <select
                value={editForm.tripType}
                onChange={(e) =>
                  setEditForm((s) =>
                    s ? { ...s, tripType: e.target.value as 'RECURRENT' | 'OCCASIONAL' } : s,
                  )
                }
                disabled={editSaving}
                style={{ padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0f0f0f', color: '#fff' }}
              >
                <option value="RECURRENT">RECURRENT</option>
                <option value="OCCASIONAL">OCCASIONAL</option>
              </select>
            </label>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginTop: 12 }}>
            {numericFields.map(({ key, label }) => (
              <label key={key} style={{ display: 'grid', gap: 6 }}>
                <span style={{ fontSize: 12, opacity: 0.8 }}>{label}</span>
                <input
                  type="number"
                  value={editForm[key] as number}
                  onChange={(e) =>
                    setEditForm((s) => (s ? { ...s, [key]: Number(e.target.value) } : s))
                  }
                  disabled={editSaving}
                  style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                />
              </label>
            ))}
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>Carga (kg)</span>
              <input
                type="number"
                value={editForm.cargoKg ?? ''}
                onChange={(e) =>
                  setEditForm((s) =>
                    s
                      ? {
                          ...s,
                          cargoKg: e.target.value === '' ? undefined : Number(e.target.value),
                        }
                      : s,
                  )
                }
                disabled={editSaving}
                style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
              />
            </label>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 12 }}>
            <button
              type="button"
              onClick={() => void saveEdit()}
              disabled={editSaving}
              style={{
                padding: '10px 12px',
                borderRadius: 12,
                border: '1px solid rgba(255,255,255,0.2)',
                background: editSaving ? '#222' : '#111',
                cursor: editSaving ? 'not-allowed' : 'pointer',
              }}
            >
              {editSaving ? 'Guardando…' : 'Guardar cambios'}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditOpen(false);
                setEditTripId(null);
                setEditForm(null);
              }}
              disabled={editSaving}
              style={{
                padding: '10px 12px',
                borderRadius: 12,
                border: '1px solid rgba(255,255,255,0.2)',
                background: '#111',
                cursor: editSaving ? 'not-allowed' : 'pointer',
              }}
            >
              Cancelar
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

