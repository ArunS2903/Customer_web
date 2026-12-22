import { useCallback, useEffect, useRef, useState } from 'react';
import { MapContainer, Polygon, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { getCurrentCoordinates, reverseGeocodeCoordinates } from '../../lib/places';
import {
  isWithinRamanathapuramDistrict,
  RAMANATHAPURAM_BOUNDARY_RINGS,
} from '../../lib/serviceArea';
import { Alert } from '../ui/Feedback';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Spinner } from '../ui/Spinner';

const DEFAULT_CENTER = [11.0168, 76.9558];
const RAMANATHAPURAM_CENTER = [9.3652354, 78.8343193];

export function LocationMapPicker({
  open,
  onClose,
  onSelect,
  title = 'Choose a location on the map',
  initialPlace = null,
  restrictToRamanathapuram = false,
}) {
  const initialIsUsable =
    validPlace(initialPlace) &&
    (!restrictToRamanathapuram || isWithinRamanathapuramDistrict(initialPlace));
  const initialCenter = initialIsUsable
    ? [Number(initialPlace.latitude), Number(initialPlace.longitude)]
    : restrictToRamanathapuram
      ? RAMANATHAPURAM_CENTER
      : DEFAULT_CENTER;
  const [center, setCenter] = useState(initialCenter);
  const [address, setAddress] = useState(initialIsUsable ? initialPlace?.address || '' : '');
  const [geocoding, setGeocoding] = useState(false);
  const [geocodeError, setGeocodeError] = useState(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState(null);
  const requestRef = useRef(null);
  const mapRef = useRef(null);
  const handleMapReady = useCallback((map) => {
    mapRef.current = map;
  }, []);

  const resolveAddress = useCallback((nextCenter) => {
    clearTimeout(requestRef.current?.timer);
    requestRef.current?.controller.abort();
    const controller = new AbortController();
    setCenter(nextCenter);
    setAddress('');
    setGeocoding(true);
    setGeocodeError(null);

    const timer = setTimeout(() => {
      reverseGeocodeCoordinates(nextCenter[0], nextCenter[1], { signal: controller.signal })
        .then((result) => {
          if (controller.signal.aborted) return;
          setAddress(result);
        })
        .catch((error) => {
          if (controller.signal.aborted) return;
          setGeocodeError(error.message || 'Could not look up this address.');
        })
        .finally(() => {
          if (!controller.signal.aborted) setGeocoding(false);
        });
    }, 1000);

    requestRef.current = { controller, timer };
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const placeIsUsable =
      validPlace(initialPlace) &&
      (!restrictToRamanathapuram || isWithinRamanathapuramDistrict(initialPlace));
    const nextCenter = placeIsUsable
      ? [Number(initialPlace.latitude), Number(initialPlace.longitude)]
      : restrictToRamanathapuram
        ? RAMANATHAPURAM_CENTER
        : DEFAULT_CENTER;
    setCenter(nextCenter);
    setAddress(placeIsUsable ? initialPlace?.address || '' : '');
    setGeocoding(false);
    setGeocodeError(null);
    setLocationError(null);

    if (!placeIsUsable || !initialPlace?.address) resolveAddress(nextCenter);

    return () => {
      clearTimeout(requestRef.current?.timer);
      requestRef.current?.controller.abort();
    };
  }, [open, initialPlace, restrictToRamanathapuram, resolveAddress]);

  async function handleUseCurrentLocation() {
    setLocating(true);
    setLocationError(null);
    try {
      const position = await getCurrentCoordinates();
      const nextCenter = [position.latitude, position.longitude];
      setCenter(nextCenter);
      setAddress('');
      setGeocodeError(null);
      setGeocoding(true);
      if (mapRef.current && mapRef.current.getCenter().distanceTo(nextCenter) > 1) {
        mapRef.current.flyTo(nextCenter, 16);
      } else {
        resolveAddress(nextCenter);
      }
    } catch (error) {
      setLocationError(error.message || 'Could not get your current location.');
    } finally {
      setLocating(false);
    }
  }

  function handleSelect() {
    const [latitude, longitude] = center;
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;
    if (
      restrictToRamanathapuram &&
      !isWithinRamanathapuramDistrict({ latitude, longitude })
    ) {
      return;
    }

    onSelect({
      address: address || `Pinned location (${latitude.toFixed(5)}, ${longitude.toFixed(5)})`,
      latitude,
      longitude,
    });
    onClose();
  }

  const pickupIsInsideDistrict =
    !restrictToRamanathapuram ||
    isWithinRamanathapuramDistrict({ latitude: center[0], longitude: center[1] });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={
        restrictToRamanathapuram
          ? 'Pickup must be within Ramanathapuram district. Move the map under the pin.'
          : 'Move the map until the pin marks the right spot.'
      }
      footer={
        <Button
          fullWidth
          disabled={geocoding || !pickupIsInsideDistrict}
          onClick={handleSelect}
        >
          Use this location
        </Button>
      }
    >
      <div className="space-y-3">
        <div className="relative h-[55vh] min-h-72 overflow-hidden rounded-xl ring-1 ring-slate-200 dark:ring-night-border">
          {open ? (
            <MapContainer
              center={center}
              zoom={restrictToRamanathapuram && !initialIsUsable ? 8 : 15}
              scrollWheelZoom
              className="h-full w-full"
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {restrictToRamanathapuram ? (
                <Polygon
                  positions={RAMANATHAPURAM_BOUNDARY_RINGS}
                  pathOptions={{ color: '#0055fd', fill: false, weight: 2 }}
                />
              ) : null}
              <MapCenterReporter
                onMapReady={handleMapReady}
                onMoveEnd={resolveAddress}
              />
            </MapContainer>
          ) : null}
          <div className="pointer-events-none absolute left-1/2 top-1/2 z-[1000] -translate-x-1/2 -translate-y-full">
            <MapPin />
          </div>
          <Button
            variant="secondary"
            size="sm"
            className="absolute right-3 top-3 z-[1000] shadow-md"
            loading={locating}
            loadingLabel="Finding you"
            onClick={handleUseCurrentLocation}
          >
            Use my location
          </Button>
        </div>

        <div aria-live="polite" className="min-h-12">
          {geocoding ? (
            <p className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
              <Spinner className="h-4 w-4" label="Looking up address" />
              Looking up this address...
            </p>
          ) : (
            <button
              type="button"
              disabled={!pickupIsInsideDistrict}
              onClick={handleSelect}
              className="tap-target w-full rounded-lg p-2 text-left text-sm font-medium text-ink transition hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-600 disabled:cursor-not-allowed dark:text-white dark:hover:bg-slate-800"
              aria-label={`Use this location: ${address || `Pinned location (${center[0].toFixed(5)}, ${center[1].toFixed(5)})`}`}
            >
              {address || `Pinned location (${center[0].toFixed(5)}, ${center[1].toFixed(5)})`}
            </button>
          )}
        </div>

        {geocodeError ? (
          <Alert tone="warning">
            {geocodeError} You can still confirm the pin using its coordinates.
          </Alert>
        ) : null}
        {locationError ? <Alert tone="warning">{locationError}</Alert> : null}
        {!pickupIsInsideDistrict ? (
          <Alert tone="warning">
            This pin is outside Ramanathapuram district. Move it inside the outlined boundary to use it as a pickup.
          </Alert>
        ) : null}

      </div>
    </Modal>
  );
}

function MapCenterReporter({ onMapReady, onMoveEnd }) {
  const map = useMap();

  useEffect(() => {
    onMapReady(map);
    return () => onMapReady(null);
  }, [map, onMapReady]);

  useMapEvents({
    moveend() {
      const target = map.getCenter();
      onMoveEnd([target.lat, target.lng]);
    },
  });

  return null;
}

function validPlace(place) {
  return (
    Number.isFinite(Number(place?.latitude)) &&
    Number.isFinite(Number(place?.longitude)) &&
    Number(place.latitude) >= -90 &&
    Number(place.latitude) <= 90 &&
    Number(place.longitude) >= -180 &&
    Number(place.longitude) <= 180
  );
}

function MapPin() {
  return (
    <svg viewBox="0 0 32 42" className="h-10 w-8 drop-shadow-md" aria-hidden="true">
      <path
        d="M16 1C7.7 1 1 7.7 1 16c0 11 15 25 15 25s15-14 15-25C31 7.7 24.3 1 16 1Z"
        fill="#dc2626"
        stroke="white"
        strokeWidth="2"
      />
      <circle cx="16" cy="16" r="5" fill="white" />
    </svg>
  );
}
