import { useEffect, useRef, useState } from 'react';
import { isSearchConfigured, loadMapsApi } from '../../lib/places';

/**
 * The route this booking was priced on, drawn on a map.
 *
 * It redraws `booking.routePolyline` - the encoded polyline captured when the
 * booking was made - rather than asking for a fresh route. That is the app's
 * choice too, and for two reasons: it costs no Directions quota, and it shows
 * the route the fare was actually based on rather than today's traffic-adjusted
 * guess, which would not match the figure on the screen beside it.
 *
 * When there is no polyline, the two ends are still drawn with a straight line
 * between them - clearly a straight line, not a claimed route.
 *
 * **It degrades to nothing.** Without a Maps key there is no map, and the
 * caller shows the addresses as text instead. A booking page must not depend
 * on a third-party script loading.
 */
export function BookingRouteMap({ pickup, destination, routePolyline, className = '' }) {
  const containerRef = useRef(null);
  const [failed, setFailed] = useState(false);

  const hasPickup = hasCoordinates(pickup);
  const hasDestination = hasCoordinates(destination);

  useEffect(() => {
    if (!isSearchConfigured || !hasPickup) return undefined;

    let cancelled = false;

    loadMapsApi()
      .then((maps) => {
        if (cancelled || !containerRef.current) return;

        const start = { lat: Number(pickup.latitude), lng: Number(pickup.longitude) };
        const end = hasDestination
          ? { lat: Number(destination.latitude), lng: Number(destination.longitude) }
          : null;

        const map = new maps.Map(containerRef.current, {
          center: start,
          zoom: 13,
          disableDefaultUI: true,
          zoomControl: true,
          gestureHandling: 'cooperative',
        });

        new maps.Marker({
          map,
          position: start,
          title: 'Pickup',
          icon: dotIcon(maps, '#16a34a'),
        });

        if (end) {
          new maps.Marker({
            map,
            position: end,
            title: 'Drop',
            icon: dotIcon(maps, '#dc2626'),
          });
        }

        const decoded = routePolyline
          ? maps.geometry?.encoding?.decodePath(routePolyline) || []
          : [];

        const path = decoded.length ? decoded : end ? [start, end] : [start];

        if (path.length > 1) {
          new maps.Polyline({
            map,
            path,
            strokeColor: '#0055fd',
            strokeOpacity: decoded.length ? 0.9 : 0.5,
            strokeWeight: 4,
            // A straight line between two points is not a route, so it is
            // dashed to say so rather than drawn as if it were one.
            ...(decoded.length
              ? {}
              : {
                  strokeOpacity: 0,
                  icons: [
                    {
                      icon: { path: 'M 0,-1 0,1', strokeOpacity: 0.6, scale: 3 },
                      offset: '0',
                      repeat: '12px',
                    },
                  ],
                }),
          });

          const bounds = new maps.LatLngBounds();
          path.forEach((point) => bounds.extend(point));
          map.fitBounds(bounds, 48);
        }
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [pickup, destination, routePolyline, hasPickup, hasDestination]);

  if (!isSearchConfigured || !hasPickup || failed) return null;

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={
        hasDestination
          ? `Map of the route from ${pickup.address} to ${destination.address}`
          : `Map of the pickup point at ${pickup.address}`
      }
      className={`h-56 w-full overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-800 sm:h-64 ${className}`}
    />
  );
}

function dotIcon(maps, color) {
  return {
    path: maps.SymbolPath.CIRCLE,
    fillColor: color,
    fillOpacity: 1,
    strokeColor: '#ffffff',
    strokeWeight: 2.5,
    scale: 7,
  };
}

function hasCoordinates(place) {
  const lat = Number(place?.latitude);
  const lng = Number(place?.longitude);
  return Number.isFinite(lat) && Number.isFinite(lng) && !(lat === 0 && lng === 0);
}
