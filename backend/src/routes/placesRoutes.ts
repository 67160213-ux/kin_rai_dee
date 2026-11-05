import { Router, Request, Response } from 'express';
import { googlePlacesService } from '../services/googlePlacesService.js';

const router = Router();

// Get status & Google attribution
router.get('/status', (_req: Request, res: Response) => {
  const status = googlePlacesService.getStatus();
  return res.json({ success: true, ...status });
});

// Search nearby restaurants
router.get('/nearby', async (req: Request, res: Response) => {
  try {
    const lat = Number(req.query.lat) || 13.2849;
    const lng = Number(req.query.lng) || 100.9234;
    const radius = Number(req.query.radius) || 5000;
    const category = (req.query.category as string) || '';

    const data = await googlePlacesService.searchNearby(lat, lng, radius, category);
    return res.json({ success: true, ...data });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'Google Places search failed: ' + err.message });
  }
});

// Search text
router.get('/search', async (req: Request, res: Response) => {
  try {
    const query = req.query.q as string;
    if (!query) {
      return res.status(400).json({ success: false, message: 'กรุณาระบุคำค้นหา' });
    }
    const lat = Number(req.query.lat) || 13.2849;
    const lng = Number(req.query.lng) || 100.9234;

    const data = await googlePlacesService.searchText(query, lat, lng);
    return res.json({ success: true, ...data });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'Google Places query failed' });
  }
});

export default router;

