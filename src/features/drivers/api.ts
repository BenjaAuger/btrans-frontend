import { apiFetch } from '../../services/http';
import type {
  CreateDriverRequest,
  Driver,
  UpdateDriverRequest,
} from './types';

export async function listDrivers(token: string): Promise<Driver[]> {
  return apiFetch<Driver[]>('/drivers', { method: 'GET', token });
}

export async function createDriver(
  req: CreateDriverRequest,
  token: string,
): Promise<Driver> {
  return apiFetch<Driver>('/drivers', {
    method: 'POST',
    body: JSON.stringify(req),
    token,
  });
}

export async function updateDriver(
  id: string,
  req: UpdateDriverRequest,
  token: string,
): Promise<Driver> {
  return apiFetch<Driver>(`/drivers/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(req),
    token,
  });
}

export async function deleteDriver(id: string, token: string): Promise<void> {
  await apiFetch<void>(`/drivers/${id}`, { method: 'DELETE', token });
}

