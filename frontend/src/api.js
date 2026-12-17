const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:4000')
  .replace(/\/+$/, '');

export async function request(path, { token, ...options } = {}) {
  const headers = new Headers(options.headers);
  if (options.body) headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });
  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(
      result.message || result.pesan || 'Permintaan ke server gagal.',
    );
    error.status = response.status;
    throw error;
  }

  return result;
}

export async function getRentals(token) {
  const firstPage = await request('/rentalmobil?limit=50', { token });
  const pages = await Promise.all(
    Array.from({ length: Math.max(0, firstPage.totalPages - 1) }, (_, index) =>
      request(`/rentalmobil?page=${index + 2}&limit=50`, { token }),
    ),
  );

  return [firstPage, ...pages].flatMap((page) => page.data || []);
}

export async function getCategories(token) {
  const result = await request('/kategori', { token });
  return result.data || [];
}

export async function getVehicles({ token, from, to, query = '' } = {}) {
  const search = new URLSearchParams();
  if (from && to) {
    search.set('mulai', from);
    search.set('selesai', to);
  }
  if (query.trim()) search.set('q', query.trim());
  const suffix = search.size ? `?${search}` : '';
  const result = await request(`/kendaraan${suffix}`, { token });
  return result.data || [];
}

export async function getBookings(token, mine = false) {
  const result = await request(mine ? '/bookings/mine' : '/bookings', { token });
  return result.data || [];
}

export function getErrorMessage(error) {
  if (error instanceof TypeError && error.message === 'Failed to fetch') {
    return 'Tidak dapat terhubung ke backend. Pastikan server aktif di http://localhost:4000 dan izinkan origin http://localhost:5173 pada CORS.';
  }
  return error.message || 'Permintaan ke server gagal.';
}

export function getApiBase() {
  return API_BASE;
}
