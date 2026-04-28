import { useEffect, useMemo, useState } from 'react';
import { listDrivers } from '../drivers/api';
import type { Driver } from '../drivers/types';
import { listTrucks } from '../trucks/api';
import type { Truck } from '../trucks/types';
import { HttpError } from '../../services/http';
import {
  createAssignment,
  deleteAssignment,
  listAssignments,
  updateAssignment,
} from './api';
import type { Assignment, CreateAssignmentRequest } from './types';

function defaultCreateForm(): CreateAssignmentRequest {
  const now = new Date();
  const startsAt = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
  return {
    driverId: '',
    truckId: '',
    startsAt,
    endsAt: '',
    reason: '',
  };
}

export function AssignmentsPanel({ token }: { token: string }) {
  const tokenTrimmed = token.trim();
  const canUseApi = tokenTrimmed.length > 0;

  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [trucks, setTrucks] = useState<Truck[]>([]);

  const [items, setItems] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [filters, setFilters] = useState({
    current: true,
    driverId: '',
    truckId: '',
  });

  const [createForm, setCreateForm] = useState<CreateAssignmentRequest>(() =>
    defaultCreateForm(),
  );

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<CreateAssignmentRequest>>({});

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
      const res = await listAssignments(
        {
          current: filters.current,
          driverId: filters.driverId.trim() || undefined,
          truckId: filters.truckId.trim() || undefined,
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

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!canUseApi) return;
    setLoading(true);
    setError(null);
    try {
      const payload: CreateAssignmentRequest = {
        driverId: createForm.driverId,
        truckId: createForm.truckId,
        startsAt: new Date(createForm.startsAt).toISOString(),
      };
      const endsAt = createForm.endsAt?.trim();
      const reason = createForm.reason?.trim();
      if (endsAt) payload.endsAt = new Date(endsAt).toISOString();
      if (reason) payload.reason = reason;

      await createAssignment(payload, tokenTrimmed);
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

  function startEdit(a: Assignment) {
    setEditingId(a.id);
    setEditForm({
      driverId: a.driverId,
      truckId: a.truckId,
      startsAt: a.startsAt,
      endsAt: a.endsAt ?? '',
      reason: a.reason ?? '',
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
      const payload: Partial<CreateAssignmentRequest> = { ...editForm };
      if (payload.startsAt) payload.startsAt = new Date(payload.startsAt).toISOString();
      if (payload.endsAt) payload.endsAt = new Date(payload.endsAt).toISOString();
      if (payload.reason !== undefined) payload.reason = payload.reason.trim();
      await updateAssignment(editingId, payload, tokenTrimmed);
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
      await deleteAssignment(id, tokenTrimmed);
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

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      {!canUseApi && (
        <div style={{ opacity: 0.8 }}>Necesitas un JWT para usar asignaciones.</div>
      )}

      <section style={{ border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, padding: 16 }}>
        <h2 style={{ marginTop: 0, fontSize: 16 }}>Asignar chofer ↔ camión</h2>

        <form onSubmit={onCreate} style={{ display: 'grid', gap: 10 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>Chofer</span>
              <select
                value={createForm.driverId}
                onChange={(e) => setCreateForm((s) => ({ ...s, driverId: e.target.value }))}
                style={{ padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0b0b0b', color: '#fff' }}
              >
                <option value="">Selecciona...</option>
                {drivers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.rut})
                  </option>
                ))}
              </select>
            </label>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>Camión</span>
              <select
                value={createForm.truckId}
                onChange={(e) => setCreateForm((s) => ({ ...s, truckId: e.target.value }))}
                style={{ padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0b0b0b', color: '#fff' }}
              >
                <option value="">Selecciona...</option>
                {trucks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.patent} — {t.model}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>Inicio</span>
              <input
                type="datetime-local"
                value={createForm.startsAt}
                onChange={(e) => setCreateForm((s) => ({ ...s, startsAt: e.target.value }))}
                style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
              />
            </label>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>Fin (opcional)</span>
              <input
                type="datetime-local"
                value={createForm.endsAt ?? ''}
                onChange={(e) => setCreateForm((s) => ({ ...s, endsAt: e.target.value }))}
                style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
              />
            </label>
          </div>

          <label style={{ display: 'grid', gap: 6 }}>
            <span style={{ fontSize: 12, opacity: 0.8 }}>Motivo (opcional)</span>
            <input
              value={createForm.reason ?? ''}
              onChange={(e) => setCreateForm((s) => ({ ...s, reason: e.target.value }))}
              style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
            />
          </label>

          <button
            type="submit"
            disabled={loading || !canUseApi || !createForm.driverId || !createForm.truckId}
            style={{
              padding: 12,
              borderRadius: 12,
              border: '1px solid rgba(255,255,255,0.2)',
              background: loading ? '#222' : '#111',
              cursor: loading ? 'not-allowed' : 'pointer',
            }}
          >
            {loading ? 'Guardando…' : 'Crear asignación'}
          </button>
        </form>
      </section>

      <section style={{ border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, padding: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
          <h3 style={{ margin: 0, fontSize: 14, opacity: 0.9 }}>Listado</h3>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 12, opacity: 0.9 }}>
              <input
                type="checkbox"
                checked={filters.current}
                onChange={(e) => setFilters((s) => ({ ...s, current: e.target.checked }))}
              />
              Solo vigentes
            </label>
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

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 10 }}>
              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ fontSize: 12, opacity: 0.8 }}>Chofer</span>
                <select
                  value={editForm.driverId ?? ''}
                  onChange={(e) => setEditForm((s) => ({ ...s, driverId: e.target.value }))}
                  style={{ padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0b0b0b', color: '#fff' }}
                >
                  <option value="">Selecciona...</option>
                  {drivers.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.rut})
                    </option>
                  ))}
                </select>
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ fontSize: 12, opacity: 0.8 }}>Camión</span>
                <select
                  value={editForm.truckId ?? ''}
                  onChange={(e) => setEditForm((s) => ({ ...s, truckId: e.target.value }))}
                  style={{ padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0b0b0b', color: '#fff' }}
                >
                  <option value="">Selecciona...</option>
                  {trucks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.patent} — {t.model}
                    </option>
                  ))}
                </select>
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ fontSize: 12, opacity: 0.8 }}>Inicio</span>
                <input
                  value={editForm.startsAt ?? ''}
                  onChange={(e) => setEditForm((s) => ({ ...s, startsAt: e.target.value }))}
                  style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                />
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ fontSize: 12, opacity: 0.8 }}>Fin</span>
                <input
                  value={editForm.endsAt ?? ''}
                  onChange={(e) => setEditForm((s) => ({ ...s, endsAt: e.target.value }))}
                  style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                />
              </label>
            </div>
          </div>
        )}

        <div style={{ marginTop: 12, overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ textAlign: 'left', fontSize: 12, opacity: 0.8 }}>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>Chofer</th>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>Camión</th>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>Inicio</th>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>Fin</th>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {items.map((a) => (
                <tr key={a.id}>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    {driverById.get(a.driverId)?.name ?? a.driverId}
                  </td>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    {truckById.get(a.truckId)?.patent ?? a.truckId}
                  </td>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>{a.startsAt}</td>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>{a.endsAt ?? ''}</td>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                      <button type="button" onClick={() => startEdit(a)} style={{ padding: '6px 10px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.2)', background: '#111', cursor: 'pointer' }}>
                        Editar
                      </button>
                      <button type="button" onClick={() => void onDelete(a.id)} disabled={loading} style={{ padding: '6px 10px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.2)', background: '#111', cursor: loading ? 'not-allowed' : 'pointer' }}>
                        Borrar
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ padding: 10, opacity: 0.7 }}>
                    {canUseApi ? 'Sin asignaciones.' : 'Ingresa con JWT para ver asignaciones.'}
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

