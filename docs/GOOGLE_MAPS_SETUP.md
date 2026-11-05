# Google Maps & Google Places API Setup Guide

This guide explains how to configure live Google Places API (New) credentials for **Kin Rai Dee Bangsaen**.

---

## 1. Overview & Google Compliance Policy

Kin Rai Dee Bangsaen integrates with the **Google Places API (New)** to provide real-time restaurant metadata, photos, ratings, and Google Maps navigation.

### Key Compliance Points
1. **API Key Protection**: The Google API Key is exclusively held on the backend (`backend/.env`). It is NEVER committed to version control or bundled into client code.
2. **Field Masks**: Every API request specifies an explicit `X-Goog-FieldMask` header (`places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.userRatingCount,places.priceLevel,places.photos`). This minimizes quota consumption and latency.
3. **Price Range Separation**: Google Places API does not provide menu prices or verified meal budgets. Verified student price ranges (`verified_price_min`, `verified_price_max`) are curated and stored separately by administrators with explicit disclaimers.
4. **Data Retention**: Volatile Place details are not scraped or permanently stored in violation of Google Terms. Only Place IDs and administrator metadata are persisted in the database.
5. **Attribution**: The application displays explicit "Powered by Google Places" notices on search results and map surfaces.

---

## 2. Setting Up Google Cloud Credentials

### Step 1: Create a Google Cloud Project
1. Visit the [Google Cloud Console](https://console.cloud.google.com/).
2. Create a new project, e.g., `kin-rai-dee-bangsaen`.
3. Enable Billing on the project.

### Step 2: Enable Required APIs
Enable the following APIs in the **APIs & Services > Library**:
- **Places API (New)**
- **Maps JavaScript API**
- **Geocoding API** (optional)

### Step 3: Create and Restrict API Key
1. Navigate to **APIs & Services > Credentials**.
2. Click **Create Credentials > API key**.
3. Under **API restrictions**, select **Restrict key** and check:
   - *Places API (New)*
   - *Maps JavaScript API*
4. Under **Application restrictions**, set:
   - For backend server: IP address restriction (production server IP).
   - For Maps JavaScript API (frontend): HTTP referrers restriction (`localhost:3000/*`, your domain).

---

## 3. Configuring the Application

### Backend Configuration
Open `backend/.env` and paste your key:
```env
GOOGLE_PLACES_API_KEY=AIzaSy...YourPlacesApiKey
BANGSAEN_LAT=13.2849
BANGSAEN_LNG=100.9234
BANGSAEN_SEARCH_RADIUS_METERS=10000
```

### Frontend Configuration (Optional)
If using Google Maps JavaScript API instead of the Leaflet vector layer:
```env
VITE_GOOGLE_MAPS_API_KEY=AIzaSy...YourMapsApiKey
```

---

## 4. Demo Mode (Zero-Config Default)

If `GOOGLE_PLACES_API_KEY` is left blank, the application automatically operates in **Bangsaen Demo Mode**:
- Uses curated authentic Bangsaen spots (ก๋วยเตี๋ยวหน้ามน, ครัวกังวาน, ดีพร้อม, Nomisuke Ramen, ย่างเนย ม.บูรพา, ฯลฯ).
- Returns calculated distance using the Haversine formula from Bangsaen coordinates.
- Responses clearly carry `is_demo: true` and display the fallback attribution banner.
- All filtering, randomized spinning wheels, and admin controls work with 100% full fidelity!

