import React, { useState, useEffect } from 'react';
import {
  Search,
  MapPin,
  List,
  Map as MapIcon,
  Star,
  LocateFixed,
  SlidersHorizontal,
  Car,
  Clock,
  ArrowRight,
  UtensilsCrossed,
  LayoutGrid,
} from 'lucide-react';
import { Restaurant, Category } from '../types';
import { api } from '../services/api';
import { BangsaenMap } from '../components/map/BangsaenMap';
import { RestaurantCard } from '../components/restaurant/RestaurantCard';
import { useLocation, BANGSAEN_PRESETS } from '../context/LocationContext';
import { soundFX } from '../services/sound';

interface ExplorePageProps {
  onViewDetails: (restaurant: Restaurant) => void;
}

export const ExplorePage: React.FC<ExplorePageProps> = ({ onViewDetails }) => {
  const {
    location,
    radiusKm,
    setRadiusKm,
    requestGPS,
    selectPreset,
    setCustomLocation,
    distanceFromBangsaenKm,
    formatDistance,
    gpsStatus,
  } = useLocation();
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'both' | 'map' | 'grid'>('both');

  // Load categories
  useEffect(() => {
    async function loadCategories() {
      try {
        const res = await api.restaurants.getCategories();
        if (res.success) setCategories(res.categories);
      } catch (err) {
        console.error('Failed to load categories:', err);
      }
    }
    loadCategories();
  }, []);

  // Fetch restaurants based on real coordinates, radius, search & category
  useEffect(() => {
    async function fetchRestaurants() {
      setLoading(true);
      try {
        const res = await api.restaurants.getAll({
          search: searchQuery,
          category: selectedCategory,
          lat: location.lat,
          lng: location.lng,
          distance: radiusKm,
        });
        if (res.success) {
          setRestaurants(res.restaurants);
          if (res.restaurants.length > 0 && !selectedRestaurant) {
            setSelectedRestaurant(res.restaurants[0]);
          }
        }
      } catch (err) {
        console.error('Failed to fetch restaurants:', err);
      } finally {
        setLoading(false);
      }
    }

    const timer = setTimeout(() => {
      fetchRestaurants();
    }, 200);

    return () => clearTimeout(timer);
  }, [searchQuery, selectedCategory, location.lat, location.lng, radiusKm]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 pb-20">
      
      {/* Header & View Switcher */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-darkbrown font-thai">
            สำรวจร้านอาหารในบางแสน
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">
            ค้นหาและดูตำแหน่งพิกัดร้านอร่อยจริงตามรัศมีจากพิกัดของคุณ
          </p>
        </div>

        {/* View toggle (desktop & mobile) */}
        <div className="flex items-center gap-1 bg-stone-100 p-1.5 rounded-2xl border border-stone-200/80 shadow-2xs">
          <button
            onClick={() => {
              soundFX.playClick();
              setViewMode('both');
            }}
            className={`px-3 py-1.5 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all cursor-pointer ${
              viewMode === 'both' ? 'bg-white text-darkbrown shadow-sm' : 'text-stone-600 hover:text-darkbrown'
            }`}
          >
            <MapIcon className="w-3.5 h-3.5 text-brand-500" />
            <span className="hidden sm:inline">แผนที่ & รายชื่อ</span>
            <span className="sm:hidden">แผนที่+ลิสต์</span>
          </button>

          <button
            onClick={() => {
              soundFX.playClick();
              setViewMode('grid');
            }}
            className={`px-3 py-1.5 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all cursor-pointer ${
              viewMode === 'grid' ? 'bg-white text-brand-600 shadow-sm' : 'text-stone-600 hover:text-darkbrown'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>การ์ดร้านอาหาร ({restaurants.length})</span>
          </button>

          <button
            onClick={() => {
              soundFX.playClick();
              setViewMode('map');
            }}
            className={`px-3 py-1.5 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all cursor-pointer ${
              viewMode === 'map' ? 'bg-white text-darkbrown shadow-sm' : 'text-stone-600 hover:text-darkbrown'
            }`}
          >
            <MapIcon className="w-3.5 h-3.5" />
            <span>แผนที่เต็มจอ</span>
          </button>
        </div>
      </div>

      {/* Real Geolocation & Radius Controller Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-3xl border border-orange-100 shadow-soft space-y-4">
        
        {/* Row 1: Location Anchor & GPS */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-darkbrown flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-brand-500" />
              <span>จุดพิกัดอ้างอิง:</span>
            </span>
            <select
              value={location.isGPS ? 'gps' : BANGSAEN_PRESETS.some((p) => p.name === location.name) ? location.name : 'custom'}
              onChange={(e) => {
                const val = e.target.value;
                if (val === 'gps') {
                  requestGPS();
                } else if (val !== 'custom') {
                  const p = BANGSAEN_PRESETS.find((x) => x.name === val);
                  if (p) selectPreset(p.id);
                }
              }}
              className="p-1.5 px-3 rounded-xl border border-stone-200 bg-cream/50 text-xs font-bold text-darkbrown focus:outline-none focus:border-brand-500 cursor-pointer"
            >
              <option value="gps">
                {location.isGPS ? 'ตำแหน่งปัจจุบันของคุณ (GPS)' : 'อ้างอิงจากตำแหน่งปัจจุบัน (GPS)'}
              </option>
              {!location.isGPS && !BANGSAEN_PRESETS.some((p) => p.name === location.name) && (
                <option value="custom">{location.name}</option>
              )}
              {BANGSAEN_PRESETS.map((p) => (
                <option key={p.id} value={p.name}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={() => requestGPS()}
              disabled={gpsStatus === 'loading'}
              className={`w-full sm:w-auto px-4 py-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 transition-all shadow-sm ${
                location.isGPS
                  ? 'bg-emerald-600 text-white border-emerald-700 ring-2 ring-emerald-500/20'
                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200'
              }`}
            >
              <LocateFixed className="w-3.5 h-3.5" />
              <span>
                {gpsStatus === 'loading'
                  ? 'กำลังค้นหา GPS...'
                  : location.isGPS
                  ? 'อ้างอิงจากตำแหน่งปัจจุบันของคุณแล้ว'
                  : 'อ้างอิงจากตำแหน่งปัจจุบัน (GPS)'}
              </span>
            </button>
          </div>
        </div>

        {/* Notice if user is outside Bangsaen */}
        {distanceFromBangsaenKm > 15 && location.isGPS && (
          <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 animate-fadeIn">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                ตำแหน่งปัจจุบันของคุณอยู่ห่างจากบางแสนประมาณ <strong>{distanceFromBangsaenKm} กม.</strong>
              </span>
            </div>
            <button
              onClick={() => selectPreset('buu')}
              className="px-3 py-1 rounded-xl bg-amber-200 hover:bg-amber-300 font-bold text-amber-950 shrink-0 transition-colors"
            >
              สลับจุดอ้างอิงเป็น ม.บูรพา
            </button>
          </div>
        )}

        {/* Row 2: Real Radius Filter Selector */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-stone-700">รัศมีการค้นหาจริง:</span>
            <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-2xl">
              {[1, 2, 3, 5, 10].map((r) => (
                <button
                  key={r}
                  onClick={() => {
                    soundFX.playClick();
                    setRadiusKm(r);
                  }}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition-all ${
                    radiusKm === r
                      ? 'bg-brand-500 text-white shadow-sm'
                      : 'text-stone-600 hover:text-darkbrown'
                  }`}
                >
                  {r} กม.
                </button>
              ))}
            </div>
          </div>

          <div className="text-xs font-semibold text-brand-600">
            พบ {restaurants.length} ร้านในรัศมี {radiusKm} กม.
          </div>
        </div>

        {/* Row 3: Search input & Categories */}
        <div className="space-y-3 pt-1">
          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาชื่อร้าน, เมนู, ก๋วยเตี๋ยว, ชาบู, สดใส, หาดวอน..."
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-2xl focus:bg-white focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 outline-none transition-all"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            <button
              onClick={() => {
                soundFX.playClick();
                setSelectedCategory('all');
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0 transition-all ${
                selectedCategory === 'all'
                  ? 'bg-brand-500 text-white shadow-sm'
                  : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
              }`}
            >
              ทั้งหมด
            </button>
            {categories.map((c) => (
              <button
                key={c.category_id}
                onClick={() => {
                  soundFX.playClick();
                  setSelectedCategory(c.category_slug);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0 transition-all ${
                  selectedCategory === c.category_slug
                    ? 'bg-brand-500 text-white shadow-sm'
                    : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                }`}
              >
                {c.category_name.split('/')[0]}
              </button>
            ))}
          </div>
        </div>

      </div>

      {/* Content Area: Grid View vs Split Map+List */}
      {viewMode === 'grid' ? (
        loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-80 rounded-3xl bg-stone-100 animate-pulse" />
            ))}
          </div>
        ) : restaurants.length === 0 ? (
          <div className="bg-white rounded-3xl p-10 border border-stone-200 text-center space-y-3">
            <MapPin className="w-8 h-8 text-stone-400 mx-auto" />
            <p className="text-sm font-semibold text-darkbrown">ไม่พบร้านอาหารในรัศมี {radiusKm} กม.</p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                onClick={() => {
                  soundFX.playClick();
                  setRadiusKm(5);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs font-bold transition-colors cursor-pointer"
              >
                ขยายรัศมีเป็น 5 กม.
              </button>
              <button
                onClick={() => {
                  soundFX.playClick();
                  setSearchQuery('');
                  setSelectedCategory('all');
                }}
                className="px-3.5 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold transition-colors cursor-pointer"
              >
                ล้างคำค้นหา & หมวดหมู่
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {restaurants.map((restaurant) => (
              <RestaurantCard
                key={restaurant.restaurant_id}
                restaurant={restaurant}
                onViewDetails={onViewDetails}
              />
            ))}
          </div>
        )
      ) : (
        /* Main Map + List Split View */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Interactive Map with Real Radius Circle */}
        <div className={`h-[560px] sticky top-24 ${
          viewMode === 'map' ? 'lg:col-span-12' : 'lg:col-span-7'
        }`}>
          <BangsaenMap
            restaurants={restaurants}
            selectedRestaurant={selectedRestaurant}
            onSelectRestaurant={(r) => {
              setSelectedRestaurant(r);
              onViewDetails(r);
            }}
            userLocation={location}
            radiusKm={radiusKm}
            onRequestGPS={requestGPS}
            onUpdateLocation={setCustomLocation}
          />
        </div>

        {/* Restaurant List Cards */}
        {viewMode !== 'map' && (
          <div className="lg:col-span-5 space-y-4 max-h-[720px] overflow-y-auto pr-1">
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-36 rounded-3xl bg-stone-100 animate-pulse" />
              ))}
            </div>
          ) : restaurants.length === 0 ? (
            <div className="bg-white rounded-3xl p-8 border border-stone-200 text-center space-y-3">
              <MapPin className="w-8 h-8 text-stone-400 mx-auto" />
              <p className="text-sm font-semibold text-darkbrown">ไม่พบร้านอาหารในรัศมี {radiusKm} กม.</p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  onClick={() => {
                    soundFX.playClick();
                    setRadiusKm(5);
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs font-bold transition-colors"
                >
                  ขยายรัศมีเป็น 5 กม.
                </button>
                <button
                  onClick={() => {
                    soundFX.playClick();
                    setSearchQuery('');
                    setSelectedCategory('all');
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold transition-colors"
                >
                  ล้างคำค้นหา & หมวดหมู่
                </button>
              </div>
            </div>
          ) : (
            restaurants.map((r) => (
              <div
                key={r.restaurant_id}
                onClick={() => {
                  soundFX.playClick();
                  setSelectedRestaurant(r);
                }}
                className={`p-4 rounded-3xl bg-white border cursor-pointer transition-all duration-300 ${
                  selectedRestaurant?.restaurant_id === r.restaurant_id
                    ? 'border-brand-500 shadow-soft-lg ring-2 ring-brand-500/25 scale-101'
                    : 'border-orange-100/90 shadow-soft hover:shadow-soft-lg hover:border-brand-300 hover:-translate-y-0.5'
                }`}
              >
                <div className="flex gap-4">
                  <div className="relative w-24 h-24 rounded-2xl overflow-hidden bg-stone-100 shrink-0">
                    <img
                      src={r.photo_url || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&auto=format&fit=crop'}
                      alt={r.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                    {r.is_open_now !== false ? (
                      <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-full bg-emerald-950/80 backdrop-blur-md text-emerald-300 text-[9px] font-extrabold flex items-center gap-1 border border-emerald-500/30">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        <span>เปิด</span>
                      </span>
                    ) : (
                      <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-full bg-stone-900/80 backdrop-blur-md text-stone-300 text-[9px] font-medium">
                        ปิด
                      </span>
                    )}
                  </div>

                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-bold text-brand-600 text-[11px] bg-brand-50 px-2 py-0.5 rounded-md">
                          {r.category_name}
                        </span>
                        <div className="flex items-center gap-1 text-amber-500 font-extrabold text-xs">
                          <Star className="w-3 h-3 fill-current" />
                          <span>{r.rating.toFixed(1)}</span>
                        </div>
                      </div>

                      <h4 className="font-extrabold text-sm text-darkbrown font-thai leading-snug line-clamp-1 hover:text-brand-600 transition-colors">
                        {r.name}
                      </h4>

                      <div className="flex items-center gap-1.5 text-[11px] text-stone-500 mt-1">
                        <span className="font-bold text-darkbrown bg-cream px-2 py-0.5 rounded-md border border-amber-200/80">
                          ห่าง {formatDistance(r.distance_km)}
                        </span>
                        <span className="truncate">{r.address}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-stone-100 mt-2 text-xs">
                      <span className="font-extrabold text-brand-700 font-thai">
                        {r.verified_price_min !== null ? `${r.verified_price_min}-${r.verified_price_max} ฿` : '฿ ราคานิสิต'}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          soundFX.playClick();
                          onViewDetails(r);
                        }}
                        className="text-brand-600 hover:text-brand-700 font-bold text-xs flex items-center gap-1 cursor-pointer"
                      >
                        <span>ดูรายละเอียด</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      </div>
    )}

  </div>
);
};
