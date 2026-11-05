import React, { useState, useEffect, useMemo, useRef } from 'react';
import confetti from 'canvas-confetti';
import {
  Sparkles,
  RotateCw,
  Navigation,
  SlidersHorizontal,
  Heart,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  MapPin,
  Star,
  Clock,
  Car,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Coins,
  LocateFixed,
  Moon,
  Share2,
  X,
  Flame,
  Copy,
  Check,
  ListFilter,
  Zap,
  Image,
  UtensilsCrossed,
  Footprints,
  Bike,
  Compass,
  Swords,
  Edit2,
} from 'lucide-react';
import { Restaurant, Category } from '../types';
import { useFilter } from '../context/FilterContext';
import { useFavorites } from '../context/FavoritesContext';
import { useHistory } from '../context/HistoryContext';
import { useLocation, BANGSAEN_PRESETS } from '../context/LocationContext';
import { api } from '../services/api';
import { soundFX } from '../services/sound';
import { SpinningWheel } from '../components/random/SpinningWheel';
import { getSignatureDishes, getRandomDish } from '../services/dishService';
import { ShareCardModal } from '../components/restaurant/ShareCardModal';

interface RandomPageProps {
  setCurrentPage: (page: string) => void;
  onViewDetails: (restaurant: Restaurant) => void;
}

export const RandomPage: React.FC<RandomPageProps> = ({ setCurrentPage, onViewDetails }) => {
  const { filters, updateFilter, setVehicle, resetFilters } = useFilter();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { addHistory } = useHistory();
  const { location, selectPreset, requestGPS, gpsStatus, formatDistance, distanceFromBangsaenKm } = useLocation();

  const winnerCardRef = useRef<HTMLDivElement | null>(null);
  const [candidates, setCandidates] = useState<Restaurant[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedWinner, setSelectedWinner] = useState<Restaurant | null>(null);
  const [selectedDish, setSelectedDish] = useState<string | null>(null);
  const [isEditingCustomDish, setIsEditingCustomDish] = useState(false);
  const [customDishDraft, setCustomDishDraft] = useState('');
  const [isDishRolling, setIsDishRolling] = useState(false);
  const [showStoryModal, setShowStoryModal] = useState(false);
  const [showBattleModal, setShowBattleModal] = useState(false);
  const [battlePair, setBattlePair] = useState<[Restaurant, Restaurant] | null>(null);
  const [isSpinning, setIsSpinning] = useState(false);
  const [recentPlaceIds, setRecentPlaceIds] = useState<string[]>([]);
  const [hasRevealed, setHasRevealed] = useState(false);
  const [matchCount, setMatchCount] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [showFilterPanel, setShowFilterPanel] = useState(true);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showAllCandidatesModal, setShowAllCandidatesModal] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [copiedAddressWinner, setCopiedAddressWinner] = useState(false);

  // Reset selected dish whenever winner changes
  useEffect(() => {
    setSelectedDish(null);
  }, [selectedWinner?.place_id]);

  const handleRollDish = () => {
    if (!selectedWinner) return;
    const dishes = getSignatureDishes(selectedWinner);
    if (!dishes || dishes.length === 0) return;
    setIsDishRolling(true);
    soundFX.playDice();

    let counter = 0;
    const interval = setInterval(() => {
      setSelectedDish(dishes[Math.floor(Math.random() * dishes.length)]);
      counter++;
      if (counter > 8) {
        clearInterval(interval);
        const finalDish = getRandomDish(selectedWinner);
        setSelectedDish(finalDish);
        setIsDishRolling(false);
        soundFX.playWin();
      }
    }, 90);
  };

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

  // Load candidate pool based on real location, radius, and filters
  useEffect(() => {
    let isCancelled = false;
    async function loadCandidates() {
      setLoadingInitial(true);
      setErrorMessage(null);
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
          setCandidates(res.restaurants);
          setMatchCount(res.count);
          if (res.restaurants.length === 0) {
            setErrorMessage(`ไม่พบร้านในรัศมี ${filters.distance} กม. จาก ${location.name} ลองขยายรัศมีหรือปรับลดตัวกรอง`);
          }
        }
      } catch (err: any) {
        if (!isCancelled) setErrorMessage('เกิดข้อผิดพลาดในการโหลดข้อมูลร้านอาหาร');
      } finally {
        if (!isCancelled) setLoadingInitial(false);
      }
    }

    loadCandidates();
    return () => {
      isCancelled = true;
    };
  }, [filters, location.lat, location.lng]);

  // Ensure selectedWinner is always within the wheel's candidate slice
  const wheelCandidates = useMemo(() => {
    if (candidates.length === 0) return [];
    if (!selectedWinner) return candidates.slice(0, 8);
    const inFirst8 = candidates.slice(0, 8).some((c) => c.place_id === selectedWinner.place_id);
    if (inFirst8) return candidates.slice(0, 8);
    return [selectedWinner, ...candidates.filter((c) => c.place_id !== selectedWinner.place_id).slice(0, 7)];
  }, [candidates, selectedWinner]);

  // Execute randomization spin with real GPS coordinates
  const handleSpin = async () => {
    if (isSpinning || matchCount === 0) return;

    soundFX.playClick();
    setHasRevealed(false);
    setErrorMessage(null);
    setShowConfirmModal(false);

    // If exactly 1 matching candidate, reveal directly without spinning
    if (candidates.length === 1) {
      const soleWinner = candidates[0];
      setSelectedWinner(soleWinner);
      setHasRevealed(true);
      soundFX.playWin();
      try {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
        });
      } catch {}
      addHistory(soleWinner, filters.mode, {
        category: filters.category,
        distance: filters.distance,
        budget: filters.budget,
      });
      setTimeout(() => {
        winnerCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
      return;
    }

    try {
      const res = await api.random.execute({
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
        mode: filters.mode,
        excludePlaceIds: recentPlaceIds,
        userLat: location.lat,
        userLng: location.lng,
      });

      if (res.success && res.selected) {
        setSelectedWinner(res.selected);
        setIsSpinning(true);
        setRecentPlaceIds((prev) => [res.selected!.place_id, ...prev.slice(0, 5)]);
      } else {
        setErrorMessage(res.message || 'ไม่พบร้านอาหารที่ตรงตามเงื่อนไข');
      }
    } catch (err: any) {
      setErrorMessage('เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์');
    }
  };

  const handleSpinEnd = () => {
    setIsSpinning(false);
    setHasRevealed(true);
    if (selectedWinner) {
      addHistory(selectedWinner, filters.mode, {
        category: filters.category,
        distance: filters.distance,
        budget: filters.budget,
      });
      // Auto-scroll to winner card on mobile to prevent below-the-fold confusion
      setTimeout(() => {
        winnerCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    }
  };

  const handleStartBattle = () => {
    if (candidates.length < 2) return;
    soundFX.playDice();
    const shuffled = [...candidates].sort(() => 0.5 - Math.random());
    setBattlePair([shuffled[0], shuffled[1]]);
    setShowBattleModal(true);
  };

  const handleSelectBattleWinner = (winner: Restaurant) => {
    soundFX.playWin();
    try {
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.5 },
      });
    } catch {}
    setSelectedWinner(winner);
    setHasRevealed(true);
    setShowBattleModal(false);
    setTimeout(() => {
      winnerCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 150);
  };

  const openGoogleMaps = (restaurant: Restaurant) => {
    soundFX.playClick();
    const url = `https://www.google.com/maps/dir/?api=1&destination=${restaurant.latitude},${restaurant.longitude}&destination_place_id=${restaurant.place_id}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const shareToLine = async (restaurant: Restaurant) => {
    soundFX.playClick();
    const distText = restaurant.distance_km !== undefined ? formatDistance(restaurant.distance_km) : 'บางแสน';
    const priceText = restaurant.verified_price_min
      ? `${restaurant.verified_price_min} - ${restaurant.verified_price_max} บ.`
      : 'งบสบายกระเป๋า';
    const mapUrl = `https://www.google.com/maps/dir/?api=1&destination=${restaurant.latitude},${restaurant.longitude}`;
    const dishPart = selectedDish ? `\nเมนูเด็ดที่สุ่มได้: ${selectedDish}` : '';
    const text = `วันนี้วงล้อฟันธงแล้ว!\nมื้อนี้ไปกินที่: ${restaurant.name} (${restaurant.category_name || 'อาหาร'})${dishPart}\nรีวิว ${restaurant.rating} ดาว\nห่างจาก ${location.name}: ${distText}\nงบประมาณ: ~${priceText}\nนำทาง Google Maps: ${mapUrl}\n\nสุ่มร้านเด็ดบางแสนได้ที่ Kin Rai Dee Bangsaen!`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: `กินไรดี บางแสน: ${restaurant.name}`,
          text: text,
          url: mapUrl,
        });
        return;
      } catch {
        // Fallback to LINE
      }
    }
    window.open(`https://line.me/R/msg/text/?${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const handleCopyAddressWinner = (restaurant: Restaurant) => {
    soundFX.playClick();
    const addressToCopy = `${restaurant.name} ${restaurant.address}`;
    navigator.clipboard.writeText(addressToCopy);
    setCopiedAddressWinner(true);
    setTimeout(() => setCopiedAddressWinner(false), 2500);
  };

  const copySummary = (restaurant: Restaurant) => {
    soundFX.playClick();
    const distText = restaurant.distance_km !== undefined ? formatDistance(restaurant.distance_km) : 'บางแสน';
    const priceText = restaurant.verified_price_min
      ? `${restaurant.verified_price_min} - ${restaurant.verified_price_max} บ.`
      : 'งบสบายกระเป๋า';
    const mapUrl = `https://www.google.com/maps/dir/?api=1&destination=${restaurant.latitude},${restaurant.longitude}`;
    const dishPart = selectedDish ? `\nเมนูเด็ดที่สุ่มได้: ${selectedDish}` : '';
    const text = `วงล้อ Kin Rai Dee บางแสน เลือกแล้ว!\nร้าน: ${restaurant.name} (${restaurant.category_name || 'อาหาร'})${dishPart}\nเรตติ้ง: ${restaurant.rating} ดาว\nระยะทาง: ${distText} จาก ${location.name}\nงบประมาณ: ~${priceText}\nนำทาง Google Maps: ${mapUrl}`;
    navigator.clipboard.writeText(text);
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2500);
  };

  const handleConfirmChoice = () => {
    soundFX.playWin();
    try {
      confetti({
        particleCount: 150,
        spread: 100,
        origin: { y: 0.5 },
      });
    } catch {}
    setShowConfirmModal(true);
  };

  const favorite = selectedWinner ? isFavorite(selectedWinner.place_id) : false;

  const budgetOptions = [
    { id: 'under_50', label: '< 50 ฿' },
    { id: 'under_100', label: '< 100 ฿' },
    { id: 'under_200', label: '< 200 ฿' },
    { id: 'under_300', label: '< 300 ฿' },
    { id: 'no_limit', label: 'ไม่จำกัดงบ' },
  ];

  const distanceOptions = [
    { value: 0.5, label: '500 ม. (เดิน 5 นาที)' },
    { value: 1, label: '1 กม. (รอบ ม.)' },
    { value: 2, label: '2 กม. (ขี่มอไซค์)' },
    { value: 3, label: '3 กม.' },
    { value: 5, label: '5 กม. (ทั่วบางแสน)' },
    { value: 10, label: '10 กม. (รวมเขาสามมุข)' },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 pb-24">
      
      {/* Top Real Radius & Location Status Banner */}
      <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-brand-600 text-white px-5 py-3 rounded-3xl shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-fadeIn">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center shrink-0">
            <MapPin className="w-4 h-4 text-white" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-extrabold text-sm font-thai leading-tight">
                พิกัดจริง: {location.name}
              </h4>
              {location.isGPS && (
                <span className="px-2 py-0.2 rounded-full bg-emerald-400 text-emerald-950 text-[10px] font-extrabold">
                  GPS LIVE
                </span>
              )}
            </div>
            <p className="text-xs text-white/90">
              คำนวณและกรองตามรัศมีจริงรอบบางแสนและ ม.บูรพา
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => requestGPS()}
            disabled={gpsStatus === 'loading'}
            className="px-3 py-1 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-bold transition-all flex items-center gap-1 border border-white/30"
          >
            <LocateFixed className="w-3.5 h-3.5" />
            <span>{gpsStatus === 'loading' ? 'กำลังดึง...' : 'ดึง GPS ปัจจุบัน'}</span>
          </button>
          <span className="px-3 py-1 rounded-full bg-white text-emerald-800 text-xs font-bold">
            พบ {matchCount} ร้าน
          </span>
        </div>
      </div>

      {/* Quick Situation Preset Chips (Usability & Delight Enhancement) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <span className="text-xs font-bold text-stone-600 shrink-0 flex items-center gap-1">
          <Zap className="w-3.5 h-3.5 text-brand-500" />
          <span>ทางลัดยอดฮิต:</span>
        </span>
        <button
          onClick={() => {
            soundFX.playClick();
            updateFilter('budget', 'under_100');
            updateFilter('distance', 1);
            updateFilter('category', 'all');
          }}
          className="px-3 py-1.5 rounded-full text-xs font-semibold bg-white border border-orange-200 hover:border-brand-400 hover:bg-brand-50 text-stone-700 shrink-0 transition-all shadow-sm"
        >
          พักเที่ยงรีบกิน (ไม่เกิน 100 ฿, ใกล้ ม.)
        </button>
        <button
          onClick={() => {
            soundFX.playClick();
            updateFilter('lateNight', true);
            updateFilter('budget', 'no_limit');
          }}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold border shrink-0 transition-all shadow-sm ${
            filters.lateNight
              ? 'bg-indigo-600 text-white border-indigo-600'
              : 'bg-white border-indigo-200 hover:bg-indigo-50 text-indigo-900'
          }`}
        >
          รอบดึกโต้รุ่ง (ปิดดึก)
        </button>
        <button
          onClick={() => {
            soundFX.playClick();
            updateFilter('category', 'shabu-bbq');
            updateFilter('budget', 'no_limit');
          }}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold border shrink-0 transition-all shadow-sm ${
            filters.category === 'shabu-bbq'
              ? 'bg-brand-500 text-white border-brand-500'
              : 'bg-white border-orange-200 hover:bg-orange-50 text-stone-700'
          }`}
        >
          ก๊วนชาบู / หมูกระทะ
        </button>
        <button
          onClick={() => {
            soundFX.playClick();
            updateFilter('category', 'cafe');
            updateFilter('distance', 3);
          }}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold border shrink-0 transition-all shadow-sm ${
            filters.category === 'cafe'
              ? 'bg-brand-500 text-white border-brand-500'
              : 'bg-white border-orange-200 hover:bg-orange-50 text-stone-700'
          }`}
        >
          คาเฟ่ริมหาดวอน
        </button>
      </div>

      {/* Quick Filter Control Box */}
      <div className="bg-white rounded-3xl border border-orange-100 shadow-soft overflow-hidden transition-all">
        
        {/* Toggle header */}
        <div className="p-4 sm:p-5 flex items-center justify-between border-b border-orange-50 bg-cream/40">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-brand-500" />
            <h3 className="font-bold text-sm sm:text-base text-darkbrown font-thai">
              ตั้งค่าเงื่อนไข & รัศมีค้นหาจริง
            </h3>
            <span className="hidden sm:inline-block text-[11px] px-2.5 py-0.5 rounded-full bg-brand-100 text-brand-800 font-bold">
              รัศมี {filters.distance} กม. • {filters.category === 'all' ? 'ทุกหมวด' : filters.category}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                soundFX.playClick();
                resetFilters();
              }}
              className="text-xs font-semibold text-stone-500 hover:text-stone-800 flex items-center gap-1 px-2.5 py-1 rounded-lg hover:bg-stone-100 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">รีเซ็ต</span>
            </button>
            <button
              onClick={() => setShowFilterPanel(!showFilterPanel)}
              className="p-1.5 rounded-xl hover:bg-stone-100 text-stone-600 transition-colors"
            >
              {showFilterPanel ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Filter items */}
        {showFilterPanel && (
          <div className="p-5 sm:p-6 space-y-4 animate-fadeIn">
            
            {/* Location selector row */}
            <div className="pb-3 border-b border-stone-100 flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-darkbrown flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-brand-500" />
                <span>จุดศูนย์กลางอ้างอิง:</span>
              </span>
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
                  title="อ้างอิงหมุดจากพิกัด GPS จริงของฉัน"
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

            {/* Notice if user is outside Bangsaen */}
            {distanceFromBangsaenKm > 15 && location.isGPS && (
              <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 animate-fadeIn">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    ตำแหน่งปัจจุบันของคุณอยู่ห่างจากบางแสน <strong>{distanceFromBangsaenKm} กม.</strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => selectPreset('buu')}
                  className="px-3 py-1 rounded-xl bg-amber-200 hover:bg-amber-300 font-bold text-amber-950 shrink-0 transition-colors"
                >
                  สลับจุดอ้างอิงเป็น ม.บูรพา
                </button>
              </div>
            )}

            {/* Vehicle Mode Shortcuts */}
            <div>
              <label className="block text-xs font-bold text-stone-600 mb-1.5 font-thai">
                โหมดยานพาหนะ (บางแสน):
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playClick();
                    setVehicle('walk');
                  }}
                  className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 ${
                    filters.vehicle === 'walk'
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-500/20'
                      : 'border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700'
                  }`}
                >
                  <Footprints className="w-3.5 h-3.5 text-emerald-600" />
                  <span>เดินเท้า (ไม่เกิน 800 ม.)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playClick();
                    setVehicle('bike');
                  }}
                  className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 ${
                    filters.vehicle === 'bike'
                      ? 'border-brand-500 bg-brand-50 text-brand-800 ring-2 ring-brand-500/20'
                      : 'border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700'
                  }`}
                >
                  <Bike className="w-3.5 h-3.5 text-brand-600" />
                  <span>มอเตอร์ไซค์ (ไม่เกิน 3 กม.)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playClick();
                    setVehicle('car');
                  }}
                  className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 ${
                    filters.vehicle === 'car'
                      ? 'border-blue-500 bg-blue-50 text-blue-800 ring-2 ring-blue-500/20'
                      : 'border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700'
                  }`}
                >
                  <Car className="w-3.5 h-3.5 text-blue-600" />
                  <span>รถยนต์ (มีที่จอดรถ)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playClick();
                    setVehicle('all');
                  }}
                  className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 ${
                    filters.vehicle === 'all' || !filters.vehicle
                      ? 'border-stone-800 bg-stone-100 text-darkbrown'
                      : 'border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700'
                  }`}
                >
                  <Compass className="w-3.5 h-3.5 text-stone-600" />
                  <span>ทั้งหมด (ปรับเอง)</span>
                </button>
              </div>
            </div>

            {/* 1. Real Radius Selector */}
            <div>
              <label className="block text-xs font-bold text-stone-600 mb-2 font-thai flex items-center justify-between">
                <span>1. รัศมีการค้นหาจริงจากจุดที่คุณอยู่ (Real Distance Radius):</span>
                <span className="text-brand-600 font-extrabold">{filters.distance} กม.</span>
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-1.5">
                {distanceOptions.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      soundFX.playClick();
                      updateFilter('distance', opt.value);
                    }}
                    className={`py-2 px-2 rounded-xl text-xs font-bold border text-center transition-all truncate ${
                      filters.distance === opt.value
                        ? 'border-brand-500 bg-brand-50 text-brand-700 ring-2 ring-brand-500/20'
                        : 'border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700'
                    }`}
                    title={opt.label}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Category Pills */}
            <div>
              <label className="block text-xs font-bold text-stone-600 mb-2 font-thai">
                2. หมวดหมู่อาหาร:
              </label>
              <div className="flex flex-wrap gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playClick();
                    updateFilter('category', 'all');
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                    filters.category === 'all'
                      ? 'bg-brand-500 text-white shadow-sm'
                      : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                  }`}
                >
                  ทั้งหมด
                </button>
                {categories.map((c) => (
                  <button
                    key={c.category_id}
                    type="button"
                    onClick={() => {
                      soundFX.playClick();
                      updateFilter('category', c.category_slug);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                      filters.category === c.category_slug
                        ? 'bg-brand-500 text-white shadow-sm'
                        : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                    }`}
                  >
                    {c.category_name.split('/')[0]}
                  </button>
                ))}
              </div>
            </div>

            {/* 3. Budget */}
            <div>
              <label className="block text-xs font-bold text-stone-600 mb-2 font-thai flex items-center gap-1.5">
                <Coins className="w-3.5 h-3.5 text-brand-500" />
                <span>3. งบประมาณต่อท่าน (Student Budget):</span>
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                {budgetOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      soundFX.playClick();
                      updateFilter('budget', opt.id);
                    }}
                    className={`py-2 px-2 rounded-xl text-xs font-semibold border text-center transition-all ${
                      filters.budget === opt.id
                        ? 'border-brand-500 bg-brand-50 text-brand-700 ring-2 ring-brand-500/20'
                        : 'border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 4. Algorithm Mode & Quick Toggles */}
            <div className="pt-2 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-bold text-stone-600">โหมดการสุ่ม:</span>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playClick();
                    updateFilter('mode', 'fair');
                  }}
                  className={`px-3 py-1.5 rounded-xl font-bold border transition-all ${
                    filters.mode === 'fair'
                      ? 'border-brand-500 bg-brand-500 text-white'
                      : 'border-stone-200 bg-stone-100 text-stone-600'
                  }`}
                >
                  Fair Mode (เท่าเทียม)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playClick();
                    updateFilter('mode', 'smart');
                  }}
                  className={`px-3 py-1.5 rounded-xl font-bold border transition-all ${
                    filters.mode === 'smart'
                      ? 'border-brand-500 bg-brand-500 text-white'
                      : 'border-stone-200 bg-stone-100 text-stone-600'
                  }`}
                >
                  Smart Mode (ใกล้+เรตติ้งสูงได้เปรียบ)
                </button>
              </div>

              <div className="flex items-center gap-3">
                <label className="flex items-center gap-1.5 cursor-pointer text-stone-600 font-medium">
                  <input
                    type="checkbox"
                    checked={filters.openNow}
                    onChange={(e) => {
                      soundFX.playClick();
                      updateFilter('openNow', e.target.checked);
                    }}
                    className="rounded text-brand-500 focus:ring-brand-500"
                  />
                  <span>เปิดอยู่ตอนนี้</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer text-stone-600 font-medium">
                  <input
                    type="checkbox"
                    checked={filters.lateNight}
                    onChange={(e) => {
                      soundFX.playClick();
                      updateFilter('lateNight', e.target.checked);
                    }}
                    className="rounded text-brand-500 focus:ring-brand-500"
                  />
                  <Moon className="w-3.5 h-3.5 text-indigo-600" />
                  <span>ปิดดึก/โต้รุ่ง</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer text-stone-600 font-medium">
                  <input
                    type="checkbox"
                    checked={filters.hasParking}
                    onChange={(e) => {
                      soundFX.playClick();
                      updateFilter('hasParking', e.target.checked);
                    }}
                    className="rounded text-brand-500 focus:ring-brand-500"
                  />
                  <span>มีที่จอดรถ</span>
                </label>
              </div>
            </div>

          </div>
        )}
      </div>

      {/* Error / Empty state handling */}
      {errorMessage && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-fadeIn">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {distanceFromBangsaenKm > 10 && (
              <button
                type="button"
                onClick={() => {
                  soundFX.playClick();
                  selectPreset('buu');
                  updateFilter('distance', 5);
                  setVehicle('all');
                }}
                className="flex-1 sm:flex-none px-3.5 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shrink-0 transition-colors shadow-xs flex items-center gap-1"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>ปักหมุดกลับ ม.บูรพา</span>
              </button>
            )}
            <button
              onClick={() => {
                soundFX.playClick();
                updateFilter('distance', 5);
                setShowFilterPanel(true);
              }}
              className="flex-1 sm:flex-none px-3.5 py-1.5 rounded-xl bg-amber-200 hover:bg-amber-300 text-amber-900 font-bold text-xs shrink-0 transition-colors"
            >
              ขยายรัศมีเป็น 5 กม.
            </button>
            <button
              onClick={() => {
                soundFX.playClick();
                resetFilters();
                setShowFilterPanel(true);
              }}
              className="flex-1 sm:flex-none px-3.5 py-1.5 rounded-xl bg-white hover:bg-stone-100 text-stone-700 font-bold text-xs border border-amber-300 shrink-0 transition-colors"
            >
              ล้างตัวกรองทั้งหมด
            </button>
          </div>
        </div>
      )}

      {/* Main Wheel & Winner Reveal Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        
        {/* Left Side: Interactive Spinning Wheel */}
        <div className="lg:col-span-6 flex flex-col items-center justify-center">
          <div className="text-center mb-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-darkbrown font-thai">
              วงล้อสุ่มร้านเด็ดบางแสน
            </h2>
            <p className="text-xs text-stone-500 mt-1">
              {matchCount > 0
                ? `พบ ${matchCount} ร้านในรัศมี ${filters.distance} กม. กดปุ่มตรงกลางเพื่อหมุนสุ่มได้เลย!`
                : 'กำลังค้นหาร้านตามรัศมี...'}
            </p>
            {matchCount > 8 && (
              <div className="mt-1 flex flex-wrap items-center justify-center gap-1.5 text-[11px]">
                <span className="text-stone-500 font-medium">
                  สุ่ม 8 ร้านตัวแทนจากทั้งหมด {matchCount} ร้าน
                </span>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playClick();
                    setShowAllCandidatesModal(true);
                  }}
                  className="font-bold text-brand-600 hover:text-brand-700 underline flex items-center gap-1 ml-1"
                >
                  <ListFilter className="w-3 h-3" />
                  <span>ดูรายชื่อทั้งหมด ({matchCount} ร้าน)</span>
                </button>
              </div>
            )}
          </div>

          {candidates.length === 1 ? (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-brand-500 shadow-soft-lg text-center space-y-4 max-w-sm w-full my-4 animate-fadeIn">
              <div className="w-16 h-16 rounded-3xl bg-amber-50 border border-amber-200 text-brand-600 flex items-center justify-center mx-auto shadow-inner">
                <Sparkles className="w-8 h-8" />
              </div>
              <div>
                <span className="text-[11px] font-bold text-brand-600 uppercase tracking-wider block mb-1">
                  Single Match Found
                </span>
                <h3 className="font-extrabold text-lg sm:text-xl text-darkbrown font-thai">
                  พบร้านตรงเงื่อนไข 1 ร้านพอดี!
                </h3>
                <p className="text-xs text-stone-500 mt-1">
                  ตรงตามตัวกรองเป๊ะ เลือกร้านนี้ให้ทันที ไม่ต้องหมุนวงล้อ
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-cream border border-orange-200 text-left flex items-center gap-3">
                <img
                  src={candidates[0].photo_url || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=200&auto=format&fit=crop'}
                  alt={candidates[0].name}
                  className="w-12 h-12 rounded-xl object-cover shrink-0"
                />
                <div className="overflow-hidden">
                  <h4 className="font-bold text-sm text-darkbrown truncate">{candidates[0].name}</h4>
                  <p className="text-xs text-stone-500 truncate">{candidates[0].category_name} • {candidates[0].address}</p>
                </div>
              </div>

              <button
                onClick={handleSpin}
                className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-brand-600 via-amber-600 to-brand-700 hover:from-brand-700 hover:to-amber-700 text-white font-extrabold text-sm shadow-md shadow-brand-500/25 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-white" />
                <span>เปิดดูข้อมูลร้านนี้เลยทันที!</span>
              </button>
            </div>
          ) : candidates.length === 0 ? (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-orange-200 shadow-soft-lg text-center space-y-4 max-w-sm w-full my-4 animate-fadeIn">
              <div className="w-16 h-16 rounded-3xl bg-amber-50 border border-amber-200 text-brand-600 flex items-center justify-center mx-auto shadow-inner">
                <MapPin className="w-8 h-8 text-brand-500" />
              </div>
              <div>
                <h3 className="font-extrabold text-lg sm:text-xl text-darkbrown font-thai">
                  ไม่พบร้านอาหารในเงื่อนไขนี้
                </h3>
                <p className="text-xs text-stone-500 mt-1.5 leading-relaxed">
                  {distanceFromBangsaenKm > 10
                    ? `พิกัดปัจจุบันอยู่ห่างจากบางแสน ${distanceFromBangsaenKm} กม. ลองปักหมุดกลับ ม.บูรพา เพื่อเริ่มสุ่ม`
                    : `ลองขยายระยะทางการเดินทาง หรือล้างตัวกรองเพื่อเปิดตัวเลือกร้านให้มากขึ้น`}
                </p>
              </div>

              <div className="flex flex-col gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playClick();
                    selectPreset('buu');
                    updateFilter('distance', 5);
                    updateFilter('category', 'all');
                    updateFilter('budget', 'no_limit');
                    setVehicle('all');
                  }}
                  className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-brand-600 to-amber-600 hover:from-brand-700 hover:to-amber-700 text-white font-extrabold text-xs shadow-md shadow-brand-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <MapPin className="w-4 h-4 text-white" />
                  <span>ปักหมุดกลับ ม.บูรพา (รีเซ็ตพิกัด)</span>
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playClick();
                      updateFilter('distance', 10);
                    }}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 font-bold text-xs transition-colors"
                  >
                    ขยายรัศมี 10 กม.
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playClick();
                      resetFilters();
                    }}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 border border-stone-200 font-bold text-xs transition-colors"
                  >
                    ล้างตัวกรอง
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <SpinningWheel
              candidates={wheelCandidates}
              selectedWinner={selectedWinner}
              isSpinning={isSpinning}
              onSpinStart={handleSpin}
              onSpinEnd={handleSpinEnd}
            />
          )}

          {/* Trigger Button Below Wheel */}
          {candidates.length > 1 && (
            <div className="mt-4 flex flex-col items-center justify-center w-full max-w-xs gap-2">
              <button
                onClick={handleSpin}
                disabled={isSpinning || matchCount === 0}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-brand-600 via-amber-600 to-brand-700 hover:from-brand-700 hover:to-amber-700 text-white font-extrabold text-base shadow-lg shadow-brand-500/30 active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
              >
                {isSpinning ? (
                  <>
                    <RotateCw className="w-5 h-5 animate-spin" />
                    <span>กำลังสุ่มร้านเด็ด...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5 text-white" />
                    <span>{selectedWinner ? 'สุ่มใหม่อีกครั้ง!' : 'หมุนสุ่มเลยทันที!'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleStartBattle}
                className="w-full py-3 px-5 rounded-2xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-xs cursor-pointer"
                title="สุ่มจับคู่ 2 ร้านอาหาร ให้คุณหรือเพื่อนในกลุ่มช่วยกันโหวตตัดสินใจ"
              >
                <Swords className="w-4 h-4 text-amber-700" />
                <span>โหมดสุ่มดวล 2 ร้าน (VS Battle)</span>
              </button>
            </div>
          )}
        </div>

        {/* Right Side: Winner Card */}
        <div className="lg:col-span-6">
          {hasRevealed && selectedWinner ? (
            <div ref={winnerCardRef} className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-brand-500 shadow-soft-lg space-y-5 animate-fadeIn">
              
              {/* Winner Header Banner */}
              <div className="flex items-center justify-between pb-3 border-b border-orange-100">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-brand-500 animate-ping" />
                  <span className="text-xs font-extrabold text-brand-600 uppercase tracking-wider">
                    ร้านที่คุณสุ่มได้!
                  </span>
                </div>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-cream text-brand-700 border border-brand-200">
                  {selectedWinner.category_name}
                </span>
              </div>

              {/* Photo & Badges */}
              <div className="relative aspect-[16/9] rounded-2xl overflow-hidden bg-stone-100 shadow-inner">
                <img
                  src={selectedWinner.photo_url || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&auto=format&fit=crop'}
                  alt={selectedWinner.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />

                {/* Rating Badge */}
                <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-md px-3 py-1 rounded-full text-xs font-bold text-darkbrown flex items-center gap-1 shadow-sm">
                  <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                  <span>{selectedWinner.rating.toFixed(1)}</span>
                  <span className="text-stone-400 font-normal">({selectedWinner.user_ratings_total} รีวิว)</span>
                </div>

                {/* Favorite Button */}
                <button
                  onClick={() => {
                    soundFX.playClick();
                    toggleFavorite(selectedWinner);
                  }}
                  className={`absolute top-3 right-3 p-2.5 rounded-full backdrop-blur-md transition-all ${
                    favorite
                      ? 'bg-red-500 text-white shadow-md'
                      : 'bg-white/80 hover:bg-white text-stone-600 hover:text-red-500'
                  }`}
                  title="บันทึกรายการโปรด"
                >
                  <Heart className={`w-4 h-4 ${favorite ? 'fill-current' : ''}`} />
                </button>

                {/* Real Distance Badge */}
                {selectedWinner.distance_km !== undefined && (
                  <div className="absolute bottom-3 left-3 px-3 py-1 rounded-full bg-darkbrown/90 backdrop-blur-md text-white text-xs font-bold flex items-center gap-1.5 shadow-md">
                    <MapPin className="w-3.5 h-3.5 text-brand-400" />
                    <span>ห่างจากคุณจริง: {formatDistance(selectedWinner.distance_km)}</span>
                  </div>
                )}
              </div>

              {/* Name & Address */}
              <div>
                <h3 className="text-2xl font-extrabold text-darkbrown font-thai leading-snug">
                  {selectedWinner.name}
                </h3>
                <div className="flex flex-wrap items-center justify-between gap-2 mt-1">
                  <p className="text-xs text-stone-500 line-clamp-1 flex-1 min-w-[200px]">
                    {selectedWinner.address}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleCopyAddressWinner(selectedWinner)}
                    className="text-[11px] font-bold text-brand-700 hover:text-brand-800 bg-amber-50 hover:bg-amber-100 border border-amber-300 px-2.5 py-1 rounded-xl flex items-center gap-1 transition-all shadow-2xs shrink-0 cursor-pointer"
                    title="คัดลอกชื่อร้านและที่อยู่สำหรับวางในแอป Grab หรือ Bolt"
                  >
                    {copiedAddressWinner ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-700">คัดลอกที่อยู่แล้ว</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-brand-600" />
                        <span>คัดลอกไปเรียกรถ (Grab / Bolt)</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Verified Price Box */}
              <div className="p-3.5 rounded-2xl bg-cream border border-brand-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-darkbrown flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-brand-600" />
                    <span>งบประมาณต่อนิสิต/คน:</span>
                  </span>
                  {selectedWinner.verified_price_min !== null && selectedWinner.verified_price_max !== null ? (
                    <span className="text-base font-extrabold text-brand-600 font-thai">
                      {selectedWinner.verified_price_min} - {selectedWinner.verified_price_max} บาท
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-stone-600">
                      {selectedWinner.price_level === 1 ? 'ประมาณต่ำกว่า 100 ฿' : 'ประมาณ 150-300 ฿'}
                    </span>
                  )}
                </div>
                {selectedWinner.admin_notes && (
                  <p className="text-xs text-stone-600 italic mt-1.5">
                    &ldquo;{selectedWinner.admin_notes}&rdquo;
                  </p>
                )}
              </div>

              {/* Dish Randomizer Box */}
              <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200/90 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-darkbrown font-thai">
                    <UtensilsCrossed className="w-4 h-4 text-brand-600" />
                    <span>เมนูเด็ดประจำร้าน:</span>
                  </div>
                  <button
                    onClick={handleRollDish}
                    disabled={isDishRolling}
                    className="px-3 py-1 rounded-xl bg-gradient-to-r from-brand-600 to-amber-600 hover:from-brand-700 hover:to-amber-700 text-white font-extrabold text-xs shadow-sm flex items-center gap-1.5 transition-all disabled:opacity-50"
                  >
                    <Sparkles className={`w-3.5 h-3.5 ${isDishRolling ? 'animate-spin' : ''}`} />
                    <span>{isDishRolling ? 'กำลังสุ่มเมนู...' : 'สุ่มเมนูที่จะกิน!'}</span>
                  </button>
                </div>

                {/* Signature Dishes List */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {getSignatureDishes(selectedWinner).map((dish, idx) => {
                    const isSelected = selectedDish === dish;
                    return (
                      <button
                        key={idx}
                        onClick={() => {
                          soundFX.playClick();
                          setSelectedDish(dish);
                          setIsEditingCustomDish(false);
                        }}
                        className={`text-xs px-2.5 py-1 rounded-xl font-semibold transition-all ${
                          isSelected
                            ? 'bg-brand-600 text-white ring-2 ring-brand-500/30 shadow-sm scale-105'
                            : 'bg-white hover:bg-amber-100 text-stone-700 border border-amber-200'
                        }`}
                      >
                        {dish}
                      </button>
                    );
                  })}

                  <button
                    onClick={() => {
                      setIsEditingCustomDish(!isEditingCustomDish);
                      setCustomDishDraft(selectedDish || '');
                    }}
                    className="text-xs px-2.5 py-1 rounded-xl font-semibold bg-stone-100 hover:bg-stone-200 text-stone-700 border border-stone-200 transition-all flex items-center gap-1"
                  >
                    <Edit2 className="w-3 h-3" />
                    <span>พิมพ์เมนูเอง</span>
                  </button>
                </div>

                {isEditingCustomDish && (
                  <div className="flex items-center gap-2 pt-2 animate-fadeIn">
                    <input
                      type="text"
                      value={customDishDraft}
                      onChange={(e) => setCustomDishDraft(e.target.value)}
                      placeholder="เช่น ข้าวกะเพราหมูกรอบ, ตำซั่วกุ้งสด..."
                      className="flex-1 px-3 py-1.5 rounded-xl border border-amber-300 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white"
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          if (customDishDraft.trim()) {
                            setSelectedDish(customDishDraft.trim());
                          }
                          setIsEditingCustomDish(false);
                        }
                      }}
                    />
                    <button
                      onClick={() => {
                        if (customDishDraft.trim()) {
                          setSelectedDish(customDishDraft.trim());
                        }
                        setIsEditingCustomDish(false);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-xs shrink-0"
                    >
                      ตกลง
                    </button>
                  </div>
                )}

                {selectedDish && (
                  <div className="pt-1.5 border-t border-amber-200/60 flex items-center justify-between text-xs animate-fadeIn">
                    <span className="text-stone-600">เมนูที่เลือกสำหรับมื้อนี้:</span>
                    <span className="font-extrabold text-brand-700 bg-white px-2.5 py-0.5 rounded-lg border border-amber-300 shadow-xs">
                      {selectedDish}
                    </span>
                  </div>
                )}
              </div>

              {/* Delivery shortcuts */}
              <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-stone-50 border border-stone-200 text-xs">
                <span className="font-bold text-stone-600">สั่ง Delivery:</span>
                <div className="flex items-center gap-1.5">
                  <a
                    href={`https://www.google.com/search?q=${encodeURIComponent('LINE MAN ' + selectedWinner.name + ' บางแสน')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold border border-emerald-200"
                  >
                    LINE MAN
                  </a>
                  <a
                    href={`https://www.google.com/search?q=${encodeURIComponent('GrabFood ' + selectedWinner.name + ' บางแสน')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 rounded-lg bg-green-50 hover:bg-green-100 text-green-800 font-bold border border-green-200"
                  >
                    GrabFood
                  </a>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-1 flex flex-col sm:flex-row items-center gap-2">
                <button
                  onClick={handleConfirmChoice}
                  className="w-full sm:flex-1 py-3 px-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm shadow-md transition-all flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>เลือกร้านนี้เลย!</span>
                </button>

                <button
                  onClick={() => openGoogleMaps(selectedWinner)}
                  className="w-full sm:flex-1 py-3 px-3 rounded-2xl bg-gradient-to-r from-brand-600 to-amber-600 hover:from-brand-700 hover:to-amber-700 text-white font-extrabold text-sm shadow-md shadow-brand-500/20 transition-all flex items-center justify-center gap-1.5"
                >
                  <Navigation className="w-4 h-4" />
                  <span>นำทาง Maps</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                </button>

                <button
                  onClick={() => {
                    soundFX.playClick();
                    setShowStoryModal(true);
                  }}
                  className="w-full sm:w-auto py-3 px-3.5 rounded-2xl bg-gradient-to-r from-purple-600 via-pink-600 to-amber-500 hover:opacity-95 text-white font-extrabold text-xs shadow-sm flex items-center justify-center gap-1.5 transition-all"
                  title="สร้างการ์ดรูปภาพแชร์ลง IG Story"
                >
                  <Image className="w-3.5 h-3.5" />
                  <span>การ์ด IG</span>
                </button>

                <button
                  onClick={() => shareToLine(selectedWinner)}
                  className="w-full sm:w-auto py-3 px-3.5 rounded-2xl bg-[#06C755] hover:bg-[#05b34c] text-white font-bold text-xs shadow-sm flex items-center justify-center gap-1.5 transition-all"
                  title="แชร์ลง LINE"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>ส่ง LINE</span>
                </button>

                <button
                  onClick={() => copySummary(selectedWinner)}
                  className="w-full sm:w-auto py-3 px-3.5 rounded-2xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs shadow-sm flex items-center justify-center gap-1.5 transition-all"
                  title="คัดลอกสรุปผลร้านอาหาร"
                >
                  {copiedSummary ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedSummary ? 'คัดลอกแล้ว!' : 'คัดลอก'}</span>
                </button>
              </div>

              {copiedSummary && (
                <div className="p-2.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold text-center animate-fadeIn flex items-center justify-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>คัดลอกชื่อร้าน, เมนูแนะนำ, และลิงก์ Google Maps ลงคลิปบอร์ดแล้ว!</span>
                </div>
              )}

              <div className="flex items-center justify-between pt-1">
                <button
                  onClick={() => onViewDetails(selectedWinner)}
                  className="text-xs font-semibold text-stone-600 hover:text-darkbrown underline"
                >
                  ดูรายละเอียด & เมนูแนะนำ
                </button>

                <button
                  onClick={handleSpin}
                  disabled={isSpinning}
                  className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1"
                >
                  <RotateCw className="w-3 h-3" />
                  <span>ยังไม่ถูกใจ? สุ่มอีกรอบ</span>
                </button>
              </div>

            </div>
          ) : (
            <div className="bg-white rounded-3xl p-8 sm:p-12 border border-dashed border-orange-200 text-center space-y-4 shadow-soft">
              <div className="w-16 h-16 rounded-3xl bg-cream text-brand-500 flex items-center justify-center mx-auto shadow-inner animate-pulse-warm">
                <Sparkles className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-darkbrown font-thai">
                ร้านเด็ดของคุณกำลังรออยู่
              </h3>
              <p className="text-xs text-stone-500 max-w-sm mx-auto leading-relaxed">
                ระบบคำนวณระยะทางจริงจาก <span className="font-bold text-brand-600">{location.name}</span> ในรัศมี <span className="font-bold text-brand-600">{filters.distance} กม.</span> กดปุ่มด้านล่างเพื่อเริ่มหมุนวงล้อได้ทันที
              </p>
              <div className="pt-2">
                <button
                  onClick={handleSpin}
                  disabled={isSpinning || matchCount === 0}
                  className="px-8 py-3.5 rounded-2xl bg-gradient-to-r from-brand-600 via-amber-600 to-brand-700 hover:from-brand-700 hover:to-amber-700 text-white text-sm font-extrabold shadow-md shadow-brand-500/25 transition-all"
                >
                  กดเพื่อสุ่มทันที
                </button>
              </div>
            </div>
          )}
        </div>

      </div>

      {/* Choice Confirmation Feedback Modal (UX Fix) */}
      {showConfirmModal && selectedWinner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-darkbrown/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl relative border-2 border-emerald-500 space-y-5 text-center">
            
            <button
              onClick={() => setShowConfirmModal(false)}
              className="absolute top-4 right-4 p-2 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-16 h-16 rounded-3xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <div>
              <span className="text-xs font-extrabold text-emerald-600 uppercase tracking-wider block mb-1">
                ตัดสินใจเรียบร้อยแล้ว!
              </span>
              <h3 className="text-2xl font-extrabold text-darkbrown font-thai">
                {selectedWinner.name}
              </h3>
              <p className="text-xs text-stone-500 mt-1">
                {selectedWinner.category_name} • ห่าง {selectedWinner.distance_km !== undefined ? formatDistance(selectedWinner.distance_km) : ''}
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-cream border border-brand-200 text-xs text-darkbrown space-y-1">
              <p className="font-bold text-brand-700">พิกัดร้าน:</p>
              <p className="text-stone-600 line-clamp-2">{selectedWinner.address}</p>
            </div>

            {selectedDish && (
              <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs">
                <span className="text-stone-500 font-medium">เมนูที่คุณสุ่มได้: </span>
                <span className="font-extrabold text-brand-700">{selectedDish}</span>
              </div>
            )}

            {/* Quick Actions in Confirmation Modal */}
            <div className="space-y-2 pt-2">
              <button
                onClick={() => {
                  setShowConfirmModal(false);
                  openGoogleMaps(selectedWinner);
                }}
                className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-brand-600 to-amber-600 hover:from-brand-700 hover:to-amber-700 text-white font-extrabold text-sm shadow-md transition-all flex items-center justify-center gap-2"
              >
                <Navigation className="w-4 h-4" />
                <span>เปิด Google Maps นำทางทันที</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-80" />
              </button>

              <button
                onClick={() => {
                  setShowConfirmModal(false);
                  setShowStoryModal(true);
                }}
                className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-purple-600 via-pink-600 to-amber-500 hover:opacity-95 text-white font-extrabold text-xs shadow-sm flex items-center justify-center gap-2 transition-all"
              >
                <Image className="w-4 h-4" />
                <span>สร้างการ์ดรูปภาพ IG Story แชร์อวดเพื่อน</span>
              </button>

              <button
                onClick={() => {
                  shareToLine(selectedWinner);
                }}
                className="w-full py-3 px-4 rounded-2xl bg-[#06C755] hover:bg-[#05b34c] text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 transition-all"
              >
                <Share2 className="w-4 h-4" />
                <span>ส่งแชร์ให้เพื่อนใน LINE</span>
              </button>

              <button
                onClick={() => {
                  copySummary(selectedWinner);
                }}
                className="w-full py-2.5 px-4 rounded-2xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs shadow-sm flex items-center justify-center gap-2 transition-all"
              >
                {copiedSummary ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                <span>{copiedSummary ? 'คัดลอกสรุปผลเรียบร้อยแล้ว!' : 'คัดลอกข้อความสรุปผล'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleCopyAddressWinner(selectedWinner)}
                className="w-full py-2.5 px-4 rounded-2xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-xs shadow-2xs flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                {copiedAddressWinner ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-brand-600" />}
                <span>{copiedAddressWinner ? 'คัดลอกที่อยู่ร้านเรียบร้อยแล้ว' : 'คัดลอกที่อยู่ร้านไปเรียกรถ (Grab / Bolt)'}</span>
              </button>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <a
                  href={`https://www.google.com/search?q=${encodeURIComponent('LINE MAN ' + selectedWinner.name + ' บางแสน')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 px-3 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold text-xs flex items-center justify-center gap-1"
                >
                  <span>LINE MAN</span>
                </a>
                <a
                  href={`https://www.google.com/search?q=${encodeURIComponent('GrabFood ' + selectedWinner.name + ' บางแสน')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 px-3 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold text-xs flex items-center justify-center gap-1"
                >
                  <span>GrabFood</span>
                </a>
              </div>

              <div className="pt-2 flex items-center justify-center gap-4 text-xs font-semibold">
                <button
                  onClick={() => {
                    setShowConfirmModal(false);
                    onViewDetails(selectedWinner);
                  }}
                  className="text-stone-600 hover:text-darkbrown underline"
                >
                  ดูรายละเอียดร้าน
                </button>
                <span>•</span>
                <button
                  onClick={() => {
                    setShowConfirmModal(false);
                    handleSpin();
                  }}
                  className="text-brand-600 hover:text-brand-700 flex items-center gap-1"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>เปลี่ยนใจ สุ่มใหม่อีกรอบ</span>
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* All Candidates Modal (Usability & Transparency Enhancement) */}
      {showAllCandidatesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-darkbrown/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl relative border border-orange-100">
            <div className="p-5 border-b border-stone-100 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-darkbrown font-thai">
                  ร้านอาหารที่ตรงตามเงื่อนไขทั้งหมด ({candidates.length} ร้าน)
                </h3>
                <p className="text-xs text-stone-500">
                  รัศมี {filters.distance} กม. จาก {location.name}
                </p>
              </div>
              <button
                onClick={() => setShowAllCandidatesModal(false)}
                className="p-2 rounded-full hover:bg-stone-100 text-stone-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-2.5 flex-1 divide-y divide-stone-100">
              {candidates.map((c, i) => (
                <div
                  key={c.restaurant_id}
                  onClick={() => {
                    setShowAllCandidatesModal(false);
                    onViewDetails(c);
                  }}
                  className="pt-2.5 first:pt-0 flex items-center justify-between gap-3 p-2 rounded-2xl hover:bg-cream/50 cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full bg-cream text-brand-600 font-extrabold text-xs flex items-center justify-center shrink-0">
                      {i + 1}
                    </span>
                    <div>
                      <p className="font-bold text-sm text-darkbrown font-thai">{c.name}</p>
                      <p className="text-xs text-stone-500">{c.category_name} • ห่าง {formatDistance(c.distance_km)}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="flex items-center gap-1 text-xs font-bold text-amber-500 justify-end">
                      <Star className="w-3 h-3 fill-current" />
                      <span>{c.rating.toFixed(1)}</span>
                    </div>
                    <span className="text-[11px] text-stone-500 font-medium">
                      {c.verified_price_min ? `${c.verified_price_min}-${c.verified_price_max} ฿` : '฿ ตามสั่ง'}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="p-4 border-t border-stone-100 bg-stone-50 rounded-b-3xl flex justify-between items-center text-xs">
              <span className="text-stone-500 font-medium">แตะที่ร้านเพื่อดูเมนูแนะนำและพิกัด</span>
              <button
                onClick={() => setShowAllCandidatesModal(false)}
                className="px-5 py-2 rounded-xl bg-darkbrown hover:bg-stone-800 text-white font-bold"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        </div>
      )}

      {/* IG Story Share Card Modal */}
      {showStoryModal && selectedWinner && (
        <ShareCardModal
          restaurant={selectedWinner}
          selectedDish={selectedDish || undefined}
          onClose={() => setShowStoryModal(false)}
        />
      )}

      {/* Battle / VS Mode Modal (Side-by-side Decision Duel) */}
      {showBattleModal && battlePair && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-darkbrown/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-5 sm:p-7 shadow-2xl relative border-2 border-amber-400 space-y-5">
            <button
              onClick={() => setShowBattleModal(false)}
              className="absolute top-4 right-4 p-2 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center space-y-1">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold uppercase">
                <Swords className="w-4 h-4 text-amber-600" />
                <span>VS Battle Mode</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-extrabold text-darkbrown font-thai">
                ดวล 2 ร้านตัดสินใจกับเพื่อน!
              </h3>
              <p className="text-xs text-stone-500">
                แตะเลือกร้านที่คุณหรือเพื่อนในกลุ่มอยากกินที่สุดในมื้อนี้
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 relative">
              {battlePair.map((rest, idx) => (
                <div
                  key={rest.restaurant_id}
                  className="bg-stone-50 hover:bg-amber-50/50 rounded-2xl p-4 sm:p-5 border-2 border-stone-200 hover:border-amber-400 transition-all flex flex-col justify-between space-y-4 shadow-xs"
                >
                  <div className="space-y-3">
                    <div className="relative h-32 rounded-xl overflow-hidden bg-stone-200">
                      <img
                        src={rest.photo_url || ''}
                        alt={rest.name}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                      <div className="absolute top-2 left-2 px-2.5 py-0.5 rounded-full bg-darkbrown/85 text-white text-[11px] font-bold">
                        ผู้ท้าชิงที่ {idx + 1}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-brand-600">{rest.category_name}</span>
                        <div className="flex items-center gap-1 text-xs font-bold text-amber-500">
                          <Star className="w-3.5 h-3.5 fill-current" />
                          <span>{rest.rating.toFixed(1)}</span>
                        </div>
                      </div>
                      <h4 className="text-base font-extrabold text-darkbrown font-thai mt-0.5 line-clamp-1">
                        {rest.name}
                      </h4>
                      <p className="text-xs text-stone-500 mt-1 line-clamp-1">
                        ห่าง {formatDistance(rest.distance_km)} • {rest.verified_price_min ? `${rest.verified_price_min}-${rest.verified_price_max} ฿` : 'ราคานักศึกษา'}
                      </p>
                    </div>

                    <div className="p-2.5 rounded-xl bg-white border border-amber-200/80 text-xs">
                      <span className="text-stone-500 font-medium block text-[11px]">เมนูแนะนำ:</span>
                      <span className="font-bold text-darkbrown">
                        {getSignatureDishes(rest)[0] || 'อาหารจานโปรด'}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleSelectBattleWinner(rest)}
                    className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-brand-600 to-amber-600 hover:from-brand-700 hover:to-amber-700 text-white font-extrabold text-xs shadow-md transition-all flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>โหวตร้านนี้ ({rest.name})</span>
                  </button>
                </div>
              ))}
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-stone-100 text-xs">
              <button
                onClick={handleStartBattle}
                className="w-full sm:w-auto px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold flex items-center justify-center gap-1.5 transition-colors"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>สุ่มคู่อื่นใหม่</span>
              </button>
              <button
                onClick={() => setShowBattleModal(false)}
                className="text-stone-500 hover:text-darkbrown"
              >
                ยกเลิกกลับหน้าเดิม
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
