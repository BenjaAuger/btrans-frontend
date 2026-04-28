import { apiFetch } from '../../services/http';
import type {
  CreateTruckRequest,
  Truck,
  UpdateTruckRequest,
} from './types';

export async function listTrucks(token: string): Promise<Truck[]> {
  return apiFetch<Truck[]>('/trucks', { method: 'GET', token });
}

export async function createTruck(
  req: CreateTruckRequest,
  token: string,
): Promise<Truck> {
  return apiFetch<Truck>('/trucks', {
    method: 'POST',
    body: JSON.stringify(req),
    token,
  });
}

export async function updateTruck(
  id: string,
  req: UpdateTruckRequest,
  token: string,
): Promise<Truck> {
  return apiFetch<Truck>(`/trucks/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(req),
    token,
  });
}

export async function deleteTruck(id: string, token: string): Promise<void> {
  await apiFetch<void>(`/trucks/${id}`, { method: 'DELETE', token });
}

