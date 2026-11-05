import { Router, Response } from 'express';
import { verifyToken, AuthRequest } from '../middleware/auth.js';
import { db } from '../database/db.js';

const router = Router();

// Get user favorites
router.get('/', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.user_id;
    const favorites = await db.getFavorites(userId);
    return res.json({ success: true, favorites });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาดในการดึงรายการโปรด' });
  }
});

// Add favorite
router.post('/', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const { place_id } = req.body;
    if (!place_id) {
      return res.status(400).json({ success: false, message: 'กรุณาระบุ place_id' });
    }

    await db.addFavorite(req.user!.user_id, place_id);
    return res.json({ success: true, message: 'บันทึกเข้ารายการโปรดแล้ว!' });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาดในการบันทึกรายการโปรด' });
  }
});

// Remove favorite
router.delete('/:placeId', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const { placeId } = req.params;
    await db.removeFavorite(req.user!.user_id, placeId);
    return res.json({ success: true, message: 'นำออกจากรายการโปรดแล้ว' });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาด' });
  }
});

export default router;

