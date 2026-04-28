import { useEffect, useState } from 'react';
import { HttpError } from '../../services/http';
import {
  getGlobalParameterCurrent,
  listGlobalParameters,
  setGlobalParameter,
} from './api';
import type { GlobalParameter } from './types';

export function ParametersPanel({ token }: { token: string }) {
  const tokenTrimmed = token.trim();
  const canUseApi = tokenTrimmed.length > 0;

  const [items, setItems] = useState<GlobalParameter[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [keyFilter, setKeyFilter] = useState('');
  const [setForm, setSetForm] = useState({ key: '', value: '' });
  const [current, setCurrent] = useState<GlobalParameter | null>(null);

  async function refresh() {
    if (!canUseApi) return;
    setLoading(true);
    setError(null);
    try {
      const res = await listGlobalParameters(keyFilter.trim() || undefined, tokenTrimmed);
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

  async function onSet(e: React.FormEvent) {
    e.preventDefault();
    if (!canUseApi) return;
    setLoading(true);
    setError(null);
    try {
      await setGlobalParameter(
        { key: setForm.key.trim(), value: setForm.value.trim() },
        tokenTrimmed,
      );
      setSetForm({ key: '', value: '' });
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

  async function loadCurrent() {
    const k = keyFilter.trim();
    if (!canUseApi || !k) return;
    setLoading(true);
    setError(null);
    setCurrent(null);
    try {
      const res = await getGlobalParameterCurrent(k, tokenTrimmed);
      setCurrent(res);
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
        <div style={{ opacity: 0.8 }}>Necesitas un JWT para usar parámetros.</div>
      )}

      <section style={{ border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, padding: 16 }}>
        <h2 style={{ marginTop: 0, fontSize: 16 }}>Parámetros globales</h2>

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
        </div>

        {current && (
          <div style={{ marginTop: 10, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}>
            current: {current.key} = {current.value}
          </div>
        )}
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

        {error && <div style={{ marginTop: 10, color: '#ff8a8a', whiteSpace: 'pre-wrap' }}>{error}</div>}
      </section>

      <section style={{ border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, padding: 16 }}>
        <h3 style={{ margin: 0, fontSize: 14, opacity: 0.9 }}>Listado</h3>
        <div style={{ marginTop: 12, overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ textAlign: 'left', fontSize: 12, opacity: 0.8 }}>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>Key</th>
                <th style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>Value</th>
              </tr>
            </thead>
            <tbody>
              {items.map((p) => (
                <tr key={p.id}>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>{p.key}</td>
                  <td style={{ padding: 8, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>{p.value}</td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={2} style={{ padding: 10, opacity: 0.7 }}>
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

