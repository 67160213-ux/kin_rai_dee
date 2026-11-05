import { Router, Response } from 'express';
import { optionalAuth, AuthRequest } from '../middleware/auth.js';
import { db } from '../database/db.js';

const router = Router();

// Get recent random history
router.get('/', optionalAuth, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.user_id;
    const limit = Number(req.query.limit) || 20;
    const history = await db.getRandomHistory(userId, limit);
    return res.json({ success: true, history });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาดในการดึงประวัติการสุ่ม' });
  }
});

// POST /api/history - Log a spin result to history
router.post('/', optionalAuth, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.user_id || null;
    const { place_id, placeId, mode = 'fair', random_mode, selected_filters, filters } = req.body;
    const targetPlaceId = place_id || placeId;
    if (!targetPlaceId) {
      return res.status(400).json({ success: false, message: 'place_id is required' });
    }
    await db.addRandomHistory(
      userId,
      targetPlaceId,
      selected_filters || filters || {},
      random_mode || mode
    );
    return res.status(201).json({ success: true, message: 'บันทึกประวัติการสุ่มสำเร็จ' });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาดในการบันทึกประวัติการสุ่ม' });
  }
});

export default router;

