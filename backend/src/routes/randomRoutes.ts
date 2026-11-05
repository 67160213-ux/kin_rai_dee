import { Router, Response } from 'express';
import { optionalAuth, AuthRequest } from '../middleware/auth.js';
import { randomizeService } from '../services/randomizeService.js';
import { FilterOptions } from '../types/index.js';

const router = Router();

// POST /api/random - Execute randomization
router.post('/', optionalAuth, async (req: AuthRequest, res: Response) => {
  try {
    const {
      category = 'all',
      budget = 'no_limit',
      minPrice,
      maxPrice,
      distance = 5,
      minRating = 0,
      openNow = false,
      hasParking = false,
      popularOnly = false,
      lateNight = false,
      mode = 'fair',
      userLat,
      userLng,
    } = req.body;

    const rawExclude = req.body.excludePlaceIds || req.body.exclude_place_ids || [];

    const options: FilterOptions = {
      category,
      budget,
      minPrice: minPrice !== undefined && minPrice !== '' ? Number(minPrice) : undefined,
      maxPrice: maxPrice !== undefined && maxPrice !== '' ? Number(maxPrice) : undefined,
      distance: Number(distance) || 5,
      minRating: Number(minRating) || 0,
      openNow: Boolean(openNow),
      hasParking: Boolean(hasParking),
      popularOnly: Boolean(popularOnly),
      lateNight: Boolean(lateNight),
      mode: mode === 'smart' ? 'smart' : 'fair',
      excludePlaceIds: Array.isArray(rawExclude) ? rawExclude : [],
      userLat: userLat ? Number(userLat) : 13.2849,
      userLng: userLng ? Number(userLng) : 100.9234,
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

