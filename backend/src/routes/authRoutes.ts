import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { db } from '../database/db.js';
import { verifyToken, AuthRequest } from '../middleware/auth.js';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'kin_rai_dee_bangsaen_super_secret_jwt_key_2026';

const registerSchema = z.object({
  username: z.string().min(3, 'ชื่อผู้ใช้ต้องมีอย่างน้อย 3 ตัวอักษร'),
  email: z.string().email('อีเมลไม่ถูกต้อง'),
  password: z.string().min(6, 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร'),
});

const loginSchema = z.object({
  email: z.string().email('อีเมลไม่ถูกต้อง'),
  password: z.string().min(1, 'กรุณากรอกรหัสผ่าน'),
});

// Register
router.post('/register', async (req, res: Response) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: parsed.error.errors[0].message });
    }

    const { username, email, password } = parsed.data;

    // Check existing
    const existing = await db.getUserByEmail(email);
    if (existing) {
      return res.status(400).json({ success: false, message: 'อีเมลนี้ถูกใช้งานแล้วในระบบ' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await db.createUser(username, email, passwordHash, 'user');

    const token = jwt.sign(
      { user_id: user.user_id, username: user.username, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.status(201).json({
      success: true,
      message: 'ลงทะเบียนสำเร็จ!',
      token,
      user: { user_id: user.user_id, username: user.username, email: user.email, role: user.role },
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาดในการลงทะเบียน: ' + err.message });
  }
});

// Login
router.post('/login', async (req, res: Response) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: parsed.error.errors[0].message });
    }

    const { email, password } = parsed.data;

    const user = await db.getUserByEmail(email);
    if (!user) {
      return res.status(401).json({ success: false, message: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' });
    }

    const token = jwt.sign(
      { user_id: user.user_id, username: user.username, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      success: true,
      message: 'เข้าสู่ระบบสำเร็จ!',
      token,
      user: { user_id: user.user_id, username: user.username, email: user.email, role: user.role },
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาดในการเข้าสู่ระบบ' });
  }
});

// Get current profile
router.get('/me', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const user = await db.getUserById(req.user!.user_id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'ไม่พบข้อมูลผู้ใช้' });
    }
    return res.json({
      success: true,
      user: { user_id: user.user_id, username: user.username, email: user.email, role: user.role },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาด' });
  }
});

// Preferences
router.get('/preferences', verifyToken, async (req: AuthRequest, res: Response) => {
  const prefs = await db.getUserPreferences(req.user!.user_id);
  return res.json({ success: true, preferences: prefs });
});

router.put('/preferences', verifyToken, async (req: AuthRequest, res: Response) => {
  const updated = await db.saveUserPreferences(req.user!.user_id, req.body);
  return res.json({ success: true, preferences: updated, message: 'บันทึกการตั้งค่าสำเร็จ' });
});

export default router;

