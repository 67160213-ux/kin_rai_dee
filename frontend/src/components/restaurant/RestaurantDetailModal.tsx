import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import confetti from 'canvas-confetti';
import {
  X,
  Star,
  MapPin,
  Phone,
  Clock,
  Car,
  Navigation,
  Heart,
  Share2,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Sparkles,
  Utensils,
  Dices,
  Image,
  Copy,
  Check,
} from 'lucide-react';
import { Restaurant } from '../../types';
import { useFavorites } from '../../context/FavoritesContext';
import { soundFX } from '../../services/sound';
import { getGoogleMapsDirUrl } from '../../utils/mapUtils';
import { getSignatureDishes } from '../../services/dishService';
import { ShareCardModal } from './ShareCardModal';

interface RestaurantDetailModalProps {
  restaurant: Restaurant | null;
  onClose: () => void;
}

export const RestaurantDetailModal: React.FC<RestaurantDetailModalProps> = ({ restaurant, onClose }) => {
  const { isFavorite, toggleFavorite } = useFavorites();
  const [copied, setCopied] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState(false);
  const [selectedDish, setSelectedDish] = useState<string | null>(null);
  const [isDishRolling, setIsDishRolling] = useState(false);
  const [showStoryModal, setShowStoryModal] = useState(false);

  // Lock body scroll and close on Escape key only when restaurant is open
  useEffect(() => {
    if (!restaurant) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow || '';
    };
  }, [restaurant, onClose]);

  const handleCopyAddress = () => {
    if (!restaurant) return;
    soundFX.playClick();
    const addressToCopy = `${restaurant.name} ${restaurant.address}`;
    navigator.clipboard.writeText(addressToCopy);
    setCopiedAddress(true);
    setTimeout(() => setCopiedAddress(false), 2500);
  };

  if (!restaurant) return null;

  const favorite = isFavorite(restaurant.place_id);
  const dishes = getSignatureDishes(restaurant);

  const handleRandomDish = () => {
    soundFX.playClick();
    setIsDishRolling(true);

    let counter = 0;
    const interval = setInterval(() => {
      const tempIndex = Math.floor(Math.random() * dishes.length);
      setSelectedDish(dishes[tempIndex]);
      soundFX.playTick();
      counter++;

      if (counter >= 10) {
        clearInterval(interval);
        const finalDish = dishes[Math.floor(Math.random() * dishes.length)];
        setSelectedDish(finalDish);
        setIsDishRolling(false);
        soundFX.playWin();
        try {
          confetti({
            particleCount: 80,
            spread: 70,
            origin: { y: 0.6 },
          });
        } catch {}
      }
    }, 80);
  };

  const handleToggleFavorite = () => {
    soundFX.playClick();
    toggleFavorite(restaurant);
  };

  const handleShare = async () => {
    soundFX.playClick();
    const shareText = `กินไรดี บางแสน แนะนำร้าน: ${restaurant.name} (${restaurant.category_name}) เรตติ้ง ${restaurant.rating} ดาว!`;
    const shareUrl = window.location.href;

    if (navigator.share) {
      try {
        await navigator.share({
          title: restaurant.name,
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }

    // Fallback clipboard copy
    navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const openGoogleMaps = () => {
    soundFX.playClick();
    const url = getGoogleMapsDirUrl(restaurant);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return createPortal(
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-stone-950/80 backdrop-blur-md animate-fadeIn">
      <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl relative border border-orange-100 text-left">
        
        {/* Modal Header Image */}
        <div className="relative aspect-[16/9] w-full bg-stone-100 overflow-hidden">
          <img
            src={restaurant.photo_url || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&auto=format&fit=crop'}
            alt={restaurant.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2.5 rounded-full bg-white/80 hover:bg-white text-darkbrown backdrop-blur-md shadow-md transition-all"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Title overlay */}
          <div className="absolute bottom-4 left-6 right-6 text-white">
            <span className="px-3 py-1 rounded-full bg-brand-500 text-white text-xs font-semibold mb-2 inline-block">
              {restaurant.category_name || 'อาหารทั่วไป'}
            </span>
            <h2 className="text-2xl md:text-3xl font-extrabold font-thai leading-tight drop-shadow-sm">
              {restaurant.name}
            </h2>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 md:p-8 space-y-6">
          
          {/* Rating, Distance, Status Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-6 border-b border-stone-100">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 bg-amber-50 border border-amber-200 text-amber-600 px-3 py-1.5 rounded-xl font-bold text-sm">
                <Star className="w-4 h-4 fill-current" />
                <span>{restaurant.rating.toFixed(1)}</span>
                <span className="text-stone-400 font-normal">({restaurant.user_ratings_total.toLocaleString()} รีวิว)</span>
              </div>

              {restaurant.distance_km !== undefined && (
                <div className="flex items-center gap-1 text-xs font-bold text-stone-700 bg-stone-100 px-3 py-1.5 rounded-xl">
                  <MapPin className="w-3.5 h-3.5 text-brand-500" />
                  <span>
                    {restaurant.distance_km < 1
                      ? `ห่าง ${Math.round(restaurant.distance_km * 1000)} ม.`
                      : `ห่าง ${restaurant.distance_km} กม.`}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`text-xs font-semibold px-3 py-1.5 rounded-xl flex items-center gap-1.5 ${
                  restaurant.is_open_now !== false
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-stone-100 text-stone-500'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>{restaurant.is_open_now !== false ? 'เปิดให้บริการอยู่' : 'ปิดให้บริการ'}</span>
              </span>
              
              {restaurant.has_parking && (
                <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 flex items-center gap-1.5">
                  <Car className="w-3.5 h-3.5" />
                  <span>มีที่จอดรถ</span>
                </span>
              )}
            </div>
          </div>

          {/* Price Range Section (Admin Verified Disclaimer) */}
          <div className="p-4 rounded-2xl bg-cream border border-orange-200/80">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-brand-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-darkbrown text-sm">ราคาประเมินต่อนิสิต/ท่าน:</span>
                  {restaurant.verified_price_min !== null && restaurant.verified_price_max !== null ? (
                    <span className="font-extrabold text-brand-600 text-base">
                      {restaurant.verified_price_min} - {restaurant.verified_price_max} บาท
                    </span>
                  ) : (
                    <span className="font-semibold text-stone-600 text-sm">
                      {restaurant.price_level === 1 ? '฿ ต่ำกว่า 100 บาท' : restaurant.price_level === 2 ? '฿฿ 100 - 300 บาท' : '฿฿฿ 300+ บาท'}
                    </span>
                  )}
                  {restaurant.verified_price_min !== null && (
                    <span className="px-2 py-0.5 rounded-full bg-brand-500 text-white text-[10px] font-bold">
                      ทีมงานตรวจสอบแล้ว
                    </span>
                  )}
                </div>
                {restaurant.admin_notes && (
                  <p className="text-xs text-stone-600 italic">
                    โน้ตจากทีมงาน: &ldquo;{restaurant.admin_notes}&rdquo;
                  </p>
                )}
                <p className="text-[11px] text-stone-400">
                  *ข้อมูลราคาได้รับการตรวจสอบจากทีมงาน Kin Rai Dee ไม่ได้อ้างอิงจากข้อมูล Google Places โดยตรง
                </p>
              </div>
            </div>
          </div>

          {/* Feature 1: Signature Dishes & Dish Randomizer */}
          <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-orange-50/80 via-amber-50/50 to-orange-50/80 border border-orange-200/90 space-y-3">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Utensils className="w-4 h-4 text-brand-600" />
                <span className="font-extrabold text-sm text-darkbrown font-thai">
                  เมนูเด็ดประจำร้าน (Signature Dishes):
                </span>
              </div>
              <button
                type="button"
                onClick={handleRandomDish}
                disabled={isDishRolling}
                className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-brand-600 to-amber-600 hover:from-brand-700 hover:to-amber-700 text-white font-extrabold text-xs shadow-sm flex items-center gap-1.5 active:scale-95 transition-all disabled:opacity-50"
              >
                <Dices className={`w-3.5 h-3.5 ${isDishRolling ? 'animate-spin' : ''}`} />
                <span>{isDishRolling ? 'กำลังสุ่มเมนู...' : 'สุ่มเมนูเด็ดร้านนี้!'}</span>
              </button>
            </div>

            {/* Dishes badge chips with estimated prices */}
            <div className="flex flex-wrap gap-2 pt-1">
              {dishes.map((dish, i) => (
                <span
                  key={i}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
                    selectedDish === dish
                      ? 'bg-brand-500 text-white shadow-sm ring-2 ring-brand-500/30 font-bold scale-105'
                      : 'bg-white text-stone-700 border border-orange-100 hover:border-brand-200 shadow-2xs'
                  }`}
                >
                  <span>{dish}</span>
                  {restaurant.verified_price_min !== null && restaurant.verified_price_min !== undefined && (
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-medium ${
                      selectedDish === dish ? 'bg-brand-700 text-amber-200' : 'bg-cream text-brand-700 border border-orange-200/60'
                    }`}>
                      ~{restaurant.verified_price_min}-{restaurant.verified_price_max || (restaurant.verified_price_min + 30)} ฿
                    </span>
                  )}
                </span>
              ))}
            </div>

            {/* Selected Dish Winner Callout */}
            {selectedDish && (
              <div className="p-3 rounded-xl bg-white border border-brand-300 shadow-sm flex items-center justify-between gap-3 animate-fadeIn">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
                  <div>
                    <span className="text-[10px] font-bold text-stone-400 block uppercase tracking-wider">
                      เมนูที่ระบบฟันธงให้คุณ:
                    </span>
                    <span className="font-extrabold text-sm text-brand-700 font-thai">
                      {selectedDish}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowStoryModal(true)}
                  className="px-3 py-1 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-700 font-bold text-xs flex items-center gap-1"
                >
                  <Image className="w-3.5 h-3.5" />
                  <span>สร้างการ์ด IG</span>
                </button>
              </div>
            )}
          </div>

          {/* Details list */}
          <div className="space-y-3 text-sm text-stone-700">
            <div className="flex items-start gap-3 p-3 rounded-2xl bg-stone-50 border border-stone-200/70">
              <MapPin className="w-4 h-4 text-brand-500 shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1">
                  <span className="font-bold text-xs text-darkbrown">ที่อยู่ร้านอาหาร:</span>
                  <button
                    type="button"
                    onClick={handleCopyAddress}
                    className="text-xs font-bold text-brand-700 hover:text-brand-800 bg-amber-50 hover:bg-amber-100 border border-amber-300 px-2 py-0.5 rounded-lg flex items-center gap-1 transition-all shadow-2xs shrink-0 cursor-pointer"
                    title="คัดลอกชื่อร้านและที่อยู่สำหรับวางในแอป Grab, Bolt หรือบอกคนขับรถ"
                  >
                    {copiedAddress ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span className="text-emerald-700">คัดลอกที่อยู่แล้ว</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3 text-brand-600" />
                        <span>คัดลอกไปเรียกรถ (Grab / Bolt)</span>
                      </>
                    )}
                  </button>
                </div>
                <span className="text-stone-600 text-xs leading-relaxed block">{restaurant.address}</span>
              </div>
            </div>

            {restaurant.open_hours_text && (
              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-brand-500 shrink-0 mt-1" />
                <div>
                  <span className="font-semibold text-darkbrown block">เวลาทำการ:</span>
                  <span className="text-stone-600">{restaurant.open_hours_text}</span>
                </div>
              </div>
            )}

            {restaurant.phone && (
              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-brand-500 shrink-0 mt-1" />
                <div>
                  <span className="font-semibold text-darkbrown block">เบอร์โทรศัพท์ติดต่อ:</span>
                  <a
                    href={`tel:${restaurant.phone}`}
                    className="text-brand-600 hover:underline font-medium"
                  >
                    {restaurant.phone}
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Delivery & Quick Order Section */}
          <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <span className="font-bold text-stone-700 flex items-center gap-1.5">
              สั่งเดลิเวอรี:
            </span>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <a
                href={`https://www.google.com/search?q=${encodeURIComponent('LINE MAN ' + restaurant.name + ' บางแสน')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 sm:flex-initial px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold border border-emerald-300 flex items-center justify-center gap-1 transition-colors"
              >
                <span>ค้นหาบน LINE MAN</span>
                <ExternalLink className="w-3 h-3 opacity-70" />
              </a>
              <a
                href={`https://www.google.com/search?q=${encodeURIComponent('GrabFood ' + restaurant.name + ' บางแสน')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 sm:flex-initial px-3 py-1.5 rounded-xl bg-green-50 hover:bg-green-100 text-green-800 font-bold border border-green-300 flex items-center justify-center gap-1 transition-colors"
              >
                <span>GrabFood</span>
                <ExternalLink className="w-3 h-3 opacity-70" />
              </a>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-2 border-t border-stone-100 flex flex-wrap items-center gap-3">
            <button
              onClick={openGoogleMaps}
              className="flex-1 py-3 px-4 rounded-2xl bg-gradient-to-r from-brand-600 to-amber-600 hover:from-brand-700 hover:to-amber-700 active:scale-[0.99] text-white font-extrabold text-sm shadow-md shadow-brand-500/20 flex items-center justify-center gap-2 transition-all"
            >
              <Navigation className="w-4 h-4" />
              <span>นำทาง Google Maps</span>
              <ExternalLink className="w-3.5 h-3.5 opacity-80" />
            </button>

            <a
              href={`https://line.me/R/msg/text/?${encodeURIComponent(
                `กินไรดี บางแสน ชวนไปกินที่ร้าน: ${restaurant.name} (${restaurant.category_name || 'อาหาร'})\nรีวิว ${restaurant.rating} ดาว\nพิกัด: ${restaurant.address}\nแผนที่ Google Maps: ${getGoogleMapsDirUrl(restaurant)}`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="py-3 px-4 rounded-2xl bg-[#06C755] hover:bg-[#05b34c] text-white font-bold text-sm shadow-sm flex items-center gap-1.5 transition-all"
              title="แชร์ลง LINE ให้เพื่อน"
            >
              <span>แชร์ LINE</span>
            </a>

            <button
              onClick={handleToggleFavorite}
              className={`py-3 px-4 rounded-2xl border font-bold text-sm flex items-center gap-1.5 transition-all ${
                favorite
                  ? 'border-red-200 bg-red-50 text-red-600'
                  : 'border-stone-200 hover:bg-stone-50 text-stone-700'
              }`}
            >
              <Heart className={`w-4 h-4 ${favorite ? 'fill-current text-red-500' : ''}`} />
              <span>{favorite ? 'บันทึกแล้ว' : 'รายการโปรด'}</span>
            </button>

            <button
              onClick={() => {
                soundFX.playClick();
                setShowStoryModal(true);
              }}
              className="py-3 px-3.5 rounded-2xl bg-gradient-to-r from-purple-600 via-pink-600 to-amber-500 hover:opacity-95 text-white font-extrabold text-xs shadow-sm flex items-center justify-center gap-1.5 transition-all"
              title="สร้างการ์ดสตอรี่แชร์ลง IG หรือ LINE"
            >
              <Image className="w-4 h-4" />
              <span>การ์ด IG</span>
            </button>

            <button
              onClick={handleShare}
              className="p-3 rounded-2xl border border-stone-200 hover:bg-stone-50 text-stone-600 transition-colors"
              title="คัดลอกลิงก์ร้านนี้"
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>

          {copied && (
            <p className="text-center text-xs text-emerald-600 font-semibold animate-pulse">
              คัดลอกลิงก์ร้านอาหารแล้ว
            </p>
          )}

        </div>
      </div>

      {/* IG Story Share Card Modal */}
      {showStoryModal && (
        <ShareCardModal
          restaurant={restaurant}
          selectedDish={selectedDish}
          onClose={() => setShowStoryModal(false)}
        />
      )}
    </div>,
    document.body
  );
};

