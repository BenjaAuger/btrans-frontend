import { apiFetch } from '../../services/http';
import type {
  Assignment,
  CreateAssignmentRequest,
  UpdateAssignmentRequest,
} from './types';

export async function listAssignments(
  params: {
    driverId?: string;
    truckId?: string;
    current?: boolean;
  },
  token: string,
): Promise<Assignment[]> {
  const qs = new URLSearchParams();
  if (params.driverId) qs.set('driverId', params.driverId);
  if (params.truckId) qs.set('truckId', params.truckId);
  if (params.current !== undefined) qs.set('current', String(params.current));
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return apiFetch<Assignment[]>(`/assignments${suffix}`, { method: 'GET', token });
}

export async function createAssignment(
  req: CreateAssignmentRequest,
  token: string,
): Promise<Assignment> {
  return apiFetch<Assignment>('/assignments', {
    method: 'POST',
    body: JSON.stringify(req),
    token,
  });
}

export async function updateAssignment(
  id: string,
  req: UpdateAssignmentRequest,
  token: string,
): Promise<Assignment> {
  return apiFetch<Assignment>(`/assignments/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(req),
    token,
  });
}

export async function deleteAssignment(id: string, token: string): Promise<void> {
  await apiFetch<void>(`/assignments/${id}`, { method: 'DELETE', token });
}

