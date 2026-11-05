import { Router, Response } from 'express';
import { verifyToken, requireAdmin, AuthRequest } from '../middleware/auth.js';
import { db } from '../database/db.js';

const router = Router();

// Apply auth & admin check to all admin routes
router.use(verifyToken, requireAdmin);

// Dashboard overview statistics
router.get('/stats', async (_req: AuthRequest, res: Response) => {
  try {
    const stats = await db.getAdminStats();
    return res.json({ success: true, stats });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาดในการดึงสถิติ' });
  }
});

// List all restaurants for admin
router.get('/restaurants', async (_req: AuthRequest, res: Response) => {
  try {
    const restaurants = await db.getRestaurants();
    return res.json({ success: true, restaurants });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาดในการดึงรายการร้านค้า' });
  }
});

// Update verified price range (Separating Google Places from independently managed admin data)
router.put('/restaurants/:id/price', async (req: AuthRequest, res: Response) => {
  try {
    const restaurantId = Number(req.params.id);
    const { min, max, notes } = req.body;

    const updated = await db.updateVerifiedPrice(
      restaurantId,
      min !== undefined && min !== null ? Number(min) : null,
      max !== undefined && max !== null ? Number(max) : null,
      notes
    );

    if (!updated) {
      return res.status(404).json({ success: false, message: 'ไม่พบร้านอาหาร' });
    }

    return res.json({ success: true, message: 'อัปเดตช่วงราคาที่ตรวจสอบแล้วสำเร็จ!', restaurant: updated });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาด' });
  }
});

// Toggle featured status
router.put('/restaurants/:id/featured', async (req: AuthRequest, res: Response) => {
  try {
    const restaurantId = Number(req.params.id);
    const { is_featured } = req.body;

    const updated = await db.toggleFeatured(restaurantId, Boolean(is_featured));
    if (!updated) {
      return res.status(404).json({ success: false, message: 'ไม่พบร้านอาหาร' });
    }

    return res.json({ success: true, message: 'อัปเดตสถานะร้านแนะนำสำเร็จ!', restaurant: updated });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาด' });
  }
});

// Create/Add curated restaurant
router.post('/restaurants', async (req: AuthRequest, res: Response) => {
  try {
    const {
      name,
      place_id,
      admin_category_id,
      latitude,
      longitude,
      address,
      phone,
      rating,
      verified_price_min,
      verified_price_max,
      admin_notes,
      is_featured,
      has_parking,
      open_hours_text,
      photo_url,
    } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, message: 'กรุณากรอกชื่อร้านอาหาร' });
    }

    const uniquePlaceId = place_id || `manual_${Date.now()}_${Math.random().toString(36).substring(7)}`;

    const saved = await db.saveRestaurant({
      name,
      place_id: uniquePlaceId,
      admin_category_id: admin_category_id ? Number(admin_category_id) : 1,
      latitude: latitude ? Number(latitude) : 13.2849,
      longitude: longitude ? Number(longitude) : 100.9234,
      address: address || 'บางแสน ชลบุรี',
      phone: phone || null,
      rating: rating ? Number(rating) : 4.0,
      user_ratings_total: 50,
      price_level: 1,
      verified_price_min: verified_price_min ? Number(verified_price_min) : null,
      verified_price_max: verified_price_max ? Number(verified_price_max) : null,
      admin_notes: admin_notes || null,
      is_featured: Boolean(is_featured),
      has_parking: Boolean(has_parking),
      open_hours_text: open_hours_text || '10:00 - 21:00',
      photo_url: photo_url || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&auto=format&fit=crop',
    });

    return res.status(201).json({ success: true, message: 'เพิ่มร้านอาหารเรียบร้อยแล้ว!', restaurant: saved });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาดในการบันทึกร้านอาหาร' });
  }
});

// List users
router.get('/users', async (_req: AuthRequest, res: Response) => {
  try {
    const users = await db.getAllUsers();
    return res.json({ success: true, users });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาด' });
  }
});

// Create category
router.post('/categories', async (req: AuthRequest, res: Response) => {
  try {
    const { name, slug, icon, description } = req.body;
    if (!name || !slug) {
      return res.status(400).json({ success: false, message: 'กรุณากรอกชื่อและ slug ของหมวดหมู่' });
    }
    const category = await db.addCategory(name, slug, icon || 'utensils', description || '');
    return res.status(201).json({ success: true, category, message: 'เพิ่มหมวดหมู่สำเร็จ!' });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาดในการเพิ่มหมวดหมู่' });
  }
});

export default router;

