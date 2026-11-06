import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import confetti from 'canvas-confetti';
import {
  Swords,
  X,
  Sparkles,
  Star,
  MapPin,
  Utensils,
  Car,
  Navigation,
  Copy,
  Check,
  RotateCw,
  Trophy,
  CheckCircle2,
  Flame,
  ArrowRight,
  SlidersHorizontal,
  Share2,
} from 'lucide-react';
import { Restaurant } from '../../types';
import { soundFX } from '../../services/sound';
import { getSignatureDishes } from '../../services/dishService';
import { useLocation } from '../../context/LocationContext';
import { useHistory } from '../../context/HistoryContext';
import { getGoogleMapsDirUrl } from '../../utils/mapUtils';
import { ShareCardModal } from '../restaurant/ShareCardModal';

interface BattleFullscreenModalProps {
  isOpen: boolean;
  onClose: () => void;
  restaurants: Restaurant[];
  onViewDetails: (restaurant: Restaurant) => void;
}

export const BattleFullscreenModal: React.FC<BattleFullscreenModalProps> = ({
  isOpen,
  onClose,
  restaurants,
  onViewDetails,
}) => {
  const { formatDistance } = useLocation();
  const { addHistory } = useHistory();

  const [round, setRound] = useState(1);
  const [battlePair, setBattlePair] = useState<[Restaurant, Restaurant] | null>(null);
  const [selectedWinner, setSelectedWinner] = useState<Restaurant | null>(null);
  const [hasWon, setHasWon] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState(false);
  const [isShuffling, setIsShuffling] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);

  // Pick 2 random distinct restaurants from pool
  const pickNewPair = useCallback((pool: Restaurant[]): [Restaurant, Restaurant] | null => {
    if (!pool || pool.length < 2) return null;
    const shuffled = [...pool].sort(() => 0.5 - Math.random());
    return [shuffled[0], shuffled[1]];
  }, []);

  // Initialize or reset match-up when modal opens
  useEffect(() => {
    if (isOpen) {
      setRound(1);
      setHasWon(false);
      setSelectedWinner(null);
      const pair = pickNewPair(restaurants);
      setBattlePair(pair);
      soundFX.playDice();
    }
  }, [isOpen, restaurants, pickNewPair]);

  // Handle ESC key to exit and lock body scroll
  useEffect(() => {
    if (!isOpen) return;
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
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen, onClose]);

  if (!isOpen || !battlePair) return null;

  const [fighterA, fighterB] = battlePair;

  const handleVote = (winner: Restaurant) => {
    soundFX.playWin();
    try {
      confetti({
        particleCount: 160,
        spread: 90,
        origin: { y: 0.45 },
      });
    } catch {}

    setSelectedWinner(winner);
    setHasWon(true);
    addHistory(winner, 'smart');
  };

  const handleReroll = () => {
    soundFX.playDice();
    setIsShuffling(true);
    setTimeout(() => {
      const pair = pickNewPair(restaurants);
      setBattlePair(pair);
      setIsShuffling(false);
    }, 200);
  };

  const handleNextRound = () => {
    soundFX.playClick();
    setHasWon(false);
    setSelectedWinner(null);
    setRound((r) => r + 1);
    const pair = pickNewPair(restaurants);
    setBattlePair(pair);
  };

  const handleCopyWinnerAddress = () => {
    if (!selectedWinner) return;
    const text = `${selectedWinner.name} ${selectedWinner.address}`;
    navigator.clipboard.writeText(text);
    setCopiedAddress(true);
    setTimeout(() => setCopiedAddress(false), 2000);
  };

  return createPortal(
    <div className="fixed inset-0 z-50 bg-stone-950/95 backdrop-blur-xl flex flex-col justify-between overflow-y-auto p-4 sm:p-6 lg:p-8 animate-fadeIn text-white select-none">
      
      {/* Top Arena Header Bar */}
      <div className="max-w-6xl w-full mx-auto flex items-center justify-between pb-4 border-b border-white/10 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-brand-600 to-amber-500 text-white flex items-center justify-center shadow-lg shadow-brand-500/30">
            <Swords className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold uppercase tracking-widest text-amber-400">
                VS Battle Arena
              </span>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-stone-300">
                รอบตัดสินที่ {round}
              </span>
            </div>
            <h2 className="text-base sm:text-xl font-extrabold font-thai text-white">
              โหมดดวล 2 ร้านตัดสินใจเต็มจอ
            </h2>
          </div>
        </div>

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="p-2.5 rounded-2xl bg-white/10 hover:bg-white/20 text-stone-200 hover:text-white transition-all flex items-center gap-1.5 text-xs font-bold cursor-pointer"
          title="ปิดโหมดดวล (Esc)"
        >
          <span className="hidden sm:inline">ปิดโหมดดวล</span>
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Main Duel Content Area */}
      <div className="max-w-6xl w-full mx-auto my-auto py-6">
        
        {!hasWon ? (
          /* Active Duel Match-Up Arena */
          <div className="relative">
            
            {/* Center VS Badge (Desktop & Mobile) */}
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none hidden lg:flex flex-col items-center">
              <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-amber-500 via-orange-500 to-brand-600 text-white flex items-center justify-center font-black text-2xl shadow-xl shadow-amber-500/40 border-4 border-stone-900 ring-4 ring-amber-400/40 animate-pulse">
                VS
              </div>
              <span className="text-[10px] font-extrabold text-amber-300 mt-2 bg-stone-900/90 px-3 py-1 rounded-full border border-amber-400/30 uppercase tracking-widest">
                เลือกร้านที่ชอบ
              </span>
            </div>

            {/* Duel Fighters Grid - Responsive for Mobile Landscape & Desktop */}
            <div className={`grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 lg:gap-10 transition-opacity duration-200 ${
              isShuffling ? 'opacity-40 scale-98' : 'opacity-100 scale-100'
            }`}>
              
              {/* Fighter A (Red / Amber Corner) */}
              <div className="bg-stone-900/90 rounded-3xl p-5 sm:p-6 border-2 border-amber-500/40 hover:border-amber-400 shadow-2xl transition-all flex flex-col justify-between space-y-4 relative group">
                {/* Fighter Corner Pill */}
                <div className="flex items-center justify-between pb-3 border-b border-white/10">
                  <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/30 uppercase">
                    ผู้ท้าชิงที่ 1 (มุมซ้าย)
                  </span>
                  <span className="text-xs font-bold text-stone-400">
                    {fighterA.category_name}
                  </span>
                </div>

                {/* Photo & Main Info */}
                <div className="space-y-4">
                  <div className="relative h-48 sm:h-56 rounded-2xl overflow-hidden bg-stone-800 border border-white/10">
                    <img
                      src={fighterA.photo_url || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=500&auto=format&fit=crop'}
                      alt={fighterA.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-stone-950/90 via-transparent to-transparent pointer-events-none" />
                    
                    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-black/60 backdrop-blur-md text-amber-300 font-extrabold text-xs">
                        <Star className="w-3.5 h-3.5 fill-current" />
                        <span>{fighterA.rating.toFixed(1)}</span>
                        <span className="text-stone-400 font-normal">({fighterA.user_ratings_total || 50}+ รีวิว)</span>
                      </div>
                      <span className="text-xs font-bold px-2.5 py-1 rounded-xl bg-black/60 backdrop-blur-md text-emerald-300">
                        {fighterA.verified_price_min
                          ? `${fighterA.verified_price_min} - ${fighterA.verified_price_max} ฿`
                          : 'งบสบายกระเป๋า'}
                      </span>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xl sm:text-2xl font-black text-white font-thai leading-snug line-clamp-1">
                      {fighterA.name}
                    </h3>
                    <p className="text-xs text-stone-400 flex items-center gap-1.5 mt-1 line-clamp-1">
                      <MapPin className="w-3.5 h-3.5 text-brand-400 shrink-0" />
                      <span>{fighterA.address}</span>
                      {fighterA.distance_km !== undefined && (
                        <span className="font-bold text-amber-300 shrink-0">
                          • ห่าง {formatDistance(fighterA.distance_km)}
                        </span>
                      )}
                    </p>
                  </div>

                  {/* Signature Dishes Spotlight */}
                  <div className="p-3 rounded-2xl bg-white/5 border border-white/10 space-y-1">
                    <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1">
                      <Utensils className="w-3 h-3" />
                      <span>เมนูเด็ดซิกเนเจอร์:</span>
                    </span>
                    <p className="text-xs font-bold text-white line-clamp-1">
                      {getSignatureDishes(fighterA).join(', ') || 'อาหารจานโปรดยอดฮิต'}
                    </p>
                  </div>
                </div>

                {/* Vote CTA Button */}
                <button
                  type="button"
                  onClick={() => handleVote(fighterA)}
                  className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-amber-500 to-brand-600 hover:from-amber-600 hover:to-brand-700 text-white font-black text-sm sm:text-base shadow-xl shadow-amber-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98"
                >
                  <CheckCircle2 className="w-5 h-5 text-amber-200" />
                  <span>โหวตเลือกกินร้านนี้! (ฝั่งซ้าย)</span>
                </button>
              </div>

              {/* Mobile VS Divider */}
              <div className="flex lg:hidden items-center justify-center -my-2">
                <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-amber-500 to-brand-600 text-white flex items-center justify-center font-black text-lg shadow-lg border-2 border-stone-800">
                  VS
                </div>
              </div>

              {/* Fighter B (Blue / Cyan Corner) */}
              <div className="bg-stone-900/90 rounded-3xl p-5 sm:p-6 border-2 border-blue-500/40 hover:border-blue-400 shadow-2xl transition-all flex flex-col justify-between space-y-4 relative group">
                {/* Fighter Corner Pill */}
                <div className="flex items-center justify-between pb-3 border-b border-white/10">
                  <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 border border-blue-400/30 uppercase">
                    ผู้ท้าชิงที่ 2 (มุมขวา)
                  </span>
                  <span className="text-xs font-bold text-stone-400">
                    {fighterB.category_name}
                  </span>
                </div>

                {/* Photo & Main Info */}
                <div className="space-y-4">
                  <div className="relative h-48 sm:h-56 rounded-2xl overflow-hidden bg-stone-800 border border-white/10">
                    <img
                      src={fighterB.photo_url || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=500&auto=format&fit=crop'}
                      alt={fighterB.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-stone-950/90 via-transparent to-transparent pointer-events-none" />
                    
                    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-black/60 backdrop-blur-md text-amber-300 font-extrabold text-xs">
                        <Star className="w-3.5 h-3.5 fill-current" />
                        <span>{fighterB.rating.toFixed(1)}</span>
                        <span className="text-stone-400 font-normal">({fighterB.user_ratings_total || 50}+ รีวิว)</span>
                      </div>
                      <span className="text-xs font-bold px-2.5 py-1 rounded-xl bg-black/60 backdrop-blur-md text-emerald-300">
                        {fighterB.verified_price_min
                          ? `${fighterB.verified_price_min} - ${fighterB.verified_price_max} ฿`
                          : 'งบสบายกระเป๋า'}
                      </span>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xl sm:text-2xl font-black text-white font-thai leading-snug line-clamp-1">
                      {fighterB.name}
                    </h3>
                    <p className="text-xs text-stone-400 flex items-center gap-1.5 mt-1 line-clamp-1">
                      <MapPin className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                      <span>{fighterB.address}</span>
                      {fighterB.distance_km !== undefined && (
                        <span className="font-bold text-blue-300 shrink-0">
                          • ห่าง {formatDistance(fighterB.distance_km)}
                        </span>
                      )}
                    </p>
                  </div>

                  {/* Signature Dishes Spotlight */}
                  <div className="p-3 rounded-2xl bg-white/5 border border-white/10 space-y-1">
                    <span className="text-[11px] font-bold text-blue-300 flex items-center gap-1">
                      <Utensils className="w-3 h-3" />
                      <span>เมนูเด็ดซิกเนเจอร์:</span>
                    </span>
                    <p className="text-xs font-bold text-white line-clamp-1">
                      {getSignatureDishes(fighterB).join(', ') || 'อาหารจานโปรดยอดฮิต'}
                    </p>
                  </div>
                </div>

                {/* Vote CTA Button */}
                <button
                  type="button"
                  onClick={() => handleVote(fighterB)}
                  className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-sm sm:text-base shadow-xl shadow-blue-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98"
                >
                  <CheckCircle2 className="w-5 h-5 text-blue-200" />
                  <span>โหวตเลือกกินร้านนี้! (ฝั่งขวา)</span>
                </button>
              </div>

            </div>
          </div>
        ) : selectedWinner ? (
          /* Winner Victory Celebration Card */
          <div className="max-w-2xl mx-auto bg-stone-900 rounded-3xl p-6 sm:p-8 border-2 border-amber-400 shadow-2xl text-center space-y-5 animate-scaleUp">
            
            <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-amber-400 via-orange-500 to-brand-600 text-white flex items-center justify-center mx-auto shadow-xl shadow-amber-500/40 border-2 border-white/20">
              <Trophy className="w-8 h-8 text-white" />
            </div>

            <div>
              <span className="text-xs font-extrabold uppercase tracking-widest text-amber-400">
                Champion Decision
              </span>
              <h3 className="text-2xl sm:text-3xl font-black font-thai text-white mt-1">
                {selectedWinner.name}
              </h3>
              <p className="text-xs text-stone-300 mt-1 max-w-md mx-auto">
                {selectedWinner.address} • ห่าง {formatDistance(selectedWinner.distance_km)}
              </p>
            </div>

            <div className="relative h-44 sm:h-52 rounded-2xl overflow-hidden border border-white/10">
              <img
                src={selectedWinner.photo_url || ''}
                alt={selectedWinner.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none" />
              
              <div className="absolute bottom-3 inset-x-3 flex items-center justify-between text-xs">
                <span className="px-3 py-1 rounded-xl bg-amber-500 text-stone-950 font-black">
                  {selectedWinner.category_name}
                </span>
                <span className="px-3 py-1 rounded-xl bg-black/60 backdrop-blur-md text-amber-300 font-bold flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 fill-current" />
                  <span>{selectedWinner.rating.toFixed(1)}</span>
                </span>
              </div>
            </div>

            {/* Victory Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2">
              <a
                href={getGoogleMapsDirUrl(selectedWinner)}
                target="_blank"
                rel="noopener noreferrer"
                className="py-3 px-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-extrabold text-xs shadow-md flex items-center justify-center gap-1.5 transition-all"
              >
                <Navigation className="w-4 h-4" />
                <span>นำทาง Google Maps</span>
              </a>

              <button
                type="button"
                onClick={handleCopyWinnerAddress}
                className="py-3 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                {copiedAddress ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-amber-400" />}
                <span>{copiedAddress ? 'คัดลอกที่อยู่แล้ว' : 'คัดลอกไปเรียกรถ'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundFX.playClick();
                  setShowShareModal(true);
                }}
                className="py-3 px-3 rounded-xl bg-purple-600/80 hover:bg-purple-600 text-white font-extrabold text-xs shadow-md flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                title="สร้างรูปการ์ดแชมเปี้ยนสำหรับแชร์ลง Instagram Story หรือ LINE"
              >
                <Share2 className="w-4 h-4 text-purple-200" />
                <span>แชร์ลง IG / LINE</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onViewDetails(selectedWinner);
                  onClose();
                }}
                className="py-3 px-3 rounded-xl bg-white text-stone-900 hover:bg-stone-100 font-extrabold text-xs shadow-md flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <Utensils className="w-4 h-4 text-brand-600" />
                <span>ดูรายละเอียดร้าน</span>
              </button>
            </div>

            {/* Next Round or Finish Button */}
            <div className="pt-3 border-t border-white/10 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleNextRound}
                className="py-3 px-6 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-extrabold text-xs shadow-lg flex items-center gap-2 cursor-pointer"
              >
                <Swords className="w-4 h-4" />
                <span>ดวลคู่อื่นต่อ (รอบถัดไป)</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="py-3 px-5 rounded-2xl bg-white/10 hover:bg-white/20 text-stone-300 font-bold text-xs transition-colors cursor-pointer"
              >
                เสร็จสิ้น / กลับหน้าหลัก
              </button>
            </div>

          </div>
        ) : null}

      </div>

      {/* Bottom Arena Footer Controls */}
      <div className="max-w-6xl w-full mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-white/10 text-xs text-stone-400 shrink-0">
        <div className="flex items-center gap-2">
          <span>สุ่มจากคลัง {restaurants.length} ร้านแท้รอบ ม.บูรพา & หาดบางแสน</span>
        </div>

        {!hasWon && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReroll}
              className="py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <RotateCw className={`w-3.5 h-3.5 ${isShuffling ? 'animate-spin' : ''}`} />
              <span>สุ่มคู่อื่นใหม่ (Reroll Match)</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="py-2.5 px-3 rounded-xl hover:bg-white/10 text-stone-400 hover:text-white transition-colors cursor-pointer"
            >
              ยกเลิก
            </button>
          </div>
        )}
      </div>

      {/* Share Card Modal for Instagram Story & LINE */}
      {showShareModal && selectedWinner && (
        <ShareCardModal
          restaurant={selectedWinner}
          onClose={() => setShowShareModal(false)}
        />
      )}

    </div>,
    document.body
  );
};
