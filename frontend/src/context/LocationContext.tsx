import React, { createContext, useContext, useState, useEffect } from 'react';

export interface LocationInfo {
  lat: number;
  lng: number;
  name: string;
  isGPS: boolean;
  accuracyMeters?: number;
}

export interface PresetLocation {
  id: string;
  name: string;
  desc: string;
  lat: number;
  lng: number;
}

export const BANGSAEN_PRESETS: PresetLocation[] = [
  { id: 'buu', name: 'ม.บูรพา (หน้า ม.)', desc: 'ประตูใหญ่ / วงเวียนบางแสน', lat: 13.2842, lng: 100.9275 },
  { id: 'sodsai', name: 'ซอยสดใส (หลัง ม.)', desc: 'แหล่งของกินเด็กหอ ม.บูรพา', lat: 13.2801, lng: 100.9285 },
  { id: 'mabmayom', name: 'ซอยมาบมะยม', desc: 'หลัง ม.บูรพา ใกล้ประตูลีลา', lat: 13.2789, lng: 100.9345 },
  { id: 'beach', name: 'วงเวียนหาดบางแสน', desc: 'ชายหาดบางแสน สาย 1', lat: 13.2835, lng: 100.9125 },
  { id: 'wonnapha', name: 'หาดวอนนภา', desc: 'ปลายหาดวอน / คาเฟ่ริมทะเล', lat: 13.2685, lng: 100.9167 },
  { id: 'sam_muk', name: 'เขาสามมุข', desc: 'จุดชมวิวทะเล & ซีฟู้ด', lat: 13.3104, lng: 100.9065 },
  { id: 'toshin', name: 'ตลาดปลาบางแสน', desc: 'ถนนข้าวหลาม Bangsaen Toshin', lat: 13.2891, lng: 100.9385 },
  { id: 'nongmon', name: 'ตลาดหนองมน', desc: 'ของฝาก ข้าวหลาม สุขุมวิท', lat: 13.2754, lng: 100.9412 },
];

interface LocationContextType {
  location: LocationInfo;
  radiusKm: number;
  setRadiusKm: (radius: number) => void;
  requestGPS: () => Promise<boolean>;
  selectPreset: (presetId: string) => void;
  setCustomLocation: (lat: number, lng: number, name?: string) => void;
  distanceFromBangsaenKm: number;
  gpsStatus: 'idle' | 'loading' | 'success' | 'error' | 'denied';
  gpsErrorMsg: string | null;
  formatDistance: (km: number | undefined) => string;
}

const LocationContext = createContext<LocationContextType | undefined>(undefined);

export const LocationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [location, setLocation] = useState<LocationInfo>(() => {
    try {
      const saved = localStorage.getItem('kinraidee_location');
      return saved ? JSON.parse(saved) : {
        lat: 13.2842,
        lng: 100.9275,
        name: 'ม.บูรพา (หน้า ม.)',
        isGPS: false,
      };
    } catch {
      return {
        lat: 13.2842,
        lng: 100.9275,
        name: 'ม.บูรพา (หน้า ม.)',
        isGPS: false,
      };
    }
  });

  const [radiusKm, setRadiusKm] = useState<number>(3);
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'loading' | 'success' | 'error' | 'denied'>('idle');
  const [gpsErrorMsg, setGpsErrorMsg] = useState<string | null>(null);

  // Save location to localStorage
  useEffect(() => {
    localStorage.setItem('kinraidee_location', JSON.stringify(location));
  }, [location]);

  // Request actual live GPS from user device
  const requestGPS = (): Promise<boolean> => {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        setGpsStatus('error');
        setGpsErrorMsg('อุปกรณ์หรือเบราว์เซอร์นี้ไม่รองรับ Geolocation');
        resolve(false);
        return;
      }

      setGpsStatus('loading');
      setGpsErrorMsg(null);

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          const accuracy = Math.round(pos.coords.accuracy);

          setLocation({
            lat,
            lng,
            name: `ตำแหน่งปัจจุบันของคุณ (GPS ±${accuracy}ม.)`,
            isGPS: true,
            accuracyMeters: accuracy,
          });
          setGpsStatus('success');
          resolve(true);
        },
        (err) => {
          console.warn('Geolocation error:', err.message);
          if (err.code === err.PERMISSION_DENIED) {
            setGpsStatus('denied');
            setGpsErrorMsg('เบราว์เซอร์ปิดกั้นสิทธิ์ GPS: กรุณากดไอคอนแม่กุญแจ/การตั้งค่าที่แถบ Address Bar เพื่อกดอนุญาต (Allow Location) หรือเลือกแลนด์มาร์กบางแสนด้านล่างได้ทันที');
          } else {
            setGpsStatus('error');
            setGpsErrorMsg('ไม่สามารถดึงตำแหน่ง GPS ได้ในขณะนี้ กรุณาเลือกแลนด์มาร์กบางแสนด้านล่าง');
          }
          resolve(false);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
      );
    });
  };

  // Auto-detect current location on initial mount if browser permits
  useEffect(() => {
    if (typeof window !== 'undefined' && navigator.geolocation) {
      if (navigator.permissions && navigator.permissions.query) {
        navigator.permissions.query({ name: 'geolocation' as PermissionName }).then((result) => {
          if (result.state === 'granted') {
            requestGPS();
          }
        }).catch(() => {});
      }
    }
  }, []);

  const selectPreset = (presetId: string) => {
    if (presetId === 'gps' || presetId === 'current') {
      requestGPS();
      return;
    }
    const p = BANGSAEN_PRESETS.find((x) => x.id === presetId);
    if (p) {
      setLocation({
        lat: p.lat,
        lng: p.lng,
        name: p.name,
        isGPS: false,
      });
      setGpsStatus('idle');
      setGpsErrorMsg(null);
    }
  };

  const setCustomLocation = (lat: number, lng: number, name?: string) => {
    setLocation({
      lat,
      lng,
      name: name || 'พิกัดที่คุณปักหมุดเอง',
      isGPS: false,
    });
    setGpsStatus('idle');
    setGpsErrorMsg(null);
  };

  // Distance from Bangsaen center (Bangsaen circle: 13.2842, 100.9275)
  const distanceFromBangsaenKm = (() => {
    const R = 6371; // km
    const dLat = ((13.2842 - location.lat) * Math.PI) / 180;
    const dLon = ((100.9275 - location.lng) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((location.lat * Math.PI) / 180) *
        Math.cos((13.2842 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c * 10) / 10;
  })();

  const formatDistance = (km: number | undefined): string => {
    if (km === undefined || km === null) return '';
    if (km < 1) {
      const meters = Math.round(km * 1000);
      return `${meters} ม.`;
    }
    return `${km.toFixed(1)} กม.`;
  };

  return (
    <LocationContext.Provider
      value={{
        location,
        radiusKm,
        setRadiusKm,
        requestGPS,
        selectPreset,
        setCustomLocation,
        distanceFromBangsaenKm,
        gpsStatus,
        gpsErrorMsg,
        formatDistance,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
};

export const useLocation = () => {
  const context = useContext(LocationContext);
  if (!context) throw new Error('useLocation must be used within a LocationProvider');
  return context;
};

