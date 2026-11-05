import React, { useState, useMemo } from 'react';
import { Heart, Sparkles, ArrowRight, ShieldCheck, Search, X, Utensils } from 'lucide-react';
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
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Extract unique categories present in saved favorites
  const availableCategories = useMemo(() => {
    const map = new Map<string, string>();
    favorites.forEach((r) => {
      if (r.category_slug && r.category_name) {
        map.set(r.category_slug, r.category_name.split('/')[0]);
      }
    });
    return Array.from(map.entries()).map(([slug, name]) => ({ slug, name }));
  }, [favorites]);

  // Filter favorites by search and category
  const filteredFavorites = useMemo(() => {
    return favorites.filter((r) => {
      const matchCat = selectedCategory === 'all' || r.category_slug === selectedCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        r.name.toLowerCase().includes(q) ||
        (r.category_name && r.category_name.toLowerCase().includes(q)) ||
        (r.signature_dishes && r.signature_dishes.some((d) => d.toLowerCase().includes(q))) ||
        (r.address && r.address.toLowerCase().includes(q));
      return matchCat && matchSearch;
    });
  }, [favorites, selectedCategory, searchQuery]);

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

      {/* Filter and Search Bar when favorites exist */}
      {favorites.length > 0 && (
        <div className="bg-white p-4 sm:p-5 rounded-3xl border border-orange-100 shadow-soft space-y-3.5">
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาร้านโปรดของคุณ หรือเมนู..."
                className="w-full pl-10 pr-9 py-2.5 rounded-2xl bg-stone-50 border border-stone-200 text-xs sm:text-sm font-medium focus:outline-none focus:border-brand-500 focus:bg-white transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Category Filter Pills */}
          {availableCategories.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none pt-1 border-t border-stone-100">
              <button
                onClick={() => {
                  soundFX.playClick();
                  setSelectedCategory('all');
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 transition-all cursor-pointer ${
                  selectedCategory === 'all'
                    ? 'bg-brand-600 text-white shadow-xs'
                    : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                }`}
              >
                ทั้งหมด ({favorites.length})
              </button>
              {availableCategories.map((c) => {
                const count = favorites.filter((r) => r.category_slug === c.slug).length;
                return (
                  <button
                    key={c.slug}
                    onClick={() => {
                      soundFX.playClick();
                      setSelectedCategory(c.slug);
                    }}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 transition-all cursor-pointer ${
                      selectedCategory === c.slug
                        ? 'bg-brand-600 text-white shadow-xs'
                        : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                    }`}
                  >
                    {c.name} ({count})
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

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
              className="px-6 py-3 rounded-2xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs shadow-md shadow-brand-500/20 transition-all inline-flex items-center gap-2 cursor-pointer"
            >
              <span>ไปสุ่มร้านอาหาร</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : filteredFavorites.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 border border-orange-100 text-center space-y-3">
          <Utensils className="w-10 h-10 text-stone-400 mx-auto" />
          <h3 className="font-bold text-base text-darkbrown font-thai">ไม่พบร้านโปรดที่ตรงกับเงื่อนไขการค้นหา</h3>
          <p className="text-xs text-stone-500">ลองล้างคำค้นหาหรือเลือกหมวดหมู่อื่น</p>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('all');
            }}
            className="px-4 py-2 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-700 font-bold text-xs cursor-pointer"
          >
            ล้างคำค้นหาทั้งหมด
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredFavorites.map((restaurant) => (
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
