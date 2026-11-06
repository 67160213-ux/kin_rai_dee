import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Sparkles,
  SlidersHorizontal,
  Compass,
  ArrowRight,
  Star,
  MapPin,
  Utensils,
  Fish,
  Flame,
  Soup,
  Coffee,
  Drumstick,
  Pizza,
  Sandwich,
  IceCream,
  CheckCircle2,
  TrendingUp,
  Coins,
  Zap,
  LocateFixed,
  Footprints,
  Bike,
  Car,
  Moon,
  ChevronLeft,
  ChevronRight,
  Search,
  ChevronUp,
  ChevronDown,
  X,
  Navigation,
  Copy,
  Check,
  RotateCw,
  ExternalLink,
  Swords,
  Trophy,
  Loader2,
  Share2,
  Shuffle,
  Ban,
  ListFilter,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Restaurant, Category } from '../types';
import { api } from '../services/api';
import { RestaurantCard } from '../components/restaurant/RestaurantCard';
import { soundFX } from '../services/sound';
import { useFilter } from '../context/FilterContext';
import { useLocation } from '../context/LocationContext';
import { useHistory } from '../context/HistoryContext';
import { SpinningWheel } from '../components/random/SpinningWheel';
import { BANGSAEN_DISHES_DATASET } from '../data/bangsaenDishes';
import { BattleFullscreenModal } from '../components/battle/BattleFullscreenModal';
import { ShareCardModal } from '../components/restaurant/ShareCardModal';
import { getGoogleMapsDirUrl } from '../utils/mapUtils';

interface HomePageProps {
  setCurrentPage: (page: string) => void;
  onViewDetails: (restaurant: Restaurant) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ setCurrentPage, onViewDetails }) => {
  const [featuredRestaurants, setFeaturedRestaurants] = useState<Restaurant[]>([]);
  const [allRestaurants, setAllRestaurants] = useState<Restaurant[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [displayLimit, setDisplayLimit] = useState<number>(6);
  const [loading, setLoading] = useState(true);
  const [isViewingAll, setIsViewingAll] = useState<boolean>(false);
  const [restaurantSearch, setRestaurantSearch] = useState<string>('');
  const [restaurantCategory, setRestaurantCategory] = useState<string>('all');
  const [restaurantSort, setRestaurantSort] = useState<'recommended' | 'rating' | 'reviews' | 'budget'>('recommended');
  const restaurantSectionRef = React.useRef<HTMLDivElement>(null);
  const { filters, updateFilter, setVehicle } = useFilter();
  const { location, requestGPS, setRadiusKm, selectPreset, distanceFromBangsaenKm, formatDistance, gpsStatus } = useLocation();
  const { addHistory } = useHistory();
  const [candidates, setCandidates] = useState<Restaurant[]>([]);
  const [candidateCount, setCandidateCount] = useState<number>(0);
  const [selectedWinner, setSelectedWinner] = useState<Restaurant | null>(null);
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [hasRevealed, setHasRevealed] = useState<boolean>(false);
  const [recentPlaceIds, setRecentPlaceIds] = useState<string[]>([]);
  const [showFullscreenBattle, setShowFullscreenBattle] = useState<boolean>(false);
  const [showWinnerModal, setShowWinnerModal] = useState<boolean>(false);
  const [wheelSeed, setWheelSeed] = useState<number>(0);
  const [wheelSliceCount, setWheelSliceCount] = useState<8 | 16>(16);
  const [showAllCandidatesModal, setShowAllCandidatesModal] = useState<boolean>(false);
  const [shareCardRestaurant, setShareCardRestaurant] = useState<Restaurant | null>(null);
  const [copiedAddress, setCopiedAddress] = useState<boolean>(false);
  const wheelSectionRef = React.useRef<HTMLDivElement>(null);

  // Lock body scroll and handle Esc key for All Candidates Modal
  useEffect(() => {
    if (!showAllCandidatesModal) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowAllCandidatesModal(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [showAllCandidatesModal]);

  // Lock body scroll and handle Esc key for Winner Modal
  useEffect(() => {
    if (!showWinnerModal) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowWinnerModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [showWinnerModal]);

  const handleToggleViewAll = () => {
    soundFX.playClick();
    if (!isViewingAll) {
      setIsViewingAll(true);
      setDisplayLimit(Math.max(24, allRestaurants.length || 100));
      setTimeout(() => {
        restaurantSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 50);
    } else {
      setIsViewingAll(false);
      setDisplayLimit(6);
      setRestaurantSearch('');
      setRestaurantCategory('all');
      setTimeout(() => {
        restaurantSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 50);
    }
  };

  const filteredAndSortedRestaurants = React.useMemo(() => {
    let list = isViewingAll
      ? [...allRestaurants]
      : (featuredRestaurants.length > 0 ? [...featuredRestaurants] : [...allRestaurants].slice(0, 6));

    if (isViewingAll) {
      if (restaurantSearch.trim()) {
        const query = restaurantSearch.toLowerCase().trim();
        list = list.filter((r) =>
          r.name.toLowerCase().includes(query) ||
          (r.signature_dishes && r.signature_dishes.some((d) => d.toLowerCase().includes(query))) ||
          (r.category_name && r.category_name.toLowerCase().includes(query)) ||
          (r.address && r.address.toLowerCase().includes(query))
        );
      }

      if (restaurantCategory !== 'all') {
        list = list.filter((r) => r.category_slug === restaurantCategory);
      }

      if (restaurantSort === 'rating') {
        list.sort((a, b) => (b.rating || 0) - (a.rating || 0));
      } else if (restaurantSort === 'reviews') {
        list.sort((a, b) => (b.user_ratings_total || 0) - (a.user_ratings_total || 0));
      } else if (restaurantSort === 'budget') {
        list.sort((a, b) => (a.price_level || 1) - (b.price_level || 1));
      }
    }

    return list;
  }, [allRestaurants, featuredRestaurants, isViewingAll, restaurantSearch, restaurantCategory, restaurantSort]);

  // Mini Interactive Food Roulette Teaser on Hero (340+ Authentic Dishes from 100 Bangsaen Restaurants)
  const MINI_ROULETTE_DISHES = BANGSAEN_DISHES_DATASET;

  const [teaserIndex, setTeaserIndex] = useState(0);
  const [isTeaserRolling, setIsTeaserRolling] = useState(false);

  const handleRollTeaser = () => {
    if (isTeaserRolling) return;
    soundFX.playDice();
    setIsTeaserRolling(true);
    let count = 0;
    const interval = setInterval(() => {
      setTeaserIndex((prev) => {
        let next;
        do {
          next = Math.floor(Math.random() * MINI_ROULETTE_DISHES.length);
        } while (next === prev && MINI_ROULETTE_DISHES.length > 1);
        return next;
      });
      soundFX.playTick();
      count++;
      if (count > 9) {
        clearInterval(interval);
        setIsTeaserRolling(false);
        soundFX.playWin();
      }
    }, 85);
  };

  const handleTeaserSelect = (catSlug: string) => {
    soundFX.playClick();
    updateFilter('category', catSlug);
    handleSpinHome();
  };

  // Bangsaen Food Carousel Slides Data (Auto-sliding Food Carousel)
  const BANGSAEN_CAROUSEL_SLIDES = [
    {
      id: 1,
      tag: 'หาดวอนนภา • ซีฟู้ดสดใหม่',
      title: 'กุ้งแม่น้ำเผา กรรเชียงปูนึ่ง และยำทะเลรวม',
      description: 'ร้านเด็ดริมหาดวอนนภาบรรยากาศชิล รับลมทะเลบางแสน',
      image: 'https://images.unsplash.com/photo-1559847844-5315695dadae?w=1000&auto=format&fit=crop',
      categorySlug: 'seafood',
      categoryName: 'ซีฟู้ด',
    },
    {
      id: 2,
      tag: 'หลัง ม.บูรพา • ขวัญใจเด็กหอ',
      title: 'กะเพราถาดหมูกรอบไข่ดาว & ข้าวผัดโบราณ',
      description: 'อิ่มอร่อยคุ้มราคา ให้เยอะ ถูกใจนิสิต เริ่มต้น 45-60 ฿',
      image: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=1000&auto=format&fit=crop',
      categorySlug: 'thai',
      categoryName: 'อาหารไทย/ตามสั่ง',
    },
    {
      id: 3,
      tag: 'ซอยสดใส • รอบดึก',
      title: 'ก๋วยเตี๋ยวต้มยำกั้ง & ชาบูหมูกระทะก๊วนเพื่อน',
      description: 'ซดน้ำซุปร้อนๆ แซ่บถึงใจ รวมแก๊งเพื่อนหลังเลิกเรียน',
      image: 'https://images.unsplash.com/photo-1548943487-a2e4e43b4853?w=1000&auto=format&fit=crop',
      categorySlug: 'noodles',
      categoryName: 'ก๋วยเตี๋ยว/ชาบู',
    },
    {
      id: 4,
      tag: 'เขาสามมุข & แหลมแท่น • วิวทะเล',
      title: 'เอสเพรสโซเย็น ครัวซองต์ และโรตีชาชักหนองมน',
      description: 'จิบกาแฟชมพระอาทิตย์ตกดิน จุดเช็คอินยอดฮิตของบางแสน',
      image: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=1000&auto=format&fit=crop',
      categorySlug: 'cafe',
      categoryName: 'คาเฟ่ & ของหวาน',
    },
  ];

  const [currentSlide, setCurrentSlide] = useState(0);
  const [isCarouselHovered, setIsCarouselHovered] = useState(false);

  useEffect(() => {
    if (isCarouselHovered) return;
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % BANGSAEN_CAROUSEL_SLIDES.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [isCarouselHovered]);

  const handlePrevSlide = (e: React.MouseEvent) => {
    e.stopPropagation();
    soundFX.playClick();
    setCurrentSlide((prev) => (prev === 0 ? BANGSAEN_CAROUSEL_SLIDES.length - 1 : prev - 1));
  };

  const handleNextSlide = (e: React.MouseEvent) => {
    e.stopPropagation();
    soundFX.playClick();
    setCurrentSlide((prev) => (prev + 1) % BANGSAEN_CAROUSEL_SLIDES.length);
  };

  useEffect(() => {
    async function loadData() {
      try {
        const [featRes, catRes, allRes] = await Promise.all([
          api.restaurants.getFeatured(),
          api.restaurants.getCategories(),
          api.restaurants.getAll(),
        ]);
        if (featRes.success) setFeaturedRestaurants(featRes.restaurants);
        if (catRes.success) setCategories(catRes.categories);
        if (allRes.success) setAllRestaurants(allRes.restaurants);
      } catch (err) {
        console.error('Failed to load homepage data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Compute wheel candidates dynamically from the candidate pool (Shuffleable & up to wheelSliceCount)
  const wheelCandidates = React.useMemo(() => {
    if (candidates.length === 0) return [];
    const targetSize = Math.min(candidates.length, wheelSliceCount);
    if (candidates.length <= targetSize) return candidates;

    // Deterministic pseudo-random shuffle based on wheelSeed so it reshuffles on demand
    const shuffled = [...candidates];
    let seed = (wheelSeed + 1) * 1664525 + 1013904223;
    for (let i = shuffled.length - 1; i > 0; i--) {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      const j = Math.floor((Math.abs(seed) / 4294967296) * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    if (!selectedWinner) return shuffled.slice(0, targetSize);
    const inFirst = shuffled.slice(0, targetSize).some((c) => c.place_id === selectedWinner.place_id);
    if (inFirst) return shuffled.slice(0, targetSize);
    return [selectedWinner, ...shuffled.filter((c) => c.place_id !== selectedWinner.place_id).slice(0, targetSize - 1)];
  }, [candidates, selectedWinner, wheelSeed, wheelSliceCount]);

  const handleShuffleWheel = () => {
    soundFX.playClick();
    setWheelSeed((prev) => prev + 1);
  };

  // Load candidate pool for the live wheel whenever filters or location change
  useEffect(() => {
    let isCancelled = false;
    async function loadCandidates() {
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
          setCandidates(res.restaurants || []);
          setCandidateCount(res.count || 0);
        }
      } catch {
        if (!isCancelled && allRestaurants.length > 0) {
          setCandidates(allRestaurants.slice(0, 8));
          setCandidateCount(allRestaurants.length);
        }
      }
    }
    loadCandidates();
    return () => {
      isCancelled = true;
    };
  }, [filters, location.lat, location.lng, allRestaurants]);

  // Live spin execution right on HomePage
  const handleSpinHome = async (overrideExcludeIds?: string[] | React.MouseEvent | unknown) => {
    if (isSpinning) return;
    soundFX.playClick();

    if (wheelSectionRef.current && window.innerWidth < 1024) {
      wheelSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    const actualExcludes = Array.isArray(overrideExcludeIds) ? overrideExcludeIds : undefined;
    const currentExcludes = actualExcludes || recentPlaceIds;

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
        mode: filters.mode || 'fair',
        excludePlaceIds: currentExcludes,
        userLat: location.lat,
        userLng: location.lng,
      });

      if (res.success && res.selected) {
        setSelectedWinner(res.selected);
        setIsSpinning(true);
        setHasRevealed(false);
        setRecentPlaceIds((prev) => [res.selected!.place_id, ...prev.filter((id) => id !== res.selected!.place_id).slice(0, 9)]);
      } else if (candidates.length > 0) {
        const eligible = candidates.filter((c) => !currentExcludes.includes(c.place_id));
        const pool = eligible.length > 0 ? eligible : candidates;
        const pick = pool[Math.floor(Math.random() * pool.length)];
        setSelectedWinner(pick);
        setIsSpinning(true);
        setHasRevealed(false);
      }
    } catch {
      if (candidates.length > 0) {
        const eligible = candidates.filter((c) => !currentExcludes.includes(c.place_id));
        const pool = eligible.length > 0 ? eligible : candidates;
        const pick = pool[Math.floor(Math.random() * pool.length)];
        setSelectedWinner(pick);
        setIsSpinning(true);
        setHasRevealed(false);
      }
    }
  };

  // 1-Click Re-spin with current winner excluded
  const handleSpinExcludeCurrent = () => {
    soundFX.playClick();
    if (selectedWinner) {
      const nextExcludes = [selectedWinner.place_id, ...recentPlaceIds.filter((id) => id !== selectedWinner.place_id)];
      setRecentPlaceIds(nextExcludes);
      setShowWinnerModal(false);
      handleSpinHome(nextExcludes);
    } else {
      setShowWinnerModal(false);
      handleSpinHome();
    }
  };

  const handleSpinEndHome = () => {
    setIsSpinning(false);
    setHasRevealed(true);
    setShowWinnerModal(true);
    soundFX.playWin();
    try {
      confetti({
        particleCount: 140,
        spread: 85,
        origin: { y: 0.45 },
      });
    } catch { }
    if (selectedWinner) {
      addHistory(selectedWinner, filters.mode || 'fair', {
        category: filters.category,
        distance: filters.distance,
        budget: filters.budget,
      });
    }
  };

  const getCategoryIcon = (slug: string) => {
    switch (slug) {
      case 'thai': return Utensils;
      case 'seafood': return Fish;
      case 'shabu-bbq': return Flame;
      case 'noodles': return Soup;
      case 'cafe': return Coffee;
      case 'japanese': return Drumstick;
      case 'korean': return Pizza;
      case 'fast-food': return Sandwich;
      case 'desserts': return IceCream;
      default: return Utensils;
    }
  };

  const handleCategoryClick = (slug: string) => {
    soundFX.playClick();
    updateFilter('category', slug);
    setCurrentPage('random');
  };

  const handleStartRandom = () => {
    soundFX.playClick();
    setCurrentPage('random');
  };

  const currentTeaser = MINI_ROULETTE_DISHES[teaserIndex];

  return (
    <div className="space-y-16 pb-20">

      {/* Hero Section with High-res Food Photography & Interactive Roulette Teaser */}
      <section className="relative overflow-hidden pt-4 sm:pt-6 md:pt-10 pb-6 sm:pb-8">
        {/* Ambient Warm Glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-96 bg-gradient-to-b from-brand-100/50 via-amber-100/20 to-transparent blur-3xl -z-10 pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">

          {/* Primary Row: Quick Filter Box (รูป 1 + Headline รวมอยู่ทางซ้ายอันเดียว) & Live Wheel Station (รูป 2) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">

            {/* Left Column: Headline & Quick Filter Station */}
            <div className="lg:col-span-6 flex flex-col justify-start space-y-3 sm:space-y-4 text-center lg:text-left">

              {/* Main Headline Block (Above the white box) */}
              <div className="space-y-2.5 sm:space-y-3">
                {/* Tagline Pill */}
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-cream border border-orange-200 text-brand-700 text-xs md:text-sm font-bold shadow-xs">
                  <Sparkles className="w-4 h-4 text-brand-500 animate-pulse" />
                  <span>กินไรดี บางแสน? • รวม 100 ร้านเด็ดรอบ ม.บูรพา</span>
                </div>

                {/* Main Headline */}
                <h1 className="text-3xl sm:text-5xl lg:text-5xl font-extrabold text-darkbrown font-thai tracking-tight leading-tight">
                  วันนี้กินอะไรดี? <br />
                  <span className="bg-gradient-to-r from-brand-600 via-amber-500 to-brand-500 bg-clip-text text-transparent">
                    ให้เราช่วยสุ่มมื้ออร่อยให้คุณ
                  </span>
                </h1>

                {/* Subheadline */}
                <p className="max-w-2xl mx-auto lg:mx-0 text-sm sm:text-base text-stone-600 leading-relaxed font-normal">
                  เลิกเถียงกันในกลุ่ม สุ่มร้านเด็ดรอบหาดบางแสน หาดวอนนภา และรอบ ม.บูรพา พร้อมนำทาง Google Maps ทันที <span className="font-bold text-emerald-600">ใช้งานได้ทันที ไม่ต้องสมัครสมาชิกหรือ Login!</span>
                </p>
              </div>

              {/* Quick Filter & Spin Card (Hero Interactive Box) - White box starts right here */}
              <div className="bg-white p-5 sm:p-6 rounded-3xl border-2 border-orange-200/90 shadow-soft-xl text-left space-y-4 flex-1 flex flex-col justify-between">

                {/* Real location reference pill */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-stone-100 text-xs">
                  <div className="flex items-center gap-1.5 text-stone-600">
                    <MapPin className={`w-3.5 h-3.5 ${location.isGPS ? 'text-emerald-600 animate-pulse' : 'text-brand-500'}`} />
                    <span className="font-bold text-darkbrown">อ้างอิงหมุดจาก:</span>
                    <span className="font-bold text-brand-600">{location.name.split('(')[0]}</span>
                  </div>
                  <button
                    type="button"
                    disabled={gpsStatus === 'loading'}
                    onClick={() => {
                      soundFX.playClick();
                      requestGPS();
                    }}
                    className={`px-3 py-1 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-75 disabled:cursor-wait ${location.isGPS
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200'
                      }`}
                  >
                    {gpsStatus === 'loading' ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                        <span>กำลังดึงพิกัด GPS...</span>
                      </>
                    ) : location.isGPS ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>ใช้ตำแหน่งปัจจุบันอยู่</span>
                      </>
                    ) : (
                      <>
                        <LocateFixed className="w-3.5 h-3.5" />
                        <span>อ้างอิงตำแหน่งปัจจุบัน (GPS)</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Quick Vehicle Selectors - Stretched 3-Column Grid Flush to Right */}
                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-stone-600">การเดินทาง:</span>
                    <span className="text-[11px] text-stone-400 font-medium hidden sm:inline">กรองรัศมี & ที่จอดรถ</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.playClick();
                        setVehicle('walk');
                      }}
                      className={`py-2 px-1.5 sm:px-2 rounded-xl font-bold flex items-center justify-center gap-1 sm:gap-1.5 transition-all text-center ${filters.vehicle === 'walk'
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                        }`}
                    >
                      <Footprints className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">เดินเท้า (&le; 800 ม.)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.playClick();
                        setVehicle('bike');
                      }}
                      className={`py-2 px-1.5 sm:px-2 rounded-xl font-bold flex items-center justify-center gap-1 sm:gap-1.5 transition-all text-center ${filters.vehicle === 'bike'
                          ? 'bg-brand-600 text-white shadow-xs'
                          : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                        }`}
                    >
                      <Bike className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">มอเตอร์ไซค์ (&le; 3 กม.)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.playClick();
                        setVehicle('car');
                      }}
                      className={`py-2 px-1.5 sm:px-2 rounded-xl font-bold flex items-center justify-center gap-1 sm:gap-1.5 transition-all text-center ${filters.vehicle === 'car'
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                        }`}
                    >
                      <Car className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">รถยนต์ (มีที่จอดรถ)</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  {/* Category */}
                  <div>
                    <label className="block font-bold text-stone-700 mb-1.5">หมวดหมู่อาหาร:</label>
                    <select
                      value={filters.category}
                      onChange={(e) => updateFilter('category', e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50 font-medium focus:outline-none focus:border-brand-500 cursor-pointer"
                    >
                      <option value="all">ทุกหมวดหมู่อาหาร</option>
                      {categories.map((c) => (
                        <option key={c.category_id} value={c.category_slug}>
                          {c.category_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Budget */}
                  <div>
                    <label className="block font-bold text-stone-700 mb-1.5">งบประมาณต่อท่าน:</label>
                    <select
                      value={filters.budget}
                      onChange={(e) => updateFilter('budget', e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50 font-medium focus:outline-none focus:border-brand-500 cursor-pointer"
                    >
                      <option value="no_limit">ไม่จำกัดงบประมาณ</option>
                      <option value="under_50">ต่ำกว่า 50 ฿ (งบนิสิต)</option>
                      <option value="under_100">ต่ำกว่า 100 ฿ (สบายกระเป๋า)</option>
                      <option value="under_200">ต่ำกว่า 200 ฿ (ตามสั่งพิเศษ)</option>
                      <option value="under_300">ต่ำกว่า 300 ฿ (บุฟเฟต์/ซีฟู้ด)</option>
                    </select>
                  </div>

                  {/* Distance */}
                  <div>
                    <label className="block font-bold text-stone-700 mb-1.5">ระยะทาง:</label>
                    <select
                      value={filters.distance}
                      onChange={(e) => updateFilter('distance', Number(e.target.value))}
                      className="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50 font-medium focus:outline-none focus:border-brand-500 cursor-pointer"
                    >
                      <option value={0.5}>500 ม. (เดิน 5 นาที)</option>
                      <option value={1}>1 กม. (รอบ ม.บูรพา)</option>
                      <option value={2}>2 กม. (ขี่มอเตอร์ไซค์ 3 นาที)</option>
                      <option value={3}>3 กม. (หาดบางแสน)</option>
                      <option value={5}>5 กม. (หาดวอนนภา)</option>
                      <option value={10}>10 กม. (รวมเขาสามมุข-อ่างศิลา)</option>
                    </select>
                  </div>
                </div>

                {/* Direct Spin CTA Button */}
                <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
                  <button
                    onClick={handleSpinHome}
                    disabled={isSpinning}
                    className="w-full sm:flex-1 py-3.5 px-6 rounded-2xl bg-gradient-to-r from-brand-600 via-amber-600 to-brand-700 hover:from-brand-700 hover:to-amber-700 text-white font-extrabold text-sm sm:text-base shadow-lg shadow-brand-500/30 hover:scale-102 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {isSpinning ? (
                      <>
                        <RotateCw className="w-5 h-5 animate-spin text-white" />
                        <span>กำลังหมุนสุ่มร้าน...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-5 h-5 text-white" />
                        <span>หมุนวงล้อสุ่มเลยทันที!</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => {
                      soundFX.playClick();
                      setCurrentPage('filter');
                    }}
                    className="w-full sm:w-auto py-3.5 px-5 rounded-2xl border border-stone-200 hover:bg-stone-50 text-stone-700 font-bold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <SlidersHorizontal className="w-4 h-4 text-brand-500" />
                    <span>ตั้งค่าแบบละเอียด</span>
                  </button>
                </div>

                {/* Quick Situation Shortcuts - Stretched 3-Column Grid Flush to Right */}
                <div className="pt-2 border-t border-stone-100 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-stone-600 flex items-center gap-1">
                      <Zap className="w-3.5 h-3.5 text-brand-500" />
                      <span>สุ่มด่วนตามฟีล:</span>
                    </span>
                    <span className="text-[11px] text-stone-400 font-medium hidden sm:inline">แตะแล้วเริ่มสุ่มทันที</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1 sm:gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.playClick();
                        updateFilter('budget', 'under_100');
                        updateFilter('distance', 1);
                        updateFilter('category', 'all');
                        handleSpinHome();
                      }}
                      className="py-1.5 px-1 sm:px-2 rounded-xl bg-stone-50 hover:bg-brand-50 hover:text-brand-700 border border-stone-200 text-stone-700 font-semibold transition-all cursor-pointer flex items-center justify-center gap-1 text-center"
                      title="พักเที่ยงรีบกิน งบไม่เกิน 100 บาท รัศมี 1 กม."
                    >
                      <span className="truncate text-[11px] sm:text-xs">พักเที่ยง (&le; 100 ฿)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.playClick();
                        updateFilter('openNow', true);
                        updateFilter('lateNight', true);
                        updateFilter('budget', 'no_limit');
                        handleSpinHome();
                      }}
                      className="py-1.5 px-1 sm:px-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 font-bold transition-all flex items-center justify-center gap-1 shadow-2xs cursor-pointer text-center"
                      title="หิวรอบดึก คัดกรองเฉพาะร้านที่เปิดอยู่ตอนนี้"
                    >
                      <Moon className="w-3 h-3 text-indigo-600 shrink-0" />
                      <span className="truncate text-[11px] sm:text-xs">หิวรอบดึก (เปิดอยู่)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.playClick();
                        updateFilter('category', 'shabu-bbq');
                        handleSpinHome();
                      }}
                      className="py-1.5 px-1 sm:px-2 rounded-xl bg-stone-50 hover:bg-orange-50 hover:text-brand-700 border border-stone-200 text-stone-700 font-semibold transition-all cursor-pointer flex items-center justify-center gap-1 text-center"
                      title="ก๊วนเพื่อน ชาบู / หมูกระทะ / ปิ้งย่าง"
                    >
                      <span className="truncate text-[11px] sm:text-xs">ชาบู / หมูกระทะ</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Live Interactive Bangsaen Wheel (รูป 2) */}
            <div ref={wheelSectionRef} className="lg:col-span-6 flex flex-col">

              {/* Feature: Live Interactive Bangsaen Wheel on HomePage */}
              <div className="bg-white rounded-3xl p-5 sm:p-6 border-2 border-orange-200/90 shadow-soft-xl text-center flex-1 flex flex-col justify-between space-y-3 relative overflow-hidden">
                {/* Station Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-orange-100 gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-brand-600 via-amber-500 to-brand-500 text-white flex items-center justify-center shadow-xs shrink-0">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div className="text-left">
                      <h3 className="font-extrabold text-sm sm:text-base text-darkbrown font-thai">
                        วงล้อสุ่มร้านเด็ดบางแสน
                      </h3>
                      <p className="text-[11px] text-stone-500 font-thai">
                        {candidateCount > 0
                          ? `สุ่มจากทั้งหมด ${candidateCount} ร้านตรงตัวกรอง (แสดง ${Math.min(candidateCount, wheelSliceCount)} ร้านบนวงล้อ)`
                          : 'กำลังค้นหาร้านตามพิกัด...'}
                      </p>
                    </div>
                  </div>

                  {/* Approach 1, 2 & 3 Action Pills */}
                  {candidateCount > 0 && (
                    <div className="flex items-center gap-1.5 self-start sm:self-auto shrink-0 flex-wrap">
                      {/* 8 / 16 Slice Toggle (Approach 3) */}
                      <div className="flex items-center bg-stone-100 p-0.5 rounded-xl border border-stone-200">
                        <button
                          type="button"
                          onClick={() => {
                            soundFX.playClick();
                            setWheelSliceCount(8);
                          }}
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-bold font-thai transition-all cursor-pointer ${
                            wheelSliceCount === 8
                              ? 'bg-white text-darkbrown shadow-2xs'
                              : 'text-stone-500 hover:text-stone-800'
                          }`}
                          title="แสดง 8 ร้านบนวงล้อ"
                        >
                          8 ร้าน
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            soundFX.playClick();
                            setWheelSliceCount(16);
                          }}
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-bold font-thai transition-all cursor-pointer ${
                            wheelSliceCount === 16
                              ? 'bg-brand-500 text-white shadow-2xs'
                              : 'text-stone-500 hover:text-stone-800'
                          }`}
                          title="แสดง 16 ร้านบนวงล้อ (เต็มอิ่ม)"
                        >
                          16 ร้าน
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={handleShuffleWheel}
                        disabled={isSpinning}
                        className="px-2.5 py-1 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-[11px] font-thai flex items-center gap-1 transition-all cursor-pointer active:scale-95 disabled:opacity-50 shadow-2xs"
                        title="สลับสุ่มร้านใหม่บนวงล้อจาก 97 ร้าน"
                      >
                        <Shuffle className="w-3 h-3 text-amber-700" />
                        <span>สลับร้านบนวงล้อ</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          soundFX.playClick();
                          setShowAllCandidatesModal(true);
                        }}
                        className="px-2.5 py-1 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-[11px] font-thai flex items-center gap-1 transition-all cursor-pointer"
                        title="เปิดดูรายชื่อร้านอาหารทั้งหมดที่ตรงตามตัวกรองนี้"
                      >
                        <ListFilter className="w-3 h-3 text-stone-600" />
                        <span>ดูทั้ง {candidateCount} ร้าน</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Spinning Wheel */}
                <div className="flex justify-center -my-1">
                  <SpinningWheel
                    candidates={wheelCandidates.length > 0 ? wheelCandidates : (allRestaurants.length > 0 ? allRestaurants.slice(0, wheelSliceCount) : [])}
                    selectedWinner={selectedWinner}
                    isSpinning={isSpinning}
                    onSpinStart={handleSpinHome}
                    onSpinEnd={handleSpinEndHome}
                  />
                </div>

                {/* Under-Wheel Status & Controls (Constant height to preserve layout alignment) */}
                {hasRevealed && selectedWinner ? (
                  <div className="flex items-center justify-between pt-1 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.playClick();
                        setShowWinnerModal(true);
                      }}
                      className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-950 font-bold border border-amber-300 transition-all cursor-pointer text-left truncate max-w-[62%] group shadow-2xs"
                      title="แตะเพื่อเปิดดูผลสุ่มและนำทาง"
                    >
                      <Trophy className="w-4 h-4 text-amber-600 shrink-0 group-hover:scale-110 transition-transform" />
                      <span className="truncate">สุ่มได้: {selectedWinner.name}</span>
                      <span className="text-brand-600 underline text-[11px] shrink-0">(ดูผลสุ่ม)</span>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={handleSpinExcludeCurrent}
                        className="py-1.5 px-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-300 font-bold text-xs flex items-center gap-1 transition-all cursor-pointer active:scale-95"
                        title="สุ่มร้านอื่นโดยตัดร้านนี้ออกจากตัวเลือก"
                      >
                        <Shuffle className="w-3.5 h-3.5 text-amber-700" />
                        <span className="hidden sm:inline">สุ่มร้านอื่น</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSpinHome()}
                        className="py-1.5 px-3 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-700 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer active:scale-95"
                      >
                        <RotateCw className="w-3.5 h-3.5 text-brand-600" />
                        <span>สุ่มใหม่</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundFX.playClick();
                          setShowFullscreenBattle(true);
                        }}
                        className="p-1.5 rounded-xl hover:bg-stone-100 text-stone-400 hover:text-brand-600 transition-colors cursor-pointer"
                        title="โหมดดวล VS เต็มจอ"
                      >
                        <Swords className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between pt-1 text-xs text-stone-500">
                    <span>แตะปุ่มส้มตรงกลาง หรือปุ่มหมุนวงล้อเพื่อเริ่มสุ่ม</span>
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.playClick();
                        setShowFullscreenBattle(true);
                      }}
                      className="text-brand-600 hover:text-brand-700 hover:underline font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Swords className="w-3.5 h-3.5 text-brand-500" />
                      <span>โหมดดวล VS เต็มจอ</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Secondary Row: Dish Roulette Teaser Widget (Left) & Bangsaen Highlights (Right) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">

            {/* Left Column: Interactive Food Roulette Teaser Widget */}
            <div className="lg:col-span-6 flex flex-col">
              <div className="relative rounded-3xl p-5 sm:p-6 bg-gradient-to-br from-amber-500/10 via-brand-50 to-cream border-2 border-amber-300/80 shadow-soft-xl flex-1 flex flex-col justify-between space-y-4 text-left">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-brand-500 text-white flex items-center justify-center shadow-xs">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-sm text-darkbrown font-thai">
                        สุ่มไอเดียเมนูเด็ด (346 เมนูจาก 100 ร้าน)
                      </h3>
                      <p className="text-[11px] text-stone-500">
                        เลือกดูจานที่อยากกินก่อน แล้วกดสุ่มร้านอาหารที่มีเมนูนี้ได้ทันที
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-brand-600 text-white font-bold uppercase tracking-wider">
                    {BANGSAEN_DISHES_DATASET.length}+ Dishes
                  </span>
                </div>

                {/* Animated Dish Reveal Box */}
                <div className={`p-4 sm:p-6 rounded-2xl bg-white border border-amber-200 shadow-soft text-center space-y-2 transition-all duration-300 my-auto ${isTeaserRolling ? 'scale-98 bg-amber-50/50' : 'scale-100'
                  }`}>
                  <div className="flex items-center justify-center gap-1.5 flex-wrap">
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-cream text-brand-700 border border-amber-200 inline-block">
                      {currentTeaser.tag}
                    </span>
                    {(currentTeaser as any).restaurantHint && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100/80 text-amber-900 border border-amber-200 inline-block">
                        ร้านแนะนำ: {(currentTeaser as any).restaurantHint}
                      </span>
                    )}
                  </div>
                  <h4 className="text-xl sm:text-2xl font-extrabold text-darkbrown font-thai leading-snug">
                    {currentTeaser.name}
                  </h4>
                  <p className="text-xs text-stone-500 font-medium">
                    งบประมาณโดยเฉลี่ย: <strong className="text-brand-600">{currentTeaser.price}</strong>
                  </p>
                </div>

                {/* Teaser Actions */}
                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={handleRollTeaser}
                    disabled={isTeaserRolling}
                    className="flex-1 py-3 px-4 rounded-2xl bg-gradient-to-r from-amber-500 to-brand-600 hover:from-amber-600 hover:to-brand-700 text-white font-extrabold text-xs shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-70"
                  >
                    <Sparkles className={`w-3.5 h-3.5 ${isTeaserRolling ? 'animate-spin' : ''}`} />
                    <span>{isTeaserRolling ? 'กำลังหมุนสุ่มจาน...' : 'แตะเพื่อลองหมุนสุ่มจานนี้!'}</span>
                  </button>

                  <button
                    onClick={() => handleTeaserSelect(currentTeaser.category)}
                    className="py-3 px-4 rounded-2xl bg-white hover:bg-stone-50 text-darkbrown border border-amber-300 font-bold text-xs shadow-xs transition-all flex items-center gap-1 cursor-pointer shrink-0"
                    title="ไปหมุนวงล้อเลือกร้านที่ขายเมนูนี้"
                  >
                    <span>สุ่มร้านเมนูนี้</span>
                    <ArrowRight className="w-3.5 h-3.5 text-brand-600" />
                  </button>
                </div>
              </div>
            </div>

            {/* Right Column: Auto-sliding Bangsaen Food Carousel */}
            <div className="lg:col-span-6 flex flex-col">

              {/* Auto-sliding Bangsaen Food Carousel */}
              <div
                onMouseEnter={() => setIsCarouselHovered(true)}
                onMouseLeave={() => setIsCarouselHovered(false)}
                onTouchStart={() => setIsCarouselHovered(true)}
                onTouchEnd={() => setIsCarouselHovered(false)}
                className="relative rounded-3xl overflow-hidden shadow-soft-xl border border-stone-200/80 flex-1 min-h-[260px] aspect-[16/10] lg:aspect-auto group select-none"
              >
                {/* Slides with Cross-Fade Transitions */}
                {BANGSAEN_CAROUSEL_SLIDES.map((slide, idx) => (
                  <div
                    key={slide.id}
                    className={`absolute inset-0 transition-all duration-700 ease-in-out ${idx === currentSlide
                        ? 'opacity-100 scale-100 z-10'
                        : 'opacity-0 scale-105 z-0 pointer-events-none'
                      }`}
                  >
                    <img
                      src={slide.image}
                      alt={slide.title}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-darkbrown/95 via-darkbrown/40 to-black/30 pointer-events-none" />

                    {/* Top Content Bar */}
                    <div className="absolute top-3.5 inset-x-3.5 flex items-center justify-between text-white z-20">
                      <span className="text-[11px] font-extrabold px-3 py-1 rounded-full bg-darkbrown/80 backdrop-blur-md text-amber-300 border border-amber-300/30 shadow-xs">
                        {slide.tag}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-black/50 backdrop-blur-md text-stone-200">
                        {idx + 1} / {BANGSAEN_CAROUSEL_SLIDES.length}
                      </span>
                    </div>

                    {/* Bottom Caption & Action */}
                    <div className="absolute bottom-3.5 inset-x-3.5 text-white z-20 space-y-1.5">
                      <h4 className="font-extrabold text-base sm:text-lg font-thai leading-snug line-clamp-1 drop-shadow-sm">
                        {slide.title}
                      </h4>
                      <p className="text-xs text-stone-200 line-clamp-1 leading-relaxed drop-shadow-xs">
                        {slide.description}
                      </p>

                      <div className="pt-1 flex items-center justify-between">
                        <button
                          onClick={() => {
                            soundFX.playClick();
                            updateFilter('category', slide.categorySlug);
                            setCurrentPage('random');
                          }}
                          className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-brand-600 to-amber-600 hover:from-brand-700 hover:to-amber-700 text-white font-extrabold text-xs shadow-sm flex items-center gap-1.5 transition-all cursor-pointer"
                        >
                          <Sparkles className="w-3 h-3 text-white" />
                          <span>สุ่มอาหารหมวดนี้ ({slide.categoryName})</span>
                        </button>

                        {/* Interactive Dot Indicators */}
                        <div className="flex items-center gap-1.5 bg-black/30 backdrop-blur-md px-2 py-1 rounded-full">
                          {BANGSAEN_CAROUSEL_SLIDES.map((_, dotIdx) => (
                            <button
                              key={dotIdx}
                              onClick={(e) => {
                                e.stopPropagation();
                                soundFX.playClick();
                                setCurrentSlide(dotIdx);
                              }}
                              className={`transition-all duration-300 rounded-full cursor-pointer ${dotIdx === currentSlide
                                  ? 'w-5 h-2 bg-amber-400'
                                  : 'w-2 h-2 bg-white/40 hover:bg-white'
                                }`}
                              title={`สไลด์ที่ ${dotIdx + 1}`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Left Navigation Arrow */}
                <button
                  type="button"
                  onClick={handlePrevSlide}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 z-30 p-2 rounded-full bg-black/40 hover:bg-black/70 text-white backdrop-blur-md transition-all opacity-0 group-hover:opacity-100 cursor-pointer shadow-md"
                  title="สไลด์ก่อนหน้า"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                {/* Right Navigation Arrow */}
                <button
                  type="button"
                  onClick={handleNextSlide}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 z-30 p-2 rounded-full bg-black/40 hover:bg-black/70 text-white backdrop-blur-md transition-all opacity-0 group-hover:opacity-100 cursor-pointer shadow-md"
                  title="สไลด์ถัดไป"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

            </div>

          </div>
        </div>
      </section>

      {/* Popular Food Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between mb-8">
          <div>
            <span className="text-xs font-bold text-brand-600 uppercase tracking-wider block mb-1">
              หมวดหมู่อาหารยอดนิยม
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-darkbrown font-thai">
              อยากกินแนวไหน เลือกได้เลย
            </h2>
          </div>
          <button
            onClick={() => {
              soundFX.playClick();
              setCurrentPage('explore');
            }}
            className="text-xs sm:text-sm font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1 transition-colors"
          >
            <span>ดูทั้งหมดบนแผนที่</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          {categories.map((cat) => {
            const Icon = getCategoryIcon(cat.category_slug);
            return (
              <div
                key={cat.category_id}
                onClick={() => handleCategoryClick(cat.category_slug)}
                className="group p-4 rounded-3xl bg-white border border-orange-100 hover:border-brand-300 shadow-soft hover:shadow-soft-lg hover:-translate-y-1 transition-all duration-300 cursor-pointer flex flex-col items-center text-center space-y-2 relative overflow-hidden"
              >
                <div className="w-12 h-12 rounded-2xl bg-cream group-hover:bg-brand-500 group-hover:text-white text-brand-600 flex items-center justify-center transition-colors shadow-inner">
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-sm text-darkbrown font-thai group-hover:text-brand-600 transition-colors">
                  {cat.category_name.split('/')[0]}
                </h3>
                <p className="text-[11px] text-stone-400 line-clamp-1">
                  {cat.description}
                </p>
                <span className="text-[10px] font-bold text-brand-600 bg-brand-50 group-hover:bg-brand-600 group-hover:text-white px-2.5 py-0.5 rounded-full transition-colors flex items-center gap-1 mt-1">
                  <span>แตะเพื่อเริ่มสุ่มหมวดนี้</span>
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Featured & All Restaurants in Bangsaen */}
      <section ref={restaurantSectionRef} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                {isViewingAll ? 'คลังร้านอาหารบางแสนทั้งหมด คัดสรรคุณภาพ' : 'แนะนำโดยชาวบางแสน & นิสิต ม.บูรพา'}
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-darkbrown font-thai">
              {isViewingAll
                ? `ร้านอาหารทั้งหมดในบางแสน (${filteredAndSortedRestaurants.length} ร้าน)`
                : 'ร้านเด็ดบางแสน ที่ต้องลองสักครั้ง'}
            </h2>
            {isViewingAll && (
              <p className="text-xs text-stone-500 mt-1">
                เลือกร้านอาหารที่ถูกใจ กดดูเมนูเด็ด งบประมาณ และเปิดนำทาง Google Maps ได้ทันที
              </p>
            )}
          </div>

          <button
            onClick={handleToggleViewAll}
            className={`text-xs sm:text-sm font-extrabold flex items-center gap-1.5 transition-all cursor-pointer group shrink-0 px-4 py-2 rounded-2xl ${isViewingAll
                ? 'bg-stone-100 hover:bg-stone-200 text-stone-700 border border-stone-200'
                : 'text-brand-600 hover:text-brand-700 bg-brand-50 hover:bg-brand-100 border border-brand-200/60'
              }`}
            title={isViewingAll ? 'ย่อเหลือ 6 ร้านแนะนำ' : 'เปิดดูร้านอาหารทั้งหมดเป็นรายร้าน'}
          >
            <span>{isViewingAll ? 'ย่อเหลือ 6 ร้านแนะนำ' : `ดูร้านทั้งหมด (${allRestaurants.length || 100} ร้าน)`}</span>
            {isViewingAll ? (
              <ChevronUp className="w-4 h-4 group-hover:-translate-y-0.5 transition-transform" />
            ) : (
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            )}
          </button>
        </div>

        {/* Filter and Search Toolbar when in View All mode */}
        {isViewingAll && (
          <div className="bg-white p-4 sm:p-5 rounded-3xl border border-orange-100 shadow-soft mb-8 space-y-3.5">
            <div className="flex flex-col sm:flex-row items-center gap-3">
              {/* Search input */}
              <div className="relative flex-1 w-full">
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={restaurantSearch}
                  onChange={(e) => {
                    setRestaurantSearch(e.target.value);
                    setDisplayLimit(Math.max(24, allRestaurants.length || 100));
                  }}
                  placeholder="ค้นหาร้านอาหาร หรือเมนู เช่น กะเพรา, ซีฟู้ด, ส้มตำ, ข้าวต้ม, ชาบู..."
                  className="w-full pl-10 pr-9 py-2.5 rounded-2xl bg-stone-50 border border-stone-200 text-xs sm:text-sm font-medium focus:outline-none focus:border-brand-500 focus:bg-white transition-all"
                />
                {restaurantSearch && (
                  <button
                    onClick={() => setRestaurantSearch('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 p-0.5"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Sort by */}
              <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
                <span className="text-xs font-bold text-stone-500 whitespace-nowrap">เรียงตาม:</span>
                <select
                  value={restaurantSort}
                  onChange={(e) => setRestaurantSort(e.target.value as any)}
                  className="p-2.5 px-3 rounded-2xl border border-stone-200 bg-stone-50 text-xs font-bold text-darkbrown focus:outline-none focus:border-brand-500 cursor-pointer w-full sm:w-auto"
                >
                  <option value="recommended">แนะนำสำหรับคุณ</option>
                  <option value="rating">เรตติ้งสูงสุด (4.5+ ดาว)</option>
                  <option value="reviews">รีวิวมากที่สุด</option>
                  <option value="budget">ราคาประหยัดที่สุด</option>
                </select>
              </div>
            </div>

            {/* Category horizontal filter pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none pt-1 border-t border-stone-100">
              <button
                onClick={() => {
                  soundFX.playClick();
                  setRestaurantCategory('all');
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 transition-all cursor-pointer ${restaurantCategory === 'all'
                    ? 'bg-brand-600 text-white shadow-xs'
                    : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                  }`}
              >
                ทั้งหมด ({allRestaurants.length || 100})
              </button>
              {categories.map((c) => (
                <button
                  key={c.category_id}
                  onClick={() => {
                    soundFX.playClick();
                    setRestaurantCategory(c.category_slug);
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 transition-all cursor-pointer ${restaurantCategory === c.category_slug
                      ? 'bg-brand-600 text-white shadow-xs'
                      : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                    }`}
                >
                  {c.category_name.split('/')[0]}
                </button>
              ))}
            </div>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-80 rounded-3xl bg-stone-100 animate-pulse" />
            ))}
          </div>
        ) : filteredAndSortedRestaurants.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 sm:p-10 border border-orange-100 text-center space-y-3">
            <Utensils className="w-10 h-10 text-stone-400 mx-auto" />
            <h3 className="font-bold text-base text-darkbrown font-thai">ไม่พบร้านอาหารที่ตรงกับคำค้นหาหรือเงื่อนไข</h3>
            <p className="text-xs text-stone-500 max-w-sm mx-auto leading-relaxed">
              ลองเปลี่ยนคำค้นหา หรือกดปุ่มด้านล่างเพื่อแสดงร้านอาหารทั้งหมดในบางแสน
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  soundFX.playClick();
                  setRestaurantSearch('');
                  setRestaurantCategory('all');
                }}
                className="px-4 py-2 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-700 font-bold text-xs transition-colors"
              >
                ล้างคำค้นหาและหมวดหมู่
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFX.playClick();
                  selectPreset('buu');
                  setRestaurantSearch('');
                  setRestaurantCategory('all');
                }}
                className="px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs transition-colors flex items-center gap-1.5"
              >
                <MapPin className="w-3.5 h-3.5 text-brand-500" />
                <span>ปักหมุดกลับ ม.บูรพา</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {(isViewingAll
                ? filteredAndSortedRestaurants.slice(0, displayLimit)
                : (featuredRestaurants.length > 0 ? featuredRestaurants.slice(0, 6) : allRestaurants.slice(0, 6))
              ).map((restaurant) => (
                <RestaurantCard
                  key={restaurant.restaurant_id}
                  restaurant={restaurant}
                  onViewDetails={onViewDetails}
                />
              ))}
            </div>

            {/* Bottom Controls */}
            <div className="pt-2 text-center flex flex-col sm:flex-row items-center justify-center gap-3">
              {isViewingAll ? (
                <>
                  {displayLimit < filteredAndSortedRestaurants.length && (
                    <button
                      onClick={() => {
                        soundFX.playClick();
                        setDisplayLimit((prev) => Math.min(prev + 12, filteredAndSortedRestaurants.length));
                      }}
                      className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-cream hover:bg-orange-100 text-brand-700 font-bold text-xs border border-orange-200 transition-all shadow-2xs cursor-pointer"
                    >
                      <span>โหลดแสดงร้านเพิ่มอีก (+12 ร้าน)</span>
                    </button>
                  )}
                  {displayLimit < filteredAndSortedRestaurants.length && (
                    <button
                      onClick={() => {
                        soundFX.playClick();
                        setDisplayLimit(filteredAndSortedRestaurants.length);
                      }}
                      className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs border border-stone-200 transition-all cursor-pointer"
                    >
                      <span>แสดงครบทั้งหมด ({filteredAndSortedRestaurants.length} ร้าน)</span>
                    </button>
                  )}
                  <button
                    onClick={handleToggleViewAll}
                    className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs border border-stone-200 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ChevronUp className="w-4 h-4" />
                    <span>ย่อแสดงเฉพาะ 6 ร้านแนะนำ</span>
                  </button>
                  <button
                    onClick={() => {
                      soundFX.playClick();
                      setRadiusKm(10);
                      setCurrentPage('explore');
                    }}
                    className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-gradient-to-r from-brand-600 to-amber-600 hover:from-brand-700 hover:to-amber-700 text-white font-extrabold text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Compass className="w-4 h-4" />
                    <span>เปิดดูตำแหน่งบนแผนที่ Google Maps</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={handleToggleViewAll}
                    className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-gradient-to-r from-brand-600 to-amber-600 hover:from-brand-700 hover:to-amber-700 text-white font-extrabold text-xs sm:text-sm shadow-md shadow-brand-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>ดูร้านทั้งหมด ({allRestaurants.length || 100} ร้าน ให้เลือกแบบการ์ด)</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      soundFX.playClick();
                      setRadiusKm(10);
                      setCurrentPage('explore');
                    }}
                    className="w-full sm:w-auto px-6 py-3.5 rounded-2xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 font-bold text-xs sm:text-sm shadow-2xs transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Compass className="w-4 h-4 text-brand-600" />
                    <span>เปิดดูตำแหน่งทั้งหมดบนแผนที่</span>
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </section>

      {/* How it works */}
      <section className="bg-cream/60 py-16 border-y border-orange-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-xl mx-auto mb-12">
            <span className="text-xs font-bold text-brand-600 uppercase tracking-wider block mb-1">
              ง่ายและไวใน 3 ขั้นตอน
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-darkbrown font-thai">
              วิธีการใช้งาน กินไรดี บางแสน?
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-6 rounded-3xl bg-white border border-orange-100 shadow-soft text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-600 font-extrabold text-lg flex items-center justify-center mx-auto shadow-inner">
                1
              </div>
              <h3 className="font-bold text-base text-darkbrown font-thai">เลือกความต้องการ & งบ</h3>
              <p className="text-xs text-stone-500 leading-relaxed">
                กำหนดหมวดหมู่ เช่น ชาบู ซีฟู้ด ก๋วยเตี๋ยว งบต่อนิสิต และระยะทางจากหาดหรือ ม.บูรพา
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-white border border-orange-100 shadow-soft text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 font-extrabold text-lg flex items-center justify-center mx-auto shadow-inner">
                2
              </div>
              <h3 className="font-bold text-base text-darkbrown font-thai">หมุนวงล้อสุ่มดวงกิน</h3>
              <p className="text-xs text-stone-500 leading-relaxed">
                กดสุ่มด้วยอัลกอริทึมที่ยุติธรรม หรือเลือกโหมดฉลาดที่ให้น้ำหนักร้านเรตติ้งสูง
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-white border border-orange-100 shadow-soft text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 font-extrabold text-lg flex items-center justify-center mx-auto shadow-inner">
                3
              </div>
              <h3 className="font-bold text-base text-darkbrown font-thai">กดนำทาง Google Maps</h3>
              <p className="text-xs text-stone-500 leading-relaxed">
                ดูพิกัด เวลาเปิดปิด เบอร์โทร แล้วกดนำทางตรงไปยังร้านอาหารได้ทันที
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Banner Call to Action */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative rounded-3xl bg-gradient-to-r from-brand-500 via-amber-500 to-orange-600 p-8 sm:p-12 text-white shadow-xl overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl text-center md:text-left">
            <h3 className="text-2xl sm:text-3xl font-extrabold font-thai">
              พร้อมสุ่มมื้ออร่อยของคุณแล้วหรือยัง?
            </h3>
            <p className="text-sm text-white/90">
              ไม่ต้องคิดเยอะ ไม่ต้องสมัครสมาชิก ให้ระบบของเราสุ่มร้านเด็ดบางแสนให้คุณทันที!
            </p>
          </div>
          <button
            onClick={handleStartRandom}
            className="px-8 py-4 rounded-2xl bg-white text-brand-600 hover:bg-cream font-extrabold text-base shadow-lg hover:scale-105 active:scale-95 transition-all shrink-0 flex items-center gap-2"
          >
            <Sparkles className="w-5 h-5 text-brand-500" />
            <span>เริ่มสุ่มมื้อนี้เลย!</span>
          </button>
        </div>
      </section>

      {/* Fullscreen VS Battle Arena Modal */}
      <BattleFullscreenModal
        isOpen={showFullscreenBattle}
        onClose={() => setShowFullscreenBattle(false)}
        restaurants={allRestaurants.length > 0 ? allRestaurants : wheelCandidates}
        onViewDetails={onViewDetails}
      />

      {/* Homepage Winner Celebration Modal (Zero CLS & Keeps Hero Columns Permanently Aligned) */}
      {showWinnerModal && selectedWinner && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-stone-950/80 backdrop-blur-md animate-fadeIn overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-5 sm:p-7 shadow-2xl relative border-2 border-brand-500 space-y-4 animate-scaleUp text-left">
            {/* Close Button */}
            <button
              type="button"
              onClick={() => setShowWinnerModal(false)}
              className="absolute top-4 right-4 p-2 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-600 transition-colors cursor-pointer"
              title="ปิดหน้าต่าง (Esc)"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Header Celebration Pill */}
            <div className="flex items-center gap-3 pr-8">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-500 to-brand-500 text-white flex items-center justify-center shadow-md shadow-brand-500/20 shrink-0">
                <Trophy className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-brand-600 block">
                  ร้านที่คุณสุ่มได้! • ยินดีด้วยมื้อนี้กินร้านนี้เลย
                </span>
                <h3 className="text-xl sm:text-2xl font-black text-darkbrown font-thai leading-snug line-clamp-1">
                  {selectedWinner.name}
                </h3>
              </div>
            </div>

            {/* Photo Banner */}
            <div className="relative h-48 sm:h-56 rounded-2xl overflow-hidden bg-stone-100 border border-stone-200 shadow-inner">
              <img
                src={selectedWinner.photo_url || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600&auto=format&fit=crop'}
                alt={selectedWinner.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-darkbrown/85 via-transparent to-transparent pointer-events-none" />

              <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-black/60 backdrop-blur-md text-white text-xs font-bold">
                {selectedWinner.category_name}
              </div>

              <div className="absolute bottom-3 inset-x-3 flex items-center justify-between text-xs text-white">
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-black/60 backdrop-blur-md text-amber-300 font-extrabold">
                  <Star className="w-3.5 h-3.5 fill-current" />
                  <span>{selectedWinner.rating.toFixed(1)}</span>
                  <span className="text-stone-300 font-normal">({selectedWinner.user_ratings_total || 50}+ รีวิว)</span>
                </div>
                <span className="px-2.5 py-1 rounded-xl bg-black/60 backdrop-blur-md text-emerald-300 font-bold">
                  {selectedWinner.verified_price_min
                    ? `${selectedWinner.verified_price_min} - ${selectedWinner.verified_price_max} ฿`
                    : 'งบสบายกระเป๋า'}
                </span>
              </div>
            </div>

            {/* Address & Real Distance */}
            <div className="p-3 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-1 text-xs">
              <div className="flex items-start gap-1.5 text-stone-700">
                <MapPin className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
                <span className="font-medium line-clamp-1">{selectedWinner.address}</span>
              </div>
              {selectedWinner.distance_km !== undefined && (
                <div className="pl-5 text-amber-800 font-bold">
                  ระยะทางจริง: {formatDistance(selectedWinner.distance_km)}
                </div>
              )}
            </div>

            {/* Primary Navigation & Ride-Hailing CTAs & Share Card */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
              <a
                href={getGoogleMapsDirUrl(selectedWinner)}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2.5 px-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-extrabold text-xs shadow-md flex items-center justify-center gap-1.5 transition-all text-center"
              >
                <Navigation className="w-4 h-4" />
                <span>นำทาง Google Maps</span>
              </a>

              <button
                type="button"
                onClick={() => {
                  const text = `${selectedWinner.name} ${selectedWinner.address}`;
                  navigator.clipboard.writeText(text);
                  setCopiedAddress(true);
                  setTimeout(() => setCopiedAddress(false), 2000);
                }}
                className="py-2.5 px-3 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                title="คัดลอกที่อยู่ไปเรียกรถ Grab หรือ Bolt"
              >
                {copiedAddress ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-brand-600" />}
                <span>{copiedAddress ? 'คัดลอกที่อยู่แล้ว' : 'คัดลอกไปเรียกรถ'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundFX.playClick();
                  setShareCardRestaurant(selectedWinner);
                }}
                className="py-2.5 px-3 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-900 border border-purple-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                title="สร้างรูปการ์ดสวยงามสำหรับแชร์ลง Instagram Story หรือ LINE"
              >
                <Share2 className="w-4 h-4 text-purple-600" />
                <span>แชร์ลง IG / LINE</span>
              </button>
            </div>

            {/* Secondary Actions: Detail Modal, Exclude & Re-spin, Normal Re-spin */}
            <div className="pt-2 border-t border-stone-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  setShowWinnerModal(false);
                  onViewDetails(selectedWinner);
                }}
                className="py-2.5 px-3.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-darkbrown font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer w-full sm:w-auto"
              >
                <Utensils className="w-3.5 h-3.5 text-brand-600" />
                <span>ดูรายละเอียดร้าน & รีวิว</span>
              </button>

              <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={handleSpinExcludeCurrent}
                  className="py-2.5 px-3.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-300 font-bold flex items-center justify-center gap-1.5 shadow-2xs transition-all cursor-pointer active:scale-95 text-center"
                  title="สุ่มร้านใหม่โดยตัดร้านนี้ออกจากตัวเลือก"
                >
                  <Shuffle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                  <span className="truncate">สุ่มร้านอื่น (ไม่เอาร้านนี้)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowWinnerModal(false);
                    handleSpinHome();
                  }}
                  className="py-2.5 px-4 rounded-xl bg-gradient-to-r from-brand-600 to-amber-500 hover:from-brand-700 hover:to-amber-600 text-white font-extrabold flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer active:scale-95 text-center"
                >
                  <RotateCw className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">หมุนสุ่มใหม่อีกรอบ!</span>
                </button>
              </div>
            </div>

          </div>
        </div>,
        document.body
      )}

      {/* Share Card Modal for Instagram Story & LINE */}
      {shareCardRestaurant && (
        <ShareCardModal
          restaurant={shareCardRestaurant}
          onClose={() => setShareCardRestaurant(null)}
        />
      )}

      {/* All Candidates Modal (Transparency & Approach 1) */}
      {showAllCandidatesModal && createPortal(
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-3 sm:p-4 bg-stone-950/85 backdrop-blur-md animate-fadeIn overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl relative border border-orange-100 my-auto animate-scaleUp text-left">
            {/* Header */}
            <div className="p-4 sm:p-5 border-b border-stone-100 flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base sm:text-lg font-extrabold text-darkbrown font-thai">
                    ร้านอาหารที่ตรงตามเงื่อนไขทั้งหมด ({candidates.length} ร้าน)
                  </h3>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold font-thai">
                    สุ่มจากทั้งหมด 100%
                  </span>
                </div>
                <p className="text-xs text-stone-500 font-thai mt-1">
                  ทุกร้านในรายชื่อนี้มีสิทธิ์ถูกสุ่มติดเท่าเทียมกัน (วงล้อด้านหน้าจะดึง 8 ร้านมาเป็นภาพแอนิเมชัน)
                </p>
              </div>
              <button
                onClick={() => setShowAllCandidatesModal(false)}
                className="p-1.5 rounded-full hover:bg-stone-100 text-stone-500 transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* List */}
            <div className="p-3 sm:p-4 overflow-y-auto space-y-2 flex-1 divide-y divide-stone-100">
              {candidates.map((c, i) => (
                <div
                  key={c.restaurant_id || c.place_id}
                  onClick={() => {
                    setShowAllCandidatesModal(false);
                    onViewDetails(c);
                  }}
                  className="pt-2.5 first:pt-0 flex items-center justify-between gap-3 p-2 rounded-2xl hover:bg-orange-50/60 cursor-pointer transition-colors group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 h-6 rounded-full bg-orange-100 text-brand-700 font-extrabold text-xs flex items-center justify-center shrink-0">
                      {i + 1}
                    </span>
                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-stone-100 shrink-0 border border-stone-200">
                      <img
                        src={c.photo_url || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=100&auto=format&fit=crop'}
                        alt={c.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-darkbrown font-thai truncate group-hover:text-brand-600 transition-colors">
                        {c.name}
                      </p>
                      <p className="text-xs text-stone-500 truncate">
                        {c.category_name} • ห่าง {c.distance_km ? `${c.distance_km.toFixed(1)} กม.` : 'บางแสน'}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="flex items-center gap-1 text-xs font-bold text-amber-500 justify-end">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span>{c.rating.toFixed(1)}</span>
                    </div>
                    <span className="text-[11px] text-stone-500 font-medium block">
                      {c.verified_price_min ? `${c.verified_price_min}-${c.verified_price_max} ฿` : '฿ ตามสั่ง'}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Footer */}
            <div className="p-3.5 sm:p-4 border-t border-stone-100 bg-stone-50 rounded-b-3xl flex justify-between items-center text-xs">
              <span className="text-stone-500 font-medium">แตะที่ร้านเพื่อดูเมนูแนะนำและนำทาง</span>
              <button
                onClick={() => setShowAllCandidatesModal(false)}
                className="px-5 py-2 rounded-xl bg-darkbrown hover:bg-stone-800 text-white font-bold cursor-pointer"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

    </div>
  );
};
