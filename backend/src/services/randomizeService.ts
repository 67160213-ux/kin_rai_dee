import { Restaurant, FilterOptions } from '../types/index.js';
import { db } from '../database/db.js';
import { googlePlacesService } from './googlePlacesService.js';

export class RandomizeService {
  /**
   * Filter restaurants based on user preferences and execute randomization
   */
  async randomize(options: FilterOptions, userId?: number | null): Promise<{
    selected: Restaurant | null;
    matchCount: number;
    candidates: Restaurant[];
    mode: 'fair' | 'smart';
    message?: string;
  }> {
    const userLat = options.userLat || 13.2849;
    const userLng = options.userLng || 100.9234;
    const mode = options.mode || 'fair';

    // Retrieve all Bangsaen restaurants
    const all = await db.getRestaurants();

    // Attach calculated distances
    const enriched: Restaurant[] = all.map((r) => ({
      ...r,
      distance_km: googlePlacesService.calculateDistance(userLat, userLng, r.latitude, r.longitude),
    }));

    // Filter Step 1: Category
    let filtered = enriched.filter((r) => {
      if (!options.category || options.category === 'all') return true;
      return r.category_slug === options.category;
    });

    // Filter Step 2: Distance
    if (options.distance && options.distance > 0) {
      filtered = filtered.filter((r) => (r.distance_km ?? 999) <= (options.distance || 10));
    }

    // Filter Step 3: Minimum Rating
    if (options.minRating && options.minRating > 0) {
      filtered = filtered.filter((r) => r.rating >= (options.minRating || 0));
    }

    // Filter Step 4: Budget per person (Custom Range Slider or Predefined Tier)
    if (options.minPrice !== undefined || options.maxPrice !== undefined) {
      const min = options.minPrice ?? 0;
      const max = options.maxPrice ?? 99999;
      filtered = filtered.filter((r) => {
        const itemMin = r.verified_price_min ?? (r.price_level === 1 ? 40 : r.price_level === 2 ? 100 : 250);
        return itemMin >= min && itemMin <= max;
      });
    } else if (options.budget && options.budget !== 'no_limit') {
      let maxBudget = 99999;
      if (options.budget === 'under_50') maxBudget = 50;
      else if (options.budget === 'under_100') maxBudget = 100;
      else if (options.budget === 'under_200') maxBudget = 200;
      else if (options.budget === 'under_300') maxBudget = 300;

      filtered = filtered.filter((r) => {
        // If admin verified price is available, use verified_price_min
        if (r.verified_price_min !== null && r.verified_price_min !== undefined) {
          return r.verified_price_min <= maxBudget;
        }
        // Fallback to Google price level estimate
        if (r.price_level === 1) return maxBudget >= 50;
        if (r.price_level === 2) return maxBudget >= 150;
        if (r.price_level >= 3) return maxBudget >= 300;
        return true;
      });
    }

    // Filter Step 5: Open Now
    if (options.openNow) {
      filtered = filtered.filter((r) => r.is_open_now !== false);
    }

    // Filter Step 6: Parking
    if (options.hasParking) {
      filtered = filtered.filter((r) => r.has_parking);
    }

    // Filter Step 7: Late Night (Closes after 22:00 or open 24h / โต้รุ่ง)
    if (options.lateNight) {
      filtered = filtered.filter((r) => {
        if (!r.open_hours_text) return false;
        const text = r.open_hours_text.toLowerCase();
        return (
          text.includes('22:') ||
          text.includes('23:') ||
          text.includes('24:') ||
          text.includes('00:') ||
          text.includes('01:') ||
          text.includes('02:') ||
          text.includes('03:') ||
          text.includes('24 ชม') ||
          text.includes('โต้รุ่ง')
        );
      });
    }

    // Filter Step 8: Popular Only
    if (options.popularOnly) {
      filtered = filtered.filter((r) => r.rating >= 4.4 && r.user_ratings_total >= 1000);
    }

    const matchCount = filtered.length;

    if (matchCount === 0) {
      return {
        selected: null,
        matchCount: 0,
        candidates: [],
        mode,
        message: 'ไม่พบร้านอาหารที่ตรงกับเงื่อนไขทั้งหมด ลองปรับลดตัวกรอง เช่น ขยายระยะทาง หรืองบประมาณ',
      };
    }

    // Filter Step 8: Prevent repeating recent results (if multiple available)
    let eligible = filtered;
    if (options.excludePlaceIds && options.excludePlaceIds.length > 0 && filtered.length > 1) {
      const nonRecent = filtered.filter((r) => !options.excludePlaceIds!.includes(r.place_id));
      if (nonRecent.length > 0) {
        eligible = nonRecent;
      }
    }

    let selected: Restaurant;

    if (mode === 'smart') {
      // MODE B: Smart Random (Weighted selection)
      selected = this.selectWeighted(eligible);
    } else {
      // MODE A: Fair Random (Equal probability)
      const randomIndex = Math.floor(Math.random() * eligible.length);
      selected = eligible[randomIndex];
    }

    // Log to history asynchronously
    db.addRandomHistory(userId || null, selected.place_id, options, mode).catch((err) =>
      console.error('Failed to log random history:', err)
    );

    return {
      selected,
      matchCount,
      candidates: eligible.slice(0, 8),
      mode,
    };
  }

  /**
   * Smart weighted randomization based on rating, distance, popularity, and featured status
   */
  private selectWeighted(restaurants: Restaurant[]): Restaurant {
    if (restaurants.length === 1) return restaurants[0];

    // Calculate weight for each restaurant
    const weights: number[] = restaurants.map((r) => {
      let weight = 1.0;

      // Rating bonus: 5 stars gives highest multiplier
      const rating = r.rating || 4.0;
      weight *= Math.pow(rating / 4.0, 2);

      // Distance bonus: Closer gets higher weight
      const distance = r.distance_km || 2;
      weight *= 1 / (1 + distance * 0.15);

      // Popularity boost (reviews count logarithmic)
      const reviews = r.user_ratings_total || 50;
      weight *= Math.log10(reviews + 10);

      // Featured restaurant bonus
      if (r.is_featured) {
        weight *= 1.35;
      }

      return Math.max(weight, 0.1);
    });

    // Cumulative distribution sampling
    const totalWeight = weights.reduce((sum, w) => sum + w, 0);
    let randomVal = Math.random() * totalWeight;

    for (let i = 0; i < restaurants.length; i++) {
      randomVal -= weights[i];
      if (randomVal <= 0) {
        return restaurants[i];
      }
    }

    return restaurants[restaurants.length - 1];
  }
}

export const randomizeService = new RandomizeService();

