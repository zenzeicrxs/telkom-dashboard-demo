const API_BASE = 'http://localhost:4000/api';
const TOKEN_KEY = 'telkom_presales_token';
const USER_KEY = 'telkom_presales_user';

export const getAuthToken = () => localStorage.getItem(TOKEN_KEY);

const clearExpiredSession = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  window.dispatchEvent(new CustomEvent('telkom:auth-expired'));
};

export const apiRequest = async <T>(path: string, options: RequestInit = {}): Promise<T> => {
  const token = getAuthToken();
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    if (response.status === 401) {
      // Jangan biarkan token lama terus digunakan oleh autosave atau halaman lain.
      clearExpiredSession();
      throw new Error('Sesi Anda berakhir. Silakan masuk kembali.');
    }
    throw new Error(errorText || 'Request failed');
  }

  return (await response.json()) as T;
};
