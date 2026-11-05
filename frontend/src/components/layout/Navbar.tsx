import React, { useState } from 'react';
import {
  UtensilsCrossed,
  Sparkles,
  MapPin,
  Compass,
  Heart,
  History,
  Menu,
  X,
  Volume2,
  VolumeX,
  LocateFixed,
  ChevronDown,
  Check,
} from 'lucide-react';
import { useLocation, BANGSAEN_PRESETS } from '../../context/LocationContext';
import { useFavorites } from '../../context/FavoritesContext';
import { soundFX } from '../../services/sound';

interface NavbarProps {
  currentPage: string;
  setCurrentPage: (page: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentPage, setCurrentPage }) => {
  const { location, requestGPS, selectPreset, gpsStatus, gpsErrorMsg } = useLocation();
  const { favorites } = useFavorites();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [locationDropdownOpen, setLocationDropdownOpen] = useState(false);
  const [muted, setMuted] = useState(false);

  const toggleSound = () => {
    const next = !muted;
    setMuted(next);
    soundFX.setMuted(next);
  };

  const handleNavClick = (pageId: string) => {
    soundFX.playClick();
    setCurrentPage(pageId);
    setMobileMenuOpen(false);
  };

  const handleGpsClick = async () => {
    soundFX.playClick();
    await requestGPS();
    setLocationDropdownOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-orange-100 shadow-sm transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 md:h-18">
          
          {/* Left: Clean Brand Logo on Single Line (No Subtitle, No Line Break) */}
          <div
            className="flex items-center gap-2.5 cursor-pointer group shrink-0"
            onClick={() => handleNavClick('home')}
          >
            <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-gradient-to-tr from-brand-500 to-amber-500 flex items-center justify-center text-white shadow-md shadow-brand-500/20 group-hover:scale-105 transition-transform">
              <UtensilsCrossed className="w-5 h-5" />
            </div>
            <span className="font-extrabold text-lg md:text-xl tracking-tight text-darkbrown font-thai whitespace-nowrap">
              กินไรดี <span className="text-brand-500">บางแสน?</span>
            </span>
          </div>

          {/* Center: Floating Island Capsule (3 Core Links Only) */}
          <nav className="hidden md:flex items-center p-1 bg-stone-100/80 rounded-full border border-stone-200/60 shadow-inner">
            <button
              onClick={() => handleNavClick('home')}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
                currentPage === 'home'
                  ? 'bg-white text-darkbrown shadow-sm'
                  : 'text-stone-600 hover:text-darkbrown'
              }`}
            >
              หน้าแรก
            </button>

            <button
              onClick={() => handleNavClick('explore')}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
                currentPage === 'explore'
                  ? 'bg-white text-darkbrown shadow-sm'
                  : 'text-stone-600 hover:text-darkbrown'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>สำรวจแผนที่</span>
            </button>

            <button
              onClick={() => handleNavClick('random')}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-extrabold transition-all whitespace-nowrap shadow-sm ${
                currentPage === 'random'
                  ? 'bg-gradient-to-r from-brand-600 to-amber-600 text-white shadow-brand-500/30'
                  : 'bg-brand-500 hover:bg-brand-600 text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-white" />
              <span>สุ่มร้านอาหาร</span>
            </button>
          </nav>

          {/* Right: Personal Tools (Location Pill, Favorites, History, Sound) */}
          <div className="hidden sm:flex items-center gap-2 shrink-0">
            
            {/* Location Selector Pill */}
            <div className="relative">
              <button
                onClick={() => setLocationDropdownOpen(!locationDropdownOpen)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold shadow-sm transition-all whitespace-nowrap ${
                  location.isGPS
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-500/10'
                    : 'border-orange-200/80 bg-cream/70 hover:bg-cream text-darkbrown'
                }`}
                title="เปลี่ยนจุดอ้างอิงพิกัด / ดึงตำแหน่งปัจจุบัน (GPS)"
              >
                <MapPin className={`w-3.5 h-3.5 ${location.isGPS ? 'text-emerald-600 animate-pulse' : 'text-brand-500'}`} />
                <span className="max-w-[130px] truncate">{location.name.split('(')[0]}</span>
                <ChevronDown className="w-3 h-3 text-stone-400" />
              </button>

              {/* Location Popover Menu */}
              {locationDropdownOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-white rounded-3xl p-3 shadow-xl border border-orange-100 z-50 animate-fadeIn space-y-2">
                  <div className="px-2 pt-1 pb-2 border-b border-stone-100">
                    <p className="font-bold text-xs text-darkbrown font-thai">เลือกพิกัดจุดศูนย์กลาง</p>
                    <p className="text-[11px] text-stone-400">คำนวณระยะทางจริงจากจุดนี้</p>
                  </div>

                  {/* GPS Button */}
                  <button
                    onClick={handleGpsClick}
                    disabled={gpsStatus === 'loading'}
                    className="w-full flex items-center justify-between p-2.5 rounded-2xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition-all border border-emerald-200"
                  >
                    <div className="flex items-center gap-2">
                      <LocateFixed className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{gpsStatus === 'loading' ? 'กำลังค้นหา GPS...' : 'ใช้พิกัด GPS จริงของฉัน'}</span>
                    </div>
                    {location.isGPS && <span className="text-[10px] text-emerald-600 font-extrabold">ใช้งานอยู่</span>}
                  </button>

                  {gpsErrorMsg && (
                    <p className="px-2 text-[10px] text-red-500">{gpsErrorMsg}</p>
                  )}

                  {/* Preset Locations */}
                  <div className="space-y-1 max-h-56 overflow-y-auto">
                    <p className="px-2 pt-1 text-[10px] font-bold text-stone-400 uppercase tracking-wider">
                      แลนด์มาร์กสำคัญในบางแสน:
                    </p>
                    {BANGSAEN_PRESETS.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => {
                          soundFX.playClick();
                          selectPreset(p.id);
                          setLocationDropdownOpen(false);
                        }}
                        className={`w-full text-left p-2 rounded-xl text-xs flex items-center justify-between transition-colors ${
                          !location.isGPS && location.name === p.name
                            ? 'bg-brand-50 text-brand-700 font-bold'
                            : 'hover:bg-stone-50 text-stone-700 font-medium'
                        }`}
                      >
                        <div>
                          <p className="leading-tight">{p.name}</p>
                          <p className="text-[10px] text-stone-400">{p.desc}</p>
                        </div>
                        {!location.isGPS && location.name === p.name && (
                          <Check className="w-3.5 h-3.5 text-brand-500 shrink-0" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Favorites Icon Button with Badge */}
            <button
              onClick={() => handleNavClick('favorites')}
              title="รายการโปรดของฉัน"
              className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                currentPage === 'favorites'
                  ? 'bg-red-50 text-red-600 border border-red-200 ring-2 ring-red-500/20 shadow-sm'
                  : 'text-stone-600 hover:text-red-500 hover:bg-stone-50 border border-transparent'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${currentPage === 'favorites' ? 'fill-current' : ''}`} />
              <span className="hidden xl:inline">ร้านโปรด</span>
              {favorites.length > 0 && (
                <span className="min-w-[18px] h-4 px-1 rounded-full bg-red-500 text-white text-[10px] font-extrabold flex items-center justify-center leading-none">
                  {favorites.length}
                </span>
              )}
            </button>

            {/* History Icon Button */}
            <button
              onClick={() => handleNavClick('history')}
              title="ประวัติการสุ่ม"
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                currentPage === 'history'
                  ? 'bg-brand-50 text-brand-700 border border-brand-200 ring-2 ring-brand-500/20 shadow-sm'
                  : 'text-stone-600 hover:text-darkbrown hover:bg-stone-50 border border-transparent'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">ประวัติ</span>
            </button>

            {/* Sound Toggle */}
            <button
              onClick={toggleSound}
              title={muted ? 'เปิดเสียงเอฟเฟกต์' : 'ปิดเสียงเอฟเฟกต์'}
              className="p-2 text-stone-500 hover:text-darkbrown rounded-xl hover:bg-stone-50 transition-colors"
            >
              {muted ? <VolumeX className="w-4 h-4 text-stone-400" /> : <Volume2 className="w-4 h-4 text-brand-500" />}
            </button>

          </div>

          {/* Mobile Right Bar */}
          <div className="flex items-center gap-1.5 md:hidden">
            <button
              onClick={toggleSound}
              title={muted ? 'เปิดเสียง' : 'ปิดเสียง'}
              className="p-2 text-stone-500 hover:text-stone-800 rounded-lg hover:bg-stone-100 transition-colors"
            >
              {muted ? <VolumeX className="w-4 h-4 text-stone-400" /> : <Volume2 className="w-4 h-4 text-brand-500" />}
            </button>

            <button
              onClick={() => handleNavClick('random')}
              className="px-3 py-1.5 rounded-full bg-gradient-to-r from-brand-600 to-amber-600 text-white text-xs font-bold flex items-center gap-1 shadow-sm active:scale-95"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>สุ่มเลย</span>
            </button>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-stone-600 hover:text-darkbrown rounded-lg hover:bg-stone-100"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-b border-orange-100 px-4 pt-2 pb-6 space-y-2 shadow-lg animate-fadeIn">
          
          {/* Mobile Location Selector */}
          <div className="p-3 bg-cream/70 rounded-2xl border border-orange-100 mb-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-darkbrown flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-brand-500" />
                <span>พิกัดอ้างอิง:</span>
              </span>
              <span className="font-semibold text-brand-600">{location.name}</span>
            </div>

            <button
              onClick={handleGpsClick}
              className="w-full py-2 px-3 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <LocateFixed className="w-3.5 h-3.5" />
              <span>ใช้พิกัด GPS จริงของฉัน</span>
            </button>
          </div>

          {[
            { id: 'home', label: 'หน้าแรก', icon: UtensilsCrossed },
            { id: 'explore', label: 'สำรวจแผนที่', icon: Compass },
            { id: 'random', label: 'สุ่มร้านอาหาร', icon: Sparkles, highlight: true },
            { id: 'favorites', label: `รายการโปรด (${favorites.length})`, icon: Heart },
            { id: 'history', label: 'ประวัติการสุ่ม', icon: History },
          ].map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  item.highlight
                    ? 'bg-brand-500 text-white font-bold'
                    : isActive
                    ? 'bg-brand-50 text-brand-600 font-bold'
                    : 'text-stone-700 hover:bg-stone-50'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
};
