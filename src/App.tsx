import { useMemo, useState } from 'react';
import { tripPreview } from './features/trips/api';
import type { TripPreviewRequest, TripPreviewResponse } from './features/trips/types';
import { HttpError } from './services/http';
import './index.css';

function toNumber(value: string): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

export default function App() {
  const [token, setToken] = useState('');
  const [form, setForm] = useState<TripPreviewRequest>({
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
  });

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TripPreviewResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const kmTotal = useMemo(() => form.kmOutbound + form.kmReturn, [form]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await tripPreview(form, token.trim() || undefined);
      setResult(res);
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
    <div style={{ maxWidth: 980, margin: '0 auto', padding: 24 }}>
      <header style={{ marginBottom: 16 }}>
        <h1 style={{ margin: 0 }}>BTRANS</h1>
        <p style={{ margin: '6px 0 0 0', opacity: 0.8 }}>
          Preview de cálculo de flete (sin BD)
        </p>
      </header>

      <form onSubmit={onSubmit} style={{ display: 'grid', gap: 12 }}>
        <section
          style={{
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: 12,
            padding: 16,
          }}
        >
          <h2 style={{ marginTop: 0, fontSize: 16 }}>Auth (temporal)</h2>
          <label style={{ display: 'grid', gap: 6 }}>
            <span style={{ fontSize: 12, opacity: 0.8 }}>JWT token</span>
            <input
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Bearer token (opcional si habilitamos modo sin auth)"
              style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
            />
          </label>
        </section>

        <section
          style={{
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: 12,
            padding: 16,
          }}
        >
          <h2 style={{ marginTop: 0, fontSize: 16 }}>Viaje</h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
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
              <span style={{ fontSize: 12, opacity: 0.8 }}>Costo máquina (CLP/km)</span>
              <input
                value={form.machineCostPerKm}
                onChange={(e) =>
                  setForm((s) => ({
                    ...s,
                    machineCostPerKm: toNumber(e.target.value),
                  }))
                }
                type="number"
                min={0}
                style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
              />
            </label>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>Costo neumáticos (CLP/km)</span>
              <input
                value={form.tiresCostPerKm}
                onChange={(e) =>
                  setForm((s) => ({
                    ...s,
                    tiresCostPerKm: toNumber(e.target.value),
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

        <button
          type="submit"
          disabled={loading}
          style={{
            padding: 12,
            borderRadius: 12,
            border: '1px solid rgba(255,255,255,0.2)',
            background: loading ? '#222' : '#111',
            cursor: loading ? 'not-allowed' : 'pointer',
          }}
        >
          {loading ? 'Calculando…' : 'Calcular preview'}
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
          </section>
        )}
      </form>
    </div>
  );
}
