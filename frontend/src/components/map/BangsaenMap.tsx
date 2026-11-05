import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { LocateFixed, MapPin, Layers } from 'lucide-react';
import { Restaurant } from '../../types';
import { LocationInfo } from '../../context/LocationContext';
import { getGoogleMapsDirUrl } from '../../utils/mapUtils';

interface BangsaenMapProps {
  restaurants: Restaurant[];
  selectedRestaurant: Restaurant | null;
  onSelectRestaurant: (restaurant: Restaurant) => void;
  userLocation: LocationInfo;
  radiusKm: number;
  onRequestGPS?: () => Promise<boolean>;
  onUpdateLocation?: (lat: number, lng: number, name?: string) => void;
}

export const BangsaenMap: React.FC<BangsaenMapProps> = ({
  restaurants,
  selectedRestaurant,
  onSelectRestaurant,
  userLocation,
  radiusKm,
  onRequestGPS,
  onUpdateLocation,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersGroupRef = useRef<L.LayerGroup | null>(null);
  const radiusCircleRef = useRef<L.Circle | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
  const [enableClustering, setEnableClustering] = useState<boolean>(true);
  const [currentZoom, setCurrentZoom] = useState<number>(14);

  // Initialize map once
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [userLocation.lat, userLocation.lng],
      zoom: 14,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap contributors | Kin Rai Dee Bangsaen',
    }).addTo(map);

    const markersGroup = L.layerGroup().addTo(map);
    markersGroupRef.current = markersGroup;
    mapInstanceRef.current = map;

    const handleZoom = () => {
      setCurrentZoom(map.getZoom());
    };
    map.on('zoomend', handleZoom);

    // Auto invalidate size on container resize (Critical Fix: Prevent grey tiles on tab switch)
    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    if (mapContainerRef.current) {
      resizeObserver.observe(mapContainerRef.current);
    }

    return () => {
      map.off('zoomend', handleZoom);
      resizeObserver.disconnect();
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Update user location pin and real radius circle
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    const map = mapInstanceRef.current;

    // Remove existing user marker
    if (userMarkerRef.current) {
      map.removeLayer(userMarkerRef.current);
    }
    // Remove existing circle
    if (radiusCircleRef.current) {
      map.removeLayer(radiusCircleRef.current);
    }

    // 1. Draw Real Geographic Radius Circle
    const radiusMeters = radiusKm * 1000;
    const circle = L.circle([userLocation.lat, userLocation.lng], {
      radius: radiusMeters,
      color: '#FF8A3D',
      weight: 2,
      dashArray: '6, 6',
      fillColor: '#FF8A3D',
      fillOpacity: 0.1,
    }).addTo(map);
    radiusCircleRef.current = circle;

    // 2. Draw User Marker Pin with Radar Pulse
    const userPinHtml = `
      <div style="position: relative; display: flex; items-center; justify-content: center;">
        <div style="
          position: absolute;
          width: 36px;
          height: 36px;
          border-radius: 50%;
          background: rgba(16, 185, 129, 0.35);
          animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;
        "></div>
        <div style="
          position: relative;
          background-color: ${userLocation.isGPS ? '#059669' : '#382B24'};
          color: white;
          padding: 4px 10px;
          border-radius: 9999px;
          font-size: 11px;
          font-weight: 800;
          border: 2px solid white;
          box-shadow: 0 4px 14px rgba(0,0,0,0.3);
          white-space: nowrap;
          display: flex;
          align-items: center;
          gap: 4px;
        ">
          <span>${userLocation.name.split('(')[0]}</span>
        </div>
      </div>
    `;

    const userIcon = L.divIcon({
      className: 'custom-user-marker',
      html: userPinHtml,
      iconSize: [140, 36],
      iconAnchor: [70, 18],
    });

    const userMarker = L.marker([userLocation.lat, userLocation.lng], {
      icon: userIcon,
      zIndexOffset: 1000,
      draggable: true,
    }).addTo(map);
    userMarkerRef.current = userMarker;

    userMarker.on('dragend', () => {
      const pos = userMarker.getLatLng();
      if (onUpdateLocation) {
        onUpdateLocation(pos.lat, pos.lng, 'พิกัดที่คุณปักหมุดเอง');
      }
    });

    userMarker.bindTooltip(
      userLocation.isGPS
        ? 'ตำแหน่งปัจจุบันของคุณ (ลากเพื่อย้ายหมุดได้)'
        : `${userLocation.name} (ลากเพื่อย้ายหมุดได้)`,
      { direction: 'top', offset: [0, -14] }
    );

    const handleMapClick = (e: L.LeafletMouseEvent) => {
      // Don't reposition if clicking on marker or popup
      const target = e.originalEvent.target as HTMLElement;
      if (target?.closest('.leaflet-popup') || target?.closest('.custom-restaurant-marker')) {
        return;
      }
      if (onUpdateLocation) {
        onUpdateLocation(e.latlng.lat, e.latlng.lng, 'พิกัดที่คุณปักหมุดเอง');
      }
    };

    map.on('click', handleMapClick);

    // Pan / zoom to fit the circle smoothly
    map.fitBounds(circle.getBounds(), { padding: [30, 30], maxZoom: 16 });

    return () => {
      map.off('click', handleMapClick);
    };
  }, [userLocation, radiusKm, onUpdateLocation]);

  // Update restaurant markers inside radius with Intelligent Clustering
  useEffect(() => {
    if (!mapInstanceRef.current || !markersGroupRef.current) return;
    const map = mapInstanceRef.current;
    const markersGroup = markersGroupRef.current;
    markersGroup.clearLayers();

    // Helper to render individual pin
    const renderIndividualMarker = (restaurant: Restaurant) => {
      const isSelected = selectedRestaurant?.place_id === restaurant.place_id;

      const iconHtml = `
        <div style="
          position: relative;
          background-color: ${isSelected ? '#382B24' : '#FF8A3D'};
          color: white;
          width: ${isSelected ? '38px' : '32px'};
          height: ${isSelected ? '38px' : '32px'};
          border-radius: 50% 50% 50% 0;
          transform: rotate(-45deg);
          border: 2px solid white;
          box-shadow: 0 4px 12px rgba(255, 138, 61, 0.4);
          display: flex;
          align-items: center;
          justify-content: center;
          transition: transform 0.2s ease;
        ">
          <div style="transform: rotate(45deg); width: 8px; height: 8px; background: white; border-radius: 50%;"></div>
        </div>
      `;

      const customIcon = L.divIcon({
        className: 'custom-restaurant-pin',
        html: iconHtml,
        iconSize: [36, 36],
        iconAnchor: [18, 36],
        popupAnchor: [0, -36],
      });

      const marker = L.marker([restaurant.latitude, restaurant.longitude], { icon: customIcon });

      const distLabel = restaurant.distance_km !== undefined
        ? (restaurant.distance_km < 1 ? `${Math.round(restaurant.distance_km * 1000)} ม.` : `${restaurant.distance_km} กม.`)
        : 'บางแสน';

      const popupHtml = `
        <div style="font-family: 'Prompt', sans-serif; width: 210px; padding: 2px;">
          <img src="${restaurant.photo_url}" style="width: 100%; height: 95px; object-fit: cover; border-radius: 12px; margin-bottom: 6px;" />
          <div style="font-weight: bold; font-size: 13px; color: #382B24; line-height: 1.2; margin-bottom: 3px;">
            ${restaurant.name}
          </div>
          <div style="display: flex; align-items: center; justify-content: space-between; font-size: 11px; margin-bottom: 4px;">
            <span style="color: #D97706; font-weight: bold;">คะแนน ${restaurant.rating.toFixed(1)} (${restaurant.user_ratings_total})</span>
            <span style="background: #FFF7EB; color: #B85210; padding: 1px 6px; border-radius: 8px; font-weight: bold;">ห่าง ${distLabel}</span>
          </div>
          <div style="font-size: 10px; color: #78716c; margin-bottom: 8px;">
            ${restaurant.category_name || 'อาหารทั่วไป'} • ${restaurant.address}
          </div>
          <div style="display: flex; gap: 6px; margin-top: 6px;">
            <button id="view-detail-${restaurant.restaurant_id}" style="
              flex: 1;
              background: linear-gradient(135deg, #FF7A1A 0%, #E56000 100%);
              color: #FFFFFF;
              border: none;
              border-radius: 10px;
              min-height: 38px;
              padding: 6px 4px;
              font-size: 12px;
              font-weight: 800;
              cursor: pointer;
              box-shadow: 0 2px 6px rgba(229, 96, 0, 0.3);
            ">
              ดูรายละเอียด
            </button>
            <a href="${getGoogleMapsDirUrl(restaurant)}" target="_blank" rel="noopener noreferrer" style="
              flex: 1;
              background: #F3F4F6;
              color: #382B24;
              border: 1px solid #E5E7EB;
              border-radius: 10px;
              min-height: 38px;
              padding: 6px 4px;
              font-size: 12px;
              font-weight: 700;
              text-decoration: none;
              display: flex;
              align-items: center;
              justify-content: center;
              gap: 4px;
            ">
              นำทาง Maps
            </a>
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml);

      marker.on('popupopen', () => {
        const btn = document.getElementById(`view-detail-${restaurant.restaurant_id}`);
        if (btn) {
          btn.onclick = () => onSelectRestaurant(restaurant);
        }
      });

      marker.on('click', () => {
        onSelectRestaurant(restaurant);
      });

      markersGroup.addLayer(marker);

      if (isSelected) {
        marker.openPopup();
      }
    };

    // If clustering disabled or zoomed in close (zoom >= 15), show individual pins
    if (!enableClustering || currentZoom >= 15) {
      restaurants.forEach(renderIndividualMarker);
      return;
    }

    // High-performance Distance/Pixel Clustering
    interface ClusterGroup {
      restaurants: Restaurant[];
      centerLat: number;
      centerLng: number;
      bounds: L.LatLngBounds;
    }

    const clusterRadiusPx = 52;
    const clusters: ClusterGroup[] = [];

    restaurants.forEach((restaurant) => {
      const pt = map.latLngToLayerPoint([restaurant.latitude, restaurant.longitude]);
      let targetCluster: ClusterGroup | null = null;

      for (const c of clusters) {
        const cPt = map.latLngToLayerPoint([c.centerLat, c.centerLng]);
        const dist = Math.hypot(pt.x - cPt.x, pt.y - cPt.y);
        if (dist <= clusterRadiusPx) {
          targetCluster = c;
          break;
        }
      }

      if (targetCluster) {
        targetCluster.restaurants.push(restaurant);
        targetCluster.bounds.extend([restaurant.latitude, restaurant.longitude]);
        const count = targetCluster.restaurants.length;
        targetCluster.centerLat = (targetCluster.centerLat * (count - 1) + restaurant.latitude) / count;
        targetCluster.centerLng = (targetCluster.centerLng * (count - 1) + restaurant.longitude) / count;
      } else {
        clusters.push({
          restaurants: [restaurant],
          centerLat: restaurant.latitude,
          centerLng: restaurant.longitude,
          bounds: L.latLngBounds([[restaurant.latitude, restaurant.longitude], [restaurant.latitude, restaurant.longitude]]),
        });
      }
    });

    clusters.forEach((cluster) => {
      if (cluster.restaurants.length === 1) {
        renderIndividualMarker(cluster.restaurants[0]);
      } else {
        const count = cluster.restaurants.length;
        const size = count < 10 ? 38 : count < 25 ? 44 : 50;

        const clusterHtml = `
          <div style="
            position: relative;
            background: linear-gradient(135deg, #FF8A3D 0%, #EA580C 100%);
            color: white;
            width: ${size}px;
            height: ${size}px;
            border-radius: 50%;
            border: 3px solid white;
            box-shadow: 0 4px 14px rgba(234, 88, 12, 0.45);
            display: flex;
            align-items: center;
            justify-content: center;
            font-family: 'Prompt', sans-serif;
            font-weight: 800;
            font-size: ${size > 40 ? '14px' : '12px'};
            cursor: pointer;
            transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
          " onmouseover="this.style.transform='scale(1.12)'" onmouseout="this.style.transform='scale(1)'">
            <span>${count}</span>
          </div>
        `;

        const clusterIcon = L.divIcon({
          className: 'custom-cluster-marker',
          html: clusterHtml,
          iconSize: [size, size],
          iconAnchor: [size / 2, size / 2],
        });

        const marker = L.marker([cluster.centerLat, cluster.centerLng], { icon: clusterIcon });
        marker.bindTooltip(
          `กลุ่มร้านอาหาร ${count} ร้าน (คลิกเพื่อขยายซูม)`,
          { direction: 'top', offset: [0, -size / 2] }
        );

        marker.on('click', () => {
          map.fitBounds(cluster.bounds.pad(0.35), { maxZoom: 16, animate: true });
        });

        markersGroup.addLayer(marker);
      }
    });
  }, [restaurants, selectedRestaurant, onSelectRestaurant, enableClustering, currentZoom]);

  return (
    <div className="relative w-full h-full min-h-[480px] rounded-3xl overflow-hidden shadow-soft border border-orange-100">
      <div ref={mapContainerRef} className="w-full h-full min-h-[480px] z-10" />

      {/* Floating Clustering Toggle Pill */}
      <button
        type="button"
        onClick={() => setEnableClustering((prev) => !prev)}
        className={`absolute top-4 left-4 z-20 px-3 py-1.5 rounded-2xl shadow-md border text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer backdrop-blur-md ${
          enableClustering
            ? 'bg-brand-600 text-white border-brand-700 shadow-brand-500/20'
            : 'bg-white/95 text-stone-700 border-stone-200 hover:bg-stone-50'
        }`}
        title="สลับโหมดจัดกลุ่มหมุดร้านอาหาร (Marker Clustering) เพื่อดูง่ายและป้องกันหมุดซ้อนทับ"
      >
        <Layers className="w-3.5 h-3.5" />
        <span>รวมกลุ่มหมุด: {enableClustering ? 'เปิด' : 'แยกรายร้าน'}</span>
      </button>

      {/* Floating Real Radius & Legend Overlay */}
      <div className="absolute top-4 right-4 z-20 bg-white/95 backdrop-blur-md px-3.5 py-2.5 rounded-2xl shadow-md border border-orange-100 text-xs text-darkbrown font-medium space-y-1.5 hidden sm:block">
        <div className="flex items-center justify-between gap-3 border-b border-stone-100 pb-1">
          <span className="font-bold text-brand-600">รัศมีค้นหาจริง:</span>
          <span className="px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 font-extrabold">{radiusKm} กม.</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block animate-pulse" />
          <span className="truncate max-w-[140px]">{userLocation.name}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-brand-500 inline-block" />
          <span>พบ {restaurants.length} ร้านในรัศมีนี้</span>
        </div>
      </div>

      {/* Floating GPS Location Button (Google Maps Style) */}
      {onRequestGPS && (
        <button
          onClick={async () => {
            const ok = await onRequestGPS();
            if (ok && mapInstanceRef.current) {
              mapInstanceRef.current.setView([userLocation.lat, userLocation.lng], 15);
            }
          }}
          className={`absolute bottom-5 right-5 z-20 p-2.5 sm:px-3.5 sm:py-2.5 rounded-2xl shadow-lg border flex items-center gap-2 text-xs font-bold transition-all hover:scale-105 active:scale-95 ${
            userLocation.isGPS
              ? 'bg-emerald-600 text-white border-emerald-700 ring-2 ring-emerald-400/30'
              : 'bg-white hover:bg-emerald-50 text-emerald-800 border-emerald-200'
          }`}
          title="อ้างอิงหมุดจากตำแหน่งปัจจุบันของฉัน (GPS)"
        >
          <LocateFixed className={`w-4 h-4 ${userLocation.isGPS ? 'text-white' : 'text-emerald-600 animate-pulse'}`} />
          <span className="hidden sm:inline">
            {userLocation.isGPS ? 'ตำแหน่งปัจจุบันของคุณ' : 'ดึงตำแหน่งปัจจุบัน (GPS)'}
          </span>
        </button>
      )}

      {/* Subtle Hint: Tap or drag to reposition pin */}
      <div className="absolute bottom-5 left-5 z-20 bg-darkbrown/85 backdrop-blur-md text-white text-[11px] px-3 py-1.5 rounded-xl shadow-md hidden md:flex items-center gap-1.5 pointer-events-none">
        <MapPin className="w-3.5 h-3.5 text-brand-400" />
        <span>แตะบนแผนที่ หรือลากหมุดเพื่อเปลี่ยนจุดอ้างอิง</span>
      </div>
    </div>
  );
};
