import React, { useRef, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import html2canvas from 'html2canvas';
import {
  X,
  Download,
  Share2,
  Check,
  Star,
  MapPin,
  UtensilsCrossed,
  CheckCircle2,
  Sparkles,
  Edit2,
  QrCode,
  AlertCircle,
} from 'lucide-react';
import { Restaurant } from '../../types';
import { soundFX } from '../../services/sound';

interface ShareCardModalProps {
  restaurant: Restaurant | null;
  selectedDish?: string | null;
  onClose: () => void;
}

export const ShareCardModal: React.FC<ShareCardModalProps> = ({
  restaurant,
  selectedDish: initialDish,
  onClose,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [currentDish, setCurrentDish] = useState<string>(
    initialDish || (restaurant?.signature_dishes?.[0] ?? 'เมนูเด็ดประจำร้าน')
  );
  const [isEditingDish, setIsEditingDish] = useState(false);
  const [tempDishText, setTempDishText] = useState(currentDish);
  const [downloading, setDownloading] = useState(false);
  const [shared, setShared] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  if (!restaurant) return null;

  const generateCardCanvas = async (): Promise<HTMLCanvasElement | null> => {
    if (!cardRef.current) return null;

    // 1. Await web fonts ready to ensure Thai font glyphs and metrics are calculated accurately
    if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }

    // 2. Capture canvas with transparent background so the rounded-3xl corners & borders match the box
    return await html2canvas(cardRef.current, {
      scale: 3, // Retina resolution for crystal clear text & images
      useCORS: true,
      allowTaint: false,
      backgroundColor: null, // Transparent outside the rounded corners
      logging: false,
      onclone: (clonedDoc) => {
        // Hide edit button and any interactive controls marked to ignore
        const ignoreElements = clonedDoc.querySelectorAll('[data-html2canvas-ignore="true"]');
        ignoreElements.forEach((el) => {
          (el as HTMLElement).style.display = 'none';
        });

        // Ensure title in clone has natural wrapping and proper line height
        const titleEl = clonedDoc.querySelector<HTMLElement>('[data-share-title="true"]');
        if (titleEl) {
          titleEl.style.lineHeight = '1.35';
          titleEl.style.wordBreak = 'normal';
          titleEl.style.overflowWrap = 'break-word';
        }

        // Ensure address in clone wraps naturally at word boundaries
        const addressEl = clonedDoc.querySelector<HTMLElement>('[data-share-address="true"]');
        if (addressEl) {
          addressEl.style.lineHeight = '1.4';
          addressEl.style.wordBreak = 'normal';
          addressEl.style.overflowWrap = 'break-word';
        }

        // Ensure dish text in clone has natural wrapping
        const dishEl = clonedDoc.querySelector<HTMLElement>('[data-share-dish="true"]');
        if (dishEl) {
          dishEl.style.lineHeight = '1.35';
          dishEl.style.wordBreak = 'normal';
          dishEl.style.overflowWrap = 'break-word';
        }
      },
    });
  };

  const handleDownload = async () => {
    if (!cardRef.current || downloading) return;
    setDownloading(true);
    setErrorMessage(null);
    soundFX.playClick();

    try {
      const canvas = await generateCardCanvas();
      if (!canvas) {
        throw new Error('ไม่สามารถสร้างรูปภาพได้');
      }

      const image = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = image;
      link.download = `kinraidee-${restaurant.name.replace(/\s+/g, '-')}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      soundFX.playWin();
      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 2500);
    } catch (err: any) {
      console.error('Failed to generate share card image:', err);
      setErrorMessage('เกิดข้อผิดพลาดในการสร้างภาพ กรุณาลองอีกครั้ง');
    } finally {
      setDownloading(false);
    }
  };

  const handleNativeShare = async () => {
    if (!cardRef.current || downloading) return;
    setDownloading(true);
    setErrorMessage(null);
    soundFX.playClick();

    try {
      const canvas = await generateCardCanvas();
      if (!canvas) {
        throw new Error('ไม่สามารถสร้างรูปภาพได้');
      }

      canvas.toBlob(async (blob) => {
        if (!blob) {
          handleDownload();
          return;
        }
        const file = new File([blob], `kinraidee-${restaurant.name.replace(/\s+/g, '-')}.png`, {
          type: 'image/png',
        });

        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({
              title: `มื้อนี้กินที่: ${restaurant.name}`,
              text: `วงล้อ Kin Rai Dee บางแสน เลือกแล้ว! ไปกินที่ ${restaurant.name} เมนู ${currentDish}`,
              files: [file],
            });
            setShared(true);
            setTimeout(() => setShared(false), 2000);
            return;
          } catch {
            // User cancelled share
          }
        }

        // Fallback to direct download
        handleDownload();
      });
    } catch (err) {
      console.error('Share error:', err);
      handleDownload();
    } finally {
      setDownloading(false);
    }
  };

  const handleSaveCustomDish = (e: React.FormEvent) => {
    e.preventDefault();
    if (tempDishText.trim()) {
      setCurrentDish(tempDishText.trim());
      setIsEditingDish(false);
      soundFX.playClick();
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-3 sm:p-4 bg-stone-950/85 backdrop-blur-md animate-fadeIn overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-[400px] w-full p-4 sm:p-5 shadow-2xl relative border border-orange-100 space-y-3 my-auto animate-scaleUp text-left">
        
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between pb-2 border-b border-stone-100">
          <div className="flex items-center gap-1.5 text-xs font-bold text-darkbrown font-thai">
            <Sparkles className="w-4 h-4 text-brand-500" />
            <span>การ์ดสตอรี่สำหรับแชร์ (Story Card)</span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-stone-100 text-stone-500 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* The Actual Shareable Story Card (Rendered & Captured) */}
        <div
          ref={cardRef}
          data-share-card="true"
          className="w-full bg-[#180E09] bg-gradient-to-b from-[#1E120B] via-[#26160D] to-[#120A06] text-white p-4 sm:p-5 rounded-2xl sm:rounded-3xl border border-amber-500/35 shadow-xl space-y-3 font-thai select-none overflow-hidden"
        >
          {/* Top Brand Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-brand-500 to-amber-500 flex items-center justify-center text-white shadow-sm shrink-0">
                <UtensilsCrossed className="w-3.5 h-3.5" />
              </div>
              <div>
                <h4 className="font-extrabold text-xs tracking-tight text-white font-thai leading-tight">
                  กินไรดี <span className="text-brand-400">บางแสน?</span>
                </h4>
                <p className="text-[9px] text-stone-400 font-thai leading-none mt-0.5">วงล้อสุ่มร้านเด็ด ม.บูรพา</p>
              </div>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-brand-500/20 text-brand-400 border border-brand-500/30 text-[10px] font-bold font-thai tracking-wide shrink-0">
              มื้อนี้ฟันธงแล้ว
            </span>
          </div>

          {/* Restaurant Photo Frame */}
          <div className="relative aspect-[16/10] rounded-xl overflow-hidden shadow-inner border border-white/10 bg-stone-900">
            <img
              src={restaurant.photo_url || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&auto=format&fit=crop'}
              alt={restaurant.name}
              crossOrigin="anonymous"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none" />
            
            <div className="absolute top-2 left-2 bg-black/60 backdrop-blur-md px-2 py-0.5 rounded-full text-[10px] font-bold text-white flex items-center gap-1 border border-white/10">
              <Star className="w-3 h-3 fill-amber-400 text-amber-400 shrink-0" />
              <span>{restaurant.rating.toFixed(1)}</span>
              <span className="text-stone-300 font-normal">({restaurant.user_ratings_total})</span>
            </div>

            {restaurant.category_name && (
              <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full bg-brand-600 text-white text-[10px] font-extrabold shadow-sm font-thai">
                {restaurant.category_name}
              </div>
            )}
          </div>

          {/* Restaurant Info */}
          <div className="space-y-1 pt-0.5">
            <h3
              data-share-title="true"
              className="text-base sm:text-lg font-extrabold text-white font-thai leading-snug break-words tracking-tight"
            >
              {restaurant.name}
            </h3>
            <div className="flex items-start gap-1.5 text-xs text-stone-300">
              <MapPin className="w-3.5 h-3.5 text-brand-400 shrink-0 mt-0.5" />
              <p
                data-share-address="true"
                className="font-thai text-xs text-stone-300 leading-normal break-words m-0 p-0"
              >
                {restaurant.address}
              </p>
            </div>
          </div>

          {/* Signature Dish Highlight Box (Editable) */}
          <div className="p-2.5 sm:p-3 rounded-xl bg-gradient-to-r from-brand-900/60 to-amber-900/40 border border-brand-500/40 space-y-1">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1 text-[10px] font-extrabold text-amber-300 uppercase tracking-wider font-thai">
                <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
                <span>เมนูเด็ดที่จะสั่งมื้อนี้:</span>
              </div>
              {!isEditingDish && (
                <button
                  type="button"
                  data-html2canvas-ignore="true"
                  onClick={() => {
                    setTempDishText(currentDish);
                    setIsEditingDish(true);
                  }}
                  className="text-[10px] text-brand-300 hover:text-white flex items-center gap-0.5 underline transition-colors cursor-pointer"
                  title="แก้ไขชื่อเมนูตามใจคุณ"
                >
                  <Edit2 className="w-2.5 h-2.5 shrink-0" />
                  <span>พิมพ์เมนูเอง</span>
                </button>
              )}
            </div>

            {isEditingDish ? (
              <form onSubmit={handleSaveCustomDish} className="flex items-center gap-1.5 pt-1">
                <input
                  type="text"
                  value={tempDishText}
                  onChange={(e) => setTempDishText(e.target.value)}
                  placeholder="พิมพ์ชื่อเมนูที่คุณอยากกิน..."
                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-black/60 border border-brand-400 text-xs text-white placeholder-stone-500 focus:outline-none font-thai"
                  autoFocus
                />
                <button
                  type="submit"
                  className="px-2.5 py-1.5 rounded-lg bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs shrink-0 font-thai"
                >
                  บันทึก
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditingDish(false)}
                  className="px-2 py-1.5 rounded-lg bg-stone-800 text-stone-300 hover:text-white text-xs shrink-0 font-thai"
                >
                  ยกเลิก
                </button>
              </form>
            ) : (
              <p
                data-share-dish="true"
                className="font-extrabold text-sm sm:text-base text-amber-100 font-thai leading-snug break-words m-0 p-0"
              >
                {currentDish}
              </p>
            )}
          </div>

          {/* Bottom Card Watermark & QR Code */}
          <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[10px] text-stone-400 font-thai">
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5 font-semibold text-stone-200">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>ร้านจริงในบางแสน ชลบุรี</span>
              </div>
              <p className="text-[9px] text-stone-400 leading-tight font-thai">สแกนโค้ดเปิดพิกัด Google Maps</p>
            </div>

            <div className="flex items-center gap-2">
              <div className="p-1 rounded-lg bg-white shadow-sm flex items-center justify-center shrink-0">
                <QrCode className="w-5 h-5 text-stone-900" />
              </div>
              <div className="text-right">
                <span className="font-mono text-brand-400 font-bold block text-[10px] leading-tight">kinraidee</span>
                <span className="text-[8px] text-stone-400 block font-sans">.bangsaen</span>
              </div>
            </div>
          </div>
        </div>

        {/* Feedback alerts */}
        {downloadSuccess && (
          <p className="text-center text-xs text-emerald-600 font-bold animate-fadeIn">
            บันทึกรูปภาพการ์ดสตอรี่ลงเครื่องเรียบร้อยแล้ว
          </p>
        )}
        {errorMessage && (
          <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-1.5 animate-fadeIn">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="space-y-2 pt-1">
          <button
            onClick={handleNativeShare}
            disabled={downloading}
            className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-brand-600 via-amber-600 to-brand-700 hover:from-brand-700 hover:to-amber-700 text-white font-extrabold text-xs shadow-md transition-all flex items-center justify-center gap-2 active:scale-98 disabled:opacity-50"
          >
            {shared ? (
              <>
                <Check className="w-4 h-4 text-white" />
                <span>แชร์เรียบร้อยแล้ว!</span>
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4" />
                <span>แชร์ลง IG Stories / LINE</span>
              </>
            )}
          </button>

          <button
            onClick={handleDownload}
            disabled={downloading}
            className="w-full py-2.5 px-4 rounded-2xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Download className="w-4 h-4 text-stone-600" />
            <span>{downloading ? 'กำลังสร้างรูปภาพ...' : 'บันทึกรูปภาพลงเครื่อง (PNG)'}</span>
          </button>
        </div>

      </div>
    </div>,
    document.body
  );
};

