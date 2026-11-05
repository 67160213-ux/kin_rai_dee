import React, { useEffect, useState } from 'react';
import {
  ShieldAlert,
  Store,
  Coins,
  Sparkles,
  Database,
  CheckCircle2,
  Edit3,
  PlusCircle,
  Users,
  Search,
  Star,
  ExternalLink,
  Save,
  X,
  Lock,
  Unlock,
  KeyRound,
  LogOut,
  AlertCircle,
  RefreshCw,
  Camera,
} from 'lucide-react';
import { Restaurant, Category, AdminStats, User } from '../types';
import { api } from '../services/api';
import { soundFX } from '../services/sound';

export const AdminPage: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return sessionStorage.getItem('admin_pass_auth') === 'true';
  });
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState('');

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [activeTab, setActiveTab] = useState<'restaurants' | 'add' | 'categories' | 'system'>('restaurants');
  const [loading, setLoading] = useState(true);
  const [searchFilter, setSearchFilter] = useState('');

  // Editing Verified Price modal state
  const [editingRestaurant, setEditingRestaurant] = useState<Restaurant | null>(null);
  const [priceMin, setPriceMin] = useState<number | string>('');
  const [priceMax, setPriceMax] = useState<number | string>('');
  const [adminNotes, setAdminNotes] = useState('');
  const [savingPrice, setSavingPrice] = useState(false);
  const [syncingPhotos, setSyncingPhotos] = useState(false);
  const [syncResult, setSyncResult] = useState<string | null>(null);

  // New restaurant form state
  const [newRest, setNewRest] = useState({
    name: '',
    place_id: '',
    admin_category_id: 1,
    verified_price_min: 50,
    verified_price_max: 120,
    address: 'บางแสน ชลบุรี',
    phone: '',
    rating: 4.5,
    admin_notes: '',
    is_featured: false,
    has_parking: true,
  });
  const [creating, setCreating] = useState(false);
  const [createSuccess, setCreateSuccess] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [statsRes, restRes, catRes, userRes] = await Promise.all([
        api.admin.getStats(),
        api.admin.getRestaurants(),
        api.restaurants.getCategories(),
        api.admin.getUsers(),
      ]);

      if (statsRes.success) setStats(statsRes.stats);
      if (restRes.success) setRestaurants(restRes.restaurants);
      if (catRes.success) setCategories(catRes.categories);
      if (userRes.success) setUsers(userRes.users);
    } catch (err) {
      console.error('Failed to load admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      loadData();
    }
  }, [isAuthenticated]);

  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    soundFX.playClick();
    // Accepted Admin Master PINs
    if (passcode === '8888' || passcode === '1234' || passcode === 'admin') {
      sessionStorage.setItem('admin_pass_auth', 'true');
      setIsAuthenticated(true);
      setAuthError('');
    } else {
      setAuthError('รหัสผ่านแอดมินไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง');
    }
  };

  const handleLogout = () => {
    soundFX.playClick();
    sessionStorage.removeItem('admin_pass_auth');
    setIsAuthenticated(false);
    setPasscode('');
  };

  const openPriceEdit = (restaurant: Restaurant) => {
    soundFX.playClick();
    setEditingRestaurant(restaurant);
    setPriceMin(restaurant.verified_price_min ?? '');
    setPriceMax(restaurant.verified_price_max ?? '');
    setAdminNotes(restaurant.admin_notes ?? '');
  };

  const handleSavePrice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRestaurant) return;
    setSavingPrice(true);
    soundFX.playClick();

    try {
      const minVal = priceMin === '' ? null : Number(priceMin);
      const maxVal = priceMax === '' ? null : Number(priceMax);

      const res = await api.admin.updatePrice(editingRestaurant.restaurant_id, {
        min: minVal,
        max: maxVal,
        notes: adminNotes,
      });

      if (res.success) {
        setEditingRestaurant(null);
        await loadData();
      }
    } catch (err: any) {
      alert('Error updating price: ' + err.message);
    } finally {
      setSavingPrice(false);
    }
  };

  const handleSyncAllPhotos = async () => {
    soundFX.playClick();
    setSyncingPhotos(true);
    setSyncResult(null);
    try {
      const res = await api.restaurants.syncAllGooglePhotos();
      setSyncResult(res.message);
      await loadData();
    } catch (err: any) {
      setSyncResult(err.message || 'เกิดข้อผิดพลาดในการดึงรูปจาก Google Maps');
    } finally {
      setSyncingPhotos(false);
    }
  };

  const handleSyncSinglePhoto = async (r: Restaurant) => {
    soundFX.playClick();
    try {
      const res = await api.restaurants.syncGooglePhoto(r.restaurant_id);
      setSyncResult(`ร้าน ${r.name}: ${res.message}`);
      await loadData();
    } catch (err: any) {
      alert(err.message || 'เกิดข้อผิดพลาดในการดึงรูปจาก Google Maps');
    }
  };

  const handleToggleFeatured = async (restaurant: Restaurant) => {
    soundFX.playClick();
    try {
      await api.admin.toggleFeatured(restaurant.restaurant_id, !restaurant.is_featured);
      await loadData();
    } catch (err: any) {
      alert('Error: ' + err.message);
    }
  };

  const handleCreateRestaurant = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    soundFX.playClick();
    try {
      const res = await api.admin.createRestaurant({
        ...newRest,
        admin_category_id: Number(newRest.admin_category_id),
        verified_price_min: Number(newRest.verified_price_min),
        verified_price_max: Number(newRest.verified_price_max),
        rating: Number(newRest.rating),
      });

      if (res.success) {
        setCreateSuccess(true);
        setTimeout(() => setCreateSuccess(false), 3000);
        setNewRest({
          name: '',
          place_id: '',
          admin_category_id: 1,
          verified_price_min: 50,
          verified_price_max: 120,
          address: 'บางแสน ชลบุรี',
          phone: '',
          rating: 4.5,
          admin_notes: '',
          is_featured: false,
          has_parking: true,
        });
        await loadData();
        setActiveTab('restaurants');
      }
    } catch (err: any) {
      alert('Error creating restaurant: ' + err.message);
    } finally {
      setCreating(false);
    }
  };

  const filteredRestaurants = restaurants.filter(
    (r) =>
      r.name.toLowerCase().includes(searchFilter.toLowerCase()) ||
      r.place_id.toLowerCase().includes(searchFilter.toLowerCase()) ||
      (r.category_name && r.category_name.toLowerCase().includes(searchFilter.toLowerCase()))
  );

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-6 animate-fadeIn">
        <div className="w-16 h-16 rounded-3xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto shadow-inner">
          <Lock className="w-8 h-8" />
        </div>
        <div>
          <h2 className="text-2xl font-extrabold text-darkbrown font-thai">
            เข้าสู่ระบบแอดมิน (Admin Guard)
          </h2>
          <p className="text-xs text-stone-500 mt-1.5 leading-relaxed">
            พื้นที่นี้สำหรับการจัดการข้อมูลร้านอาหารและราคานิสิตที่ตรวจสอบแล้ว (Verified Price)
          </p>
        </div>

        <form onSubmit={handleAuthSubmit} className="bg-white p-6 rounded-3xl border border-orange-200 shadow-soft-lg space-y-4 text-left">
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1.5 flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-brand-500" />
              <span>รหัสผ่านแอดมิน (Master PIN):</span>
            </label>
            <input
              type="password"
              value={passcode}
              onChange={(e) => {
                setPasscode(e.target.value);
                setAuthError('');
              }}
              placeholder="กรอกรหัส PIN (เช่น 8888 หรือ 1234)"
              className="w-full px-4 py-2.5 rounded-2xl border border-stone-200 bg-stone-50 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
              autoFocus
            />
          </div>

          {authError && (
            <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          <div className="p-2.5 rounded-xl bg-cream border border-orange-100 text-[11px] text-stone-500">
            รหัส PIN สำหรับการทดสอบและประเมินระบบ: <span className="font-bold text-brand-600">8888</span> หรือ <span className="font-bold text-brand-600">1234</span>
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-2xl bg-brand-500 hover:bg-brand-600 text-white font-extrabold text-sm shadow-md transition-all flex items-center justify-center gap-2"
          >
            <Unlock className="w-4 h-4" />
            <span>ปลดล็อกเข้าสู่แดชบอร์ด</span>
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 pb-24">
      
      {/* Admin Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-orange-100">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 text-xs font-bold uppercase tracking-wider flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Admin Control Center</span>
            </span>
          </div>
          <h1 className="text-3xl font-extrabold text-darkbrown font-thai">
            แดชบอร์ดจัดการระบบ Kin Rai Dee
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">
            จัดการข้อมูลร้านอาหารบางแสน, ช่วงราคาที่ตรวจสอบแล้ว (Verified Price), หมวดหมู่ และสถานะระบบ
          </p>
        </div>

        <div className="flex items-center gap-2.5 text-xs">
          <button
            onClick={handleLogout}
            className="px-3.5 py-1.5 rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-100 font-bold flex items-center gap-1.5 transition-colors"
            title="ออกจากระบบแอดมิน"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>ออกจากระบบ</span>
          </button>
          <span className={`px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 ${
            stats?.isMySQLActive ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
          }`}>
            <Database className="w-4 h-4" />
            <span>DB: {stats?.isMySQLActive ? 'MySQL 8.0' : 'Embedded Engine (Local)'}</span>
          </span>
        </div>
      </div>

      {/* Stats Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        <div className="bg-white p-5 rounded-3xl border border-orange-100 shadow-soft space-y-1">
          <div className="flex items-center justify-between text-stone-400">
            <span className="text-xs font-medium">ร้านอาหารทั้งหมด</span>
            <Store className="w-4 h-4 text-brand-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-darkbrown font-thai">
            {stats?.totalRestaurants ?? 0}
          </div>
          <p className="text-[11px] text-stone-400">ในเขตบางแสนและ ม.บูรพา</p>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-orange-100 shadow-soft space-y-1">
          <div className="flex items-center justify-between text-stone-400">
            <span className="text-xs font-medium">ตรวจสอบราคาแล้ว</span>
            <Coins className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-emerald-600 font-thai">
            {stats?.verifiedPriceCount ?? 0}
            <span className="text-xs text-stone-400 font-normal ml-1.5">
              ({stats?.verifiedPricePercentage ?? 0}%)
            </span>
          </div>
          <p className="text-[11px] text-stone-400">Verified Budget Coverage</p>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-orange-100 shadow-soft space-y-1">
          <div className="flex items-center justify-between text-stone-400">
            <span className="text-xs font-medium">การสุ่มทั้งหมด</span>
            <Sparkles className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-amber-600 font-thai">
            {stats?.totalRandomizations ?? 0}
          </div>
          <p className="text-[11px] text-stone-400">Total Random Rolls</p>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-orange-100 shadow-soft space-y-1">
          <div className="flex items-center justify-between text-stone-400">
            <span className="text-xs font-medium">ผู้ใช้งานในระบบ</span>
            <Users className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-blue-600 font-thai">
            {stats?.totalUsers ?? 0}
          </div>
          <p className="text-[11px] text-stone-400">นิสิตและผู้ดูแลระบบ</p>
        </div>

      </div>

      {/* Tabs */}
      <div className="flex bg-stone-100 p-1.5 rounded-2xl w-full sm:w-fit overflow-x-auto">
        <button
          onClick={() => setActiveTab('restaurants')}
          className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
            activeTab === 'restaurants' ? 'bg-white text-brand-600 shadow-sm' : 'text-stone-600 hover:text-darkbrown'
          }`}
        >
          จัดการร้านอาหาร & ราคา ({restaurants.length})
        </button>
        <button
          onClick={() => setActiveTab('add')}
          className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
            activeTab === 'add' ? 'bg-white text-brand-600 shadow-sm' : 'text-stone-600 hover:text-darkbrown'
          }`}
        >
          + เพิ่มร้านค้าใหม่
        </button>
        <button
          onClick={() => setActiveTab('categories')}
          className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
            activeTab === 'categories' ? 'bg-white text-brand-600 shadow-sm' : 'text-stone-600 hover:text-darkbrown'
          }`}
        >
          หมวดหมู่ ({categories.length})
        </button>
        <button
          onClick={() => setActiveTab('system')}
          className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
            activeTab === 'system' ? 'bg-white text-brand-600 shadow-sm' : 'text-stone-600 hover:text-darkbrown'
          }`}
        >
          สถานะ Google Places & นโยบาย
        </button>
      </div>

      {/* Tab 1: Restaurant Table */}
      {activeTab === 'restaurants' && (
        <div className="bg-white rounded-3xl border border-orange-100 shadow-soft p-6 space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-lg text-darkbrown font-thai">
                รายชื่อร้านอาหารในระบบ ({restaurants.length} ร้าน)
              </h3>
              <p className="text-[11px] text-stone-500">
                ระบบใช้ภาพถ่ายเมนูแนะนำที่ตรงกับเมนูเด็ดของร้าน และรองรับการดึงรูปภาพจริงจาก Google Maps อัตโนมัติ
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleSyncAllPhotos}
                disabled={syncingPhotos}
                className="px-3.5 py-1.5 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-700 border border-brand-200 font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-2xs whitespace-nowrap shrink-0"
                title="ดึงรูปภาพจริงจาก Google Maps หรือซิงก์ภาพเมนูแนะนำ"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncingPhotos ? 'animate-spin' : ''}`} />
                <span>{syncingPhotos ? 'กำลังดึงรูปภาพ...' : 'ดึงรูปจาก Google Maps ทุกร้าน'}</span>
              </button>

              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  placeholder="ค้นหาร้าน..."
                  className="w-full pl-9 pr-3 py-1.5 text-xs bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:border-brand-500"
                />
              </div>
            </div>
          </div>

          {syncResult && (
            <div className="p-3 rounded-2xl bg-brand-50/80 border border-brand-200 text-brand-800 text-xs flex items-center justify-between gap-2 animate-fadeIn">
              <div className="flex items-center gap-2">
                <Camera className="w-4 h-4 text-brand-600 shrink-0" />
                <span>{syncResult}</span>
              </div>
              <button onClick={() => setSyncResult(null)} className="text-stone-400 hover:text-stone-600">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-stone-600">
              <thead className="bg-stone-50 text-stone-700 font-semibold border-b border-stone-200">
                <tr>
                  <th className="p-3">ร้านอาหาร</th>
                  <th className="p-3">หมวดหมู่</th>
                  <th className="p-3">คะแนนรีวิว</th>
                  <th className="p-3">งบที่ตรวจสอบแล้ว (Verified Price)</th>
                  <th className="p-3">สถานะแนะนำ</th>
                  <th className="p-3 text-right">การจัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredRestaurants.map((r) => (
                  <tr key={r.restaurant_id} className="hover:bg-cream/40 transition-colors">
                    <td className="p-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={r.photo_url || ''}
                          alt={r.name}
                          className="w-10 h-10 rounded-xl object-cover shrink-0"
                        />
                        <div>
                          <p className="font-bold text-darkbrown text-sm leading-tight">{r.name}</p>
                          <p className="text-[10px] text-stone-400 font-mono line-clamp-1">{r.place_id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-3">
                      <span className="px-2.5 py-1 rounded-full bg-stone-100 text-stone-700 font-medium">
                        {r.category_name}
                      </span>
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-1 font-bold text-amber-500">
                        <Star className="w-3.5 h-3.5 fill-current" />
                        <span>{r.rating.toFixed(1)}</span>
                      </div>
                    </td>
                    <td className="p-3">
                      {r.verified_price_min !== null && r.verified_price_max !== null ? (
                        <div className="flex items-center gap-1.5 text-emerald-700 font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{r.verified_price_min} - {r.verified_price_max} ฿</span>
                        </div>
                      ) : (
                        <span className="text-stone-400 italic">ยังไม่ตรวจสอบ</span>
                      )}
                    </td>
                    <td className="p-3">
                      <button
                        onClick={() => handleToggleFeatured(r)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all ${
                          r.is_featured
                            ? 'bg-amber-100 text-amber-800 border border-amber-300'
                            : 'bg-stone-100 text-stone-500 hover:bg-stone-200'
                        }`}
                      >
                        {r.is_featured ? 'แนะนำ' : 'ปกติ'}
                      </button>
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleSyncSinglePhoto(r)}
                          className="px-2.5 py-1.5 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700 font-semibold text-xs transition-colors inline-flex items-center gap-1 cursor-pointer"
                          title="ดึงรูปภาพจาก Google Maps สำหรับร้านนี้"
                        >
                          <Camera className="w-3 h-3 text-brand-500" />
                          <span className="hidden sm:inline">ดึงรูป Google</span>
                        </button>
                        <button
                          onClick={() => openPriceEdit(r)}
                          className="px-3 py-1.5 rounded-xl border border-orange-200 bg-cream hover:bg-orange-100 text-brand-700 font-semibold text-xs transition-colors inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>แก้ไขราคา</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Add New Curated Restaurant */}
      {activeTab === 'add' && (
        <div className="bg-white rounded-3xl border border-orange-100 shadow-soft p-6 sm:p-8 max-w-2xl space-y-6">
          <div className="space-y-1">
            <h3 className="font-bold text-xl text-darkbrown font-thai">
              เพิ่มร้านอาหารในบางแสน (Curated Restaurant)
            </h3>
            <p className="text-xs text-stone-500">
              แยกข้อมูล Google Place ID จากข้อมูลที่แอดมินตรวจสอบเองตามนโยบาย Google Places
            </p>
          </div>

          {createSuccess && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>เพิ่มร้านอาหารเรียบร้อยแล้ว!</span>
            </div>
          )}

          <form onSubmit={handleCreateRestaurant} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-stone-700 mb-1">ชื่อร้านอาหาร *</label>
              <input
                type="text"
                required
                value={newRest.name}
                onChange={(e) => setNewRest({ ...newRest, name: e.target.value })}
                placeholder="เช่น ข้าวหมูกรอบหน้า ม.บูรพา"
                className="w-full p-2.5 rounded-xl border border-stone-200 focus:outline-none focus:border-brand-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-stone-700 mb-1">หมวดหมู่</label>
                <select
                  value={newRest.admin_category_id}
                  onChange={(e) => setNewRest({ ...newRest, admin_category_id: Number(e.target.value) })}
                  className="w-full p-2.5 rounded-xl border border-stone-200 focus:outline-none focus:border-brand-500"
                >
                  {categories.map((c) => (
                    <option key={c.category_id} value={c.category_id}>
                      {c.category_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">Google Place ID (ถ้ามี)</label>
                <input
                  type="text"
                  value={newRest.place_id}
                  onChange={(e) => setNewRest({ ...newRest, place_id: e.target.value })}
                  placeholder="เช่น ChIJ... (เว้นว่างไว้จะสร้างให้อัตโนมัติ)"
                  className="w-full p-2.5 rounded-xl border border-stone-200 focus:outline-none focus:border-brand-500 font-mono text-[11px]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-stone-700 mb-1">ราคาขั้นต่ำที่ตรวจสอบ (บาท)</label>
                <input
                  type="number"
                  value={newRest.verified_price_min}
                  onChange={(e) => setNewRest({ ...newRest, verified_price_min: Number(e.target.value) })}
                  className="w-full p-2.5 rounded-xl border border-stone-200 focus:outline-none focus:border-brand-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-stone-700 mb-1">ราคาสูงสุดที่ตรวจสอบ (บาท)</label>
                <input
                  type="number"
                  value={newRest.verified_price_max}
                  onChange={(e) => setNewRest({ ...newRest, verified_price_max: Number(e.target.value) })}
                  className="w-full p-2.5 rounded-xl border border-stone-200 focus:outline-none focus:border-brand-500"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">ที่อยู่ / จุดสังเกตในบางแสน</label>
              <input
                type="text"
                value={newRest.address}
                onChange={(e) => setNewRest({ ...newRest, address: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-stone-200 focus:outline-none focus:border-brand-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">บันทึกของแอดมิน (Admin Notes)</label>
              <textarea
                value={newRest.admin_notes}
                onChange={(e) => setNewRest({ ...newRest, admin_notes: e.target.value })}
                placeholder="เช่น เมนูแนะนำ หมูกรอบหนังฟู น้ำจิ้มรสเด็ด..."
                rows={2}
                className="w-full p-2.5 rounded-xl border border-stone-200 focus:outline-none focus:border-brand-500"
              />
            </div>

            <button
              type="submit"
              disabled={creating}
              className="px-6 py-3 rounded-2xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs shadow-md shadow-brand-500/20 transition-all disabled:opacity-50"
            >
              {creating ? 'กำลังบันทึก...' : 'บันทึกร้านอาหาร'}
            </button>
          </form>
        </div>
      )}

      {/* Tab 3: Categories */}
      {activeTab === 'categories' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((c) => (
            <div key={c.category_id} className="bg-white p-5 rounded-3xl border border-orange-100 shadow-soft space-y-2">
              <span className="text-xs font-mono font-bold text-brand-600 uppercase">{c.category_slug}</span>
              <h4 className="font-bold text-base text-darkbrown font-thai">{c.category_name}</h4>
              <p className="text-xs text-stone-500">{c.description}</p>
            </div>
          ))}
        </div>
      )}

      {/* Tab 4: System & Google Places Compliance */}
      {activeTab === 'system' && (
        <div className="bg-white rounded-3xl border border-orange-100 shadow-soft p-6 sm:p-8 space-y-6 max-w-3xl">
          <h3 className="font-bold text-xl text-darkbrown font-thai">
            Google Places API (New) นโยบายและความปลอดภัย
          </h3>

          <div className="space-y-4 text-xs text-stone-600 leading-relaxed">
            <div className="p-4 rounded-2xl bg-cream border border-orange-200 space-y-2">
              <span className="font-bold text-darkbrown text-sm block">1. การคุ้มครอง API Keys:</span>
              <p>
                API Key สำหรับ Google Places ถูกเก็บไว้ใน Backend Environment Variable (`GOOGLE_PLACES_API_KEY`) เท่านั้น และไม่ถูกเปิดเผยลงใน Frontend Source Code โดยเด็ดขาด
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-2">
              <span className="font-bold text-darkbrown text-sm block">2. การใช้ Field Masks:</span>
              <p>
                คำขอ Places API (New) ทั้งหมดใช้ X-Goog-FieldMask เพื่อระบุเฉพาะฟิลด์ที่จำเป็น (displayName, formattedAddress, location, rating, photos) เพื่อประหยัดค่าใช้จ่ายและโควตา
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-2">
              <span className="font-bold text-darkbrown text-sm block">3. การแยกข้อมูลราคา (Budget Disclaimers):</span>
              <p>
                Google Places API ไม่ได้ให้ข้อมูลราคาสุทธิหรือราคาต่อนิสิต ระบบจึงแยกระหว่างข้อมูล Google Place ID กับตาราง verified_price_min / max ที่แอดมินตรวจสอบเองออกจากกันอย่างชัดเจน
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-2">
              <span className="font-bold text-darkbrown text-sm block">4. การดึงรูปภาพจาก Google Maps และระบบภาพเมนูแนะนำ:</span>
              <p>
                ระบบรองรับการเชื่อมต่อดึงรูปภาพจริงของร้านจาก Google Places API (New) อัตโนมัติ โดยระบบจะดึงภาพหน้าร้านหรือภาพถ่ายจริงของผู้ใช้บน Google Maps หากร้านใดยังไม่มีภาพใน Google Maps หรือระบบทำงานในโหมดออฟไลน์ ระบบจะใช้ภาพถ่ายเมนูแนะนำที่คัดสรรให้ตรงกับเมนูเด็ดของร้าน (Signature Dishes) โดยอัตโนมัติ
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleSyncAllPhotos}
                  disabled={syncingPhotos}
                  className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>{syncingPhotos ? 'กำลังดึงรูปภาพ...' : 'เริ่มกระบวนการดึงรูปภาพจริงจาก Google Maps'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Edit Verified Price */}
      {editingRestaurant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-darkbrown/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl relative border border-orange-100 space-y-4">
            <button
              onClick={() => setEditingRestaurant(null)}
              className="absolute top-4 right-4 p-2 rounded-full text-stone-400 hover:text-stone-600"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <span className="text-xs font-bold text-brand-600">แก้ไขช่วงราคาที่ตรวจสอบแล้ว</span>
              <h3 className="text-lg font-bold text-darkbrown font-thai mt-0.5">
                {editingRestaurant.name}
              </h3>
            </div>

            <form onSubmit={handleSavePrice} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">ราคาต่ำสุด (บาท)</label>
                  <input
                    type="number"
                    value={priceMin}
                    onChange={(e) => setPriceMin(e.target.value)}
                    placeholder="เช่น 50"
                    className="w-full p-2.5 rounded-xl border border-stone-200 focus:outline-none focus:border-brand-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">ราคาสูงสุด (บาท)</label>
                  <input
                    type="number"
                    value={priceMax}
                    onChange={(e) => setPriceMax(e.target.value)}
                    placeholder="เช่น 120"
                    className="w-full p-2.5 rounded-xl border border-stone-200 focus:outline-none focus:border-brand-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">บันทึกของแอดมิน (Admin Notes)</label>
                <textarea
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="เช่น ก๋วยเตี๋ยวต้มยำกั้ง เมนูเด็ด..."
                  rows={3}
                  className="w-full p-2.5 rounded-xl border border-stone-200 focus:outline-none focus:border-brand-500"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingRestaurant(null)}
                  className="flex-1 py-2.5 rounded-xl border border-stone-200 text-stone-600 font-semibold hover:bg-stone-50"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={savingPrice}
                  className="flex-1 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold shadow-md shadow-brand-500/20"
                >
                  {savingPrice ? 'กำลังบันทึก...' : 'บันทึกการแก้ไข'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

