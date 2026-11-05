export interface User {
  user_id: number;
  username: string;
  email: string;
  password_hash: string;
  role: 'admin' | 'user';
  created_at: string;
}

export interface Category {
  category_id: number;
  category_name: string;
  category_slug: string;
  icon_name: string;
  description: string;
  created_at?: string;
}

export interface Restaurant {
  restaurant_id: number;
  place_id: string; // Google Place ID
  name: string;
  admin_category_id: number | null;
  category_name?: string;
  category_slug?: string;
  latitude: number;
  longitude: number;
  address: string;
  phone: string | null;
  rating: number;
  user_ratings_total: number;
  price_level: number; // 1 to 4 Google estimate
  verified_price_min: number | null; // Admin verified price in THB
  verified_price_max: number | null; // Admin verified price in THB
  admin_notes: string | null;
  is_featured: boolean;
  has_parking: boolean;
  open_hours_text: string | null;
  photo_url: string | null;
  signature_dishes?: string[];
  is_open_now?: boolean;
  distance_km?: number;
  created_at?: string;
  updated_at?: string;
}

export interface Favorite {
  favorite_id: number;
  user_id: number;
  place_id: string;
  created_at: string;
  restaurant?: Restaurant;
}

export interface RandomHistoryItem {
  history_id: number;
  user_id: number | null;
  place_id: string;
  selected_filters: string; // JSON string
  random_mode: 'fair' | 'smart';
  random_at: string;
  restaurant?: Restaurant;
}

export interface UserPreference {
  preference_id: number;
  user_id: number;
  preferred_categories: string[];
  preferred_budget: string;
  preferred_distance: number;
  updated_at?: string;
}

export interface FilterOptions {
  category?: string; // category_slug or 'all'
  budget?: string; // 'under_50' | 'under_100' | 'under_200' | 'under_300' | 'no_limit' | 'custom'
  minPrice?: number; // Custom budget min THB
  maxPrice?: number; // Custom budget max THB
  distance?: number; // km (1, 3, 5, 10)
  minRating?: number; // 3.5, 4.0, 4.5
  openNow?: boolean;
  hasParking?: boolean;
  popularOnly?: boolean;
  lateNight?: boolean;
  userLat?: number;
  userLng?: number;
  excludePlaceIds?: string[];
  mode?: 'fair' | 'smart';
}

