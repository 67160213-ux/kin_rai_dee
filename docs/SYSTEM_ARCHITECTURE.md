# System Architecture & Technical Specifications
## KIN RAI DEE BANGSAEN (กินไรดี บางแสน?)
*Tagline: "ไม่รู้จะกินอะไร ให้เราสุ่มให้!"*

---

## 1. High-Level Architecture Overview

```
                           +--------------------------------------+
                           |          Client Web Browser          |
                           |   (React 18 + TS + Tailwind CSS)     |
                           +------------------+-------------------+
                                              |
                          REST API / JSON     | Reverse Proxy (/api)
                                              v
                           +--------------------------------------+
                           |          Express.js Backend          |
                           |     (Node.js + TS, Port 5000)        |
                           +--------+--------------------+--------+
                                    |                    |
                  Database Protocol |                    | HTTPS REST
                                    v                    v
+----------------------------------------+   +---------------------------------------+
|          MySQL 8.0 / Embedded          |   |        Google Places API (New)        |
|    - users                             |   |  - places:searchNearby                |
|    - categories                        |   |  - places:searchText                  |
|    - restaurants (Place ID + Metadata) |   |  - places:photos/media                |
|    - favorites                         |   |                                       |
|    - random_history                    |   |  (Seamless Demo Fallback available    |
|    - user_preferences                  |   |   with verified Bangsaen dataset)     |
+----------------------------------------+   +---------------------------------------+
```

---

## 2. Technology Stack

### Frontend
- **Framework**: React 18 with TypeScript
- **Bundler & Tooling**: Vite 6
- **Styling**: Tailwind CSS 3.4 with custom theme palette:
  - Primary Orange: `#FF8A3D`
  - Cream: `#FFF7EB`
  - Dark Brown: `#382B24`
- **Typography**: Google Fonts `Prompt` & `Noto Sans Thai`
- **Icons**: Lucide React
- **Mapping**: Leaflet with OpenStreetMap tiles & Google Maps JS API script readiness
- **Audio**: Web Audio API Sound Synthesizer (Zero external file dependencies)
- **Effects**: Canvas Confetti

### Backend
- **Runtime**: Node.js v24+
- **Framework**: Express.js with TypeScript (`tsx` watch & `tsc` build)
- **Security**:
  - `express-rate-limit` (300 requests/15 mins per IP)
  - `cors` with restricted origin whitelist
  - `bcryptjs` for secure password hashing (10 salt rounds)
  - `jsonwebtoken` (JWT) with 7-day expiration
- **HTTP Client**: Axios with 8-second request timeouts

### Database
- **Primary Engine**: MySQL 8.0+ via `mysql2/promise` with connection pooling
- **Resilient Fallback**: Embedded Relational Engine pre-seeded with authentic Bangsaen landmarks and restaurants (activates automatically if MySQL daemon is not running)

---

## 3. Database Schema Design

### 3.1 `users`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `user_id` | INT | PRIMARY KEY, AUTO_INCREMENT | Unique user identifier |
| `username` | VARCHAR(50) | NOT NULL, UNIQUE | Username for display |
| `email` | VARCHAR(100) | NOT NULL, UNIQUE | User login email |
| `password_hash` | VARCHAR(255) | NOT NULL | Bcrypt hashed password |
| `role` | ENUM('admin', 'user') | DEFAULT 'user' | Access control level |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Registration date |

### 3.2 `categories`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `category_id` | INT | PRIMARY KEY, AUTO_INCREMENT | Category identifier |
| `category_name` | VARCHAR(50) | NOT NULL | Thai category title |
| `category_slug` | VARCHAR(50) | NOT NULL, UNIQUE | URL/Filter slug |
| `icon_name` | VARCHAR(50) | DEFAULT 'utensils' | Lucide icon identifier |
| `description` | TEXT | NULL | Category description |

### 3.3 `restaurants`
Separates Google Place ID reference from verified local data according to Google Terms of Service:
| Column | Type | Constraints | Description |
|---|---|---|---|
| `restaurant_id` | INT | PRIMARY KEY, AUTO_INCREMENT | Internal primary key |
| `place_id` | VARCHAR(255) | UNIQUE, NOT NULL | Google Place ID identifier |
| `name` | VARCHAR(255) | NOT NULL | Restaurant title |
| `admin_category_id` | INT | FOREIGN KEY categories | Category linkage |
| `latitude` | DECIMAL(10, 8) | NOT NULL | Coordinates |
| `longitude` | DECIMAL(11, 8) | NOT NULL | Coordinates |
| `address` | TEXT | NULL | Address string |
| `phone` | VARCHAR(50) | NULL | Contact phone number |
| `rating` | DECIMAL(2, 1) | DEFAULT 4.0 | Google rating score |
| `user_ratings_total` | INT | DEFAULT 0 | Review count |
| `price_level` | INT | DEFAULT 1 | 1-4 Google price level |
| `verified_price_min` | INT | NULL | Admin verified minimum budget (THB) |
| `verified_price_max` | INT | NULL | Admin verified maximum budget (THB) |
| `admin_notes` | TEXT | NULL | Notes / recommended dishes |
| `is_featured` | BOOLEAN | DEFAULT FALSE | Highlighted restaurant status |
| `has_parking` | BOOLEAN | DEFAULT TRUE | Parking availability |
| `open_hours_text` | VARCHAR(255) | NULL | Operating hours text |
| `photo_url` | TEXT | NULL | Image URL |

### 3.4 `favorites`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `favorite_id` | INT | PRIMARY KEY, AUTO_INCREMENT | Favorite record ID |
| `user_id` | INT | FOREIGN KEY users ON DELETE CASCADE | Saved by user |
| `place_id` | VARCHAR(255) | NOT NULL | Google Place ID |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Saved timestamp |

### 3.5 `random_history`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `history_id` | INT | PRIMARY KEY, AUTO_INCREMENT | Record ID |
| `user_id` | INT | NULL, FOREIGN KEY users | Logged-in user or NULL for guest |
| `place_id` | VARCHAR(255) | NOT NULL | Chosen Place ID |
| `selected_filters` | TEXT | NULL | Filter parameters snapshot |
| `random_mode` | VARCHAR(30) | DEFAULT 'fair' | 'fair' or 'smart' |
| `random_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Timestamp |

---

## 4. Randomization Algorithm Specifications

### Mode A: Fair Random (สุ่มแบบเท่าเทียม)
$$\text{Probability}(R_i) = \frac{1}{N_{\text{eligible}}}$$
- Evaluates candidate pool against active filters: Category, Budget, Distance, Rating, Operating Status, Parking.
- Filters out recently selected Place IDs (`excludePlaceIds`) to prevent immediate repetitions.
- Guarantees uniform random distribution across all qualifying restaurants.

### Mode B: Smart Random (สุ่มแบบชาญฉลาด)
$$W_i = \left(\frac{\text{Rating}_i}{4.0}\right)^2 \times \frac{1}{1 + (\text{Distance}_i \times 0.15)} \times \log_{10}(\text{Reviews}_i + 10) \times (\text{isFeatured} ? 1.35 : 1.0)$$
$$\text{Probability}(R_i) = \frac{W_i}{\sum_{k=1}^N W_k}$$
- Rewards highly-rated local eateries with higher sampling probabilities.
- Prioritizes proximity to Burapha University or user coordinates.
- Factors in review count popularity log-scale.
- Respects all strict hard filters set by the user before weighting.

