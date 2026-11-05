import React, { useEffect, useState } from 'react';
import {
  SlidersHorizontal,
  Sparkles,
  RotateCcw,
  CheckCircle2,
  MapPin,
  Coins,
  Star,
  Clock,
  Car,
  Flame,
  HelpCircle,
  Moon,
  LocateFixed,
  Footprints,
  Bike,
  Compass,
  Check,
} from 'lucide-react';
import { useFilter, VehicleType } from '../context/FilterContext';
import { useLocation, BANGSAEN_PRESETS } from '../context/LocationContext';
import { Category, Restaurant } from '../types';
import { api } from '../services/api';
import { soundFX } from '../services/sound';

interface FilterPageProps {
  setCurrentPage: (page: string) => void;
}

export const FilterPage: React.FC<FilterPageProps> = ({ setCurrentPage }) => {
  const { filters, updateFilter, setVehicle, setBudgetRange, resetFilters } = useFilter();
  const { location, selectPreset, requestGPS, gpsStatus } = useLocation();
  const [categories, setCategories] = useState<Category[]>([]);
  const [matchingCount, setMatchingCount] = useState<number>(0);
  const [loadingCount, setLoadingCount] = useState<boolean>(true);
  const [sliderMin, setSliderMin] = useState<number>(filters.minPrice ?? 40);
  const [sliderMax, setSliderMax] = useState<number>(filters.maxPrice ?? 150);
  const isCustomBudget = filters.budget === 'custom' || (filters.minPrice !== undefined && filters.maxPrice !== undefined);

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

  // Update matching restaurant count dynamically based on real coordinates
  useEffect(() => {
    let isCancelled = false;
    async function checkCount() {
      setLoadingCount(true);
      try {
        const res = await api.restaurants.getAll({
          category: filters.category,
          budget: filters.budget,
          minPrice: filters.minPrice,
          maxPrice: filters.maxPrice,
          distance: filters.distance,
          minRating: filters.minRating,
          openNow: filters.openNow,
          hasParking: filters.hasParking,
          popularOnly: filters.popularOnly,
          lateNight: filters.lateNight,
          lat: location.lat,
          lng: location.lng,
        });
        if (!isCancelled && res.success) {
          setMatchingCount(res.count);
        }
      } catch (err) {
        console.error('Failed to fetch count:', err);
      } finally {
        if (!isCancelled) setLoadingCount(false);
      }
    }
    checkCount();

    return () => {
      isCancelled = true;
    };
  }, [filters, location.lat, location.lng]);

  const handleStartRandom = () => {
    soundFX.playClick();
    setCurrentPage('random');
  };

  const budgetOptions = [
    { id: 'under_50', label: 'ต่ำกว่า 50 ฿', desc: 'งบนิสิตประหยัด ข้าวจานเดียว' },
    { id: 'under_100', label: 'ต่ำกว่า 100 ฿', desc: 'อิ่มอร่อยสบายกระเป๋า ก๋วยเตี๋ยว' },
    { id: 'under_200', label: 'ต่ำกว่า 200 ฿', desc: 'อาหารตามสั่งพิเศษ / ของหวาน' },
    { id: 'under_300', label: 'ต่ำกว่า 300 ฿', desc: 'บุฟเฟต์ปิ้งย่าง / ชาบู / ซีฟู้ด' },
    { id: 'no_limit', label: 'ไม่จำกัดงบ', desc: 'จัดเต็มทุกระดับราคา' },
  ];

  const distanceOptions = [
    { value: 0.5, label: '500 ม.', desc: 'เดินใกล้ๆ 5 นาที' },
    { value: 1, label: '1 กม.', desc: 'เดินไปได้ / รอบ ม.บูรพา' },
    { value: 2, label: '2 กม.', desc: 'ขี่มอเตอร์ไซค์ 3 นาที' },
    { value: 3, label: '3 กม.', desc: '5 นาทีทั่วหาดบางแสน' },
    { value: 5, label: '5 กม.', desc: 'ครอบคลุมหาดวอนนภา' },
    { value: 10, label: '10 กม.', desc: 'รวมเขาสามมุข & อ่างศิลา' },
  ];

  const ratingOptions = [
    { value: 0, label: 'ทุกคะแนน' },
    { value: 3.5, label: '3.5 ดาว ขึ้นไป' },
    { value: 4.0, label: '4.0 ดาว ขึ้นไป' },
    { value: 4.5, label: '4.5 ดาว ขึ้นไป' },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 pb-20">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-orange-100">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2.5 h-2.5 rounded-full bg-brand-500 animate-ping" />
            <span className="text-xs font-bold text-brand-600 uppercase tracking-wider">
              Randomization Preferences
            </span>
          </div>
          <h1 className="text-3xl font-extrabold text-darkbrown font-thai">
            ตั้งค่าเงื่อนไขการสุ่ม
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">
            ปรับแต่งความต้องการให้ตรงใจคุณ แล้วระบบจะสุ่มร้านที่เข้าข่ายให้ทันที
          </p>
        </div>

        <button
          onClick={() => {
            soundFX.playClick();
            resetFilters();
          }}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-stone-200 hover:bg-stone-50 text-stone-600 text-xs font-semibold transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>รีเซ็ตตัวกรอง</span>
        </button>
      </div>

      {/* Floating Counter & Start Button Pill Bar (Sticky Bottom on mobile) */}
      <div className="sticky top-20 z-30 bg-white/95 backdrop-blur-md p-4 rounded-3xl border border-brand-200/80 shadow-soft flex items-center justify-between gap-4">
        <div>
          <p className="text-xs text-stone-500 font-medium">ร้านที่ตรงตามเงื่อนไขของคุณ:</p>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-extrabold text-brand-600 font-thai">
              {loadingCount ? '...' : matchingCount}
            </span>
            <span className="text-xs font-semibold text-darkbrown">ร้านในบางแสน</span>
          </div>
        </div>

        <button
          onClick={handleStartRandom}
          disabled={matchingCount === 0}
          className="px-6 py-3 rounded-2xl bg-gradient-to-r from-brand-600 via-amber-600 to-brand-700 hover:from-brand-700 hover:to-amber-700 text-white font-extrabold text-sm shadow-md shadow-brand-500/25 active:scale-95 transition-all disabled:opacity-50 flex items-center gap-2"
        >
          <Sparkles className="w-4 h-4 text-white" />
          <span>เริ่มสุ่มร้านเลย!</span>
        </button>
      </div>

      {/* Filter Section 1: Food Category */}
      <section className="bg-white p-6 sm:p-8 rounded-3xl border border-orange-100 shadow-soft space-y-4">
        <h3 className="font-bold text-lg text-darkbrown font-thai flex items-center gap-2">
          <span>1. หมวดหมู่อาหาร (Category)</span>
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
          {/* Option: All */}
          <button
            type="button"
            onClick={() => {
              soundFX.playClick();
              updateFilter('category', 'all');
            }}
            className={`p-3 rounded-2xl text-xs font-semibold border text-center transition-all ${
              filters.category === 'all'
                ? 'border-brand-500 bg-brand-50 text-brand-600 shadow-sm'
                : 'border-stone-200 bg-stone-50/50 hover:bg-stone-100 text-stone-700'
            }`}
          >
            ทุกหมวดหมู่ (All)
          </button>

          {categories.map((cat) => (
            <button
              key={cat.category_id}
              type="button"
              onClick={() => {
                soundFX.playClick();
                updateFilter('category', cat.category_slug);
              }}
              className={`p-3 rounded-2xl text-xs font-semibold border text-center transition-all truncate ${
                filters.category === cat.category_slug
                  ? 'border-brand-500 bg-brand-50 text-brand-600 shadow-sm'
                  : 'border-stone-200 bg-stone-50/50 hover:bg-stone-100 text-stone-700'
              }`}
              title={cat.category_name}
            >
              {cat.category_name.split('/')[0]}
            </button>
          ))}
        </div>
      </section>

      {/* Filter Section 2: Budget Per Person */}
      <section className="bg-white p-6 sm:p-8 rounded-3xl border border-orange-100 shadow-soft space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="font-bold text-lg text-darkbrown font-thai flex items-center gap-2">
            <Coins className="w-5 h-5 text-brand-500" />
            <span>2. งบประมาณต่อท่าน (Student Budget Mode)</span>
          </h3>
          <div className="flex items-center gap-2">
            {isCustomBudget && (
              <span className="text-[11px] text-brand-700 bg-brand-50 px-2.5 py-1 rounded-full border border-brand-200 font-extrabold animate-pulse">
                โหมดกำหนดช่วงงบเอง ({sliderMin} - {sliderMax} ฿)
              </span>
            )}
            <span className="text-[11px] text-brand-700 bg-cream px-2.5 py-1 rounded-full border border-orange-200 font-semibold">
              อิงราคาตรวจสอบแล้ว
            </span>
          </div>
        </div>

        <p className="text-xs text-stone-500">
          *เลือกจากตัวเลือกระดับงบด่วน หรือเลื่อนแถบ Slider ด้านล่างเพื่อกำหนดช่วงราคาต่ำสุด-สูงสุดตามที่ต้องการ
        </p>

        {/* Quick Budget Tiers */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {budgetOptions.map((opt) => (
            <div
              key={opt.id}
              onClick={() => {
                soundFX.playClick();
                updateFilter('budget', opt.id);
              }}
              className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                filters.budget === opt.id && !isCustomBudget
                  ? 'border-brand-500 bg-brand-50/70 text-brand-700 ring-2 ring-brand-500/20'
                  : 'border-stone-200 hover:border-stone-300 bg-white text-stone-700'
              }`}
            >
              <div className="font-bold text-sm mb-1">{opt.label}</div>
              <p className="text-[11px] text-stone-400 line-clamp-1">{opt.desc}</p>
            </div>
          ))}
        </div>

        {/* Feature 8: Interactive Custom Budget Range Slider */}
        <div className="pt-4 mt-2 border-t border-stone-100 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-brand-500" />
              <span className="font-bold text-sm text-darkbrown font-thai">
                แถบสไลเดอร์กำหนดช่วงงบประมาณเอง (Custom Budget Slider):
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-darkbrown bg-amber-50 border border-amber-200 px-3 py-1 rounded-xl">
                {sliderMin} ฿ - {sliderMax} ฿ ต่อท่าน
              </span>
              {isCustomBudget && (
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playClick();
                    updateFilter('budget', 'no_limit');
                  }}
                  className="text-xs text-stone-400 hover:text-stone-600 underline font-medium"
                >
                  ล้างช่วงราคา
                </button>
              )}
            </div>
          </div>

          {/* Quick Range Chips */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-stone-500 font-medium">ช่วงราคายอดนิยม:</span>
            {[
              { min: 30, max: 70, label: '30 - 70 ฿ (งบนิสิตประหยัด)' },
              { min: 50, max: 120, label: '50 - 120 ฿ (ตามสั่งทั่วไป)' },
              { min: 100, max: 250, label: '100 - 250 ฿ (ซีฟู้ด/คาเฟ่)' },
              { min: 200, max: 450, label: '200 - 450 ฿ (บุฟเฟต์/จัดเต็ม)' },
            ].map((preset, idx) => {
              const isActive = isCustomBudget && sliderMin === preset.min && sliderMax === preset.max;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    soundFX.playClick();
                    setSliderMin(preset.min);
                    setSliderMax(preset.max);
                    setBudgetRange(preset.min, preset.max);
                  }}
                  className={`px-3 py-1.5 rounded-xl font-bold transition-all text-xs flex items-center gap-1 cursor-pointer ${
                    isActive
                      ? 'bg-brand-600 text-white shadow-xs ring-2 ring-brand-500/20'
                      : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                  }`}
                >
                  {isActive && <Check className="w-3.5 h-3.5 text-white" />}
                  <span>{preset.label}</span>
                </button>
              );
            })}
          </div>

          {/* Dual Sliders Container */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 bg-stone-50/70 p-4 rounded-2xl border border-stone-200/80">
            {/* Min Price Slider */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-stone-600">งบเริ่มต้น (ต่ำสุด):</span>
                <span className="font-extrabold text-brand-600 font-thai text-sm">{sliderMin} ฿</span>
              </div>
              <input
                type="range"
                min="30"
                max="250"
                step="5"
                value={sliderMin}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  const newMin = Math.min(val, sliderMax - 10);
                  setSliderMin(newMin);
                  setBudgetRange(newMin, sliderMax);
                }}
                className="w-full accent-brand-500 cursor-pointer h-2 bg-stone-200 rounded-lg appearance-none"
              />
              <div className="flex justify-between text-[10px] text-stone-400">
                <span>30 ฿</span>
                <span>100 ฿</span>
                <span>250 ฿</span>
              </div>
            </div>

            {/* Max Price Slider */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-stone-600">งบเพดาน (สูงสุด):</span>
                <span className="font-extrabold text-brand-600 font-thai text-sm">{sliderMax} ฿</span>
              </div>
              <input
                type="range"
                min="60"
                max="500"
                step="10"
                value={sliderMax}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  const newMax = Math.max(val, sliderMin + 10);
                  setSliderMax(newMax);
                  setBudgetRange(sliderMin, newMax);
                }}
                className="w-full accent-brand-500 cursor-pointer h-2 bg-stone-200 rounded-lg appearance-none"
              />
              <div className="flex justify-between text-[10px] text-stone-400">
                <span>60 ฿</span>
                <span>250 ฿</span>
                <span>500+ ฿</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Filter Section 3: Distance from Bangsaen Center / BUU */}
      <section className="bg-white p-6 sm:p-8 rounded-3xl border border-orange-100 shadow-soft space-y-4">
        <h3 className="font-bold text-lg text-darkbrown font-thai flex items-center gap-2">
          <MapPin className="w-5 h-5 text-brand-500" />
          <span>3. จุดพิกัดอ้างอิงและรัศมีระยะทาง (Location & Distance)</span>
        </h3>

        {/* Anchor point selector */}
        <div className="pb-3 border-b border-stone-100 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-stone-700">จุดศูนย์กลาง:</span>
          <div className="flex flex-wrap gap-1.5 items-center">
            <button
              type="button"
              onClick={() => {
                soundFX.playClick();
                requestGPS();
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                location.isGPS
                  ? 'bg-emerald-600 text-white shadow-sm ring-2 ring-emerald-500/20'
                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200'
              }`}
            >
              <LocateFixed className="w-3.5 h-3.5" />
              <span>ตำแหน่งปัจจุบัน (GPS)</span>
            </button>
            {BANGSAEN_PRESETS.slice(0, 5).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  soundFX.playClick();
                  selectPreset(p.id);
                }}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  !location.isGPS && location.name === p.name
                    ? 'bg-darkbrown text-white shadow-sm'
                    : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                }`}
              >
                {p.name.split('(')[0]}
              </button>
            ))}
          </div>
        </div>

        {/* Vehicle Selection for Bangsaen */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-stone-600 font-thai">
            โหมดยานพาหนะ (คำนวณตามการเดินทางจริงในบางแสน):
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <button
              type="button"
              onClick={() => {
                soundFX.playClick();
                setVehicle('walk');
              }}
              className={`p-3 rounded-2xl border text-left transition-all flex items-center gap-2.5 ${
                filters.vehicle === 'walk'
                  ? 'border-emerald-500 bg-emerald-50/70 text-emerald-900 ring-2 ring-emerald-500/20'
                  : 'border-stone-200 bg-white hover:bg-stone-50 text-stone-700'
              }`}
            >
              <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <Footprints className="w-4 h-4" />
              </div>
              <div>
                <div className="font-bold text-xs">เดินเท้า</div>
                <div className="text-[10px] text-stone-500">ไม่เกิน 800 ม.</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                soundFX.playClick();
                setVehicle('bike');
              }}
              className={`p-3 rounded-2xl border text-left transition-all flex items-center gap-2.5 ${
                filters.vehicle === 'bike'
                  ? 'border-brand-500 bg-brand-50/70 text-brand-900 ring-2 ring-brand-500/20'
                  : 'border-stone-200 bg-white hover:bg-stone-50 text-stone-700'
              }`}
            >
              <div className="w-8 h-8 rounded-xl bg-orange-100 text-brand-700 flex items-center justify-center shrink-0">
                <Bike className="w-4 h-4" />
              </div>
              <div>
                <div className="font-bold text-xs">มอเตอร์ไซค์</div>
                <div className="text-[10px] text-stone-500">ไม่เกิน 3 กม.</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                soundFX.playClick();
                setVehicle('car');
              }}
              className={`p-3 rounded-2xl border text-left transition-all flex items-center gap-2.5 ${
                filters.vehicle === 'car'
                  ? 'border-blue-500 bg-blue-50/70 text-blue-900 ring-2 ring-blue-500/20'
                  : 'border-stone-200 bg-white hover:bg-stone-50 text-stone-700'
              }`}
            >
              <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                <Car className="w-4 h-4" />
              </div>
              <div>
                <div className="font-bold text-xs">รถยนต์</div>
                <div className="text-[10px] text-stone-500">มีที่จอดรถ</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                soundFX.playClick();
                setVehicle('all');
              }}
              className={`p-3 rounded-2xl border text-left transition-all flex items-center gap-2.5 ${
                filters.vehicle === 'all' || !filters.vehicle
                  ? 'border-stone-800 bg-stone-100 text-darkbrown ring-2 ring-stone-800/10'
                  : 'border-stone-200 bg-white hover:bg-stone-50 text-stone-700'
              }`}
            >
              <div className="w-8 h-8 rounded-xl bg-stone-200 text-stone-700 flex items-center justify-center shrink-0">
                <Compass className="w-4 h-4" />
              </div>
              <div>
                <div className="font-bold text-xs">ทั้งหมด</div>
                <div className="text-[10px] text-stone-500">ปรับระยะเอง</div>
              </div>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {distanceOptions.map((opt) => (
            <div
              key={opt.value}
              onClick={() => {
                soundFX.playClick();
                updateFilter('distance', opt.value);
              }}
              className={`p-4 rounded-2xl border cursor-pointer text-center transition-all ${
                filters.distance === opt.value
                  ? 'border-brand-500 bg-brand-50/70 text-brand-700 ring-2 ring-brand-500/20'
                  : 'border-stone-200 hover:border-stone-300 bg-white text-stone-700'
              }`}
            >
              <div className="font-extrabold text-base mb-1">{opt.label}</div>
              <p className="text-[11px] text-stone-400">{opt.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Filter Section 4: Rating & Special Features */}
      <section className="bg-white p-6 sm:p-8 rounded-3xl border border-orange-100 shadow-soft space-y-6">
        
        {/* Rating */}
        <div className="space-y-3">
          <h3 className="font-bold text-lg text-darkbrown font-thai flex items-center gap-2">
            <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
            <span>4. คะแนนรีวิว Google ขั้นต่ำ (Rating)</span>
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {ratingOptions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  soundFX.playClick();
                  updateFilter('minRating', opt.value);
                }}
                className={`py-3 px-4 rounded-2xl border text-xs font-semibold transition-all ${
                  filters.minRating === opt.value
                    ? 'border-amber-400 bg-amber-50 text-amber-800 ring-2 ring-amber-400/20'
                    : 'border-stone-200 hover:bg-stone-50 text-stone-700'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Extra Toggles */}
        <div className="pt-4 border-t border-stone-100 space-y-3">
          <h4 className="font-bold text-sm text-darkbrown font-thai">คุณสมบัติเพิ่มเติม:</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            
            {/* Open now */}
            <label className="flex items-center gap-3 p-3.5 rounded-2xl border border-stone-200 bg-stone-50/50 hover:bg-stone-50 cursor-pointer transition-colors">
              <input
                type="checkbox"
                checked={filters.openNow}
                onChange={(e) => {
                  soundFX.playClick();
                  updateFilter('openNow', e.target.checked);
                }}
                className="w-4 h-4 rounded text-brand-500 focus:ring-brand-500"
              />
              <Clock className="w-4 h-4 text-emerald-600" />
              <span className="text-xs font-semibold text-stone-700">เปิดอยู่ตอนนี้</span>
            </label>

            {/* Late Night */}
            <label className="flex items-center gap-3 p-3.5 rounded-2xl border border-stone-200 bg-stone-50/50 hover:bg-stone-50 cursor-pointer transition-colors">
              <input
                type="checkbox"
                checked={filters.lateNight}
                onChange={(e) => {
                  soundFX.playClick();
                  updateFilter('lateNight', e.target.checked);
                }}
                className="w-4 h-4 rounded text-brand-500 focus:ring-brand-500"
              />
              <Moon className="w-4 h-4 text-indigo-600" />
              <span className="text-xs font-semibold text-stone-700">ปิดดึก / โต้รุ่ง</span>
            </label>

            {/* Parking */}
            <label className="flex items-center gap-3 p-3.5 rounded-2xl border border-stone-200 bg-stone-50/50 hover:bg-stone-50 cursor-pointer transition-colors">
              <input
                type="checkbox"
                checked={filters.hasParking}
                onChange={(e) => {
                  soundFX.playClick();
                  updateFilter('hasParking', e.target.checked);
                }}
                className="w-4 h-4 rounded text-brand-500 focus:ring-brand-500"
              />
              <Car className="w-4 h-4 text-blue-600" />
              <span className="text-xs font-semibold text-stone-700">มีที่จอดรถ</span>
            </label>

            {/* Popular only */}
            <label className="flex items-center gap-3 p-3.5 rounded-2xl border border-stone-200 bg-stone-50/50 hover:bg-stone-50 cursor-pointer transition-colors">
              <input
                type="checkbox"
                checked={filters.popularOnly}
                onChange={(e) => {
                  soundFX.playClick();
                  updateFilter('popularOnly', e.target.checked);
                }}
                className="w-4 h-4 rounded text-brand-500 focus:ring-brand-500"
              />
              <Flame className="w-4 h-4 text-rose-500" />
              <span className="text-xs font-semibold text-stone-700">เฉพาะร้านยอดนิยม</span>
            </label>

          </div>
        </div>

      </section>

      {/* Filter Section 5: Randomization Algorithm Mode */}
      <section className="bg-white p-6 sm:p-8 rounded-3xl border border-orange-100 shadow-soft space-y-4">
        <h3 className="font-bold text-lg text-darkbrown font-thai flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-brand-500" />
          <span>5. โหมดอัลกอริทึมการสุ่ม (Random Algorithm)</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div
            onClick={() => {
              soundFX.playClick();
              updateFilter('mode', 'fair');
            }}
            className={`p-5 rounded-3xl border cursor-pointer transition-all ${
              filters.mode === 'fair'
                ? 'border-brand-500 bg-brand-50/70 ring-2 ring-brand-500/20'
                : 'border-stone-200 hover:border-stone-300'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-sm text-darkbrown">Mode A: Fair Random (สุ่มเท่าเทียม)</span>
              {filters.mode === 'fair' && <CheckCircle2 className="w-4 h-4 text-brand-600" />}
            </div>
            <p className="text-xs text-stone-500 leading-relaxed">
              ร้านอาหารทุกร้านที่ผ่านเงื่อนไขจะมีโอกาสถูกสุ่มติดเท่ากัน 100% เหมาะสำหรับการตัดสินใจแบบยุติธรรมกับกลุ่มเพื่อน
            </p>
          </div>

          <div
            onClick={() => {
              soundFX.playClick();
              updateFilter('mode', 'smart');
            }}
            className={`p-5 rounded-3xl border cursor-pointer transition-all ${
              filters.mode === 'smart'
                ? 'border-brand-500 bg-brand-50/70 ring-2 ring-brand-500/20'
                : 'border-stone-200 hover:border-stone-300'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-sm text-darkbrown">Mode B: Smart Weighted (สุ่มชาญฉลาด)</span>
              {filters.mode === 'smart' && <CheckCircle2 className="w-4 h-4 text-brand-600" />}
            </div>
            <p className="text-xs text-stone-500 leading-relaxed">
              คำนวณน้ำหนักโอกาสตามเรตติ้ง ยิ่งร้านใกล้และรีวิวสูงยิ่งมีโอกาสถูกสุ่มติดมากกว่า แต่ยังคงความตื่นเต้นของการสุ่ม
            </p>
          </div>
        </div>
      </section>

      {/* Final Action Button */}
      <div className="text-center pt-4">
        <button
          onClick={handleStartRandom}
          disabled={matchingCount === 0}
          className="w-full sm:w-auto px-10 py-4 rounded-2xl bg-gradient-to-r from-brand-600 via-amber-600 to-brand-700 hover:from-brand-700 hover:to-amber-700 text-white font-extrabold text-base shadow-xl shadow-brand-500/30 hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
        >
          {matchingCount === 0
            ? 'ไม่พบร้านที่ตรงกับเงื่อนไข (กรุณาปรับลดตัวกรอง)'
            : `ไปหมุนวงล้อสุ่มเลยทันที! (${matchingCount} ร้านพร้อมสุ่ม)`}
        </button>
      </div>

    </div>
  );
};

