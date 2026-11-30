import { Platform } from 'react-native';
import { Config } from '../constants/config';
import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'ross_rental_token';
const isWeb = Platform.OS === 'web';

export async function getToken(): Promise<string | null> {
  try {
    if (isWeb) return localStorage.getItem(TOKEN_KEY);
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function setToken(token: string): Promise<void> {
  if (isWeb) {
    localStorage.setItem(TOKEN_KEY, token);
    return;
  }
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function removeToken(): Promise<void> {
  if (isWeb) {
    localStorage.removeItem(TOKEN_KEY);
    return;
  }
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

export async function apiCall<T = any>(
  endpoint: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
    body?: any;
    auth?: boolean;
  } = {}
): Promise<T> {
  const { method = 'GET', body, auth = true } = options;
  
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (auth) {
    const token = await getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  const url = `${Config.API_URL}/api${endpoint}`;

  // Accept both a raw object or an already-stringified JSON body.
  // (Several screens call JSON.stringify(...) themselves; stringifying again
  //  would double-encode the payload and break the backend parsing.)
  const serializedBody =
    body === undefined || body === null
      ? undefined
      : typeof body === 'string'
        ? body
        : JSON.stringify(body);

  const response = await fetch(url, {
    method,
    headers,
    body: serializedBody,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const detail = errorData?.detail;
    // FastAPI may send detail as an object or a validation list; never show "[object Object]".
    const message = typeof detail === 'string'
      ? detail
      : (detail?.message || detail?.error || (Array.isArray(detail) ? detail[0]?.msg : '') || `Error ${response.status}`);
    throw new Error(message);
  }

  return response.json();
}
