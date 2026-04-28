import { useEffect, useMemo, useState } from 'react';
import { listDrivers } from '../drivers/api';
import type { Driver } from '../drivers/types';
import { listTrucks } from '../trucks/api';
import type { Truck } from '../trucks/types';
import { HttpError } from '../../services/http';
import {
  createCalendarEvent,
  deleteCalendarEvent,
  listCalendarEvents,
  updateCalendarEvent,
} from './api';
import type {
  CalendarEvent,
  CalendarEventType,
  CreateCalendarEventRequest,
} from './types';

function toLocalInputValue(d: Date): string {
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}

function defaultCreateForm(): CreateCalendarEventRequest {
  const start = new Date();
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  return {
    type: 'OTHER',
    startAt: toLocalInputValue(start),
    endAt: toLocalInputValue(end),
    truckId: '',
    driverId: '',
    tripId: '',
    notes: '',
  };
}

export function CalendarPanel({ token }: { token: string }) {
  const tokenTrimmed = token.trim();
  const canUseApi = tokenTrimmed.length > 0;

  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [trucks, setTrucks] = useState<Truck[]>([]);

  const [items, setItems] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [filters, setFilters] = useState(() => {
    const start = new Date();
    const end = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000);
    return {
      startAt: toLocalInputValue(start),
      endAt: toLocalInputValue(end),
      truckId: '',
      driverId: '',
    };
  });

  const [createForm, setCreateForm] = useState<CreateCalendarEventRequest>(() =>
    defaultCreateForm(),
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<CreateCalendarEventRequest>>({});

  const driverById = useMemo(() => {
    const map = new Map<string, Driver>();
    for (const d of drivers) map.set(d.id, d);
    return map;
  }, [drivers]);

  const truckById = useMemo(() => {
    const map = new Map<string, Truck>();
    for (const t of trucks) map.set(t.id, t);
    return map;
  }, [trucks]);

  async function boot() {
    if (!canUseApi) return;
    setLoading(true);
    setError(null);
    try {
      const [d, t] = await Promise.all([
        listDrivers(tokenTrimmed),
        listTrucks(tokenTrimmed),
      ]);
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
      const res = await listCalendarEvents(
        {
          startAt: new Date(filters.startAt).toISOString(),
          endAt: new Date(filters.endAt).toISOString(),
          truckId: filters.truckId.trim() || undefined,
          driverId: filters.driverId.trim() || undefined,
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

  useEffect(() => {
    void boot().then(refresh);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tokenTrimmed]);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!canUseApi) return;
    setLoading(true);
    setError(null);
    try {
      const payload: CreateCalendarEventRequest = {
        type: createForm.type,
        startAt: new Date(createForm.startAt).toISOString(),
        endAt: new Date(createForm.endAt).toISOString(),
      };
      const truckId = createForm.truckId?.trim();
      const driverId = createForm.driverId?.trim();
      const tripId = createForm.tripId?.trim();
      const notes = createForm.notes?.trim();
      if (truckId) payload.truckId = truckId;
      if (driverId) payload.driverId = driverId;
      if (tripId) payload.tripId = tripId;
      if (notes) payload.notes = notes;

      await createCalendarEvent(payload, tokenTrimmed);
      setCreateForm(defaultCreateForm());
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

  function startEdit(ev: CalendarEvent) {
    setEditingId(ev.id);
    setEditForm({
      type: ev.type,
      startAt: ev.startAt,
      endAt: ev.endAt,
      truckId: ev.truckId ?? '',
      driverId: ev.driverId ?? '',
      tripId: ev.tripId ?? '',
      notes: ev.notes ?? '',
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setEditForm({});
  }

  async function saveEdit() {
    if (!canUseApi || !editingId) return;
    setLoading(true);
    setError(null);
    try {
      const payload: Partial<CreateCalendarEventRequest> = { ...editForm };
      if (payload.startAt) payload.startAt = new Date(payload.startAt).toISOString();
      if (payload.endAt) payload.endAt = new Date(payload.endAt).toISOString();
      if (payload.truckId !== undefined) payload.truckId = payload.truckId.trim() || undefined;
      if (payload.driverId !== undefined) payload.driverId = payload.driverId.trim() || undefined;
      if (payload.tripId !== undefined) payload.tripId = payload.tripId.trim() || undefined;
      if (payload.notes !== undefined) payload.notes = payload.notes.trim() || undefined;

      await updateCalendarEvent(editingId, payload, tokenTrimmed);
      cancelEdit();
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

  async function onDelete(id: string) {
    if (!canUseApi) return;
    setLoading(true);
    setError(null);
    try {
      await deleteCalendarEvent(id, tokenTrimmed);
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

  const types: CalendarEventType[] = ['TRIP', 'MAINTENANCE', 'BLOCK', 'OTHER'];

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      {!canUseApi && (
        <div style={{ opacity: 0.8 }}>Necesitas un JWT para usar el calendario.</div>
      )}

      <section style={{ border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, padding: 16 }}>
        <h2 style={{ marginTop: 0, fontSize: 16 }}>Calendario</h2>

        <form onSubmit={onCreate} style={{ display: 'grid', gap: 10 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>Tipo</span>
              <select
                value={createForm.type}
                onChange={(e) => setCreateForm((s) => ({ ...s, type: e.target.value as CalendarEventType }))}
                style={{ padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0b0b0b', color: '#fff' }}
              >
                {types.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </label>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>Inicio</span>
              <input
                type="datetime-local"
                value={createForm.startAt}
                onChange={(e) => setCreateForm((s) => ({ ...s, startAt: e.target.value }))}
                style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
              />
            </label>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>Fin</span>
              <input
                type="datetime-local"
                value={createForm.endAt}
                onChange={(e) => setCreateForm((s) => ({ ...s, endAt: e.target.value }))}
                style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
              />
            </label>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>Camión (opcional)</span>
              <select
                value={createForm.truckId ?? ''}
                onChange={(e) => setCreateForm((s) => ({ ...s, truckId: e.target.value }))}
                style={{ padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0b0b0b', color: '#fff' }}
              >
                <option value="">Sin camión</option>
                {trucks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.patent} — {t.model}
                  </option>
                ))}
              </select>
            </label>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>Chofer (opcional)</span>
              <select
                value={createForm.driverId ?? ''}
                onChange={(e) => setCreateForm((s) => ({ ...s, driverId: e.target.value }))}
                style={{ padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0b0b0b', color: '#fff' }}
              >
                <option value="">Sin chofer</option>
                {drivers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.rut})
                  </option>
                ))}
              </select>
            </label>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>TripId (opcional)</span>
              <input
                value={createForm.tripId ?? ''}
                onChange={(e) => setCreateForm((s) => ({ ...s, tripId: e.target.value }))}
                placeholder="uuid"
                style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
              />
            </label>
          </div>

          <label style={{ display: 'grid', gap: 6 }}>
            <span style={{ fontSize: 12, opacity: 0.8 }}>Notas (opcional)</span>
            <input
              value={createForm.notes ?? ''}
              onChange={(e) => setCreateForm((s) => ({ ...s, notes: e.target.value }))}
              style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
            />
          </label>

          <button
            type="submit"
            disabled={loading || !canUseApi}
            style={{
              padding: 12,
              borderRadius: 12,
              border: '1px solid rgba(255,255,255,0.2)',
              background: loading ? '#222' : '#111',
              cursor: loading ? 'not-allowed' : 'pointer',
            }}
          >
            {loading ? 'Guardando…' : 'Crear evento'}
          </button>
        </form>
      </section>

      <section style={{ border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, padding: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
          <h3 style={{ margin: 0, fontSize: 14, opacity: 0.9 }}>Filtros</h3>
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
            {loading ? 'Cargando…' : 'Refrescar'}
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 12, marginTop: 10 }}>
          <label style={{ display: 'grid', gap: 6 }}>
            <span style={{ fontSize: 12, opacity: 0.8 }}>Desde</span>
            <input type="datetime-local" value={filters.startAt} onChange={(e) => setFilters((s) => ({ ...s, startAt: e.target.value }))} style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }} />
          </label>
          <label style={{ display: 'grid', gap: 6 }}>
            <span style={{ fontSize: 12, opacity: 0.8 }}>Hasta</span>
            <input type="datetime-local" value={filters.endAt} onChange={(e) => setFilters((s) => ({ ...s, endAt: e.target.value }))} style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }} />
          </label>
          <label style={{ display: 'grid', gap: 6 }}>
            <span style={{ fontSize: 12, opacity: 0.8 }}>Camión</span>
            <select value={filters.truckId} onChange={(e) => setFilters((s) => ({ ...s, truckId: e.target.value }))} style={{ padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0b0b0b', color: '#fff' }}>
              <option value="">Todos</option>
              {trucks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.patent}
                </option>
              ))}
            </select>
          </label>
          <label style={{ display: 'grid', gap: 6 }}>
            <span style={{ fontSize: 12, opacity: 0.8 }}>Chofer</span>
            <select value={filters.driverId} onChange={(e) => setFilters((s) => ({ ...s, driverId: e.target.value }))} style={{ padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0b0b0b', color: '#fff' }}>
              <option value="">Todos</option>
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        {error && <div style={{ marginTop: 10, color: '#ff8a8a', whiteSpace: 'pre-wrap' }}>{error}</div>}

        {editingId && (
          <div style={{ marginTop: 12, padding: 12, border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ fontSize: 12, opacity: 0.8 }}>Editando: {editingId}</div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button type="button" onClick={() => void saveEdit()} disabled={loading} style={{ padding: '10px 12px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.2)', background: '#111', cursor: 'pointer' }}>
                  Guardar
                </button>
                <button type="button" onClick={cancelEdit} disabled={loading} style={{ padding: '10px 12px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.2)', background: '#111', cursor: 'pointer' }}>
                  Cancelar
                </button>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginTop: 10 }}>
              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ fontSize: 12, opacity: 0.8 }}>Tipo</span>
                <select value={(editForm.type ?? 'OTHER') as CalendarEventType} onChange={(e) => setEditForm((s) => ({ ...s, type: e.target.value as CalendarEventType }))} style={{ padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0b0b0b', color: '#fff' }}>
                  {types.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ fontSize: 12, opacity: 0.8 }}>Inicio</span>
                <input value={editForm.startAt ?? ''} onChange={(e) => setEditForm((s) => ({ ...s, startAt: e.target.value }))} style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }} />
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ fontSize: 12, opacity: 0.8 }}>Fin</span>
                <input value={editForm.endAt ?? ''} onChange={(e) => setEditForm((s) => ({ ...s, endAt: e.target.value }))} style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }} />
              </label>
            </div>
          </div>
        )}

        <div style={{ marginTop: 12, overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ textAlign: 'left', fontSize: 12, opacity: 0.8 }}>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>Tipo</th>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>Inicio</th>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>Fin</th>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>Camión</th>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>Chofer</th>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {items.map((ev) => (
                <tr key={ev.id}>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>{ev.type}</td>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>{ev.startAt}</td>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>{ev.endAt}</td>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>{ev.truckId ? (truckById.get(ev.truckId)?.patent ?? ev.truckId) : ''}</td>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>{ev.driverId ? (driverById.get(ev.driverId)?.name ?? ev.driverId) : ''}</td>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                      <button type="button" onClick={() => startEdit(ev)} style={{ padding: '6px 10px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.2)', background: '#111', cursor: 'pointer' }}>
                        Editar
                      </button>
                      <button type="button" onClick={() => void onDelete(ev.id)} disabled={loading} style={{ padding: '6px 10px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.2)', background: '#111', cursor: loading ? 'not-allowed' : 'pointer' }}>
                        Borrar
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ padding: 10, opacity: 0.7 }}>
                    {canUseApi ? 'Sin eventos en el rango.' : 'Ingresa con JWT para ver eventos.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

