import axios from 'axios';
import dotenv from 'dotenv';
import { Restaurant } from '../types/index.js';
import { db } from '../database/db.js';

dotenv.config();

const GOOGLE_API_KEY = process.env.GOOGLE_PLACES_API_KEY || '';
const BANGSAEN_LAT = Number(process.env.BANGSAEN_LAT) || 13.2849;
const BANGSAEN_LNG = Number(process.env.BANGSAEN_LNG) || 100.9234;

export class GooglePlacesService {
  private isConfigured(): boolean {
    return Boolean(GOOGLE_API_KEY && GOOGLE_API_KEY.trim() !== '');
  }

  // Get status of Places API
  getStatus() {
    return {
      configured: this.isConfigured(),
      mode: this.isConfigured() ? 'live' : 'demo',
      provider: this.isConfigured() ? 'Google Places API (New)' : 'Curated Bangsaen Verified Dataset (Demo Mode)',
      center: { lat: BANGSAEN_LAT, lng: BANGSAEN_LNG },
      attribution: 'Map data & Places powered by Google / Bangsaen Curated Engine',
    };
  }

  /**
   * Search nearby restaurants using Google Places API (New) or fallback to curated Bangsaen database.
   */
  async searchNearby(latitude = BANGSAEN_LAT, longitude = BANGSAEN_LNG, radiusMeters = 5000, categoryQuery = ''): Promise<{
    restaurants: Restaurant[];
    is_demo: boolean;
    attribution: string;
  }> {
    if (!this.isConfigured()) {
      // Return curated authentic Bangsaen spots with calculated distance
      const local = await db.getRestaurants();
      const withDistance = local.map((r) => ({
        ...r,
        distance_km: this.calculateDistance(latitude, longitude, r.latitude, r.longitude),
      }));

      return {
        restaurants: withDistance,
        is_demo: true,
        attribution: 'Kin Rai Dee Bangsaen Verified Local Dataset (Demo Mode - Live Google Places ready)',
      };
    }

    try {
      // Places API (New) - Nearby Search
      // POST https://places.googleapis.com/v1/places:searchNearby
      const fieldMask = [
        'places.id',
        'places.displayName',
        'places.formattedAddress',
        'places.location',
        'places.rating',
        'places.userRatingCount',
        'places.priceLevel',
        'places.primaryType',
        'places.currentOpeningHours',
        'places.photos',
      ].join(',');

      const requestBody = {
        includedTypes: categoryQuery ? [categoryQuery] : ['restaurant', 'cafe', 'meal_takeaway'],
        maxResultCount: 20,
        locationRestriction: {
          circle: {
            center: {
              latitude,
              longitude,
            },
            radius: radiusMeters,
          },
        },
      };

      const response = await axios.post(
        'https://places.googleapis.com/v1/places:searchNearby',
        requestBody,
        {
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': GOOGLE_API_KEY,
            'X-Goog-FieldMask': fieldMask,
          },
          timeout: 8000,
        }
      );

      const places = response.data?.places || [];
      const transformed: Restaurant[] = [];

      for (const place of places) {
        const placeId = place.id;
        // Merge with any admin-verified pricing from DB if exists
        const adminData = await db.getRestaurantByPlaceId(placeId);

        let photoUrl: string | null = null;
        if (place.photos && place.photos.length > 0) {
          const photoName = place.photos[0].name; // e.g. "places/PLACE_ID/photos/PHOTO_REF"
          photoUrl = `https://places.googleapis.com/v1/${photoName}/media?key=${GOOGLE_API_KEY}&maxWidthPx=800`;
        }

        const rest: Restaurant = {
          restaurant_id: adminData ? adminData.restaurant_id : Math.floor(Math.random() * 100000),
          place_id: placeId,
          name: place.displayName?.text || 'ร้านอาหารบางแสน',
          admin_category_id: adminData ? adminData.admin_category_id : null,
          category_name: adminData?.category_name || this.mapGoogleTypeToCategory(place.primaryType),
          latitude: place.location?.latitude || BANGSAEN_LAT,
          longitude: place.location?.longitude || BANGSAEN_LNG,
          address: place.formattedAddress || 'บางแสน ชลบุรี',
          phone: adminData?.phone || null,
          rating: place.rating || 4.0,
          user_ratings_total: place.userRatingCount || 0,
          price_level: this.mapGooglePriceLevel(place.priceLevel),
          verified_price_min: adminData?.verified_price_min || null,
          verified_price_max: adminData?.verified_price_max || null,
          admin_notes: adminData?.admin_notes || null,
          is_featured: adminData?.is_featured || false,
          has_parking: adminData ? adminData.has_parking : true,
          open_hours_text: place.currentOpeningHours?.openNow ? 'เปิดอยู่ตอนนี้' : 'ปิดแล้ว',
          photo_url: photoUrl || adminData?.photo_url || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&auto=format&fit=crop',
          is_open_now: place.currentOpeningHours?.openNow ?? true,
          distance_km: this.calculateDistance(latitude, longitude, place.location?.latitude || BANGSAEN_LAT, place.location?.longitude || BANGSAEN_LNG),
        };

        transformed.push(rest);
      }

      return {
        restaurants: transformed,
        is_demo: false,
        attribution: 'Powered by Google Places API',
      };
    } catch (err: any) {
      console.error('[GooglePlacesService] Error calling searchNearby:', err.response?.data || err.message);
      // Fallback cleanly to curated Bangsaen data on API errors or quota limits
      const local = await db.getRestaurants();
      return {
        restaurants: local.map((r) => ({
          ...r,
          distance_km: this.calculateDistance(latitude, longitude, r.latitude, r.longitude),
        })),
        is_demo: true,
        attribution: 'Kin Rai Dee Bangsaen Curated Engine (Fallback Mode)',
      };
    }
  }

  /**
   * Search restaurants by text query (e.g., "ชาบู บางแสน", "ซีฟู้ด เขาสามมุข")
   */
  async searchText(query: string, latitude = BANGSAEN_LAT, longitude = BANGSAEN_LNG): Promise<{
    restaurants: Restaurant[];
    is_demo: boolean;
    attribution: string;
  }> {
    if (!this.isConfigured()) {
      const all = await db.getRestaurants();
      const q = query.toLowerCase();
      const filtered = all.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.address.toLowerCase().includes(q) ||
          (r.category_name && r.category_name.toLowerCase().includes(q)) ||
          (r.admin_notes && r.admin_notes.toLowerCase().includes(q))
      );
      return {
        restaurants: (filtered.length > 0 ? filtered : all).map((r) => ({
          ...r,
          distance_km: this.calculateDistance(latitude, longitude, r.latitude, r.longitude),
        })),
        is_demo: true,
        attribution: 'Kin Rai Dee Bangsaen Curated Database',
      };
    }

    try {
      const fieldMask = [
        'places.id',
        'places.displayName',
        'places.formattedAddress',
        'places.location',
        'places.rating',
        'places.userRatingCount',
        'places.priceLevel',
        'places.photos',
      ].join(',');

      const response = await axios.post(
        'https://places.googleapis.com/v1/places:searchText',
        {
          textQuery: `${query} บางแสน ชลบุรี`,
          locationBias: {
            circle: {
              center: { latitude, longitude },
              radius: 10000,
            },
          },
          maxResultCount: 15,
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': GOOGLE_API_KEY,
            'X-Goog-FieldMask': fieldMask,
          },
          timeout: 8000,
        }
      );

      const places = response.data?.places || [];
      const transformed: Restaurant[] = [];

      for (const place of places) {
        const adminData = await db.getRestaurantByPlaceId(place.id);
        let photoUrl: string | null = null;
        if (place.photos && place.photos.length > 0) {
          photoUrl = `https://places.googleapis.com/v1/${place.photos[0].name}/media?key=${GOOGLE_API_KEY}&maxWidthPx=800`;
        }

        transformed.push({
          restaurant_id: adminData?.restaurant_id || Math.floor(Math.random() * 100000),
          place_id: place.id,
          name: place.displayName?.text || 'ร้านอาหารบางแสน',
          admin_category_id: adminData?.admin_category_id || null,
          category_name: adminData?.category_name || 'อาหารทั่วไป',
          latitude: place.location?.latitude || BANGSAEN_LAT,
          longitude: place.location?.longitude || BANGSAEN_LNG,
          address: place.formattedAddress || 'บางแสน ชลบุรี',
          phone: adminData?.phone || null,
          rating: place.rating || 4.0,
          user_ratings_total: place.userRatingCount || 0,
          price_level: this.mapGooglePriceLevel(place.priceLevel),
          verified_price_min: adminData?.verified_price_min || null,
          verified_price_max: adminData?.verified_price_max || null,
          admin_notes: adminData?.admin_notes || null,
          is_featured: adminData?.is_featured || false,
          has_parking: adminData ? adminData.has_parking : true,
          open_hours_text: 'เปิดให้บริการ',
          photo_url: photoUrl || adminData?.photo_url || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&auto=format&fit=crop',
          is_open_now: true,
          distance_km: this.calculateDistance(latitude, longitude, place.location?.latitude || BANGSAEN_LAT, place.location?.longitude || BANGSAEN_LNG),
        });
      }

      return {
        restaurants: transformed,
        is_demo: false,
        attribution: 'Powered by Google Places API',
      };
    } catch (err: any) {
      console.error('[GooglePlacesService] Error calling searchText:', err.message);
      const all = await db.getRestaurants();
      return {
        restaurants: all.map((r) => ({
          ...r,
          distance_km: this.calculateDistance(latitude, longitude, r.latitude, r.longitude),
        })),
        is_demo: true,
        attribution: 'Kin Rai Dee Bangsaen Database (Fallback)',
      };
    }
  }

  // Haversine formula to calculate distance between two coordinates in kilometers
  calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Radius of earth in km
    const dLat = this.deg2rad(lat2 - lat1);
    const dLon = this.deg2rad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const d = R * c;
    return Math.round(d * 10) / 10;
  }

  private deg2rad(deg: number): number {
    return deg * (Math.PI / 180);
  }

  private mapGooglePriceLevel(level?: string): number {
    switch (level) {
      case 'PRICE_LEVEL_FREE':
      case 'PRICE_LEVEL_INEXPENSIVE':
        return 1;
      case 'PRICE_LEVEL_MODERATE':
        return 2;
      case 'PRICE_LEVEL_EXPENSIVE':
        return 3;
      case 'PRICE_LEVEL_VERY_EXPENSIVE':
        return 4;
      default:
        return 1;
    }
  }

  private mapGoogleTypeToCategory(type?: string): string {
    if (!type) return 'อาหารไทย / ตามสั่ง';
    const t = type.toLowerCase();
    if (t.includes('seafood')) return 'อาหารทะเล / ซีฟู้ด';
    if (t.includes('cafe') || t.includes('coffee') || t.includes('bakery')) return 'คาเฟ่ & เบเกอรี่';
    if (t.includes('ramen') || t.includes('japanese') || t.includes('sushi')) return 'อาหารญี่ปุ่น';
    if (t.includes('korean')) return 'อาหารเกาหลี';
    if (t.includes('noodle')) return 'ก๋วยเตี๋ยว / บะหมี่';
    if (t.includes('barbecue') || t.includes('bbq')) return 'ชาบู / หมูกระทะ';
    return 'อาหารไทย / ตามสั่ง';
  }

  /**
   * Sync single restaurant's photo with Google Places / Google Maps
   */
  async syncRestaurantPhoto(restaurantId: number, placeId: string, name: string): Promise<{
    success: boolean;
    photo_url?: string;
    source: 'google_places' | 'dish_recommendation';
    message: string;
  }> {
    if (this.isConfigured()) {
      try {
        let photoName: string | null = null;
        try {
          const detailRes = await axios.get(
            `https://places.googleapis.com/v1/places/${placeId}`,
            {
              headers: {
                'Content-Type': 'application/json',
                'X-Goog-Api-Key': GOOGLE_API_KEY,
                'X-Goog-FieldMask': 'id,displayName,photos',
              },
              timeout: 6000,
            }
          );
          if (detailRes.data?.photos && detailRes.data.photos.length > 0) {
            photoName = detailRes.data.photos[0].name;
          }
        } catch {
          const searchRes = await axios.post(
            'https://places.googleapis.com/v1/places:searchText',
            {
              textQuery: `${name} บางแสน ชลบุรี`,
              maxResultCount: 1,
            },
            {
              headers: {
                'Content-Type': 'application/json',
                'X-Goog-Api-Key': GOOGLE_API_KEY,
                'X-Goog-FieldMask': 'places.id,places.photos',
              },
              timeout: 6000,
            }
          );
          const firstPlace = searchRes.data?.places?.[0];
          if (firstPlace?.photos && firstPlace.photos.length > 0) {
            photoName = firstPlace.photos[0].name;
          }
        }

        if (photoName) {
          const googlePhotoUrl = `https://places.googleapis.com/v1/${photoName}/media?key=${GOOGLE_API_KEY}&maxWidthPx=800`;
          await db.updateRestaurantPhoto(restaurantId, googlePhotoUrl);
          return {
            success: true,
            photo_url: googlePhotoUrl,
            source: 'google_places',
            message: 'ดึงรูปภาพจริงจาก Google Maps สำเร็จ',
          };
        }
      } catch (err: any) {
        console.error(`[GooglePlaces] Photo sync error for ${name}:`, err.message);
      }
    }

    const rest = await db.getRestaurantById(restaurantId);
    return {
      success: true,
      photo_url: rest?.photo_url || undefined,
      source: 'dish_recommendation',
      message: this.isConfigured()
        ? 'ไม่พบรูปถ่ายหน้าร้านบน Google Maps จึงคงรูปภาพเมนูแนะนำที่ตรงกับร้าน'
        : 'ระบบใช้ภาพถ่ายเมนูแนะนำที่ตรงกับร้านอาหาร (ใส่ Google Places API Key ใน .env เพื่อดึงรูปจริงจาก Google Maps)',
    };
  }

  /**
   * Sync all restaurants' photos with Google Places
   */
  async syncAllRestaurantPhotos(): Promise<{
    success: boolean;
    synced_count: number;
    fallback_count: number;
    total: number;
    source: 'google_places' | 'dish_recommendation';
    message: string;
  }> {
    const all = await db.getRestaurants();
    let synced = 0;
    let fallback = 0;

    for (const r of all) {
      const res = await this.syncRestaurantPhoto(r.restaurant_id, r.place_id, r.name);
      if (res.source === 'google_places') {
        synced++;
      } else {
        fallback++;
      }
    }

    return {
      success: true,
      synced_count: synced,
      fallback_count: fallback,
      total: all.length,
      source: synced > 0 ? 'google_places' : 'dish_recommendation',
      message: synced > 0
        ? `ดึงรูปภาพจริงจาก Google Maps สำเร็จ ${synced} ร้าน (ที่เหลือ ${fallback} ร้านใช้ภาพเมนูแนะนำ)`
        : `ร้านอาหารทั้ง ${all.length} ร้านใช้ภาพถ่ายเมนูแนะนำที่ตรงกับเมนูเด็ดของร้าน (ใส่ Google Places API Key ใน .env เพื่อดึงรูปจริง)`,
    };
  }
}

export const googlePlacesService = new GooglePlacesService();

