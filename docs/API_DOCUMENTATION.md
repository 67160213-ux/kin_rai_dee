# API Documentation
## KIN RAI DEE BANGSAEN REST API (v1.0.0)

Base URL: `http://localhost:5000/api`

---

## 1. Authentication Endpoints

### 1.1 Register
- **URL**: `POST /auth/register`
- **Body**:
  ```json
  {
    "username": "somchai_buu",
    "email": "somchai@buu.ac.th",
    "password": "password123"
  }
  ```
- **Success Response** (201 Created):
  ```json
  {
    "success": true,
    "message": "ลงทะเบียนสำเร็จ!",
    "token": "eyJhbGciOiJIUzI1NiIsInR5c...",
    "user": {
      "user_id": 3,
      "username": "somchai_buu",
      "email": "somchai@buu.ac.th",
      "role": "user"
    }
  }
  ```

### 1.2 Login
- **URL**: `POST /auth/login`
- **Body**:
  ```json
  {
    "email": "admin@kinraidee.com",
    "password": "admin123"
  }
  ```
- **Success Response** (200 OK):
  ```json
  {
    "success": true,
    "message": "เข้าสู่ระบบสำเร็จ!",
    "token": "eyJhbGciOiJIUzI1NiIsInR5c...",
    "user": {
      "user_id": 1,
      "username": "admin",
      "email": "admin@kinraidee.com",
      "role": "admin"
    }
  }
  ```

### 1.3 Get Current User Profile
- **URL**: `GET /auth/me`
- **Headers**: `Authorization: Bearer <token>`
- **Success Response** (200 OK):
  ```json
  {
    "success": true,
    "user": {
      "user_id": 1,
      "username": "admin",
      "email": "admin@kinraidee.com",
      "role": "admin"
    }
  }
  ```

---

## 2. Restaurants Endpoints

### 2.1 Get All / Search Restaurants
- **URL**: `GET /restaurants`
- **Query Parameters**:
  - `category` (string, optional): e.g. `thai`, `seafood`, `noodles`, `cafe`
  - `search` (string, optional): Search keyword
  - `budget` (string, optional): `under_50`, `under_100`, `under_200`, `under_300`, `no_limit`
  - `distance` (number, optional): Max radius in km (1, 3, 5, 10)
  - `minRating` (number, optional): Minimum rating (3.5, 4.0, 4.5)
  - `openNow` (boolean, optional): Only open restaurants
  - `hasParking` (boolean, optional): Only places with parking
  - `popularOnly` (boolean, optional): Rating >= 4.4 and reviews >= 1000
  - `lat`, `lng` (number, optional): User latitude and longitude
- **Success Response** (200 OK):
  ```json
  {
    "success": true,
    "count": 18,
    "restaurants": [
      {
        "restaurant_id": 1,
        "place_id": "ChIJb6ZomGq54jERm3V9Zz_Namon",
        "name": "ก๋วยเตี๋ยวหน้ามน (Namon Noodle)",
        "category_name": "ก๋วยเตี๋ยว / บะหมี่",
        "category_slug": "noodles",
        "latitude": 13.280124,
        "longitude": 100.927891,
        "rating": 4.4,
        "user_ratings_total": 1850,
        "verified_price_min": 60,
        "verified_price_max": 120,
        "admin_notes": "ทีเด็ดเตี๋ยวต้มยำกั้ง ไข่ลวกทรงเครื่อง",
        "is_featured": true,
        "has_parking": true,
        "is_open_now": true,
        "distance_km": 0.7
      }
    ]
  }
  ```

### 2.2 Get Featured Restaurants
- **URL**: `GET /restaurants/featured`
- **Success Response** (200 OK):
  ```json
  {
    "success": true,
    "restaurants": [...]
  }
  ```

### 2.3 Get Categories
- **URL**: `GET /restaurants/categories`
- **Success Response** (200 OK):
  ```json
  {
    "success": true,
    "categories": [
      {
        "category_id": 1,
        "category_name": "อาหารไทย / อาหารตามสั่ง",
        "category_slug": "thai",
        "icon_name": "utensils"
      }
    ]
  }
  ```

---

## 3. Randomizer Endpoint

### 3.1 Execute Randomization
- **URL**: `POST /random`
- **Headers**: `Authorization: Bearer <token>` (Optional - guest allowed)
- **Body**:
  ```json
  {
    "category": "all",
    "budget": "under_100",
    "distance": 5,
    "minRating": 4.0,
    "openNow": true,
    "hasParking": false,
    "popularOnly": false,
    "mode": "smart",
    "excludePlaceIds": ["ChIJb6ZomGq54jERm3V9Zz_Namon"]
  }
  ```
- **Success Response** (200 OK):
  ```json
  {
    "success": true,
    "selected": {
      "restaurant_id": 5,
      "place_id": "ChIJz2qW9W244jER0pY_Nomisuke",
      "name": "Nomisuke Ramen (โนมิสุเกะ ราเมง)",
      "rating": 4.5,
      "verified_price_min": 120,
      "verified_price_max": 220,
      "distance_km": 2.2
    },
    "matchCount": 12,
    "candidates": [...],
    "mode": "smart"
  }
  ```

---

## 4. Favorites Endpoints

- `GET /favorites` - List favorites of authenticated user
- `POST /favorites` - Add restaurant to favorites (`{ "place_id": "ChIJ..." }`)
- `DELETE /favorites/:placeId` - Remove restaurant from favorites

---

## 5. History Endpoint

- `GET /history?limit=20` - Retrieve recent randomization history

---

## 6. Admin Endpoints

All admin endpoints require `Authorization: Bearer <token>` with `role: "admin"`.

- `GET /admin/stats` - Total restaurants, price verification coverage, random counts, DB engine status
- `GET /admin/restaurants` - Full restaurant list
- `PUT /admin/restaurants/:id/price` - Update verified budget: `{ "min": 50, "max": 100, "notes": "..." }`
- `PUT /admin/restaurants/:id/featured` - Toggle featured status: `{ "is_featured": true }`
- `POST /admin/restaurants` - Add curated restaurant
- `GET /admin/users` - View registered user accounts

