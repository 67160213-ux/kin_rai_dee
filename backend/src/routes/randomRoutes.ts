import { Router, Response } from 'express';
import { optionalAuth, AuthRequest } from '../middleware/auth.js';
import { randomizeService } from '../services/randomizeService.js';
import { FilterOptions } from '../types/index.js';

const router = Router();

// POST /api/random - Execute randomization
router.post('/', optionalAuth, async (req: AuthRequest, res: Response) => {
  try {
    const rawCategory = req.body.category || 'all';
    const rawBudget = req.body.budget || 'no_limit';
    const rawMinPrice = req.body.minPrice ?? req.body.min_price;
    const rawMaxPrice = req.body.maxPrice ?? req.body.max_price;
    const rawDistance = req.body.distance ?? req.body.max_distance_km ?? 5;
    const rawMinRating = req.body.minRating ?? req.body.min_rating ?? 0;
    const rawOpenNow = req.body.openNow ?? req.body.open_now ?? false;
    const rawHasParking = req.body.hasParking ?? req.body.has_parking ?? req.body.require_parking ?? (req.body.vehicle === 'car');
    const rawPopularOnly = req.body.popularOnly ?? req.body.popular_only ?? false;
    const rawLateNight = req.body.lateNight ?? req.body.late_night ?? false;
    const rawMode = req.body.mode || 'fair';
    const rawUserLat = req.body.userLat ?? req.body.user_lat ?? req.body.lat;
    const rawUserLng = req.body.userLng ?? req.body.user_lng ?? req.body.lng;

    const rawExclude = req.body.excludePlaceIds || req.body.exclude_place_ids || [];

    const options: FilterOptions = {
      category: rawCategory,
      budget: rawBudget,
      minPrice: rawMinPrice !== undefined && rawMinPrice !== '' ? Number(rawMinPrice) : undefined,
      maxPrice: rawMaxPrice !== undefined && rawMaxPrice !== '' ? Number(rawMaxPrice) : undefined,
      distance: Number(rawDistance) || 5,
      minRating: Number(rawMinRating) || 0,
      openNow: Boolean(rawOpenNow),
      hasParking: Boolean(rawHasParking),
      popularOnly: Boolean(rawPopularOnly),
      lateNight: Boolean(rawLateNight),
      mode: rawMode === 'smart' ? 'smart' : 'fair',
      excludePlaceIds: Array.isArray(rawExclude) ? rawExclude : [],
      userLat: rawUserLat ? Number(rawUserLat) : 13.2849,
      userLng: rawUserLng ? Number(rawUserLng) : 100.9234,
    };

    const userId = req.user?.user_id || null;
    const result = await randomizeService.randomize(options, userId);

    return res.json({
      success: true,
      selected: result.selected,
      restaurant: result.selected,
      matchCount: result.matchCount,
      candidates: result.candidates,
      mode: result.mode,
      message: result.message,
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการสุ่มร้านอาหาร: ' + (err.message || 'Unknown error'),
    });
  }
});

export default router;

