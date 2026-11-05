import React from 'react';
import { UtensilsCrossed, Heart, ShieldCheck, MapPin } from 'lucide-react';

interface FooterProps {
  setCurrentPage: (page: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ setCurrentPage }) => {
  return (
    <footer className="bg-darkbrown text-stone-300 pt-16 pb-12 mt-20 border-t border-brand-900/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-stone-800">
          
          {/* Brand Info */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-brand-500 flex items-center justify-center text-white shadow-md">
                <UtensilsCrossed className="w-5 h-5" />
              </div>
              <span className="font-extrabold text-xl text-white font-thai">
                กินไรดี <span className="text-brand-500">บางแสน?</span>
              </span>
            </div>
            <p className="text-sm text-stone-400 leading-relaxed">
              แพลตฟอร์มค้นหาและสุ่มร้านอาหารยอดฮิตในบางแสน ชลบุรี ช่วยแก้ปัญหาคิดไม่ออกว่าจะกินอะไร สำหรับนิสิต ม.บูรพา นักท่องเที่ยว และชาวบางแสน
            </p>
            <div className="flex items-center gap-2 text-xs text-brand-400">
              <MapPin className="w-4 h-4" />
              <span>หาดบางแสน • หาดวอนนภา • ม.บูรพา • เขาสามมุข</span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-white font-semibold text-base mb-4 font-thai">เมนูด่วน</h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  onClick={() => setCurrentPage('home')}
                  className="hover:text-brand-400 transition-colors"
                >
                  หน้าแรก
                </button>
              </li>
              <li>
                <button
                  onClick={() => setCurrentPage('filter')}
                  className="hover:text-brand-400 transition-colors"
                >
                  ตัวกรอง & เงื่อนไขการสุ่ม
                </button>
              </li>
              <li>
                <button
                  onClick={() => setCurrentPage('random')}
                  className="hover:text-brand-400 transition-colors text-brand-400 font-medium"
                >
                  วงล้อสุ่มร้านอาหาร
                </button>
              </li>
              <li>
                <button
                  onClick={() => setCurrentPage('explore')}
                  className="hover:text-brand-400 transition-colors"
                >
                  สำรวจร้านค้าบนแผนที่
                </button>
              </li>
              <li>
                <button
                  onClick={() => setCurrentPage('favorites')}
                  className="hover:text-brand-400 transition-colors"
                >
                  รายการโปรดของฉัน
                </button>
              </li>
            </ul>
          </div>

          {/* Food Categories */}
          <div>
            <h4 className="text-white font-semibold text-base mb-4 font-thai">หมวดยอดนิยม</h4>
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="px-2.5 py-1 rounded-md bg-stone-800 text-stone-300">อาหารไทย / ตามสั่ง</span>
              <span className="px-2.5 py-1 rounded-md bg-stone-800 text-stone-300">อาหารทะเล ซีฟู้ด</span>
              <span className="px-2.5 py-1 rounded-md bg-stone-800 text-stone-300">ชาบู & หมูกระทะ</span>
              <span className="px-2.5 py-1 rounded-md bg-stone-800 text-stone-300">ก๋วยเตี๋ยวต้มยำ</span>
              <span className="px-2.5 py-1 rounded-md bg-stone-800 text-stone-300">คาเฟ่ริมหาดวอน</span>
              <span className="px-2.5 py-1 rounded-md bg-stone-800 text-stone-300">ราเมงสไตล์ญี่ปุ่น</span>
              <span className="px-2.5 py-1 rounded-md bg-stone-800 text-stone-300">ของหวาน หนองมน</span>
            </div>
          </div>

          {/* Google & Disclaimer Policy */}
          <div className="space-y-3">
            <h4 className="text-white font-semibold text-base mb-4 font-thai flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-brand-500" />
              <span>มาตรฐานข้อมูล & API</span>
            </h4>
            <p className="text-xs text-stone-400 leading-relaxed">
              ระบบเชื่อมต่อกับ <strong>Google Places API (New)</strong> เพื่อแสดงข้อมูลพิกัด เรตติ้ง และรูปภาพอย่างถูกต้องตามข้อกำหนดการให้บริการ
            </p>
            <div className="p-3 rounded-xl bg-stone-800/80 border border-stone-700 text-xs text-stone-400">
              <span className="text-brand-400 font-semibold block mb-1">นโยบายราคา:</span>
              ราคางบประมาณต่อนิสิตเป็นราคาที่ทีมงานตรวจสอบแล้ว (Admin Verified) หรือเป็นการประเมินเบื้องต้น ไม่ได้อ้างว่าเป็นข้อมูลราคาทางการของ Google
            </div>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-stone-500 gap-4">
          <p>© 2026 KIN RAI DEE BANGSAEN. All rights reserved. Made with love for Burapha University students.</p>
          <div className="flex items-center gap-1">
            <span>Powered by</span>
            <span className="font-semibold text-stone-400">Google Places API</span>
            <span className="mx-2">•</span>
            <span className="flex items-center gap-1 text-brand-400">
              Crafted with <Heart className="w-3.5 h-3.5 fill-brand-400" /> in Bangsaen
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};

