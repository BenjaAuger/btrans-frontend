import { useEffect, useState } from 'react';
import { HttpError } from '../../services/http';
import {
  deleteGlobalParameterCurrent,
  deleteGlobalParameterById,
  getGlobalParameterCurrent,
  listGlobalParameters,
  setGlobalParameter,
} from './api';
import type { GlobalParameter } from './types';

type ParameterCatalogItem = {
  scope: 'GLOBAL' | 'TRUCK';
  key: string;
  labelEs: string;
  descriptionEs: string;
  exampleValue: string;
};

const PARAMETER_CATALOG: ParameterCatalogItem[] = [
  {
    scope: 'GLOBAL',
    key: 'FUEL_PRICE_PER_LITER_DEFAULT',
    labelEs: 'Precio petróleo (CLP por litro)',
    descriptionEs: 'Precio por litro usado como valor por defecto en el cálculo de viajes.',
    exampleValue: '1520',
  },
  {
    scope: 'GLOBAL',
    key: 'OWNER_PROFIT_PCT_DEFAULT',
    labelEs: '% ganancia dueño (por defecto)',
    descriptionEs: 'Porcentaje de ganancia del dueño usado como valor por defecto al crear un viaje.',
    exampleValue: '35',
  },
  {
    scope: 'GLOBAL',
    key: 'DRIVER_PCT_DEFAULT',
    labelEs: '% chofer (por defecto)',
    descriptionEs: 'Porcentaje del cobro sugerido que se paga al chofer (por defecto).',
    exampleValue: '8',
  },
  {
    scope: 'GLOBAL',
    key: 'DRIVER_CARGO_COST_DEFAULT',
    labelEs: 'Carga chofer (CLP)',
    descriptionEs: 'Monto fijo extra (CLP) que se suma a los costos si el viaje lleva carga (cargoKg > 0).',
    exampleValue: '15000',
  },
  {
    scope: 'TRUCK',
    key: 'MACHINE_AND_TIRES_COST_PER_TRIP',
    labelEs: 'Máquina + neumáticos (CLP por viaje)',
    descriptionEs: 'Costo total por viaje (CLP) para “Máquina + neumáticos”. Se configura por camión.',
    exampleValue: '350000',
  },
];

export function ParametersPanel({
  token,
  onUnauthorized,
}: {
  token: string;
  onUnauthorized?: () => void;
}) {
  const tokenTrimmed = token.trim();
  const canUseApi = tokenTrimmed.length > 0;

  const [items, setItems] = useState<GlobalParameter[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const [keyFilter, setKeyFilter] = useState('');
  const [setForm, setSetForm] = useState({ key: '', value: '' });
  const [current, setCurrent] = useState<GlobalParameter | null>(null);

  async function refresh() {
    if (!canUseApi) return;
    setLoading(true);
    setError(null);
    setInfo(null);
    try {
      const res = await listGlobalParameters(keyFilter.trim() || undefined, tokenTrimmed);
      setItems(res);
      setInfo(`Listado cargado: ${res.length} item(s).`);
    } catch (err) {
      if (err instanceof HttpError) {
        if (err.status === 401) {
          onUnauthorized?.();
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
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tokenTrimmed]);

  async function onSet(e: React.FormEvent) {
    e.preventDefault();
    if (!canUseApi) return;
    setLoading(true);
    setError(null);
    setInfo(null);
    try {
      await setGlobalParameter(
        { key: setForm.key.trim(), value: setForm.value.trim() },
        tokenTrimmed,
      );
      setSetForm({ key: '', value: '' });
      await refresh();
      setInfo('Parámetro guardado.');
    } catch (err) {
      if (err instanceof HttpError) {
        if (err.status === 401) {
          onUnauthorized?.();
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
      setLoading(false);
    }
  }

  async function loadCurrent() {
    const k = keyFilter.trim();
    if (!canUseApi || !k) return;
    setLoading(true);
    setError(null);
    setInfo(null);
    setCurrent(null);
    try {
      const res = await getGlobalParameterCurrent(k, tokenTrimmed);
      setCurrent(res);
      if (res) setInfo(`Vigente: ${res.key} = ${res.value}`);
      else setInfo('No hay parámetro vigente para esa key.');
    } catch (err) {
      if (err instanceof HttpError) {
        if (err.status === 401) {
          onUnauthorized?.();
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
      setLoading(false);
    }
  }

  async function onDeleteCurrent() {
    const k = keyFilter.trim();
    if (!canUseApi || !k) return;
    setLoading(true);
    setError(null);
    setInfo(null);
    try {
      setInfo(`Borrando vigente: ${k}...`);
      const res = await deleteGlobalParameterCurrent(k, tokenTrimmed);
      setCurrent(null);
      await refresh();
      setInfo(res.deleted ? 'Parámetro vigente desactivado.' : 'No había parámetro vigente para borrar.');
    } catch (err) {
      if (err instanceof HttpError) {
        if (err.status === 401) {
          onUnauthorized?.();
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
      setLoading(false);
    }
  }

  function onRowEdit(p: GlobalParameter) {
    setSetForm({ key: p.key, value: p.value });
    setInfo(`Editando: ${p.key}`);
    setError(null);
  }

  function onUseCatalogItem(item: ParameterCatalogItem) {
    setSetForm({ key: item.key, value: item.exampleValue });
    setInfo(`Seleccionado: ${item.labelEs}`);
    setError(null);
  }

  async function onRowDelete(id: string, key: string) {
    const k = key.trim();
    if (!canUseApi || !id.trim()) return;
    setLoading(true);
    setError(null);
    setInfo(null);
    try {
      setInfo(`Eliminando: ${k}...`);
      const res = await deleteGlobalParameterById(id, tokenTrimmed);
      setCurrent(null);
      await refresh();
      setInfo(res.deleted ? `Eliminado: ${k}` : `No se pudo eliminar: ${k}`);
    } catch (err) {
      if (err instanceof HttpError) {
        if (err.status === 401) {
          onUnauthorized?.();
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
      setLoading(false);
    }
  }

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      {!canUseApi && (
        <div style={{ opacity: 0.8 }}>Necesitas un JWT para usar parámetros.</div>
      )}

      <section style={{ border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, padding: 16 }}>
        <h2 style={{ marginTop: 0, fontSize: 16 }}>Parámetros globales</h2>

        <div style={{ fontSize: 12, opacity: 0.75, marginBottom: 10 }}>
          Token: {tokenTrimmed ? `${tokenTrimmed.length} chars` : 'vacío'}
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input
            value={keyFilter}
            onChange={(e) => setKeyFilter(e.target.value)}
            placeholder="Filtrar por key (ej: fuelPricePerLiter)"
            style={{ padding: 10, borderRadius: 10, border: '1px solid #333', minWidth: 320 }}
          />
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
            {loading ? 'Cargando…' : 'Listar'}
          </button>
          <button
            type="button"
            onClick={() => void loadCurrent()}
            disabled={loading || !canUseApi || !keyFilter.trim()}
            style={{
              padding: '10px 12px',
              borderRadius: 12,
              border: '1px solid rgba(255,255,255,0.2)',
              background: loading || !canUseApi || !keyFilter.trim() ? '#222' : '#111',
              cursor: loading || !canUseApi || !keyFilter.trim() ? 'not-allowed' : 'pointer',
            }}
          >
            Vigente
          </button>
          <button
            type="button"
            onClick={() => void onDeleteCurrent()}
            disabled={loading || !canUseApi || !keyFilter.trim()}
            style={{
              padding: '10px 12px',
              borderRadius: 12,
              border: '1px solid rgba(255,255,255,0.2)',
              background: loading || !canUseApi || !keyFilter.trim() ? '#222' : '#111',
              cursor: loading || !canUseApi || !keyFilter.trim() ? 'not-allowed' : 'pointer',
            }}
          >
            Borrar vigente
          </button>
        </div>

        {info && (
          <div style={{ marginTop: 10, color: '#b7ffcf', whiteSpace: 'pre-wrap' }}>
            {info}
          </div>
        )}
        {error && (
          <div style={{ marginTop: 10, color: '#ff8a8a', whiteSpace: 'pre-wrap' }}>
            {error}
          </div>
        )}

        {current && (
          <div style={{ marginTop: 10, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}>
            current: {current.key} = {current.value}
          </div>
        )}
      </section>

      <section style={{ border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, padding: 16 }}>
        <h3 style={{ margin: 0, fontSize: 14, opacity: 0.9 }}>Parámetros disponibles</h3>
        <p style={{ margin: '8px 0 0 0', opacity: 0.8, fontSize: 12 }}>
          Esta lista muestra las keys soportadas por el sistema y su significado.
          Los parámetros “Por camión” se configuran a nivel de camión (API disponible) y los “Globales” se setean aquí.
        </p>

        <div style={{ marginTop: 12, overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ textAlign: 'left', fontSize: 12, opacity: 0.8 }}>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>Ámbito</th>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>Nombre</th>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>Key</th>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>Ejemplo</th>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>Acción</th>
              </tr>
            </thead>
            <tbody>
              {PARAMETER_CATALOG.map((p) => (
                <tr key={`${p.scope}:${p.key}`}>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    {p.scope === 'GLOBAL' ? 'Global' : 'Por camión'}
                  </td>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    <div style={{ fontWeight: 600 }}>{p.labelEs}</div>
                    <div style={{ fontSize: 12, opacity: 0.8 }}>{p.descriptionEs}</div>
                  </td>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}>
                    {p.key}
                  </td>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}>
                    {p.exampleValue}
                  </td>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    <button
                      type="button"
                      onClick={() => onUseCatalogItem(p)}
                      disabled={loading || !canUseApi || p.scope !== 'GLOBAL'}
                      title={p.scope === 'GLOBAL' ? 'Precargar en Set global' : 'Este parámetro se configura por camión'}
                      style={{
                        padding: '6px 10px',
                        borderRadius: 10,
                        border: '1px solid rgba(255,255,255,0.2)',
                        background: '#111',
                        cursor:
                          loading || !canUseApi || p.scope !== 'GLOBAL'
                            ? 'not-allowed'
                            : 'pointer',
                        opacity: p.scope !== 'GLOBAL' ? 0.6 : 1,
                      }}
                    >
                      Usar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section style={{ border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, padding: 16 }}>
        <h3 style={{ margin: 0, fontSize: 14, opacity: 0.9 }}>Set global</h3>
        <form onSubmit={onSet} style={{ display: 'grid', gap: 10, marginTop: 10 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>Key</span>
              <input
                value={setForm.key}
                onChange={(e) => setSetForm((s) => ({ ...s, key: e.target.value }))}
                style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
              />
            </label>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>Value</span>
              <input
                value={setForm.value}
                onChange={(e) => setSetForm((s) => ({ ...s, value: e.target.value }))}
                style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={loading || !canUseApi || !setForm.key.trim() || !setForm.value.trim()}
            style={{
              padding: 12,
              borderRadius: 12,
              border: '1px solid rgba(255,255,255,0.2)',
              background: loading ? '#222' : '#111',
              cursor: loading ? 'not-allowed' : 'pointer',
            }}
          >
            {loading ? 'Guardando…' : 'Guardar'}
          </button>
        </form>

        {/* error se muestra arriba para todas las acciones */}
      </section>

      <section style={{ border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, padding: 16 }}>
        <h3 style={{ margin: 0, fontSize: 14, opacity: 0.9 }}>Listado</h3>

        {info && (
          <div style={{ marginTop: 10, color: '#b7ffcf', whiteSpace: 'pre-wrap' }}>
            {info}
          </div>
        )}
        {error && (
          <div style={{ marginTop: 10, color: '#ff8a8a', whiteSpace: 'pre-wrap' }}>
            {error}
          </div>
        )}

        <div style={{ marginTop: 12, overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ textAlign: 'left', fontSize: 12, opacity: 0.8 }}>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>Key</th>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>Value</th>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {items.map((p) => (
                <tr key={p.id}>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>{p.key}</td>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>{p.value}</td>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => onRowEdit(p)}
                        disabled={loading || !canUseApi}
                        style={{
                          padding: '6px 10px',
                          borderRadius: 10,
                          border: '1px solid rgba(255,255,255,0.2)',
                          background: '#111',
                          cursor: loading || !canUseApi ? 'not-allowed' : 'pointer',
                        }}
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => void onRowDelete(p.id, p.key)}
                        disabled={loading || !canUseApi}
                        style={{
                          padding: '6px 10px',
                          borderRadius: 10,
                          border: '1px solid rgba(255,255,255,0.2)',
                          background: '#111',
                          cursor: loading || !canUseApi ? 'not-allowed' : 'pointer',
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
                  <td colSpan={3} style={{ padding: 10, opacity: 0.7 }}>
                    {canUseApi ? 'Sin parámetros.' : 'Ingresa con JWT.'}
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

