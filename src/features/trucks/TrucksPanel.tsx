import { useEffect, useMemo, useState } from 'react';
import { HttpError } from '../../services/http';
import { createTruck, deleteTruck, listTrucks, updateTruck } from './api';
import type { CreateTruckRequest, TollCategory, Truck } from './types';

function toNumber(value: string): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function nowYear(): number {
  return new Date().getFullYear();
}

function defaultCreateForm(): CreateTruckRequest {
  return {
    model: '',
    year: nowYear(),
    patent: '',
    axleCount: 2,
    tollCategory: 'CAT3',
    kmPerLiter: 2.5,
    currentKm: 0,
    tireCountTruck: 0,
    tireCountTrailer: 0,
  };
}

export function TrucksPanel({ token }: { token: string }) {
  const [items, setItems] = useState<Truck[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createForm, setCreateForm] = useState<CreateTruckRequest>(() =>
    defaultCreateForm(),
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<CreateTruckRequest>>({});

  const tokenTrimmed = token.trim();
  const canUseApi = tokenTrimmed.length > 0;

  async function refresh() {
    if (!canUseApi) return;
    setLoading(true);
    setError(null);
    try {
      const res = await listTrucks(tokenTrimmed);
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
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tokenTrimmed]);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!canUseApi) return;
    setLoading(true);
    setError(null);
    try {
      await createTruck(
        {
          ...createForm,
          model: createForm.model.trim(),
          patent: createForm.patent.trim(),
        },
        tokenTrimmed,
      );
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
    () => items.find((t) => t.id === editingId) ?? null,
    [editingId, items],
  );

  function startEdit(item: Truck) {
    setEditingId(item.id);
    setEditForm({
      model: item.model,
      year: item.year,
      patent: item.patent,
      axleCount: item.axleCount,
      tollCategory: item.tollCategory,
      kmPerLiter: item.kmPerLiter,
      currentKm: item.currentKm,
      tireCountTruck: item.tireCountTruck,
      tireCountTrailer: item.tireCountTrailer,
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
      await updateTruck(editingId, editForm, tokenTrimmed);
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
      await deleteTruck(id, tokenTrimmed);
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
        <h2 style={{ marginTop: 0, fontSize: 16 }}>Camiones</h2>

        {!canUseApi && (
          <div style={{ opacity: 0.8 }}>
            Necesitas un JWT para listar/crear/editar camiones.
          </div>
        )}

        <form onSubmit={onCreate} style={{ display: 'grid', gap: 10, marginTop: 10 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>Modelo</span>
              <input
                value={createForm.model}
                onChange={(e) => setCreateForm((s) => ({ ...s, model: e.target.value }))}
                style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
              />
            </label>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>Año</span>
              <input
                value={createForm.year}
                onChange={(e) => setCreateForm((s) => ({ ...s, year: toNumber(e.target.value) }))}
                type="number"
                min={1900}
                style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
              />
            </label>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>Patente</span>
              <input
                value={createForm.patent}
                onChange={(e) => setCreateForm((s) => ({ ...s, patent: e.target.value }))}
                style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
              />
            </label>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>Ejes</span>
              <input
                value={createForm.axleCount}
                onChange={(e) => setCreateForm((s) => ({ ...s, axleCount: toNumber(e.target.value) }))}
                type="number"
                min={2}
                style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
              />
            </label>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>Categoría peaje</span>
              <select
                value={createForm.tollCategory}
                onChange={(e) =>
                  setCreateForm((s) => ({ ...s, tollCategory: e.target.value as TollCategory }))
                }
                style={{ padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0b0b0b', color: '#fff' }}
              >
                <option value="CAT3">CAT3</option>
                <option value="CAT4">CAT4</option>
              </select>
            </label>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>Rendimiento (km/l)</span>
              <input
                value={createForm.kmPerLiter}
                onChange={(e) => setCreateForm((s) => ({ ...s, kmPerLiter: toNumber(e.target.value) }))}
                type="number"
                min={0}
                step="0.01"
                style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
              />
            </label>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 12 }}>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>KM actual</span>
              <input
                value={createForm.currentKm}
                onChange={(e) => setCreateForm((s) => ({ ...s, currentKm: toNumber(e.target.value) }))}
                type="number"
                min={0}
                style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
              />
            </label>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>Neumáticos camión</span>
              <input
                value={createForm.tireCountTruck}
                onChange={(e) => setCreateForm((s) => ({ ...s, tireCountTruck: toNumber(e.target.value) }))}
                type="number"
                min={0}
                style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
              />
            </label>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>Neumáticos carro</span>
              <input
                value={createForm.tireCountTrailer}
                onChange={(e) => setCreateForm((s) => ({ ...s, tireCountTrailer: toNumber(e.target.value) }))}
                type="number"
                min={0}
                style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
              />
            </label>
            <div style={{ display: 'grid', alignContent: 'end' }}>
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
                {loading ? 'Guardando…' : 'Crear camión'}
              </button>
            </div>
          </div>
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
              <div style={{ fontSize: 12, opacity: 0.8 }}>Editando: {editingItem.patent}</div>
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
                <span style={{ fontSize: 12, opacity: 0.8 }}>Modelo</span>
                <input
                  value={editForm.model ?? ''}
                  onChange={(e) => setEditForm((s) => ({ ...s, model: e.target.value }))}
                  style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                />
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ fontSize: 12, opacity: 0.8 }}>Año</span>
                <input
                  value={editForm.year ?? 0}
                  onChange={(e) => setEditForm((s) => ({ ...s, year: toNumber(e.target.value) }))}
                  type="number"
                  min={1900}
                  style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                />
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ fontSize: 12, opacity: 0.8 }}>Patente</span>
                <input
                  value={editForm.patent ?? ''}
                  onChange={(e) => setEditForm((s) => ({ ...s, patent: e.target.value }))}
                  style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                />
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ fontSize: 12, opacity: 0.8 }}>Categoría peaje</span>
                <select
                  value={(editForm.tollCategory ?? 'CAT3') as TollCategory}
                  onChange={(e) =>
                    setEditForm((s) => ({ ...s, tollCategory: e.target.value as TollCategory }))
                  }
                  style={{ padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0b0b0b', color: '#fff' }}
                >
                  <option value="CAT3">CAT3</option>
                  <option value="CAT4">CAT4</option>
                </select>
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ fontSize: 12, opacity: 0.8 }}>KM actual</span>
                <input
                  value={editForm.currentKm ?? 0}
                  onChange={(e) => setEditForm((s) => ({ ...s, currentKm: toNumber(e.target.value) }))}
                  type="number"
                  min={0}
                  style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                />
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ fontSize: 12, opacity: 0.8 }}>Rendimiento (km/l)</span>
                <input
                  value={editForm.kmPerLiter ?? 0}
                  onChange={(e) => setEditForm((s) => ({ ...s, kmPerLiter: toNumber(e.target.value) }))}
                  type="number"
                  min={0}
                  step="0.01"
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
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>Patente</th>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>Modelo</th>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>Año</th>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>CAT</th>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>KM</th>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {items.map((t) => (
                <tr key={t.id}>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>{t.patent}</td>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>{t.model}</td>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>{t.year}</td>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>{t.tollCategory}</td>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>{t.currentKm}</td>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => startEdit(t)}
                        style={{ padding: '6px 10px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.2)', background: '#111', cursor: 'pointer' }}
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDelete(t.id)}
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
                  <td colSpan={6} style={{ padding: 10, opacity: 0.7 }}>
                    {canUseApi ? 'Sin camiones.' : 'Ingresa con JWT para ver camiones.'}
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

