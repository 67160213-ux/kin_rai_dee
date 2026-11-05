export interface Restaurant {
  restaurant_id: number;
  place_id: string;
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
  price_level: number;
  verified_price_min: number | null;
  verified_price_max: number | null;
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

export interface Category {
  category_id: number;
  category_name: string;
  category_slug: string;
  icon_name: string;
  description: string;
}

export interface User {
  user_id: number;
  username: string;
  email: string;
  role: 'admin' | 'user';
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
  selected_filters: string;
  random_mode: 'fair' | 'smart';
  random_at: string;
  restaurant?: Restaurant;
}

export interface FilterState {
  category: string;
  budget: string; // 'under_50' | 'under_100' | 'under_200' | 'under_300' | 'no_limit' | 'custom'
  minPrice?: number;
  maxPrice?: number;
  distance: number; // 1, 3, 5, 10
  minRating: number; // 0, 3.5, 4.0, 4.5
  openNow: boolean;
  hasParking: boolean;
  popularOnly: boolean;
  lateNight: boolean;
  mode: 'fair' | 'smart';
  vehicle?: 'all' | 'walk' | 'bike' | 'car';
}

export interface AdminStats {
  totalRestaurants: number;
  verifiedPriceCount: number;
  verifiedPricePercentage: number;
  featuredCount: number;
  totalRandomizations: number;
  totalUsers: number;
  categoryBreakdown: Record<string, number>;
  isMySQLActive: boolean;
}

