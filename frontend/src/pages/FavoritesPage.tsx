import React from 'react';
import { Heart, Sparkles, ArrowRight, ShieldCheck } from 'lucide-react';
import { Restaurant } from '../types';
import { useFavorites } from '../context/FavoritesContext';
import { RestaurantCard } from '../components/restaurant/RestaurantCard';
import { soundFX } from '../services/sound';

interface FavoritesPageProps {
  setCurrentPage: (page: string) => void;
  onViewDetails: (restaurant: Restaurant) => void;
}

export const FavoritesPage: React.FC<FavoritesPageProps> = ({
  setCurrentPage,
  onViewDetails,
}) => {
  const { favorites, isLoading } = useFavorites();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 pb-20">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-orange-100">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Heart className="w-4 h-4 text-red-500 fill-current" />
            <span className="text-xs font-bold text-brand-600 uppercase tracking-wider">
              My Saved Places
            </span>
          </div>
          <h1 className="text-3xl font-extrabold text-darkbrown font-thai">
            ร้านโปรดของฉัน ({favorites.length})
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">
            ร้านอาหารบางแสนที่คุณบันทึกไว้ บันทึกอัตโนมัติบนอุปกรณ์นี้
          </p>
        </div>

        <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>บันทึกร้านโปรดลงในเครื่องของคุณทันที ไม่ต้องสมัครสมาชิก</span>
        </div>
      </div>

      {/* Favorites List */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-80 rounded-3xl bg-stone-100 animate-pulse" />
          ))}
        </div>
      ) : favorites.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-dashed border-orange-200 space-y-4 max-w-md mx-auto shadow-soft">
          <div className="w-16 h-16 rounded-3xl bg-red-50 text-red-400 flex items-center justify-center mx-auto">
            <Heart className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-bold text-darkbrown font-thai">
            ยังไม่มีร้านโปรดที่บันทึกไว้
          </h3>
          <p className="text-xs text-stone-500 leading-relaxed">
            เมื่อคุณสุ่มเจอร้านที่ชอบ หรือสำรวจร้านเด็ดบางแสน กดไอคอนรูปหัวใจเพื่อบันทึกไว้ที่นี่ได้เลย
          </p>
          <div className="pt-2">
            <button
              onClick={() => {
                soundFX.playClick();
                setCurrentPage('random');
              }}
              className="px-6 py-3 rounded-2xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs shadow-md shadow-brand-500/20 transition-all inline-flex items-center gap-2"
            >
              <span>ไปสุ่มร้านอาหาร</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {favorites.map((restaurant) => (
            <RestaurantCard
              key={restaurant.restaurant_id}
              restaurant={restaurant}
              onViewDetails={onViewDetails}
            />
          ))}
        </div>
      )}

    </div>
  );
};
