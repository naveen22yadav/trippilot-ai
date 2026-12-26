import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { BedDouble, Clock, MapPin, Navigation, Route } from 'lucide-react';
import { formatINR } from '../../utils/format';

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function MapTab({ trip }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef([]);
  const [selectedDay, setSelectedDay] = useState(0); // 0 = all
  const [activePoint, setActivePoint] = useState(null);

  const mapboxToken = import.meta.env.VITE_MAPBOX_TOKEN || '';

  const points = useMemo(() => {
    const raw = trip.mapData?.points || [];
    if (raw.length > 0) return raw;
    const list = [];
    if (trip.hotel?.lat && trip.hotel?.lng) {
      list.push({
        kind: 'hotel',
        label: trip.hotel.name,
        sublabel: `${trip.hotel.tier} Stay · ${formatINR(trip.hotel.pricePerNight)}/night`,
        lat: trip.hotel.lat,
        lng: trip.hotel.lng,
        day: 0,
      });
    }
    for (const day of trip.itinerary || []) {
      for (const act of day.activities || []) {
        if (act.lat && act.lng) {
          list.push({
            kind: 'activity',
            id: act.id,
            label: act.title,
            sublabel: `Day ${day.day} · ${act.slot}`,
            category: act.category,
            isIndoor: act.isIndoor,
            description: act.description,
            transport: act.transport,
            mealSuggestion: act.mealSuggestion,
            lat: act.lat,
            lng: act.lng,
            day: day.day,
          });
        }
      }
    }
    return list;
  }, [trip]);

  const filteredPoints = useMemo(
    () =>
      selectedDay === 0
        ? points
        : points.filter((p) => p.kind === 'hotel' || p.day === selectedDay),
    [points, selectedDay]
  );

  const segments = trip.mapData?.segments || [];

  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Destroy previous instance safely
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const centerLat = trip.coordinates?.lat || filteredPoints[0]?.lat || 26.9124;
    const centerLng = trip.coordinates?.lng || filteredPoints[0]?.lng || 75.7873;

    const map = L.map(mapContainerRef.current, {
      center: [centerLat, centerLng],
      zoom: 12,
      scrollWheelZoom: true,
    });

    const tileUrl = mapboxToken
      ? `https://api.mapbox.com/styles/v1/mapbox/light-v11/tiles/{z}/{x}/{y}?access_token=${mapboxToken}`
      : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

    L.tileLayer(tileUrl, {
      attribution: mapboxToken
        ? '© Mapbox © OpenStreetMap'
        : '© OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    mapInstanceRef.current = map;

    const latlngs = [];
    markersRef.current = filteredPoints.map((pt, idx) => {
      latlngs.push([pt.lat, pt.lng]);

      const isHotel = pt.kind === 'hotel';
      const icon = L.divIcon({
        className: 'trippilot-marker',
        html: `<div style="
          width:${isHotel ? 32 : 26}px;
          height:${isHotel ? 32 : 26}px;
          border-radius:9999px;
          background:${isHotel ? '#141413' : '#1E4F42'};
          color:white;
          font-weight:600;
          font-size:11px;
          display:flex;
          align-items:center;
          justify-content:center;
          border:2.5px solid white;
          box-shadow:0 3px 10px rgba(20,20,19,0.24);
        ">${isHotel ? 'H' : `D${pt.day}`}</div>`,
        iconSize: [isHotel ? 32 : 26, isHotel ? 32 : 26],
        iconAnchor: [isHotel ? 16 : 13, isHotel ? 16 : 13],
      });

      const marker = L.marker([pt.lat, pt.lng], { icon })
        .addTo(map)
        .bindPopup(
          `<div style="min-width:180px">
            <strong style="color:#141413;font-size:13px">${escapeHtml(pt.label)}</strong>
            <div style="color:#1E4F42;font-size:11px;font-weight:600;margin-top:2px">${escapeHtml(pt.sublabel || '')}</div>
            ${pt.description ? `<p style="color:#5C5B55;font-size:11px;margin:6px 0 0">${escapeHtml(pt.description)}</p>` : ''}
          </div>`
        );

      marker.on('click', () => setActivePoint(pt));
      return { pt, marker, idx };
    });

    if (latlngs.length > 1) {
      L.polyline(latlngs, {
        color: '#1E4F42',
        weight: 2.5,
        opacity: 0.72,
        dashArray: '5, 7',
      }).addTo(map);
      map.fitBounds(L.latLngBounds(latlngs).pad(0.18));
    } else if (latlngs.length === 1) {
      map.setView(latlngs[0], 13);
    }

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [filteredPoints, mapboxToken, trip.coordinates]);

  const focusPoint = (pt) => {
    setActivePoint(pt);
    const match = markersRef.current.find((m) => m.pt.label === pt.label && m.pt.day === pt.day);
    if (match && mapInstanceRef.current) {
      mapInstanceRef.current.setView([pt.lat, pt.lng], 14, { animate: true });
      match.marker.openPopup();
    }
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-navy-900">
            Interactive Map &amp; Route Planner · {trip.destination}
          </h2>
          <p className="text-xs text-slate-500">
            Showing {mapboxToken ? 'Mapbox' : 'OpenStreetMap (Leaflet)'} tiles with estimated
            Haversine route distances and travel times.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedDay(0)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
              selectedDay === 0
                ? 'bg-navy-900 text-white'
                : 'bg-white border border-sand-200 text-slate-600'
            }`}
          >
            All Stops
          </button>
          {(trip.itinerary || []).map((d) => (
            <button
              key={d.day}
              type="button"
              onClick={() => setSelectedDay(d.day)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                selectedDay === d.day
                  ? 'bg-tealbrand-600 text-white'
                  : 'bg-white border border-sand-200 text-slate-600'
              }`}
            >
              Day {d.day}
            </button>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white rounded-2xl border border-sand-200 shadow-card p-2">
            <div ref={mapContainerRef} className="w-full h-[460px] rounded-xl bg-sand-100" />
          </div>

          {activePoint && (
            <div className="bg-white rounded-2xl border border-tealbrand-200 p-5 shadow-soft space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-tealbrand-700 uppercase">
                {activePoint.kind === 'hotel' ? (
                  <>
                    <BedDouble className="h-4 w-4" />
                    Accommodation
                  </>
                ) : (
                  <>
                    <MapPin className="h-4 w-4" />
                    Day {activePoint.day} · {activePoint.category}
                  </>
                )}
              </div>
              <h3 className="text-lg font-bold text-navy-900">{activePoint.label}</h3>
              <p className="text-sm text-slate-600">{activePoint.description || activePoint.sublabel}</p>
              {activePoint.mealSuggestion && (
                <p className="text-xs text-slate-500 pt-1">
                  <strong className="text-navy-900">Nearby meal idea:</strong>{' '}
                  {activePoint.mealSuggestion}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Sidebar stops & segment distances */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl border border-sand-200 shadow-soft overflow-hidden">
            <div className="px-4 py-3.5 bg-sand-50 border-b border-sand-200 flex items-center justify-between">
              <span className="font-bold text-sm text-navy-900 inline-flex items-center gap-1.5">
                <Navigation className="h-4 w-4 text-tealbrand-600" />
                Pinned Locations ({filteredPoints.length})
              </span>
              <span className="text-[10px] font-medium text-slate-500">Click to focus</span>
            </div>
            <ul className="divide-y divide-sand-200 max-h-[300px] overflow-y-auto">
              {filteredPoints.map((pt, idx) => (
                <li key={`${pt.label}-${idx}`}>
                  <button
                    type="button"
                    onClick={() => focusPoint(pt)}
                    className="w-full text-left px-4 py-3 hover:bg-tealbrand-50/60 transition flex items-start gap-3"
                  >
                    <span
                      className={`h-6 w-6 rounded-full text-white text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                        pt.kind === 'hotel' ? 'bg-navy-900' : 'bg-tealbrand-600'
                      }`}
                    >
                      {pt.kind === 'hotel' ? 'H' : `D${pt.day}`}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-navy-900 truncate">{pt.label}</p>
                      <p className="text-xs text-slate-500 truncate">{pt.sublabel}</p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {segments.length > 0 && (
            <div className="bg-white rounded-2xl border border-sand-200 shadow-soft overflow-hidden">
              <div className="px-4 py-3.5 bg-sand-50 border-b border-sand-200">
                <span className="font-bold text-sm text-navy-900 inline-flex items-center gap-1.5">
                  <Route className="h-4 w-4 text-tealbrand-600" />
                  Est. Route Legs (Haversine)
                </span>
              </div>
              <ul className="divide-y divide-sand-200 max-h-[210px] overflow-y-auto text-xs">
                {segments.slice(0, 8).map((seg, i) => (
                  <li key={i} className="px-4 py-2.5 space-y-0.5">
                    <p className="text-navy-900 font-medium truncate">
                      {seg.from.split(' ')[0]} → {seg.to.split(' ')[0]}
                    </p>
                    <p className="text-slate-500 inline-flex items-center gap-2">
                      <span>{seg.distanceKm} km</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />~{seg.estMinutes} min
                      </span>
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
