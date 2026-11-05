# Quality Assurance & Testing Checklist
## KIN RAI DEE BANGSAEN

This checklist verifies all functional and non-functional requirements.

---

## 1. Functional Verification Checklist

### 1.1 Home Page
- [x] Header loads with Bangsaen brand badge and responsive navigation.
- [x] Tagline displayed: "ไม่รู้จะกินอะไร ให้เราสุ่มให้!".
- [x] Main CTA "สุ่มร้านอาหารเลย!" redirects directly to `/random`.
- [x] Food Category cards (Thai, Seafood, BBQ, Noodles, Cafe, Japanese, etc.) filter correctly.
- [x] Featured restaurants render with rating, distance, and verified price badge.
- [x] "How It Works" 3-step section renders cleanly.
- [x] Footer includes quick links and Google Places compliance attribution.

### 1.2 Filter Page
- [x] Category selection updates dynamically.
- [x] Student budget filters (<50 THB, <100 THB, <200 THB, <300 THB, No limit) apply accurately.
- [x] Distance selector (1 km, 3 km, 5 km, 10 km) filters candidate radius.
- [x] Minimum rating (3.5, 4.0, 4.5) filters restaurants.
- [x] Toggles (Open Now, Has Parking, Popular Only) modify query.
- [x] Real-time matching restaurant counter accurately reflects candidate count.
- [x] Reset filters button restores defaults.
- [x] Mode selector (Mode A Fair Random vs Mode B Smart Weighted) toggles state.

### 1.3 Random Restaurant Page (Core Feature)
- [x] Animated spinning wheel displays candidate restaurant names on canvas slices.
- [x] Clicking "สุ่มเลย!" starts smooth deceleration rotation physics.
- [x] Mechanical wheel tick sound plays on segment boundary.
- [x] Celebratory fanfare chime plays when the wheel stops on the winner.
- [x] Colorful confetti explosion triggers upon winner reveal.
- [x] Result card displays high-res photo, rating, address, distance, open status, and verified budget.
- [x] "สุ่มอีกครั้ง" button re-rolls while excluding recent Place IDs.
- [x] "เลือกร้านนี้!" triggers celebration animation.
- [x] "ดูรายละเอียด" opens full restaurant detail modal.
- [x] "นำทาง Google Maps" opens direct Google Maps directions in new tab.
- [x] Favorite heart button toggles state.

### 1.4 Explore Page
- [x] Interactive map renders centered on Bangsaen (13.2849, 100.9234).
- [x] Custom landmark markers for "หาดบางแสน" and "ม.บูรพา (BUU)" are visible.
- [x] Restaurant pins show custom pin icons.
- [x] Clicking pin opens popup card with photo, rating, and detail button.
- [x] Search input filters both map pins and list view live.
- [x] Category pills filter list and map simultaneously.

### 1.5 Restaurant Detail Modal
- [x] Displays large cover image.
- [x] Displays admin verified budget disclaimer ("ทีมงานตรวจสอบแล้ว").
- [x] Phone number is clickable (`tel:`).
- [x] Address and opening hours displayed.
- [x] One-click share copies link or invokes Web Share API.
- [x] Direct navigation to Google Maps works.

### 1.6 Favorites Page
- [x] Saves favorites locally for guests.
- [x] Syncs favorites to server database when logged in.
- [x] Empty state guides user to start randomizing.
- [x] Removing a favorite updates the list immediately.

### 1.7 Random History Page
- [x] Logs each randomization with timestamp and mode used.
- [x] Re-randomize shortcut button works.

### 1.8 Admin Dashboard
- [x] Restricted to users with `role: "admin"`.
- [x] Overview metrics show total restaurants, price coverage %, randoms, and users.
- [x] Table allows editing verified price range (`verified_price_min`, `verified_price_max`) and admin notes.
- [x] Featured toggle instantly updates database.
- [x] New curated restaurant form allows creating spots with Place ID separation.
- [x] System tab outlines Google Places API compliance.

### 1.9 Authentication & Demo Accounts
- [x] Admin demo login: `admin@kinraidee.com` / `admin123`.
- [x] Student demo login: `student@buu.ac.th` / `student123`.
- [x] Registration creates new user with bcrypt password hash.
- [x] JWT token securely stored in localStorage and cleared on logout.

