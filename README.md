# KIN RAI DEE BANGSAEN (กินไรดี บางแสน?)
> **"ไม่รู้จะกินอะไร ให้เราสุ่มให้!"**  
> *Modern Minimalist & Floating Island Restaurant Discovery Platform for Burapha University and Bangsaen Beach, Chonburi, Thailand.*

---

## Project Overview

**Kin Rai Dee Bangsaen** is a full-stack restaurant discovery and randomization web application designed specifically for Bangsaen, Chonburi. It eliminates the everyday question faced by Burapha University students, tourists, and locals: **"Where and what should we eat today?"**

Built with a **Modern Minimalist & Floating Island** design language, the platform features a zero-login guest barrier, physics-based Canvas spinning wheel, verified student meal budgets, and authentic data from **100 real Bangsaen restaurants**.

---

## Core Features & Capabilities

### 1. Modern Minimalist & Floating Island Experience
- **Floating Island Navigation**: Sleek glassmorphism pill navigation bar with active state indicators and quick location selector.
- **Zero-Login Barrier (Private Guest Mode)**: Immediate access to all randomization, filtering, history, and favorites without forced registration.
- **Clean Aesthetic (Zero Emojis)**: Clean, distraction-free visual hierarchy powered by semantic Lucide SVG icons and modern Thai typography (`Prompt` & `Noto Sans Thai`).

### 2. Comprehensive 100 Bangsaen Restaurants Dataset
- **Curated & Verified**: 100 authentic restaurants, street food stalls, cafes, seafood spots, and late-night eateries across Bangsaen, Wonnapha Beach, Khao Sam Muk, and Burapha University.
- **Student Budget Tiers**: Verified price ranges (เช่น 40-70 THB, 50-120 THB) surveyed from real student menus.
- **Signature Dishes**: Pre-cataloged top dishes for every restaurant to streamline ordering decisions.

### 3. Core Randomizer (Spinning Wheel & Sound Synthesis)
- **Physics-Based Canvas Wheel**: Smooth deceleration curve with dynamic slice generation based on matching candidates.
- **Web Audio API Sound Engine**: Mechanical ticker clicks and victory fanfare synthesized in code with zero external audio file downloads.
- **Dual Random Modes**:
  - **Fair Mode**: Equal probability for every eligible restaurant.
  - **Smart Weighted Mode**: Weight calculations derived from Google ratings, student popularity, and proximity.
- **Automatic Mobile Auto-Scroll**: Smoothly scrolls the winning restaurant into view on mobile screens once the spin completes.

### 4. Interactive Dish Randomizer & Custom Dish Input
- **Signature Dish Roll**: 1-click randomize button to choose a specific dish from the winning restaurant.
- **Custom Dish Input (พิมพ์เมนูเอง)**: Users can enter their own custom meal preference (e.g. ข้าวกะเพราหมูกรอบไข่ดาว) which synchronizes with the order summary and shareable cards.

### 5. VS Battle Mode (สุ่มดวล 2 ร้านตัดสินใจกับเพื่อน)
- **Side-by-Side Comparison**: Randomly matches 2 candidate restaurants in a split card dialog.
- **Group Voting**: Lets groups of friends compare photos, ratings, price tiers, and signature dishes before casting a vote.
- **Confetti Victory**: Confetti celebration upon crowning the chosen winner.

### 6. IG Story Card Generator (9:16) & LINE Sharing
- **Instagram Story Card (1080x1920)**: Generates a high-resolution story card with modern typography, meal badge, and restaurant details.
- **Scannable Google Maps QR Code**: Automatically generates a QR code directly linking to Google Maps navigation for friends viewing the story.
- **CORS-Safe Export**: Engineered with cross-origin image safety and graceful icon fallbacks to ensure reliable image generation across mobile webviews.
- **1-Click Copy & LINE Share**: Formatted text summary with name, category, recommended dish, and Google Maps routing link.

### 7. Vehicle & Proximity Mode with GPS Reference
- **Travel Modes**:
  - เดินเท้า (Walking): 1 km radius around dormitories and campus.
  - มอเตอร์ไซค์ (Motorbike): 3 km radius covering Bangsaen Beach and Wang Mook Market.
  - รถยนต์ (Car): 7 km radius extending to Ang Sila and Khao Sam Muk.
- **Real-Time GPS Reference**: One-click toggle between device geolocation and standard Bangsaen landmarks (หน้า ม.บูรพา, หาดวอนนภา, แหลมแท่น).

### 8. Quick Shortcuts & Late-Night Filter
- **หิวรอบดึก (เปิดอยู่ตอนนี้)**: 1-click home page shortcut that filters only restaurants open late and currently operating.
- **พักเที่ยงรีบกิน**: Quick budget filter under 100 THB within 1 km.
- **ก๊วนชาบู / หมูกระทะ**: Category shortcut for student group hangouts.

### 9. Student Budget Tracker (History Page)
- **Private Device History**: Spin history securely saved in localStorage.
- **Average Meal Cost**: Calculates average expenditure based on verified restaurant price minimums.
- **Most Economical Spot**: Highlights the cheapest dining option discovered in your spin history.

### 10. Progressive Web App (PWA Ready)
- **Installable Web App**: Add to Home Screen support via `manifest.json` on iOS and Android.
- **Offline Shell**: Service worker caching for fast reloads and dependable performance.

---

## User Journey & Experience Flows

The user experience in **Kin Rai Dee Bangsaen** is engineered around speed, zero friction, and instant decision-making. Here are the 3 primary user journeys:

### Journey 1: เด็กหอรอบดึก / พักเที่ยงเวลาน้อย (Quick Solo Decision)
> **เป้าหมาย**: ตัดสินใจเลือกร้านและเมนูอาหารได้ภายในเวลาไม่เกิน 30 วินาที พร้อมออกเดินทางได้ทันที

```mermaid
flowchart LR
    A["1. เปิดเว็บ (ไม่ต้อง Login)"] --> B["2. สุ่มด่วน / เลือกยานพาหนะ"]
    B --> C["3. หมุนวงล้อสุ่มร้าน (Wheel Spin)"]
    C --> D["4. สุ่มเมนูเด็ด / พิมพ์เมนูเอง"]
    D --> E["5. นำทาง Google Maps หรือ Delivery"]
```

1. **Discovery & Instant Access**: ผู้ใช้เปิดเว็บเบราว์เซอร์หรือเปิดจาก PWA บนหน้าจอมือถือ เข้าสู่ระบบได้ทันทีโดยไม่มีหน้าต่างบังคับเข้าสู่ระบบ (Zero-Login Barrier).
2. **Context Setup**: ระบบจับพิกัดปัจจุบัน (GPS) หรือใช้หมุดแลนด์มาร์ก (เช่น หน้า ม.บูรพา). ผู้ใช้เลือกพาหนะ เช่น "เดินเท้า (1 กม.)" หรือกดปุ่มทางลัด "หิวรอบดึก (เปิดอยู่ตอนนี้)".
3. **Randomization**: กดปุ่มหมุนวงล้อ ระบบเล่นเสียงสังเคราะห์แบบเครื่องกล หมุนชะลอความเร็วด้วยฟิสิกส์ และจุดพลุเฉลิมฉลองเมื่อได้ร้านผู้ชนะ พร้อมเลื่อนหน้าจอไปยังการ์ดผลลัพธ์อัตโนมัติบนมือถือ.
4. **Dish Decision**: สุ่มเมนูเด็ดประจำร้าน (Dish Randomizer) หรือแตะ "พิมพ์เมนูเอง" เพื่อระบุเมนูที่ต้องการ.
5. **Action & Execution**: กดปุ่ม "นำทาง Maps" เพื่อเปิด Google Maps ทันที หรือกดลิงก์สั่ง Delivery ผ่าน LINE MAN / Grab.

---

### Journey 2: ก๊วนเพื่อนอะไรก็ได้ / แก้ปัญหาเถียงกัน (Group Decision Duel)
> **เป้าหมาย**: จบปัญหาความลังเลในกลุ่มเพื่อนด้วยการโหวตตัดสินแบบเห็นภาพชัดเจน

```mermaid
flowchart LR
    A["1. รวมตัวกับกลุ่มเพื่อน"] --> B["2. เข้า VS Battle Mode"]
    B --> C["3. เปรียบเทียบ 2 ร้านสุ่ม"]
    C --> D["4. สมาชิกโหวตเลือกร้าน"]
    D --> E["5. ส่งแชร์เข้า LINE กลุ่ม"]
```

1. **Trigger**: กลุ่มเพื่อนกำลังคิดไม่ออกว่าจะกินร้านไหน และไม่อยากสุ่มร้านเดียวแล้วเพื่อนไม่เห็นด้วย.
2. **Mode Activation**: กดปุ่ม "โหมดสุ่มดวล 2 ร้าน (VS Battle)".
3. **Comparison**: ระบบสุ่มร้านอาหาร 2 ร้านที่เข้าเกณฑ์มาแสดงเทียบกันแบบ Side-by-Side (รูปถ่าย, ระยะทาง, ช่วงราคา, คะแนนรีวิว, และเมนูแนะนำ).
4. **Voting & Crown**: กลุ่มเพื่อนช่วยกันเลือกร้านที่โดนใจที่สุด เมื่อแตะเลือกร้าน ระบบจะเฉลิมฉลองด้วย Confetti และยกให้เป็นร้านประจำมื้อ.
5. **Group Share**: กดปุ่ม "ส่ง LINE" หรือ "คัดลอกสรุปผล" เพื่อแชร์ชื่อร้าน พิกัด และเมนูให้เพื่อนทุกคนในกลุ่มเดินทางไปเจอกัน.

---

### Journey 3: นักท่องเที่ยว / สายคาเฟ่ริมหาด & แชร์สตอรี่ (Social & Exploration)
> **เป้าหมาย**: ค้นพบร้านบรรยากาศดีริมทะเล พร้อมสร้างการ์ดอวดเพื่อนลง Instagram Story

```mermaid
flowchart LR
    A["1. เลือกพิกัดหาดวอน / แหลมแท่น"] --> B["2. สุ่มร้านหรือสำรวจแผนที่"]
    B --> C["3. สร้างการ์ด IG Story (9:16)"]
    C --> D["4. เซฟรูปภาพพร้อม QR Code"]
    D --> E["5. โพสต์ลง IG Story / โซเชียล"]
```

1. **Location Filter**: เลือกจุดอ้างอิงเป็น "หาดวอนนภา" หรือ "แหลมแท่น" พร้อมปรับรัศมีเป็น "รถยนต์ (7 กม.)" หรือเลือกหมวดหมู่อาหารทะเล / คาเฟ่.
2. **Discovery**: หมุนวงล้อหรือเปิด "สำรวจแผนที่" เพื่อดูพิกัดร้านเด็ดริมหาด.
3. **Card Generation**: เมื่อได้ร้านและเมนูที่ถูกใจ แตะปุ่ม "การ์ด IG" เพื่อเปิดตัวสร้างการ์ดรูปภาพแนวตั้ง 9:16 สไตล์ Modern Minimalist.
4. **QR Code Integration**: ระบบเรนเดอร์ภาพพร้อม QR Code เปิดพิกัด Google Maps โดยอัตโนมัติ เพื่อให้ผู้ติดตามสามารถสแกนตามรอยได้.
5. **Publish & Viral**: ดาวน์โหลดรูปภาพลงอัลบั้มและแชร์ลง Instagram Story หรือแพลตฟอร์มโซเชียลมีเดีย.

---

## Technology Stack

| Component | Technology | Description |
|---|---|---|
| **Frontend Framework** | React 18, TypeScript, Vite 6 | Fast modern single-page architecture |
| **Styling & UI** | Tailwind CSS 3.4, Lucide React | Modern Minimalist & Floating Island styling |
| **Audio Engine** | Web Audio API Synthesizer | Synthesizes click, dice, tick, and fanfare audio |
| **Animation & Export** | Canvas Confetti, html2canvas | Physics particles and 9:16 Story card exporter |
| **Maps & Location** | Leaflet, OpenStreetMap | Interactive Bangsaen food map |
| **Backend API** | Node.js v24+, Express.js, TypeScript | RESTful JSON API with rate limiting and CORS |
| **Database Engine** | MySQL 8.0+ / Embedded Store | Dual-mode database with automatic in-memory fallback |
| **Data Integrity** | Bangsaen 100 Dataset | Hand-verified coordinates, price bands, and menus |

---

## Getting Started

### Prerequisites
- Node.js (v18, v20, or v24+)
- npm (v9+)

### 1. Installation
Clone the repository and install all dependencies:
```bash
npm run install:all
```

### 2. Environment Configuration
Verify or copy the environment configuration files:

**Backend (`backend/.env`):**
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:3000
JWT_SECRET=kin_rai_dee_bangsaen_super_secret_jwt_key_2026

# MySQL Configuration (Embedded fallback active if MySQL is not running)
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=kin_rai_dee_bangsaen

BANGSAEN_LAT=13.2849
BANGSAEN_LNG=100.9234
```

**Frontend (`frontend/.env`):**
```env
VITE_API_URL=http://localhost:5000/api
```

### 3. Run Development Servers
Start both backend and frontend concurrently:
```bash
npm run dev
```

- **Frontend App**: [http://localhost:3000](http://localhost:3000)
- **Backend API**: [http://localhost:5000/api](http://localhost:5000/api)
- **Health Check**: [http://localhost:5000/api/health](http://localhost:5000/api/health)
- **Restaurants API**: [http://localhost:5000/api/restaurants](http://localhost:5000/api/restaurants)

---

## Demo Accounts

The application functions completely without logging in. For testing the Admin Dashboard and cloud sync features, use the credentials below:

| Role | Email | Password | Access Rights |
|---|---|---|---|
| **Admin** | `admin@kinraidee.com` | `admin123` | Full Admin Dashboard, price editing, restaurant catalog management |
| **Student (BUU)** | `student@buu.ac.th` | `student123` | Cloud favorites sync, custom preferences |

---

## Project Structure

```
d:\food_every_where\
├── backend/
│   ├── database/
│   │   ├── schema.sql                     # Relational schema
│   │   └── seed.sql                       # Initial seed records
│   ├── src/
│   │   ├── database/
│   │   │   ├── bangsaenRestaurantsData.ts # 100 authentic Bangsaen restaurant records
│   │   │   ├── db.ts                      # MySQL & Embedded Relational Store
│   │   │   └── init-db.ts                 # Bootstrap script
│   │   ├── routes/
│   │   │   ├── adminRoutes.ts             # Admin analytics & catalog editing
│   │   │   ├── authRoutes.ts              # Authentication & preferences
│   │   │   ├── favoriteRoutes.ts          # Saved spots
│   │   │   ├── historyRoutes.ts           # Spin history
│   │   │   ├── placesRoutes.ts            # Places proxy & landmarks
│   │   │   ├── randomRoutes.ts            # Randomization logic
│   │   │   └── restaurantRoutes.ts        # Filtering, distance, and search
│   │   ├── services/
│   │   │   └── randomizeService.ts        # Fair and Weighted algorithms
│   │   └── server.ts                      # Express application entry
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── public/
│   │   ├── manifest.json                  # PWA Web App Manifest
│   │   └── sw.js                          # Service Worker caching
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/                    # Navbar (Floating Island), Footer, AuthModal
│   │   │   ├── map/                       # BangsaenMap (Leaflet interactive map)
│   │   │   ├── random/                    # SpinningWheel (Canvas physics)
│   │   │   └── restaurant/                # RestaurantCard, RestaurantDetailModal
│   │   ├── context/                       # Auth, Favorites, Filter, Location, History
│   │   ├── pages/
│   │   │   ├── AdminPage.tsx              # Analytics and pricing management
│   │   │   ├── ExplorePage.tsx            # Interactive map and list
│   │   │   ├── FavoritesPage.tsx          # Saved bookmarks
│   │   │   ├── FilterPage.tsx             # Budget, distance, and category filters
│   │   │   ├── HistoryPage.tsx            # Spin history & Student Budget Tracker
│   │   │   ├── HomePage.tsx               # Hero, quick shortcuts, category pills
│   │   │   ├── RandomPage.tsx             # Spinning wheel, VS Battle, dish randomizer
│   │   │   └── ShareCardModal.tsx         # 9:16 IG Story Card generator with QR Code
│   │   ├── services/
│   │   │   ├── api.ts                     # REST client
│   │   │   └── sound.ts                   # Web Audio API Sound Synthesizer
│   │   ├── types/                         # TypeScript interfaces
│   │   ├── App.tsx                        # Root layout & page router
│   │   └── main.tsx                       # Entry point
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.ts
├── docs/                                  # Technical specifications & guides
├── package.json                           # Root convenience scripts
└── README.md                              # Project documentation
```

---

## Terms of Service & Data Usage

- **Zero Scraping Policy**: Data is served via documented API structures and curated local records.
- **Budget Pricing Accuracy**: Google Places does not offer detailed student menu pricing. All budget ranges are field-verified and maintained with explicit price minimums/maximums.
- **External Maps Linking**: Navigation buttons open Google Maps using documented URL schemes (`https://www.google.com/maps/dir/?api=1`).

---

## License

This project is licensed under the MIT License.  
Crafted for Burapha University students, residents, and visitors to Bangsaen, Chonburi, Thailand.
