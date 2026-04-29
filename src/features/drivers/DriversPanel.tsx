import { useEffect, useMemo, useState } from 'react';
import { HttpError } from '../../services/http';
import { createDriver, deleteDriver, listDrivers, updateDriver } from './api';
import type { CreateDriverRequest, Driver } from './types';
import { listTrucks } from '../trucks/api';
import type { Truck } from '../trucks/types';

type DriverForm = {
  rut: string;
  name: string;
  phone: string;
  email: string;
  truckId: string;
  viaticCostDefault: string;
  baseSalaryCostDefault: string;
};

function toNumberOrUndefined(value: string): number | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : undefined;
}

function defaultCreateForm(): DriverForm {
  return {
    rut: '',
    name: '',
    phone: '',
    email: '',
    truckId: '',
    viaticCostDefault: '',
    baseSalaryCostDefault: '',
  };
}

export function DriversPanel({ token }: { token: string }) {
  const [items, setItems] = useState<Driver[]>([]);
  const [trucks, setTrucks] = useState<Truck[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createForm, setCreateForm] = useState<DriverForm>(() =>
    defaultCreateForm(),
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<DriverForm>>({});

  const tokenTrimmed = token.trim();
  const canUseApi = tokenTrimmed.length > 0;

  async function refresh() {
    if (!canUseApi) return;
    setLoading(true);
    setError(null);
    try {
      const [driversRes, trucksRes] = await Promise.all([
        listDrivers(tokenTrimmed),
        listTrucks(tokenTrimmed),
      ]);
      setItems(driversRes);
      setTrucks(trucksRes);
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
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tokenTrimmed]);

  const trucksById = useMemo(() => {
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
      const payload: CreateDriverRequest = {
        rut: createForm.rut.trim(),
        name: createForm.name.trim(),
      };
      const phone = createForm.phone?.trim();
      const email = createForm.email?.trim();
      const truckId = createForm.truckId?.trim();
      if (phone) payload.phone = phone;
      if (email) payload.email = email;
      if (truckId) payload.truckId = truckId;

      const viaticCostDefault = toNumberOrUndefined(createForm.viaticCostDefault);
      const baseSalaryCostDefault = toNumberOrUndefined(createForm.baseSalaryCostDefault);
      if (viaticCostDefault !== undefined) payload.viaticCostDefault = viaticCostDefault;
      if (baseSalaryCostDefault !== undefined) payload.baseSalaryCostDefault = baseSalaryCostDefault;

      await createDriver(payload, tokenTrimmed);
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

  const editingItem = useMemo(
    () => items.find((d) => d.id === editingId) ?? null,
    [editingId, items],
  );

  function startEdit(item: Driver) {
    setEditingId(item.id);
    setEditForm({
      rut: item.rut,
      name: item.name,
      phone: item.phone ?? '',
      email: item.email ?? '',
      truckId: item.truckId ?? '',
      viaticCostDefault:
        item.viaticCostDefault == null ? '' : String(item.viaticCostDefault),
      baseSalaryCostDefault:
        item.baseSalaryCostDefault == null ? '' : String(item.baseSalaryCostDefault),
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
      const payload: Partial<CreateDriverRequest> = {};
      if (editForm.rut !== undefined) payload.rut = editForm.rut.trim();
      if (editForm.name !== undefined) payload.name = editForm.name.trim();

      const phone = editForm.phone?.trim();
      const email = editForm.email?.trim();
      const truckId = editForm.truckId?.trim();
      if (phone) payload.phone = phone;
      if (email) payload.email = email;
      payload.truckId = truckId || undefined;

      if (editForm.viaticCostDefault !== undefined) {
        const n = toNumberOrUndefined(editForm.viaticCostDefault);
        if (n !== undefined) payload.viaticCostDefault = n;
      }
      if (editForm.baseSalaryCostDefault !== undefined) {
        const n = toNumberOrUndefined(editForm.baseSalaryCostDefault);
        if (n !== undefined) payload.baseSalaryCostDefault = n;
      }

      await updateDriver(editingId, payload, tokenTrimmed);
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
      await deleteDriver(id, tokenTrimmed);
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
      <section
        style={{
          border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: 12,
          padding: 16,
        }}
      >
        <h2 style={{ marginTop: 0, fontSize: 16 }}>Choferes</h2>

        {!canUseApi && (
          <div style={{ opacity: 0.8 }}>
            Necesitas un JWT para listar/crear/editar choferes.
          </div>
        )}

        <form onSubmit={onCreate} style={{ display: 'grid', gap: 10, marginTop: 10 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>RUT</span>
              <input
                value={createForm.rut}
                onChange={(e) => setCreateForm((s) => ({ ...s, rut: e.target.value }))}
                placeholder="12345678-9"
                style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
              />
            </label>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>Nombre</span>
              <input
                value={createForm.name}
                onChange={(e) => setCreateForm((s) => ({ ...s, name: e.target.value }))}
                style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
              />
            </label>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>Teléfono (opcional)</span>
              <input
                value={createForm.phone ?? ''}
                onChange={(e) => setCreateForm((s) => ({ ...s, phone: e.target.value }))}
                style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
              />
            </label>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>Email (opcional)</span>
              <input
                value={createForm.email ?? ''}
                onChange={(e) => setCreateForm((s) => ({ ...s, email: e.target.value }))}
                style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
              />
            </label>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>Camión (opcional)</span>
              <select
                value={createForm.truckId ?? ''}
                onChange={(e) => setCreateForm((s) => ({ ...s, truckId: e.target.value }))}
                disabled={!canUseApi || loading}
                style={{
                  padding: 10,
                  borderRadius: 10,
                  border: '1px solid #333',
                  background: '#0f0f0f',
                  color: '#fff',
                }}
              >
                <option value="">Sin asignar</option>
                {trucks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.model} ({t.patent})
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>Viático default (CLP)</span>
              <input
                value={createForm.viaticCostDefault}
                onChange={(e) =>
                  setCreateForm((s) => ({ ...s, viaticCostDefault: e.target.value }))
                }
                type="number"
                min={0}
                style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
              />
            </label>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>Sueldo base default (CLP)</span>
              <input
                value={createForm.baseSalaryCostDefault}
                onChange={(e) =>
                  setCreateForm((s) => ({ ...s, baseSalaryCostDefault: e.target.value }))
                }
                type="number"
                min={0}
                style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={loading || !canUseApi}
            style={{
              padding: 12,
              borderRadius: 12,
              border: '1px solid rgba(255,255,255,0.2)',
              background: loading || !canUseApi ? '#222' : '#111',
              cursor: loading || !canUseApi ? 'not-allowed' : 'pointer',
            }}
          >
            {loading ? 'Guardando…' : 'Crear chofer'}
          </button>
        </form>
      </section>

      <section
        style={{
          border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: 12,
          padding: 16,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
          <h3 style={{ margin: 0, fontSize: 14, opacity: 0.9 }}>Listado</h3>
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

        {error && <div style={{ marginTop: 10, color: '#ff8a8a', whiteSpace: 'pre-wrap' }}>{error}</div>}

        {editingItem && (
          <div style={{ marginTop: 12, padding: 12, border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ fontSize: 12, opacity: 0.8 }}>Editando: {editingItem.rut}</div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => void saveEdit()}
                  disabled={loading}
                  style={{ padding: '10px 12px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.2)', background: '#111', cursor: 'pointer' }}
                >
                  Guardar
                </button>
                <button
                  type="button"
                  onClick={cancelEdit}
                  disabled={loading}
                  style={{ padding: '10px 12px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.2)', background: '#111', cursor: 'pointer' }}
                >
                  Cancelar
                </button>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginTop: 10 }}>
              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ fontSize: 12, opacity: 0.8 }}>RUT</span>
                <input
                  value={editForm.rut ?? ''}
                  onChange={(e) => setEditForm((s) => ({ ...s, rut: e.target.value }))}
                  style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                />
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ fontSize: 12, opacity: 0.8 }}>Nombre</span>
                <input
                  value={editForm.name ?? ''}
                  onChange={(e) => setEditForm((s) => ({ ...s, name: e.target.value }))}
                  style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                />
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ fontSize: 12, opacity: 0.8 }}>Teléfono</span>
                <input
                  value={editForm.phone ?? ''}
                  onChange={(e) => setEditForm((s) => ({ ...s, phone: e.target.value }))}
                  style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                />
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ fontSize: 12, opacity: 0.8 }}>Email</span>
                <input
                  value={editForm.email ?? ''}
                  onChange={(e) => setEditForm((s) => ({ ...s, email: e.target.value }))}
                  style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                />
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ fontSize: 12, opacity: 0.8 }}>Camión</span>
                <select
                  value={editForm.truckId ?? ''}
                  onChange={(e) => setEditForm((s) => ({ ...s, truckId: e.target.value }))}
                  disabled={!canUseApi || loading}
                  style={{
                    padding: 10,
                    borderRadius: 10,
                    border: '1px solid #333',
                    background: '#0f0f0f',
                    color: '#fff',
                  }}
                >
                  <option value="">Sin asignar</option>
                  {trucks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.model} ({t.patent})
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 12 }}>
              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ fontSize: 12, opacity: 0.8 }}>Viático default (CLP)</span>
                <input
                  value={editForm.viaticCostDefault ?? ''}
                  onChange={(e) =>
                    setEditForm((s) => ({ ...s, viaticCostDefault: e.target.value }))
                  }
                  type="number"
                  min={0}
                  style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                />
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ fontSize: 12, opacity: 0.8 }}>Sueldo base default (CLP)</span>
                <input
                  value={editForm.baseSalaryCostDefault ?? ''}
                  onChange={(e) =>
                    setEditForm((s) => ({ ...s, baseSalaryCostDefault: e.target.value }))
                  }
                  type="number"
                  min={0}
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
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>RUT</th>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>Nombre</th>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>Email</th>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>Camión</th>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>Viático</th>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>Sueldo base</th>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {items.map((d) => (
                <tr key={d.id}>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>{d.rut}</td>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>{d.name}</td>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>{d.email ?? ''}</td>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    {d.truckId ? (
                      (() => {
                        const t = trucksById.get(d.truckId ?? '');
                        return t ? `${t.model} (${t.patent})` : d.truckId;
                      })()
                    ) : (
                      ''
                    )}
                  </td>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>{d.viaticCostDefault ?? ''}</td>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>{d.baseSalaryCostDefault ?? ''}</td>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => startEdit(d)}
                        style={{ padding: '6px 10px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.2)', background: '#111', cursor: 'pointer' }}
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDelete(d.id)}
                        disabled={loading}
                        style={{ padding: '6px 10px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.2)', background: '#111', cursor: loading ? 'not-allowed' : 'pointer' }}
                      >
                        Borrar
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ padding: 10, opacity: 0.7 }}>
                    {canUseApi ? 'Sin choferes.' : 'Ingresa con JWT para ver choferes.'}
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

