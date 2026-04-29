import { apiFetch } from '../../services/http';
import type { GlobalParameter, SetGlobalParameterRequest } from './types';

export async function listGlobalParameters(
  key: string | undefined,
  token: string,
): Promise<GlobalParameter[]> {
  const qs = new URLSearchParams();
  if (key) qs.set('key', key);
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return apiFetch<GlobalParameter[]>(`/parameters/global${suffix}`, {
    method: 'GET',
    token,
  });
}

export async function getGlobalParameterCurrent(
  key: string,
  token: string,
): Promise<GlobalParameter> {
  const qs = new URLSearchParams({ key });
  return apiFetch<GlobalParameter>(`/parameters/global/current?${qs.toString()}`, {
    method: 'GET',
    token,
  });
}

export async function setGlobalParameter(
  req: SetGlobalParameterRequest,
  token: string,
): Promise<GlobalParameter> {
  return apiFetch<GlobalParameter>('/parameters/global', {
    method: 'POST',
    body: JSON.stringify(req),
    token,
  });
}

export async function deleteGlobalParameterCurrent(
  key: string,
  token: string,
): Promise<{ deleted: boolean }> {
  const qs = new URLSearchParams({ key });
  return apiFetch<{ deleted: boolean }>(`/parameters/global/current?${qs.toString()}`, {
    method: 'DELETE',
    token,
  });
}

export async function deleteGlobalParameterById(
  id: string,
  token: string,
): Promise<{ deleted: boolean }> {
  return apiFetch<{ deleted: boolean }>(`/parameters/global/${id}`, {
    method: 'DELETE',
    token,
  });
}

