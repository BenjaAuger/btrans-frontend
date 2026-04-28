import { apiFetch } from '../../services/http';
import type { AuthLoginRequest, AuthLoginResponse, AuthMeResponse } from './types';

export async function authLogin(req: AuthLoginRequest): Promise<AuthLoginResponse> {
  return apiFetch<AuthLoginResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(req),
  });
}

export async function authMe(token: string): Promise<AuthMeResponse> {
  return apiFetch<AuthMeResponse>('/auth/me', { method: 'GET', token });
}

