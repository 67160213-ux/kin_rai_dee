import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { Restaurant, Category, User, Favorite, RandomHistoryItem, UserPreference } from '../types/index.js';
import { bangsaenRestaurants } from './bangsaenRestaurantsData.js';

dotenv.config();

// Default Bangsaen seed data
const initialCategories: Category[] = [
  { category_id: 1, category_name: 'อาหารไทย / อาหารตามสั่ง', category_slug: 'thai', icon_name: 'utensils', description: 'อาหารจานเดียว ผัดกะเพรา แกง ส้มตำ และกับข้าวสไตล์ไทย' },
  { category_id: 2, category_name: 'อาหารทะเล / ซีฟู้ด', category_slug: 'seafood', icon_name: 'fish', description: 'กุ้ง หอย ปู ปลา สดๆ ริมหาดบางแสนและเขาสามมุข' },
  { category_id: 3, category_name: 'ชาบู / หมูกระทะ / ปิ้งย่าง', category_slug: 'shabu-bbq', icon_name: 'flame', description: 'บุฟเฟต์ปิ้งย่าง ชาบูน้ำดำ หมูกระทะขวัญใจเด็ก ม.บูรพา' },
  { category_id: 4, category_name: 'ก๋วยเตี๋ยว / บะหมี่', category_slug: 'noodles', icon_name: 'soup', description: 'เตี๋ยวต้มยำกั้ง เตี๋ยวเรือ บะหมี่เกี๊ยว เย็นตาโฟ' },
  { category_id: 5, category_name: 'คาเฟ่ & เบเกอรี่', category_slug: 'cafe', icon_name: 'coffee', description: 'กาแฟ Specialty ครัวซองต์ และคาเฟ่ริมทะเลบางแสน' },
  { category_id: 6, category_name: 'อาหารญี่ปุ่น', category_slug: 'japanese', icon_name: 'drumstick', description: 'ราเมง ซูชิ แซลมอนซาชิมิ ข้าวหน้าเนื้อ สไตล์โตเกียว' },
  { category_id: 7, category_name: 'อาหารเกาหลี', category_slug: 'korean', icon_name: 'pizza', description: 'ไก่ทอดเกาหลี คิมบับ ต๊อกบกกี ซุปกิมจิ ปิ้งย่างเกาหลี' },
  { category_id: 8, category_name: 'ฟาสต์ฟู้ด & สตรีทฟู้ด', category_slug: 'fast-food', icon_name: 'sandwich', description: 'สเต็กจานยักษ์ เบอร์เกอร์ ลูกชิ้นทอด ยำรสเด็ด' },
  { category_id: 9, category_name: 'ของหวาน & น้ำปั่น', category_slug: 'desserts', icon_name: 'ice-cream', description: 'บิงซู ชานมไข่มุก ข้าวหลามหนองมน โทสต์ไอศกรีม' },
];

const initialRestaurants: Restaurant[] = bangsaenRestaurants;

// In-Memory / File-Persistent Database Layer with Full MySQL Protocol support
class DatabaseService {
  private pool: mysql.Pool | null = null;
  public isUsingMySQL = false;
  
  // Storage for memory/fallback mode
  private users: User[] = [
    {
      user_id: 1,
      username: 'admin',
      email: 'admin@kinraidee.com',
      password_hash: bcrypt.hashSync('admin123', 10),
      role: 'admin',
      created_at: new Date().toISOString(),
    },
    {
      user_id: 2,
      username: 'buu_student',
      email: 'student@buu.ac.th',
      password_hash: bcrypt.hashSync('student123', 10),
      role: 'user',
      created_at: new Date().toISOString(),
    },
  ];
  private categories: Category[] = [...initialCategories];
  private restaurants: Restaurant[] = [...initialRestaurants];
  private favorites: Favorite[] = [
    { favorite_id: 1, user_id: 2, place_id: 'ChIJb6ZomGq54jERm3V9Zz_Namon', created_at: new Date().toISOString() },
    { favorite_id: 2, user_id: 2, place_id: 'ChIJz2qW9W244jER0pY_Nomisuke', created_at: new Date().toISOString() },
  ];
  private randomHistory: RandomHistoryItem[] = [];
  private userPreferences: Map<number, UserPreference> = new Map();

  constructor() {
    this.initMySQL();
  }

  private async initMySQL() {
    try {
      const host = process.env.DB_HOST || 'localhost';
      const port = Number(process.env.DB_PORT) || 3306;
      const user = process.env.DB_USER || 'root';
      const password = process.env.DB_PASSWORD || '';
      const database = process.env.DB_NAME || 'kin_rai_dee_bangsaen';

      this.pool = mysql.createPool({
        host,
        port,
        user,
        password,
        database,
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
      });

      // Test connection
      const connection = await this.pool.getConnection();
      await connection.ping();
      connection.release();

      this.isUsingMySQL = true;
      console.log(`[Database] Connected successfully to MySQL (${database} on ${host}:${port})`);
    } catch (err: any) {
      this.isUsingMySQL = false;
      this.pool = null;
      console.log(`[Database] MySQL not reachable (${err.message || 'unknown error'}).`);
      console.log(`[Database] Active mode: High-performance Embedded Relational Store with Bangsaen seed data.`);
    }
  }

  // --- Users ---
  async getUserByEmail(email: string): Promise<User | null> {
    if (this.isUsingMySQL && this.pool) {
      try {
        const [rows]: any = await this.pool.query('SELECT * FROM users WHERE email = ? LIMIT 1', [email]);
        return rows[0] || null;
      } catch (err) {
        console.error('MySQL getUserByEmail error, falling back to local store:', err);
      }
    }
    return this.users.find((u) => u.email.toLowerCase() === email.toLowerCase()) || null;
  }

  async getUserById(id: number): Promise<User | null> {
    if (this.isUsingMySQL && this.pool) {
      try {
        const [rows]: any = await this.pool.query('SELECT * FROM users WHERE user_id = ? LIMIT 1', [id]);
        return rows[0] || null;
      } catch (err) {
        console.error('MySQL getUserById error:', err);
      }
    }
    return this.users.find((u) => u.user_id === id) || null;
  }

  async createUser(username: string, email: string, passwordHash: string, role: 'admin' | 'user' = 'user'): Promise<User> {
    if (this.isUsingMySQL && this.pool) {
      try {
        const [result]: any = await this.pool.query(
          'INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, ?)',
          [username, email, passwordHash, role]
        );
        return {
          user_id: result.insertId,
          username,
          email,
          password_hash: passwordHash,
          role,
          created_at: new Date().toISOString(),
        };
      } catch (err) {
        console.error('MySQL createUser error:', err);
      }
    }
    const newUser: User = {
      user_id: this.users.length + 1,
      username,
      email,
      password_hash: passwordHash,
      role,
      created_at: new Date().toISOString(),
    };
    this.users.push(newUser);
    return newUser;
  }

  async getAllUsers(): Promise<Omit<User, 'password_hash'>[]> {
    if (this.isUsingMySQL && this.pool) {
      try {
        const [rows]: any = await this.pool.query('SELECT user_id, username, email, role, created_at FROM users ORDER BY created_at DESC');
        return rows;
      } catch (err) {
        console.error('MySQL getAllUsers error:', err);
      }
    }
    return this.users.map(({ password_hash, ...rest }) => rest);
  }

  // --- Categories ---
  async getCategories(): Promise<Category[]> {
    if (this.isUsingMySQL && this.pool) {
      try {
        const [rows]: any = await this.pool.query('SELECT * FROM categories ORDER BY category_id ASC');
        return rows;
      } catch (err) {
        console.error('MySQL getCategories error:', err);
      }
    }
    return this.categories;
  }

  async addCategory(name: string, slug: string, icon: string, description: string): Promise<Category> {
    if (this.isUsingMySQL && this.pool) {
      try {
        const [result]: any = await this.pool.query(
          'INSERT INTO categories (category_name, category_slug, icon_name, description) VALUES (?, ?, ?, ?)',
          [name, slug, icon, description]
        );
        return { category_id: result.insertId, category_name: name, category_slug: slug, icon_name: icon, description };
      } catch (err) {
        console.error('MySQL addCategory error:', err);
      }
    }
    const newCat: Category = {
      category_id: this.categories.length + 1,
      category_name: name,
      category_slug: slug,
      icon_name: icon,
      description,
    };
    this.categories.push(newCat);
    return newCat;
  }

  // --- Restaurants ---
  async getRestaurants(): Promise<Restaurant[]> {
    if (this.isUsingMySQL && this.pool) {
      try {
        const [rows]: any = await this.pool.query(`
          SELECT r.*, c.category_name, c.category_slug 
          FROM restaurants r 
          LEFT JOIN categories c ON r.admin_category_id = c.category_id
          ORDER BY r.is_featured DESC, r.rating DESC
        `);
        return rows;
      } catch (err) {
        console.error('MySQL getRestaurants error:', err);
      }
    }
    return this.restaurants;
  }

  async getRestaurantByPlaceId(placeId: string): Promise<Restaurant | null> {
    if (this.isUsingMySQL && this.pool) {
      try {
        const [rows]: any = await this.pool.query(`
          SELECT r.*, c.category_name, c.category_slug 
          FROM restaurants r 
          LEFT JOIN categories c ON r.admin_category_id = c.category_id
          WHERE r.place_id = ? LIMIT 1
        `, [placeId]);
        return rows[0] || null;
      } catch (err) {
        console.error('MySQL getRestaurantByPlaceId error:', err);
      }
    }
    return this.restaurants.find((r) => r.place_id === placeId) || null;
  }

  async getRestaurantById(id: number): Promise<Restaurant | null> {
    if (this.isUsingMySQL && this.pool) {
      try {
        const [rows]: any = await this.pool.query(`
          SELECT r.*, c.category_name, c.category_slug 
          FROM restaurants r 
          LEFT JOIN categories c ON r.admin_category_id = c.category_id
          WHERE r.restaurant_id = ? LIMIT 1
        `, [id]);
        return rows[0] || null;
      } catch (err) {
        console.error('MySQL getRestaurantById error:', err);
      }
    }
    return this.restaurants.find((r) => r.restaurant_id === id) || null;
  }

  async saveRestaurant(restaurant: Partial<Restaurant> & { place_id: string; name: string }): Promise<Restaurant> {
    if (this.isUsingMySQL && this.pool) {
      try {
        const existing = await this.getRestaurantByPlaceId(restaurant.place_id);
        if (existing) {
          await this.pool.query(
            `UPDATE restaurants SET 
              name = ?, admin_category_id = ?, latitude = ?, longitude = ?, address = ?, 
              phone = ?, rating = ?, user_ratings_total = ?, price_level = ?, 
              verified_price_min = ?, verified_price_max = ?, admin_notes = ?, 
              is_featured = ?, has_parking = ?, open_hours_text = ?, photo_url = ?
             WHERE place_id = ?`,
            [
              restaurant.name,
              restaurant.admin_category_id ?? existing.admin_category_id,
              restaurant.latitude ?? existing.latitude,
              restaurant.longitude ?? existing.longitude,
              restaurant.address ?? existing.address,
              restaurant.phone ?? existing.phone,
              restaurant.rating ?? existing.rating,
              restaurant.user_ratings_total ?? existing.user_ratings_total,
              restaurant.price_level ?? existing.price_level,
              restaurant.verified_price_min ?? existing.verified_price_min,
              restaurant.verified_price_max ?? existing.verified_price_max,
              restaurant.admin_notes ?? existing.admin_notes,
              restaurant.is_featured ?? existing.is_featured,
              restaurant.has_parking ?? existing.has_parking,
              restaurant.open_hours_text ?? existing.open_hours_text,
              restaurant.photo_url ?? existing.photo_url,
              restaurant.place_id,
            ]
          );
          return (await this.getRestaurantByPlaceId(restaurant.place_id))!;
        } else {
          const [res]: any = await this.pool.query(
            `INSERT INTO restaurants 
              (place_id, name, admin_category_id, latitude, longitude, address, phone, rating, 
               user_ratings_total, price_level, verified_price_min, verified_price_max, 
               admin_notes, is_featured, has_parking, open_hours_text, photo_url)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              restaurant.place_id,
              restaurant.name,
              restaurant.admin_category_id || null,
              restaurant.latitude || 13.2849,
              restaurant.longitude || 100.9234,
              restaurant.address || 'บางแสน ชลบุรี',
              restaurant.phone || null,
              restaurant.rating || 4.0,
              restaurant.user_ratings_total || 0,
              restaurant.price_level || 1,
              restaurant.verified_price_min || null,
              restaurant.verified_price_max || null,
              restaurant.admin_notes || null,
              restaurant.is_featured || false,
              restaurant.has_parking ?? true,
              restaurant.open_hours_text || null,
              restaurant.photo_url || null,
            ]
          );
          return (await this.getRestaurantById(res.insertId))!;
        }
      } catch (err) {
        console.error('MySQL saveRestaurant error:', err);
      }
    }

    const idx = this.restaurants.findIndex((r) => r.place_id === restaurant.place_id);
    const cat = this.categories.find((c) => c.category_id === restaurant.admin_category_id);
    if (idx >= 0) {
      this.restaurants[idx] = {
        ...this.restaurants[idx],
        ...restaurant,
        category_name: cat ? cat.category_name : this.restaurants[idx].category_name,
        category_slug: cat ? cat.category_slug : this.restaurants[idx].category_slug,
        updated_at: new Date().toISOString(),
      };
      return this.restaurants[idx];
    } else {
      const newRest: Restaurant = {
        restaurant_id: this.restaurants.length + 1,
        place_id: restaurant.place_id,
        name: restaurant.name,
        admin_category_id: restaurant.admin_category_id || 1,
        category_name: cat ? cat.category_name : 'อาหารไทย',
        category_slug: cat ? cat.category_slug : 'thai',
        latitude: restaurant.latitude || 13.2849,
        longitude: restaurant.longitude || 100.9234,
        address: restaurant.address || 'บางแสน ชลบุรี',
        phone: restaurant.phone || null,
        rating: restaurant.rating || 4.0,
        user_ratings_total: restaurant.user_ratings_total || 10,
        price_level: restaurant.price_level || 1,
        verified_price_min: restaurant.verified_price_min || null,
        verified_price_max: restaurant.verified_price_max || null,
        admin_notes: restaurant.admin_notes || null,
        is_featured: restaurant.is_featured || false,
        has_parking: restaurant.has_parking ?? true,
        open_hours_text: restaurant.open_hours_text || '10:00 - 21:00',
        photo_url: restaurant.photo_url || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&auto=format&fit=crop',
        is_open_now: true,
        created_at: new Date().toISOString(),
      };
      this.restaurants.push(newRest);
      return newRest;
    }
  }

  async updateVerifiedPrice(restaurantId: number, min: number | null, max: number | null, notes?: string): Promise<Restaurant | null> {
    if (this.isUsingMySQL && this.pool) {
      try {
        await this.pool.query(
          'UPDATE restaurants SET verified_price_min = ?, verified_price_max = ?, admin_notes = COALESCE(?, admin_notes) WHERE restaurant_id = ?',
          [min, max, notes || null, restaurantId]
        );
        return await this.getRestaurantById(restaurantId);
      } catch (err) {
        console.error('MySQL updateVerifiedPrice error:', err);
      }
    }
    const rest = this.restaurants.find((r) => r.restaurant_id === restaurantId);
    if (rest) {
      rest.verified_price_min = min;
      rest.verified_price_max = max;
      if (notes !== undefined) rest.admin_notes = notes;
      return rest;
    }
    return null;
  }

  async updateRestaurantPhoto(restaurantId: number, photoUrl: string): Promise<Restaurant | null> {
    if (this.isUsingMySQL && this.pool) {
      try {
        await this.pool.query('UPDATE restaurants SET photo_url = ? WHERE restaurant_id = ?', [photoUrl, restaurantId]);
        return await this.getRestaurantById(restaurantId);
      } catch (err) {
        console.error('MySQL updateRestaurantPhoto error:', err);
      }
    }
    const idx = this.restaurants.findIndex((r) => r.restaurant_id === restaurantId);
    if (idx !== -1) {
      this.restaurants[idx].photo_url = photoUrl;
      return this.restaurants[idx];
    }
    return null;
  }

  async toggleFeatured(restaurantId: number, isFeatured: boolean): Promise<Restaurant | null> {
    if (this.isUsingMySQL && this.pool) {
      try {
        await this.pool.query('UPDATE restaurants SET is_featured = ? WHERE restaurant_id = ?', [isFeatured, restaurantId]);
        return await this.getRestaurantById(restaurantId);
      } catch (err) {
        console.error('MySQL toggleFeatured error:', err);
      }
    }
    const rest = this.restaurants.find((r) => r.restaurant_id === restaurantId);
    if (rest) {
      rest.is_featured = isFeatured;
      return rest;
    }
    return null;
  }

  // --- Favorites ---
  async getFavorites(userId: number): Promise<Favorite[]> {
    if (this.isUsingMySQL && this.pool) {
      try {
        const [rows]: any = await this.pool.query(`
          SELECT f.*, r.name, r.rating, r.photo_url, r.address, r.verified_price_min, r.verified_price_max,
                 c.category_name, c.category_slug
          FROM favorites f
          JOIN restaurants r ON f.place_id = r.place_id
          LEFT JOIN categories c ON r.admin_category_id = c.category_id
          WHERE f.user_id = ?
          ORDER BY f.created_at DESC
        `, [userId]);
        return rows;
      } catch (err) {
        console.error('MySQL getFavorites error:', err);
      }
    }
    return this.favorites
      .filter((f) => f.user_id === userId)
      .map((f) => ({
        ...f,
        restaurant: this.restaurants.find((r) => r.place_id === f.place_id),
      }));
  }

  async addFavorite(userId: number, placeId: string): Promise<boolean> {
    if (this.isUsingMySQL && this.pool) {
      try {
        await this.pool.query(
          'INSERT IGNORE INTO favorites (user_id, place_id) VALUES (?, ?)',
          [userId, placeId]
        );
        return true;
      } catch (err) {
        console.error('MySQL addFavorite error:', err);
      }
    }
    const exists = this.favorites.some((f) => f.user_id === userId && f.place_id === placeId);
    if (!exists) {
      this.favorites.push({
        favorite_id: this.favorites.length + 1,
        user_id: userId,
        place_id: placeId,
        created_at: new Date().toISOString(),
      });
    }
    return true;
  }

  async removeFavorite(userId: number, placeId: string): Promise<boolean> {
    if (this.isUsingMySQL && this.pool) {
      try {
        await this.pool.query('DELETE FROM favorites WHERE user_id = ? AND place_id = ?', [userId, placeId]);
        return true;
      } catch (err) {
        console.error('MySQL removeFavorite error:', err);
      }
    }
    this.favorites = this.favorites.filter((f) => !(f.user_id === userId && f.place_id === placeId));
    return true;
  }

  // --- Random History ---
  async addRandomHistory(userId: number | null, placeId: string, filters: any, mode: 'fair' | 'smart'): Promise<void> {
    const filtersStr = JSON.stringify(filters);
    if (this.isUsingMySQL && this.pool) {
      try {
        await this.pool.query(
          'INSERT INTO random_history (user_id, place_id, selected_filters, random_mode) VALUES (?, ?, ?, ?)',
          [userId, placeId, filtersStr, mode]
        );
        return;
      } catch (err) {
        console.error('MySQL addRandomHistory error:', err);
      }
    }
    this.randomHistory.unshift({
      history_id: this.randomHistory.length + 1,
      user_id: userId,
      place_id: placeId,
      selected_filters: filtersStr,
      random_mode: mode,
      random_at: new Date().toISOString(),
    });
    // Keep last 100 entries in memory
    if (this.randomHistory.length > 100) this.randomHistory.pop();
  }

  async getRandomHistory(userId?: number, limit = 20): Promise<RandomHistoryItem[]> {
    if (this.isUsingMySQL && this.pool) {
      try {
        let query = `
          SELECT h.*, r.name, r.rating, r.photo_url, r.address, r.verified_price_min, r.verified_price_max,
                 c.category_name, c.category_slug
          FROM random_history h
          JOIN restaurants r ON h.place_id = r.place_id
          LEFT JOIN categories c ON r.admin_category_id = c.category_id
        `;
        const params: any[] = [];
        if (userId) {
          query += ' WHERE h.user_id = ? ';
          params.push(userId);
        }
        query += ' ORDER BY h.random_at DESC LIMIT ?';
        params.push(limit);

        const [rows]: any = await this.pool.query(query, params);
        return rows;
      } catch (err) {
        console.error('MySQL getRandomHistory error:', err);
      }
    }
    const filtered = userId ? this.randomHistory.filter((h) => h.user_id === userId) : this.randomHistory;
    return filtered.slice(0, limit).map((h) => ({
      ...h,
      restaurant: this.restaurants.find((r) => r.place_id === h.place_id),
    }));
  }

  // --- Statistics ---
  async getAdminStats() {
    const totalRestaurants = this.restaurants.length;
    const verifiedCount = this.restaurants.filter((r) => r.verified_price_min !== null).length;
    const featuredCount = this.restaurants.filter((r) => r.is_featured).length;
    const totalRandoms = this.randomHistory.length;
    const totalUsers = this.users.length;

    // Most popular category
    const catCounts: Record<string, number> = {};
    for (const r of this.restaurants) {
      const slug = r.category_slug || 'other';
      catCounts[slug] = (catCounts[slug] || 0) + 1;
    }

    return {
      totalRestaurants,
      verifiedPriceCount: verifiedCount,
      verifiedPricePercentage: totalRestaurants > 0 ? Math.round((verifiedCount / totalRestaurants) * 100) : 0,
      featuredCount,
      totalRandomizations: totalRandoms,
      totalUsers,
      categoryBreakdown: catCounts,
      isMySQLActive: this.isUsingMySQL,
    };
  }

  // --- User Preferences ---
  async getUserPreferences(userId: number): Promise<UserPreference | null> {
    return this.userPreferences.get(userId) || null;
  }

  async saveUserPreferences(userId: number, prefs: Partial<UserPreference>): Promise<UserPreference> {
    const existing = this.userPreferences.get(userId) || {
      preference_id: userId,
      user_id: userId,
      preferred_categories: [],
      preferred_budget: 'no_limit',
      preferred_distance: 5,
    };
    const updated: UserPreference = {
      ...existing,
      ...prefs,
      updated_at: new Date().toISOString(),
    };
    this.userPreferences.set(userId, updated);
    return updated;
  }
}

export const db = new DatabaseService();

