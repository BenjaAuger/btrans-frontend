import { apiFetch } from '../../services/http';
import type {
  CreateTripRequest,
  CreateTripResponse,
  TripDetail,
  TripListItem,
  TripDefaultsResponse,
  TripPreviewRequest,
  TripPreviewResponse,
  UpdateTripRequest,
} from './types';

export async function tripPreview(
  req: TripPreviewRequest,
  token?: string,
): Promise<TripPreviewResponse> {
  return apiFetch<TripPreviewResponse>('/trips/preview', {
    method: 'POST',
    body: JSON.stringify(req),
    token,
  });
}

export async function tripGetDefaults(
  driverId: string,
  truckId: string,
  token: string,
): Promise<TripDefaultsResponse> {
  const qs = new URLSearchParams({ driverId, truckId });
  return apiFetch<TripDefaultsResponse>(`/trips/defaults?${qs.toString()}`, {
    method: 'GET',
    token,
  });
}

export async function tripCreate(
  req: CreateTripRequest,
  token: string,
): Promise<CreateTripResponse> {
  return apiFetch<CreateTripResponse>('/trips', {
    method: 'POST',
    body: JSON.stringify(req),
    token,
  });
}

export async function listTrips(
  filters: {
    driverId?: string;
    truckId?: string;
    origin?: string;
    destination?: string;
    status?: string;
    startAt?: string;
    endAt?: string;
    take?: number;
  },
  token: string,
): Promise<TripListItem[]> {
  const qs = new URLSearchParams();
  if (filters.driverId) qs.set('driverId', filters.driverId);
  if (filters.truckId) qs.set('truckId', filters.truckId);
  if (filters.origin) qs.set('origin', filters.origin);
  if (filters.destination) qs.set('destination', filters.destination);
  if (filters.status) qs.set('status', filters.status);
  if (filters.startAt) qs.set('startAt', filters.startAt);
  if (filters.endAt) qs.set('endAt', filters.endAt);
  if (filters.take) qs.set('take', String(filters.take));
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return apiFetch<TripListItem[]>(`/trips${suffix}`, { method: 'GET', token });
}

export async function getTrip(id: string, token: string): Promise<TripDetail> {
  return apiFetch<TripDetail>(`/trips/${id}`, { method: 'GET', token });
}

export async function updateTrip(
  id: string,
  req: UpdateTripRequest,
  token: string,
): Promise<TripDetail> {
  return apiFetch<TripDetail>(`/trips/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(req),
    token,
  });
}

export async function deleteTrip(
  id: string,
  token: string,
): Promise<{ id: string; deleted: boolean }> {
  return apiFetch<{ id: string; deleted: boolean }>(`/trips/${id}`, {
    method: 'DELETE',
    token,
  });
}

