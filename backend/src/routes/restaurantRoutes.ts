import { Router, Request, Response } from 'express';
import { db } from '../database/db.js';
import { googlePlacesService } from '../services/googlePlacesService.js';

const router = Router();

// Get all categories
router.get('/categories', async (_req: Request, res: Response) => {
  try {
    const categories = await db.getCategories();
    return res.json({ success: true, categories });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาดในการดึงหมวดหมู่' });
  }
});

// Get featured Bangsaen restaurants
router.get('/featured', async (_req: Request, res: Response) => {
  try {
    const all = await db.getRestaurants();
    const featured = all.filter((r) => r.is_featured);
    return res.json({ success: true, restaurants: featured });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาดในการดึงร้านแนะนำ' });
  }
});

// Filter & search restaurants
router.get('/', async (req: Request, res: Response) => {
  try {
    const category = req.query.category as string;
    const search = (req.query.search as string || '').toLowerCase().trim();
    const budget = req.query.budget as string;
    const minPrice = req.query.minPrice !== undefined && req.query.minPrice !== '' ? Number(req.query.minPrice) : undefined;
    const maxPrice = req.query.maxPrice !== undefined && req.query.maxPrice !== '' ? Number(req.query.maxPrice) : undefined;
    const minRating = Number(req.query.minRating) || 0;
    const openNow = req.query.openNow === 'true';
    const hasParking = req.query.hasParking === 'true';
    const popularOnly = req.query.popularOnly === 'true';
    const lateNight = req.query.lateNight === 'true';
    const userLat = Number(req.query.lat) || 13.2849;
    const userLng = Number(req.query.lng) || 100.9234;
    const maxDistance = Number(req.query.distance) || 0;

    let restaurants = await db.getRestaurants();

    // Attach distance
    restaurants = restaurants.map((r) => ({
      ...r,
      distance_km: googlePlacesService.calculateDistance(userLat, userLng, r.latitude, r.longitude),
    }));

    // Filter by category
    if (category && category !== 'all') {
      restaurants = restaurants.filter((r) => r.category_slug === category);
    }

    // Filter by search text
    if (search) {
      restaurants = restaurants.filter(
        (r) =>
          r.name.toLowerCase().includes(search) ||
          r.address.toLowerCase().includes(search) ||
          (r.category_name && r.category_name.toLowerCase().includes(search)) ||
          (r.admin_notes && r.admin_notes.toLowerCase().includes(search))
      );
    }

    // Filter by rating
    if (minRating > 0) {
      restaurants = restaurants.filter((r) => r.rating >= minRating);
    }

    // Filter by budget (Custom Range Slider or Predefined Tier)
    if (minPrice !== undefined || maxPrice !== undefined) {
      const min = minPrice ?? 0;
      const max = maxPrice ?? 99999;
      restaurants = restaurants.filter((r) => {
        const itemMin = r.verified_price_min ?? (r.price_level === 1 ? 40 : r.price_level === 2 ? 100 : 250);
        return itemMin >= min && itemMin <= max;
      });
    } else if (budget && budget !== 'no_limit') {
      let maxBudget = 99999;
      if (budget === 'under_50') maxBudget = 50;
      else if (budget === 'under_100') maxBudget = 100;
      else if (budget === 'under_200') maxBudget = 200;
      else if (budget === 'under_300') maxBudget = 300;

      restaurants = restaurants.filter((r) => {
        if (r.verified_price_min !== null && r.verified_price_min !== undefined) {
          return r.verified_price_min <= maxBudget;
        }
        if (r.price_level === 1) return maxBudget >= 50;
        if (r.price_level === 2) return maxBudget >= 150;
        if (r.price_level >= 3) return maxBudget >= 300;
        return true;
      });
    }

    // Filter by distance
    if (maxDistance > 0) {
      restaurants = restaurants.filter((r) => (r.distance_km ?? 999) <= maxDistance);
    }

    // Parking
    if (hasParking) {
      restaurants = restaurants.filter((r) => r.has_parking);
    }

    // Open now
    if (openNow) {
      restaurants = restaurants.filter((r) => r.is_open_now !== false);
    }

    // Late night
    if (lateNight) {
      restaurants = restaurants.filter((r) => {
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

    // Popular only
    if (popularOnly) {
      restaurants = restaurants.filter((r) => r.rating >= 4.4 && r.user_ratings_total >= 1000);
    }

    return res.json({
      success: true,
      count: restaurants.length,
      restaurants,
      is_demo: !googlePlacesService.getStatus().configured,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาดในการค้นหาร้านอาหาร' });
  }
});

// Get Google Places configuration & photo status
router.get('/places-status', async (_req: Request, res: Response) => {
  try {
    const status = googlePlacesService.getStatus();
    return res.json({ success: true, status });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาดในการตรวจสอบสถานะ Google Places' });
  }
});

// Sync all restaurants' photos from Google Maps (or dish-matched recommendation fallback)
router.post('/sync-google-photos', async (_req: Request, res: Response) => {
  try {
    const result = await googlePlacesService.syncAllRestaurantPhotos();
    return res.json({ ...result });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาดในการซิงก์รูปภาพจาก Google Maps' });
  }
});

// Sync single restaurant's photo from Google Maps
router.post('/:id/sync-google-photo', async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const rest = await db.getRestaurantById(id);
    if (!rest) {
      return res.status(404).json({ success: false, message: 'ไม่พบร้านอาหาร' });
    }
    const result = await googlePlacesService.syncRestaurantPhoto(rest.restaurant_id, rest.place_id, rest.name);
    return res.json({ ...result });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาดในการดึงรูปจาก Google Maps' });
  }
});

// Get single restaurant by id or place_id
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const idParam = req.params.id;
    let restaurant = null;

    if (!isNaN(Number(idParam))) {
      restaurant = await db.getRestaurantById(Number(idParam));
    }

    if (!restaurant) {
      restaurant = await db.getRestaurantByPlaceId(idParam);
    }

    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'ไม่พบร้านอาหารที่ระบุ' });
    }

    return res.json({ success: true, restaurant });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาดในการดึงข้อมูลร้านอาหาร' });
  }
});

export default router;

