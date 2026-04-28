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

