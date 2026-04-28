import { apiFetch } from '../../services/http';
import type { TripPreviewRequest, TripPreviewResponse } from './types';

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

