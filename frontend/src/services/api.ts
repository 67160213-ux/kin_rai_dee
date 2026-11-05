import { Restaurant, Category, User, Favorite, RandomHistoryItem, FilterState, AdminStats } from '../types';

const API_BASE = '/api';

function getAuthHeader(): Record<string, string> {
  const token = localStorage.getItem('kinraidee_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const headers = {
    'Content-Type': 'application/json',
    ...getAuthHeader(),
    ...options.headers,
  };

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || `API request failed with status ${res.status}`);
  }
  return data;
}

export const api = {
  // Auth
  auth: {
    login: (credentials: { email: string; password: string }) =>
      request<{ success: boolean; token: string; user: User; message: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(credentials),
      }),
    register: (userData: { username: string; email: string; password: string }) =>
      request<{ success: boolean; token: string; user: User; message: string }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(userData),
      }),
    getMe: () => request<{ success: boolean; user: User }>('/auth/me'),
  },

  // Restaurants
  restaurants: {
    getAll: (params: Record<string, any> = {}) => {
      const query = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') query.append(k, String(v));
      });
      return request<{ success: boolean; count: number; restaurants: Restaurant[]; is_demo: boolean }>(
        `/restaurants?${query.toString()}`
      );
    },
    getFeatured: () => request<{ success: boolean; restaurants: Restaurant[] }>('/restaurants/featured'),
    getCategories: () => request<{ success: boolean; categories: Category[] }>('/restaurants/categories'),
    getById: (id: string | number) => request<{ success: boolean; restaurant: Restaurant }>(`/restaurants/${id}`),
    syncGooglePhoto: (id: number) =>
      request<{
        success: boolean;
        photo_url?: string;
        source: 'google_places' | 'dish_recommendation';
        message: string;
      }>(`/restaurants/${id}/sync-google-photo`, { method: 'POST' }),
    syncAllGooglePhotos: () =>
      request<{
        success: boolean;
        synced_count: number;
        fallback_count: number;
        total: number;
        source: 'google_places' | 'dish_recommendation';
        message: string;
      }>('/restaurants/sync-google-photos', { method: 'POST' }),
    getPlacesStatus: () =>
      request<{
        success: boolean;
        status: {
          configured: boolean;
          mode: string;
          provider: string;
          center: { lat: number; lng: number };
          attribution: string;
        };
      }>('/restaurants/places-status'),
  },

  // Randomizer
  random: {
    execute: (filters: Partial<FilterState> & { excludePlaceIds?: string[]; userLat?: number; userLng?: number }) =>
      request<{
        success: boolean;
        selected: Restaurant | null;
        matchCount: number;
        candidates: Restaurant[];
        mode: 'fair' | 'smart';
        message?: string;
      }>('/random', {
        method: 'POST',
        body: JSON.stringify(filters),
      }),
  },

  // Favorites
  favorites: {
    getAll: () => request<{ success: boolean; favorites: Favorite[] }>('/favorites'),
    add: (place_id: string) =>
      request<{ success: boolean; message: string }>('/favorites', {
        method: 'POST',
        body: JSON.stringify({ place_id }),
      }),
    remove: (place_id: string) =>
      request<{ success: boolean; message: string }>(`/favorites/${place_id}`, {
        method: 'DELETE',
      }),
  },

  // History
  history: {
    getAll: (limit = 20) => request<{ success: boolean; history: RandomHistoryItem[] }>(`/history?limit=${limit}`),
  },

  // Admin
  admin: {
    getStats: () => request<{ success: boolean; stats: AdminStats }>('/admin/stats'),
    getRestaurants: () => request<{ success: boolean; restaurants: Restaurant[] }>('/admin/restaurants'),
    updatePrice: (id: number, data: { min: number | null; max: number | null; notes?: string }) =>
      request<{ success: boolean; restaurant: Restaurant; message: string }>(`/admin/restaurants/${id}/price`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    toggleFeatured: (id: number, is_featured: boolean) =>
      request<{ success: boolean; restaurant: Restaurant; message: string }>(`/admin/restaurants/${id}/featured`, {
        method: 'PUT',
        body: JSON.stringify({ is_featured }),
      }),
    createRestaurant: (data: Partial<Restaurant>) =>
      request<{ success: boolean; restaurant: Restaurant; message: string }>('/admin/restaurants', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    getUsers: () => request<{ success: boolean; users: User[] }>('/admin/users'),
  },

  // Places status
  places: {
    getStatus: () =>
      request<{
        success: boolean;
        configured: boolean;
        mode: string;
        provider: string;
        attribution: string;
      }>('/places/status'),
  },
};

