import { apiFetch } from '../../services/http';
import type {
  CalendarEvent,
  CreateCalendarEventRequest,
  UpdateCalendarEventRequest,
} from './types';

export async function listCalendarEvents(
  params: {
    startAt?: string;
    endAt?: string;
    truckId?: string;
    driverId?: string;
  },
  token: string,
): Promise<CalendarEvent[]> {
  const qs = new URLSearchParams();
  if (params.startAt) qs.set('startAt', params.startAt);
  if (params.endAt) qs.set('endAt', params.endAt);
  if (params.truckId) qs.set('truckId', params.truckId);
  if (params.driverId) qs.set('driverId', params.driverId);
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return apiFetch<CalendarEvent[]>(`/calendar/events${suffix}`, {
    method: 'GET',
    token,
  });
}

export async function createCalendarEvent(
  req: CreateCalendarEventRequest,
  token: string,
): Promise<CalendarEvent> {
  return apiFetch<CalendarEvent>('/calendar/events', {
    method: 'POST',
    body: JSON.stringify(req),
    token,
  });
}

export async function updateCalendarEvent(
  id: string,
  req: UpdateCalendarEventRequest,
  token: string,
): Promise<CalendarEvent> {
  return apiFetch<CalendarEvent>(`/calendar/events/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(req),
    token,
  });
}

export async function deleteCalendarEvent(id: string, token: string): Promise<void> {
  await apiFetch<void>(`/calendar/events/${id}`, { method: 'DELETE', token });
}

