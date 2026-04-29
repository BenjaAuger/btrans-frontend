import { useEffect, useMemo, useState } from 'react';
import { listDrivers } from '../drivers/api';
import type { Driver } from '../drivers/types';
import { listTrucks } from '../trucks/api';
import type { Truck } from '../trucks/types';
import { HttpError } from '../../services/http';
import { tripCreate, tripGetDefaults, tripPreview } from './api';
import type {
  CreateTripRequest,
  TripDefaultsResponse,
  TripPreviewRequest,
  TripPreviewResponse,
  TripType,
} from './types';

function toNumber(value: string): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function emptyTripForm(): Omit<CreateTripRequest, 'driverId' | 'truckId'> {
  return {
    origin: '',
    destination: '',
    tripType: 'RECURRENT',
    kmOutbound: 0,
    kmReturn: 0,
    kmPerLiter: 0,
    fuelPricePerLiter: 0,
    tollsCost: 0,
    viaticCost: 0,
    baseSalaryCost: 0,
    machineAndTiresCost: 0,
    ownerProfitPct: 0,
    driverPct: 0,
    driverCargoCost: 0,
    cargoKg: 0,
    insuranceCost: 0,
    breakdownReserveCost: 0,
    oilMaintenanceCost: 0,
    truckMaintenanceCost: 0,
    trailerMaintenanceCost: 0,
  };
}

function applyDefaultsToForm(
  current: Omit<CreateTripRequest, 'driverId' | 'truckId'>,
  defaults: TripDefaultsResponse['defaults'],
): Omit<CreateTripRequest, 'driverId' | 'truckId'> {
  return {
    ...current,
    kmPerLiter: defaults.kmPerLiter ?? current.kmPerLiter,
    fuelPricePerLiter: defaults.fuelPricePerLiter ?? current.fuelPricePerLiter,
    viaticCost: defaults.viaticCost ?? current.viaticCost,
    baseSalaryCost: defaults.baseSalaryCost ?? current.baseSalaryCost,
    machineAndTiresCost: defaults.machineAndTiresCost ?? current.machineAndTiresCost,
    ownerProfitPct: defaults.ownerProfitPct ?? current.ownerProfitPct,
    driverPct: defaults.driverPct ?? current.driverPct,
    driverCargoCost: defaults.driverCargoCost ?? current.driverCargoCost,
  };
}

function buildPreviewRequest(
  form: Omit<CreateTripRequest, 'driverId' | 'truckId'>,
): TripPreviewRequest {
  const { tripType: _tripType, ...rest } = form;
  return {
    ...rest,
    origin: form.origin.trim() || undefined,
    destination: form.destination.trim() || undefined,
  };
}

function computePreviewKey(req: TripPreviewRequest): string {
  // Clave determinística para asegurar que "Guardar" use el mismo input del último preview.
  return JSON.stringify(req);
}

function roundInt(value: number): number {
  return Math.round(value);
}

export function CreateTripPanel({ token }: { token: string }) {
  const tokenTrimmed = token.trim();
  const canUseApi = tokenTrimmed.length > 0;

  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [trucks, setTrucks] = useState<Truck[]>([]);
  const [driverId, setDriverId] = useState<string>('');
  const [truckId, setTruckId] = useState<string>('');
  const [defaultsRes, setDefaultsRes] = useState<TripDefaultsResponse | null>(null);

  const [form, setForm] = useState<Omit<CreateTripRequest, 'driverId' | 'truckId'>>(() =>
    emptyTripForm(),
  );

  const [loading, setLoading] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<TripPreviewResponse | null>(null);
  const [previewKey, setPreviewKey] = useState<string | null>(null);
  const [previewReq, setPreviewReq] = useState<TripPreviewRequest | null>(null);
  const [saved, setSaved] = useState(false);
  const [showMath, setShowMath] = useState(false);

  const kmTotal = useMemo(() => form.kmOutbound + form.kmReturn, [form.kmOutbound, form.kmReturn]);

  useEffect(() => {
    if (!canUseApi) return;
    setLoading(true);
    setError(null);
    Promise.all([listDrivers(tokenTrimmed), listTrucks(tokenTrimmed)])
      .then(([d, t]) => {
        setDrivers(d);
        setTrucks(t);
      })
      .catch((err) => {
        if (err instanceof HttpError) {
          setError(`HTTP ${err.status}: ${JSON.stringify(err.body)}`);
        } else if (err instanceof Error) {
          setError(err.message);
        } else {
          setError('Error desconocido');
        }
      })
      .finally(() => setLoading(false));
  }, [canUseApi, tokenTrimmed]);

  useEffect(() => {
    if (!canUseApi) return;
    setDefaultsRes(null);
    if (!driverId || !truckId) return;
    setLoading(true);
    setError(null);
    tripGetDefaults(driverId, truckId, tokenTrimmed)
      .then((res) => {
        setDefaultsRes(res);
        setForm((curr) => applyDefaultsToForm(curr, res.defaults));
      })
      .catch((err) => {
        if (err instanceof HttpError) {
          setError(`HTTP ${err.status}: ${JSON.stringify(err.body)}`);
        } else if (err instanceof Error) {
          setError(err.message);
        } else {
          setError('Error desconocido');
        }
      })
      .finally(() => setLoading(false));
  }, [canUseApi, driverId, tokenTrimmed, truckId]);

  const requiredMissing = useMemo(() => {
    if (!defaultsRes) return [];
    return defaultsRes.missing;
  }, [defaultsRes]);

  function getCanSubmit(): boolean {
    if (!driverId || !truckId) return false;
    if (!form.origin.trim() || !form.destination.trim()) return false;
    if (form.kmOutbound < 0 || form.kmReturn < 0) return false;
    return true;
  }

  async function onPreview(e: React.FormEvent) {
    e.preventDefault();
    if (!canUseApi) return;
    setPreviewLoading(true);
    setError(null);
    setPreview(null);
    setPreviewKey(null);
    setPreviewReq(null);
    setSaved(false);
    try {
      const req = buildPreviewRequest(form);
      const key = computePreviewKey(req);
      const res = await tripPreview(req, tokenTrimmed);
      setPreview(res);
      setPreviewKey(key);
      setPreviewReq(req);
    } catch (err) {
      if (err instanceof HttpError) {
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

  async function onSave() {
    if (!canUseApi) return;
    if (!getCanSubmit()) return;
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const reqForKey = buildPreviewRequest(form);
      const currentKey = computePreviewKey(reqForKey);
      if (!preview || !previewKey || previewKey !== currentKey) {
        throw new Error('Debes hacer Preview (o recalcular) antes de guardar, porque el formulario cambió.');
      }

      const payload: CreateTripRequest = {
        ...form,
        driverId,
        truckId,
        origin: form.origin.trim(),
        destination: form.destination.trim(),
        tripType: form.tripType as TripType,
      };
      await tripCreate(payload, tokenTrimmed);
      setSaved(true);
    } catch (err) {
      if (err instanceof HttpError) {
        setError(`HTTP ${err.status}: ${JSON.stringify(err.body)}`);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Error desconocido');
      }
    } finally {
      setSaving(false);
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
        <h2 style={{ marginTop: 0, fontSize: 16 }}>Crear viaje</h2>

        {!canUseApi && (
          <div style={{ opacity: 0.8 }}>
            Necesitas un JWT para crear viajes.
          </div>
        )}

        <form onSubmit={onPreview} style={{ display: 'grid', gap: 12, marginTop: 12 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>Chofer</span>
              <select
                value={driverId}
                onChange={(e) => setDriverId(e.target.value)}
                disabled={!canUseApi || loading}
                style={{ padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0f0f0f', color: '#fff' }}
              >
                <option value="">Selecciona chofer…</option>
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
                value={truckId}
                onChange={(e) => setTruckId(e.target.value)}
                disabled={!canUseApi || loading}
                style={{ padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0f0f0f', color: '#fff' }}
              >
                <option value="">Selecciona camión…</option>
                {trucks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.model} ({t.patent})
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>Origen</span>
              <input
                value={form.origin}
                onChange={(e) => setForm((s) => ({ ...s, origin: e.target.value }))}
                style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
              />
            </label>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>Destino</span>
              <input
                value={form.destination}
                onChange={(e) => setForm((s) => ({ ...s, destination: e.target.value }))}
                style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
              />
            </label>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>Tipo</span>
              <select
                value={form.tripType}
                onChange={(e) => setForm((s) => ({ ...s, tripType: e.target.value as TripType }))}
                style={{ padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0f0f0f', color: '#fff' }}
              >
                <option value="RECURRENT">Recurrente</option>
                <option value="OCCASIONAL">Ocasional</option>
              </select>
            </label>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>KM ida</span>
              <input
                value={form.kmOutbound}
                onChange={(e) => setForm((s) => ({ ...s, kmOutbound: toNumber(e.target.value) }))}
                type="number"
                min={0}
                style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
              />
            </label>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>KM vuelta</span>
              <input
                value={form.kmReturn}
                onChange={(e) => setForm((s) => ({ ...s, kmReturn: toNumber(e.target.value) }))}
                type="number"
                min={0}
                style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
              />
            </label>
            <div style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>KM total</span>
              <div style={{ padding: 10, borderRadius: 10, border: '1px solid rgba(255,255,255,0.1)', opacity: 0.9 }}>
                {kmTotal}
              </div>
            </div>
          </div>

          <section style={{ border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, padding: 12 }}>
            <div style={{ fontSize: 13, opacity: 0.9, marginBottom: 10 }}>Costos / parámetros</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ fontSize: 12, opacity: 0.8 }}>Rendimiento (km/l)</span>
                <input
                  value={form.kmPerLiter}
                  onChange={(e) => setForm((s) => ({ ...s, kmPerLiter: toNumber(e.target.value) }))}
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
                  onChange={(e) => setForm((s) => ({ ...s, fuelPricePerLiter: toNumber(e.target.value) }))}
                  type="number"
                  min={0}
                  style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                />
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ fontSize: 12, opacity: 0.8 }}>Peajes (CLP)</span>
                <input
                  value={form.tollsCost}
                  onChange={(e) => setForm((s) => ({ ...s, tollsCost: toNumber(e.target.value) }))}
                  type="number"
                  min={0}
                  style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                />
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ fontSize: 12, opacity: 0.8 }}>Viático (CLP)</span>
                <input
                  value={form.viaticCost}
                  onChange={(e) => setForm((s) => ({ ...s, viaticCost: toNumber(e.target.value) }))}
                  type="number"
                  min={0}
                  style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                />
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ fontSize: 12, opacity: 0.8 }}>Sueldo base (CLP)</span>
                <input
                  value={form.baseSalaryCost}
                  onChange={(e) => setForm((s) => ({ ...s, baseSalaryCost: toNumber(e.target.value) }))}
                  type="number"
                  min={0}
                  style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                />
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ fontSize: 12, opacity: 0.8 }}>Máquina+neumáticos (CLP por viaje)</span>
                <input
                  value={form.machineAndTiresCost}
                  onChange={(e) =>
                    setForm((s) => ({
                      ...s,
                      machineAndTiresCost: toNumber(e.target.value),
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
                  onChange={(e) => setForm((s) => ({ ...s, ownerProfitPct: toNumber(e.target.value) }))}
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
                  onChange={(e) => setForm((s) => ({ ...s, driverPct: toNumber(e.target.value) }))}
                  type="number"
                  min={0}
                  max={100}
                  style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                />
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ fontSize: 12, opacity: 0.8 }}>Carga chofer (CLP)</span>
                <input
                  value={form.driverCargoCost}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, driverCargoCost: toNumber(e.target.value) }))
                  }
                  type="number"
                  min={0}
                  style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                />
              </label>
            </div>
          </section>

          <section style={{ border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, padding: 12 }}>
            <div style={{ fontSize: 13, opacity: 0.9, marginBottom: 10 }}>Gastos camión (CLP por viaje)</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ fontSize: 12, opacity: 0.8 }}>Seguro</span>
                <input
                  value={form.insuranceCost}
                  onChange={(e) => setForm((s) => ({ ...s, insuranceCost: toNumber(e.target.value) }))}
                  type="number"
                  min={0}
                  style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                />
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ fontSize: 12, opacity: 0.8 }}>Caja pana / averías</span>
                <input
                  value={form.breakdownReserveCost}
                  onChange={(e) => setForm((s) => ({ ...s, breakdownReserveCost: toNumber(e.target.value) }))}
                  type="number"
                  min={0}
                  style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                />
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ fontSize: 12, opacity: 0.8 }}>Mantención aceite</span>
                <input
                  value={form.oilMaintenanceCost}
                  onChange={(e) => setForm((s) => ({ ...s, oilMaintenanceCost: toNumber(e.target.value) }))}
                  type="number"
                  min={0}
                  style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                />
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ fontSize: 12, opacity: 0.8 }}>Mantención camión</span>
                <input
                  value={form.truckMaintenanceCost}
                  onChange={(e) => setForm((s) => ({ ...s, truckMaintenanceCost: toNumber(e.target.value) }))}
                  type="number"
                  min={0}
                  style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                />
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ fontSize: 12, opacity: 0.8 }}>Mantención rampa</span>
                <input
                  value={form.trailerMaintenanceCost}
                  onChange={(e) => setForm((s) => ({ ...s, trailerMaintenanceCost: toNumber(e.target.value) }))}
                  type="number"
                  min={0}
                  style={{ padding: 10, borderRadius: 10, border: '1px solid #333' }}
                />
              </label>
            </div>
          </section>

          {requiredMissing.length > 0 && (
            <div style={{ color: '#ffb8b8', whiteSpace: 'pre-wrap' }}>
              Faltan parámetros para precargar: {requiredMissing.join(', ')}. Debes completarlos antes de guardar.
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="submit"
              disabled={previewLoading || !canUseApi || !driverId || !truckId}
              style={{
                padding: 12,
                borderRadius: 12,
                border: '1px solid rgba(255,255,255,0.2)',
                background: previewLoading || !canUseApi ? '#222' : '#111',
                cursor: previewLoading || !canUseApi ? 'not-allowed' : 'pointer',
              }}
            >
              {previewLoading ? 'Calculando…' : 'Preview'}
            </button>

            <button
              type="button"
              onClick={() => void onSave()}
              disabled={saving || !canUseApi || !getCanSubmit()}
              style={{
                padding: 12,
                borderRadius: 12,
                border: '1px solid rgba(255,255,255,0.2)',
                background: saving || !getCanSubmit() ? '#222' : '#111',
                cursor: saving || !getCanSubmit() ? 'not-allowed' : 'pointer',
              }}
            >
              {saving ? 'Guardando…' : 'Guardar viaje'}
            </button>
          </div>

          {saved && <div style={{ color: '#b7ffcf' }}>Viaje guardado.</div>}
          {error && <div style={{ color: '#ff8a8a', whiteSpace: 'pre-wrap' }}>{error}</div>}

          {preview && (
            <section style={{ border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, padding: 12 }}>
              <div style={{ fontSize: 13, opacity: 0.9, marginBottom: 10 }}>Resultado preview</div>
              <div style={{ display: 'grid', gap: 6, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}>
                <div>Litros requeridos: {preview.litersRequired}</div>
                <div>Total costos: {preview.totals.totalCosts}</div>
                <div>Cobro sugerido: {preview.totals.suggestedPrice}</div>
                <div>Pago chofer: {preview.totals.driverPayment}</div>
                <div>Ganancia neta dueño: {preview.totals.ownerNetProfit}</div>
              </div>

              <div style={{ marginTop: 12 }}>
                <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 12, opacity: 0.9 }}>
                  <input
                    type="checkbox"
                    checked={showMath}
                    onChange={(e) => setShowMath(e.target.checked)}
                  />
                  Ver cálculo matemático (y payload enviado)
                </label>
              </div>

              {showMath && (() => {
                const req = previewReq;
                if (!req) return null;

                const kmTotalPreview = req.kmOutbound + req.kmReturn;
                const liters = kmTotalPreview / (req.kmPerLiter || 1);
                const fuelCost = liters * req.fuelPricePerLiter;
                const truckFixedCosts =
                  req.insuranceCost +
                  req.breakdownReserveCost +
                  req.oilMaintenanceCost +
                  req.truckMaintenanceCost +
                  req.trailerMaintenanceCost;
                const baseCosts =
                  fuelCost +
                  req.tollsCost +
                  req.viaticCost +
                  req.baseSalaryCost +
                  req.machineAndTiresCost +
                  truckFixedCosts;
                const cargoExtraCost = req.driverCargoCost;
                const totalCosts = baseCosts + cargoExtraCost;
                const suggestedPrice = totalCosts * (1 + req.ownerProfitPct / 100);
                const driverPayment = suggestedPrice * (req.driverPct / 100);
                const ownerNetProfit = suggestedPrice - totalCosts - driverPayment;

                return (
                  <div style={{ marginTop: 10, display: 'grid', gap: 10 }}>
                    <div style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 12, opacity: 0.95, display: 'grid', gap: 6 }}>
                      <div>kmTotal = kmOutbound + kmReturn = {req.kmOutbound} + {req.kmReturn} = {kmTotalPreview}</div>
                      <div>litersRequired = {kmTotalPreview} / {req.kmPerLiter} = {roundInt(liters)}</div>
                      <div>fuelCost = {roundInt(liters)} * {req.fuelPricePerLiter} = {roundInt(fuelCost)}</div>
                      <div>machineAndTiresCost = {roundInt(req.machineAndTiresCost)}</div>
                      <div>truckFixedCosts = insurance+breakdown+oil+truck+trailer = {roundInt(truckFixedCosts)}</div>
                      <div>cargoExtraCost = {roundInt(req.driverCargoCost)}</div>
                      <div>totalCosts = baseCosts + cargoExtraCost = {roundInt(totalCosts)}</div>
                      <div>suggestedPrice = totalCosts * (1 + {req.ownerProfitPct}/100) = {roundInt(suggestedPrice)}</div>
                      <div>driverPayment = suggestedPrice * ({req.driverPct}/100) = {roundInt(driverPayment)}</div>
                      <div>ownerNetProfit = suggestedPrice - totalCosts - driverPayment = {roundInt(ownerNetProfit)}</div>
                      <div style={{ marginTop: 6, opacity: 0.85 }}>
                        backend.totalCosts={preview.totals.totalCosts} | backend.suggestedPrice={preview.totals.suggestedPrice} | backend.driverPayment={preview.totals.driverPayment}
                      </div>
                    </div>

                    <div style={{ fontSize: 12, opacity: 0.85 }}>Payload enviado a `/trips/preview`:</div>
                    <pre style={{ margin: 0, padding: 10, borderRadius: 10, border: '1px solid rgba(255,255,255,0.1)', overflowX: 'auto' }}>
                      {JSON.stringify(req, null, 2)}
                    </pre>
                  </div>
                );
              })()}
            </section>
          )}
        </form>
      </section>
    </div>
  );
}

