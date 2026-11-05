import React from 'react';
import { Star, MapPin, Navigation, Heart, CheckCircle2, Clock, Car, Footprints, ArrowRight, UtensilsCrossed } from 'lucide-react';
import { Restaurant } from '../../types';
import { useFavorites } from '../../context/FavoritesContext';
import { soundFX } from '../../services/sound';

interface RestaurantCardProps {
  restaurant: Restaurant;
  onSelect?: (restaurant: Restaurant) => void;
  onViewDetails: (restaurant: Restaurant) => void;
}

export const RestaurantCard: React.FC<RestaurantCardProps> = ({ restaurant, onSelect, onViewDetails }) => {
  const { isFavorite, toggleFavorite } = useFavorites();
  const favorite = isFavorite(restaurant.place_id);

  const handleFavoriteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    soundFX.playClick();
    toggleFavorite(restaurant);
  };

  const handleNavigation = (e: React.MouseEvent) => {
    e.stopPropagation();
    soundFX.playClick();
    const mapUrl = `https://www.google.com/maps/dir/?api=1&destination=${restaurant.latitude},${restaurant.longitude}&destination_place_id=${restaurant.place_id}`;
    window.open(mapUrl, '_blank', 'noopener,noreferrer');
  };

  const dishes = restaurant.signature_dishes && restaurant.signature_dishes.length > 0
    ? restaurant.signature_dishes.slice(0, 2)
    : [];

  return (
    <div
      onClick={() => onViewDetails(restaurant)}
      className="group relative bg-white rounded-3xl overflow-hidden border border-orange-100/90 shadow-soft hover:shadow-soft-xl hover:-translate-y-1.5 transition-all duration-300 cursor-pointer flex flex-col justify-between"
    >
      {/* Top Image Container with Multi-layer Scrim */}
      <div className="relative aspect-[16/10] overflow-hidden bg-stone-100">
        <img
          src={restaurant.photo_url || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&auto=format&fit=crop'}
          alt={restaurant.name}
          className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-700 ease-out"
          loading="lazy"
        />
        {/* Soft Vignette Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-darkbrown/80 via-darkbrown/20 to-black/30 pointer-events-none" />

        {/* Category Pill with Glassmorphism */}
        <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-darkbrown/85 backdrop-blur-md text-white text-xs font-bold border border-white/15 flex items-center gap-1.5 shadow-sm">
          <span className="w-1.5 h-1.5 rounded-full bg-brand-400" />
          <span>{restaurant.category_name || 'อาหารทั่วไป'}</span>
        </div>

        {/* Favorite Button */}
        <button
          onClick={handleFavoriteClick}
          className={`absolute top-3 right-3 p-2.5 rounded-full backdrop-blur-md transition-all shadow-sm ${
            favorite
              ? 'bg-red-500 text-white shadow-md shadow-red-500/30 scale-105'
              : 'bg-white/85 hover:bg-white text-stone-700 hover:text-red-500 hover:scale-105'
          }`}
          title={favorite ? 'นำออกจากรายการโปรด' : 'บันทึกเป็นรายการโปรด'}
        >
          <Heart className={`w-4 h-4 ${favorite ? 'fill-current' : ''}`} />
        </button>

        {/* Bottom Image Overlay Strip: Open Status & Distance */}
        <div className="absolute bottom-3 inset-x-3 flex items-center justify-between text-xs text-white">
          <div className="flex items-center gap-1.5">
            {restaurant.is_open_now !== false ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-950/80 backdrop-blur-md text-emerald-300 text-[11px] font-bold border border-emerald-500/30">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>เปิดอยู่</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-stone-900/80 backdrop-blur-md text-stone-300 text-[11px] font-medium border border-white/10">
                <span className="w-2 h-2 rounded-full bg-stone-400" />
                <span>ปิดแล้ว</span>
              </span>
            )}

            {restaurant.distance_km !== undefined && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-black/60 backdrop-blur-md text-stone-100 text-[11px] font-bold border border-white/15">
                <MapPin className="w-3 h-3 text-brand-400" />
                <span>
                  {restaurant.distance_km < 1
                    ? `${Math.round(restaurant.distance_km * 1000)} ม.`
                    : `${restaurant.distance_km.toFixed(1)} กม.`}
                </span>
              </span>
            )}
          </div>

          {restaurant.is_featured && (
            <span className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-500 to-brand-500 text-white text-[11px] font-extrabold shadow-sm flex items-center gap-1">
              <Star className="w-3 h-3 fill-current" />
              <span>แนะนำ</span>
            </span>
          )}
        </div>
      </div>

      {/* Content Container */}
      <div className="p-5 flex-1 flex flex-col justify-between space-y-3.5">
        <div className="space-y-2">
          {/* Rating, Reviews & Parking */}
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5">
              <div className="flex items-center gap-1 text-amber-600 bg-amber-50 px-2.5 py-0.5 rounded-lg font-extrabold border border-amber-200/80">
                <Star className="w-3.5 h-3.5 fill-current text-amber-500" />
                <span>{restaurant.rating.toFixed(1)}</span>
              </div>
              <span className="text-stone-400 text-[11px]">({restaurant.user_ratings_total.toLocaleString()} รีวิว)</span>
            </div>

            {restaurant.has_parking && (
              <span className="text-stone-500 flex items-center gap-1 text-[11px] font-medium" title="มีที่จอดรถสะดวก">
                <Car className="w-3 h-3 text-emerald-600" />
                <span>มีที่จอดรถ</span>
              </span>
            )}
          </div>

          {/* Restaurant Title */}
          <h3 className="font-extrabold text-lg text-darkbrown font-thai leading-snug line-clamp-1 group-hover:text-brand-600 transition-colors">
            {restaurant.name}
          </h3>

          {/* Address */}
          <p className="text-xs text-stone-500 line-clamp-1">
            {restaurant.address}
          </p>

          {/* Signature dishes preview pills */}
          {dishes.length > 0 && (
            <div className="flex flex-wrap items-center gap-1 pt-0.5">
              <span className="text-[11px] font-bold text-stone-500 mr-0.5 flex items-center gap-0.5">
                <UtensilsCrossed className="w-2.5 h-2.5 text-brand-500" />
                <span>เมนู:</span>
              </span>
              {dishes.map((d, i) => (
                <span
                  key={i}
                  className="px-2 py-0.5 rounded-md bg-stone-100 text-stone-700 text-[11px] font-medium line-clamp-1"
                >
                  {d}
                </span>
              ))}
            </div>
          )}

          {/* Verified Price Range Badge */}
          <div className="p-2.5 rounded-2xl bg-cream border border-brand-200/60 text-xs">
            {restaurant.verified_price_min !== null && restaurant.verified_price_max !== null ? (
              <div className="flex items-center justify-between">
                <span className="text-brand-800 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-brand-600 shrink-0" />
                  <span>งบประมาณเริ่มต้น:</span>
                </span>
                <span className="font-extrabold text-brand-700 font-thai text-sm">
                  {restaurant.verified_price_min} - {restaurant.verified_price_max} ฿
                </span>
              </div>
            ) : (
              <div className="flex items-center justify-between text-stone-500">
                <span>ราคานักศึกษา:</span>
                <span className="font-bold text-stone-700">
                  {restaurant.price_level === 1 ? '฿ (สบายกระเป๋า)' : restaurant.price_level === 2 ? '฿฿ (ปานกลาง)' : '฿฿฿ (พิเศษ)'}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons with Micro-interactions */}
        <div className="pt-2 border-t border-stone-100 flex items-center gap-2">
          <button
            onClick={handleNavigation}
            className="flex-1 py-2.5 px-3 rounded-xl border border-orange-200 hover:border-brand-500 hover:bg-brand-50 text-brand-700 text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-2xs active:scale-98"
          >
            <Navigation className="w-3.5 h-3.5 text-brand-600" />
            <span>นำทาง Maps</span>
          </button>
          
          <button
            onClick={() => onViewDetails(restaurant)}
            className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-brand-600 to-amber-600 hover:from-brand-700 hover:to-amber-700 text-white text-xs font-extrabold flex items-center justify-center gap-1 shadow-sm transition-all active:scale-98"
          >
            <span>ดูรายละเอียด</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

