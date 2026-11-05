import React from 'react';
import { History as HistoryIcon, Clock, Sparkles, ArrowRight, Trash2, ShieldCheck, MapPin, Coins, TrendingUp } from 'lucide-react';
import { Restaurant } from '../types';
import { useHistory } from '../context/HistoryContext';
import { soundFX } from '../services/sound';

interface HistoryPageProps {
  setCurrentPage: (page: string) => void;
  onViewDetails: (restaurant: Restaurant) => void;
}

export const HistoryPage: React.FC<HistoryPageProps> = ({ setCurrentPage, onViewDetails }) => {
  const { history, clearHistory, removeHistoryItem } = useHistory();

  const budgetStats = React.useMemo(() => {
    if (history.length === 0) return null;
    const validPrices = history
      .map((h) => h.restaurant?.verified_price_min || (h.restaurant?.price_level ? h.restaurant.price_level * 50 : null))
      .filter((p): p is number => p !== null && p > 0);

    const avgPrice = validPrices.length > 0
      ? Math.round(validPrices.reduce((a, b) => a + b, 0) / validPrices.length)
      : null;

    let cheapestRest: Restaurant | null = null;
    let minPrice = Infinity;
    history.forEach((h) => {
      if (h.restaurant?.verified_price_min && h.restaurant.verified_price_min < minPrice) {
        minPrice = h.restaurant.verified_price_min;
        cheapestRest = h.restaurant;
      }
    });

    return {
      avgPrice,
      cheapestRest: cheapestRest as Restaurant | null,
      totalCount: history.length,
    };
  }, [history]);

  const formatDateTime = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString('th-TH', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoString;
    }
  };

  const handleClearHistory = () => {
    soundFX.playClick();
    if (window.confirm('คุณต้องการล้างประวัติการสุ่มทั้งหมดบนอุปกรณ์นี้ใช่หรือไม่?')) {
      clearHistory();
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 pb-20">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-orange-100">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <HistoryIcon className="w-4 h-4 text-brand-500" />
            <span className="text-xs font-bold text-brand-600 uppercase tracking-wider">
              My Random History
            </span>
          </div>
          <h1 className="text-3xl font-extrabold text-darkbrown font-thai">
            ประวัติการสุ่มของคุณ ({history.length})
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">
            บันทึกประวัติบนอุปกรณ์นี้เท่านั้น มีความเป็นส่วนตัว 100% ไม่ปนกับผู้ใช้อื่น
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {history.length > 0 && (
            <button
              onClick={handleClearHistory}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold transition-colors"
              title="ล้างประวัติทั้งหมด"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>ล้างประวัติ</span>
            </button>
          )}

          <button
            onClick={() => {
              soundFX.playClick();
              setCurrentPage('random');
            }}
            className="flex items-center gap-1.5 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-brand-600 to-amber-600 hover:from-brand-700 hover:to-amber-700 text-white text-xs font-extrabold shadow-md shadow-brand-500/20 transition-all"
          >
            <Sparkles className="w-4 h-4 text-white" />
            <span>สุ่มใหม่อีกครั้ง</span>
          </button>
        </div>
      </div>

      {/* Guest Privacy Banner */}
      <div className="p-3.5 bg-emerald-50 rounded-2xl border border-emerald-200 text-xs text-emerald-800 flex items-center justify-between gap-2 shadow-sm">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>ประวัติการสุ่มจะถูกจัดเก็บบนเบราว์เซอร์ของคุณโดยเฉพาะ ปลอดภัย ไม่ต้อง Login</span>
        </div>
        <span className="text-[10px] bg-emerald-600 text-white px-2 py-0.5 rounded-full font-bold shrink-0">
          Private Guest
        </span>
      </div>

      {/* Student Budget Tracker Summary Widget */}
      {history.length > 0 && budgetStats && (
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-amber-200/80 shadow-soft space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-stone-100">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                <Coins className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-darkbrown font-thai">
                  สถิติงบอาหารฉบับเด็ก ม.บูรพา (Student Budget Tracker)
                </h3>
                <p className="text-[11px] text-stone-500">
                  วิเคราะห์จากราคาเฉลี่ยของร้านที่คุณสุ่มได้
                </p>
              </div>
            </div>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-cream text-brand-700 border border-amber-200">
              {budgetStats.totalCount} มื้อที่ผ่านมา
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200/80 flex items-center justify-between">
              <div>
                <span className="text-stone-500 text-[11px] block">ค่าอาหารเริ่มต้นเฉลี่ย:</span>
                <span className="text-lg font-extrabold text-darkbrown font-thai">
                  {budgetStats.avgPrice ? `~${budgetStats.avgPrice} ฿ / มื้อ` : 'ตามราคาเมนู'}
                </span>
              </div>
              <TrendingUp className="w-5 h-5 text-emerald-600" />
            </div>

            {budgetStats.cheapestRest && (
              <div
                onClick={() => onViewDetails(budgetStats.cheapestRest!)}
                className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200/80 flex items-center justify-between cursor-pointer hover:bg-amber-100/60 transition-colors"
                title="คลิกเพื่อดูรายละเอียดร้าน"
              >
                <div>
                  <span className="text-stone-500 text-[11px] block">ร้านประหยัดที่สุดที่คุณสุ่มเจอ:</span>
                  <span className="text-sm font-extrabold text-brand-700 font-thai line-clamp-1">
                    {budgetStats.cheapestRest.name} ({budgetStats.cheapestRest.verified_price_min} ฿)
                  </span>
                </div>
                <ArrowRight className="w-4 h-4 text-brand-600" />
              </div>
            )}
          </div>
        </div>
      )}

      {/* History Timeline */}
      {history.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-dashed border-orange-200 space-y-4 max-w-md mx-auto shadow-soft">
          <div className="w-16 h-16 rounded-3xl bg-cream text-brand-500 flex items-center justify-center mx-auto">
            <HistoryIcon className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-bold text-darkbrown font-thai">
            ยังไม่มีประวัติการสุ่ม
          </h3>
          <p className="text-xs text-stone-500 leading-relaxed">
            เมื่อคุณหมุนวงล้อสุ่มร้านอาหาร ระบบจะบันทึกประวัติเฉพาะเครื่องของคุณไว้ที่นี่ เพื่อให้คุณย้อนดูร้านเดิมได้เสมอ
          </p>
          <div className="pt-2">
            <button
              onClick={() => {
                soundFX.playClick();
                setCurrentPage('random');
              }}
              className="px-6 py-3 rounded-2xl bg-gradient-to-r from-brand-600 to-amber-600 hover:from-brand-700 hover:to-amber-700 text-white font-extrabold text-xs shadow-md shadow-brand-500/20 transition-all inline-flex items-center gap-2"
            >
              <span>เริ่มสุ่มมื้อนี้เลย!</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {history.map((item) => {
            const rest = item.restaurant;
            return (
              <div
                key={item.id}
                className="bg-white p-5 rounded-3xl border border-orange-100/80 shadow-soft hover:shadow-soft-lg transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4">
                  {rest?.photo_url && (
                    <img
                      src={rest.photo_url}
                      alt={rest.name}
                      className="w-16 h-16 rounded-2xl object-cover shrink-0 shadow-sm"
                      loading="lazy"
                    />
                  )}
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[11px] text-stone-400 flex items-center gap-1 font-medium">
                        <Clock className="w-3 h-3" />
                        <span>{formatDateTime(item.timestamp)}</span>
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-cream text-brand-700 font-bold border border-orange-200">
                        {item.mode === 'smart' ? 'Smart Mode' : 'Fair Mode'}
                      </span>
                    </div>

                    <h4 className="font-bold text-base text-darkbrown font-thai leading-snug">
                      {rest?.name || 'ร้านอาหารบางแสน'}
                    </h4>

                    <p className="text-xs text-stone-500 line-clamp-1 mt-0.5">
                      {rest?.address || 'บางแสน ชลบุรี'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-stone-100">
                  {rest && (
                    <button
                      onClick={() => onViewDetails(rest)}
                      className="flex-1 sm:flex-initial px-4 py-2 rounded-xl bg-cream hover:bg-orange-100 text-brand-700 font-bold text-xs transition-colors"
                    >
                      ดูรายละเอียด
                    </button>
                  )}
                  <button
                    onClick={() => {
                      soundFX.playClick();
                      setCurrentPage('random');
                    }}
                    className="flex-1 sm:flex-initial px-4 py-2 rounded-xl bg-gradient-to-r from-brand-600 to-amber-600 hover:from-brand-700 hover:to-amber-700 text-white font-extrabold text-xs shadow-sm transition-all"
                  >
                    สุ่มอีกครั้ง
                  </button>
                  <button
                    onClick={() => removeHistoryItem(item.id)}
                    className="p-2 text-stone-400 hover:text-red-500 rounded-lg hover:bg-red-50 transition-colors"
                    title="ลบรายการนี้"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
};
