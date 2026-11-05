#  REQUIREMENTS & INSTALLATION GUIDE
## KIN RAI DEE BANGSAEN (กินไรดี บางแสน?)
*Tagline: "ไม่รู้จะกินอะไร ให้เราสุ่มให้!"*

เอกสารนี้รวบรวม**สิ่งที่ต้องติดตั้งในเครื่อง (Prerequisites)**, ข้อกำหนดของระบบ (System Requirements), รายการแพ็กเกจทั้งหมด (Dependencies), และวิธีเริ่มรันระบบแบบง่ายที่สุด (1-Click & CLI)

---

##  1. สิ่งที่ต้องติดตั้งในเครื่องคอมพิวเตอร์ (What to Install)

เพื่อให้สามารถรันเว็บแอปพลิเคชันได้ ต้องมีสิ่งเหล่านี้ติดตั้งอยู่ในเครื่อง:

### 1.1 สิ่งจำเป็นที่ต้องติดตั้ง (Required)
| สิ่งที่ต้องติดตั้ง | เวอร์ชันที่รองรับ | ลิงก์ดาวน์โหลดอย่างเป็นทางการ | รายละเอียด |
|---|---|---|---|
| **Node.js** | **v18.0.0 ขึ้นไป**<br>*(แนะนำ v20 LTS หรือ v22/v24)* | [ดาวน์โหลด Node.js](https://nodejs.org/en/download) | รันไทม์ JavaScript สำหรับประมวลผล Backend และรันเซิร์ฟเวอร์ |
| **npm** | **v9.0.0 ขึ้นไป** | *(ติดตั้งมาพร้อมกับ Node.js อัตโนมัติ)* | ตัวจัดการแพ็กเกจของ Node.js |
| **เว็บเบราว์เซอร์** | เวอร์ชันปัจจุบัน | [Google Chrome](https://www.google.com/chrome/) หรือ Microsoft Edge | รองรับ Geolocation API (GPS) และ HTML5 Canvas สำหรับวงล้อ |

>  **วิธีตรวจสอบว่าเครื่องของคุณมี Node.js และ npm หรือยัง:**
> 1. เปิดโปรแกรม **Terminal / PowerShell** หรือ **Command Prompt (cmd)**
> 2. พิมพ์คำสั่ง:
>    ```bash
>    node -v
>    npm -v
>    ```
> 3. หากแสดงเวอร์ชันขึ้นมา (เช่น `v20.x.x` หรือ `v24.x.x`) แสดงว่าติดตั้งพร้อมใช้งานแล้ว

---

### 1.2 สิ่งที่เป็นตัวเลือกเสริม (Optional - ไม่ต้องติดตั้งก็ใช้งานได้ทันที)
| ตัวเลือก | รายละเอียด | หากไม่ติดตั้ง |
|---|---|---|
| **MySQL 8.0+** | ฐานข้อมูลเชิงสัมพันธ์ | **ไม่ต้องติดตั้งก็ได้** เพราะระบบมี **Built-in Embedded Relational Engine** ในตัว พร้อมข้อมูลร้านอาหารจริง 24 ร้านในบางแสน ใช้งานได้ทันที 100% |
| **Google Places API Key** | คีย์สำหรับดึงข้อมูลสดจาก Google Maps (New API) | **ไม่ต้องมีก็ได้** เพราะระบบมีชุดข้อมูลที่ผ่านการตรวจสอบพิกัดจริง (Curated Bangsaen Verified Dataset) รองรับทั้ง ม.บูรพา ซอยสดใส เขาสามมุข ชายหาดบางแสน |
| **Git** | ซอฟต์แวร์ควบคุมเวอร์ชันโค้ด | [ดาวน์โหลด Git](https://git-scm.com/) (ใช้เมื่อต้องการโคลนโค้ดจาก GitHub) |

---

##  2. รายการแพ็กเกจโปรแกรมที่ระบบติดตั้งให้อัตโนมัติ (Dependencies)

ระบบใช้โครงสร้าง Monorepo รวมทุกส่วนไว้ด้วยกัน แพ็กเกจเหล่านี้จะถูกดาวน์โหลดและติดตั้งให้อัตโนมัติเมื่อกดรัน `install.bat` หรือ `npm run install:all`:

### 2.1 Backend Packages (`backend/package.json`)
* **express** (`^4.21.2`): เว็บเซิร์ฟเวอร์หลักและ REST API
* **mysql2** (`^3.12.0`): ไดรเวอร์เชื่อมต่อฐานข้อมูล MySQL
* **cors** (`^2.8.5`): จัดการสิทธิ์การเรียก API ข้ามโดเมน/พอร์ต
* **dotenv** (`^16.4.7`): จัดการ Environment Variables จาก `.env`
* **axios** (`^1.7.9`): HTTP Client เชื่อมต่อ Google Places API (New)
* **bcryptjs** (`^3.0.2`): การเข้ารหัสความปลอดภัยแฮชรหัสผ่าน
* **jsonwebtoken** (`^9.0.2`): โทเค็น JWT สำหรับระบบยืนยันตัวตนแอดมิน
* **express-rate-limit** (`^7.5.0`): ป้องกัน DDoS และสแปมรีเควสต์
* **zod** (`^3.24.2`): ตรวจสอบความถูกต้องของ Schema ข้อมูล
* **tsx** & **typescript** (`^5.7.3`): ตัวประมวลผลโค้ดภาษา TypeScript

### 2.2 Frontend Packages (`frontend/package.json`)
* **react** & **react-dom** (`^18.3.1`): ไลบรารีสร้างเว็บหน้าบ้าน Component-based UI
* **vite** (`^6.1.0`): เครื่องมือ Build & Development Server ความเร็วสูง
* **tailwindcss** (`^3.4.17`): ระบบดีไซน์ Utility-First CSS สีส้ม ครีม น้ำตาลเข้ม
* **lucide-react** (`^0.475.0`): ไอคอนเวกเตอร์ SVG เมนู อาหาร แผนที่ และวงล้อ
* **leaflet** (`^1.9.4`): แผนที่ Interactive แสดงพิกัดร้าน รัศมีวงกลม และตำแหน่ง GPS จริง
* **canvas-confetti** (`^1.9.4`): เอฟเฟกต์พลุกระดาษเฉลิมฉลองเมื่อหมุนวงล้อสำเร็จ

---

##  3. ขั้นตอนการติดตั้งและเปิดใช้งาน (Installation & Quick Start)

### วิธีที่ง่ายที่สุดสำหรับ Windows (1-Click)
1. **ครั้งแรก**: ดับเบิลคลิกที่ไฟล์ **`install.bat`** ในโฟลเดอร์โปรเจกต์ เพื่อติดตั้งแพ็กเกจทั้งหมดให้อัตโนมัติ
2. **การใช้งาน**: ดับเบิลคลิกที่ไฟล์ **`start.bat`** 
   - ระบบจะเปิดหน้าเว็บ [http://localhost:3000](http://localhost:3000) ให้อัตโนมัติบนเบราว์เซอร์
   - พร้อมรัน Backend API บนพอร์ต 5000 เคียงข้างกัน

---

### วิธีการรันผ่าน Command Line (CLI)

#### ขั้นตอนที่ 1: ติดตั้ง Dependencies ทั้งหมด
```bash
npm run install:all
```

#### ขั้นตอนที่ 2: รันทั้ง Backend และ Frontend พร้อมกัน
```bash
npm run dev
```
ผลลัพธ์:
* **Frontend UI**: [http://localhost:3000](http://localhost:3000)
* **Backend API**: [http://localhost:5000](http://localhost:5000)
* **API Health Check**: [http://localhost:5000/api/health](http://localhost:5000/api/health)

---

##  4. การตั้งค่า Environment Variables (`.env`)

มีไฟล์แม่แบบจัดเตรียมไว้แล้ว:

### Backend (`backend/.env`):
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:3000
JWT_SECRET=kin_rai_dee_bangsaen_super_secret_jwt_key_2026

# MySQL Configuration (ใส่ค่าเมื่อต้องการต่อ MySQL จริง ถ้าไม่มีจะใช้ Built-in Store อัตโนมัติ)
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=kin_rai_dee_bangsaen

# Google Places API (New) (เว้นว่างไว้เพื่อใช้ Bangsaen Curated Engine)
GOOGLE_PLACES_API_KEY=
BANGSAEN_LAT=13.2849
BANGSAEN_LNG=100.9234
BANGSAEN_SEARCH_RADIUS_METERS=10000
```

### Frontend (`frontend/.env`):
```env
VITE_API_URL=http://localhost:5000/api
VITE_GOOGLE_MAPS_API_KEY=
```

---

##  5. จุดเด่นและฟังก์ชันที่พัฒนาตามความต้องการ (Key Features)

1. **ไม่ต้อง Login 100% (ลบปุ่ม Login ทิ้งแล้ว)**:
   - ผู้ใช้ทุกคนเป็น Guest ทันที สามารถตั้งเงื่อนไข หมวดหมู่อาหาร งบประมาณ และระยะทาง
   - สุ่มวงล้อได้ทันทีพร้อมเสียง Sound FX และ Confetti
   - บันทึกร้านโปรด (Favorites) ลงในเครื่องผ่าน `localStorage` ได้ทันทีโดยไม่ต้องผูกบัญชี

2. **ระบบคำนวณระยะทางและรัศมีจริง (Real Distance & GPS Radius)**:
   - คำนวณพิกัดภูมิศาสตร์จริงด้วยสูตร **Haversine Formula** บนเส้นรุ้ง/เส้นแวง (Latitude & Longitude)
   - มีปุ่มดึงพิกัด GPS จริงจากดาวเทียม/เสาสัญญาณในเบราว์เซอร์ (`navigator.geolocation`)
   - มีพิกัด Preset จุดแลนด์มาร์กสำคัญรอบบางแสน: **ม.บูรพา, ซอยสดใส, มาบมะยม, หาดบางแสน, หาดวอนนภา, เขาสามมุข, ตลาดหนองมน, บางแสนโทชิน**
   - แผนที่ Leaflet แสดงวงแหวนรัศมีจริง (0.5 กม., 1 กม., 2 กม., 3 กม., 5 กม., 10 กม.) พร้อมจุดพินของร้านที่อยู่ในรัศมี

3. **แก้ไขปัญหาหน้าขาว (Blank Screen) และ Connection Refused**:
   - ปัญหาหน้าขาวได้รับการแก้ไขเรียบร้อยแล้ว (ถอด Context ที่ต้องพึ่งพา Auth ออกอย่างสมบูรณ์)
   - ปัจจุบันเซิร์ฟเวอร์รันปกติและพร้อมใช้งานบน [http://localhost:3000](http://localhost:3000)

---

##  6. การแก้ไขปัญหาเบื้องต้น (Troubleshooting)

| อาการที่พบ | สาเหตุ | วิธีแก้ไข |
|---|---|---|
| `ERR_CONNECTION_REFUSED` | เซิร์ฟเวอร์ยังไม่ได้เปิดใช้งาน | ดับเบิลคลิก `start.bat` หรือเปิด Terminal รัน `npm run dev` |
| พอร์ต 3000 ชนกับโปรแกรมอื่น | มีโปรแกรมอื่นใช้พอร์ต 3000 อยู่ | สามารถเข้าผ่านพอร์ตสำรอง [http://localhost:5000](http://localhost:5000) ได้ทันที เพราะ Backend ถูกตั้งค่าให้ Serve หน้าเว็บแบบ Single Page App (SPA) ในตัว |
| เบราว์เซอร์ไม่แสดงพิกัด GPS จริง | ไม่ได้กดอนุญาต Location Permission | ให้คลิกไอคอนแม่กุญแจ  ที่แถบ Address bar ของเบราว์เซอร์ แล้วเลือกเปิด **Location: Allow** หรือกดเลือกปุ่ม Preset แลนด์มาร์กในหน้าเว็บแทน |
