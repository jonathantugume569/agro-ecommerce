import { useEffect, useState } from "react";
import {
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMapEvents,
} from "react-leaflet";
import { useNavigate } from "react-router-dom";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const KAMPALA_CENTER = [0.3476, 32.5825];

function ClickHandler({ onPick }) {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function AgroMap({
  mode = "select",
  selectedLocation = null,
  onSelect,
  markers = [],
  heightClass = "h-96 md:h-112",
}) {
  const navigate = useNavigate();

  const [pin, setPin] = useState(() =>
    selectedLocation?.latitude != null && selectedLocation?.longitude != null
      ? {
          lat: Number(selectedLocation.latitude),
          lng: Number(selectedLocation.longitude),
          label: selectedLocation.address || "",
        }
      : null,
  );

  useEffect(() => {
    if (
      selectedLocation?.latitude != null &&
      selectedLocation?.longitude != null
    ) {
      setPin({
        lat: Number(selectedLocation.latitude),
        lng: Number(selectedLocation.longitude),
        label: selectedLocation.address || "",
      });
    }
  }, [selectedLocation]);

  const handlePick = async (lat, lng) => {
    const roundedLat = Number(lat.toFixed(6));
    const roundedLng = Number(lng.toFixed(6));
    const fallbackLabel = `${roundedLat}, ${roundedLng}`;

    setPin({ lat: roundedLat, lng: roundedLng, label: fallbackLabel });
    onSelect?.({
      latitude: roundedLat,
      longitude: roundedLng,
      address: fallbackLabel,
    });

    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${roundedLat}&lon=${roundedLng}`,
      );
      if (res.ok) {
        const data = await res.json();
        const label =
          data.display_name?.split(",").slice(0, 3).join(",").trim() ||
          fallbackLabel;
        setPin({ lat: roundedLat, lng: roundedLng, label });
        onSelect?.({
          latitude: roundedLat,
          longitude: roundedLng,
          address: label,
        });
      }
    } catch {
      // Keep coordinate label if offline
    }
  };

  const center = pin
    ? [pin.lat, pin.lng]
    : markers.length > 0
      ? [Number(markers[0].lat), Number(markers[0].lng)]
      : KAMPALA_CENTER;

  return (
    <div className="flex flex-col gap-2">
      <div
        className={`${heightClass} w-full overflow-hidden rounded-xl border border-gray-200`}
      >
        <MapContainer
          center={center}
          zoom={12}
          className="z-0 h-full w-full"
          scrollWheelZoom
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {mode === "select" && <ClickHandler onPick={handlePick} />}

          {pin && (
            <Marker position={[pin.lat, pin.lng]}>
              <Popup>{pin.label || "Selected Location"}</Popup>
            </Marker>
          )}

          {markers.map((m, i) => (
            <Marker
              key={m.id || i}
              position={[Number(m.lat), Number(m.lng)]}
              eventHandlers={
                m.to
                  ? {
                      click: () => navigate(m.to),
                    }
                  : undefined
              }
            >
              {m.label && (
                <Popup>
                  {m.to ? (
                    <button
                      type="button"
                      onClick={() => navigate(m.to)}
                      className="p-0! text-left text-xs font-semibold text-slate-900 underline hover:bg-transparent!"
                    >
                      {m.label}
                    </button>
                  ) : (
                    <span>{m.label}</span>
                  )}
                </Popup>
              )}
            </Marker>
          ))}
        </MapContainer>
      </div>

      {mode === "select" && (
        <p className="text-xs text-gray-500">
          {pin
            ? `Pinned: ${pin.label} (${pin.lat}, ${pin.lng})`
            : "Click anywhere on the map to drop your pin."}
        </p>
      )}
    </div>
  );
}

export default AgroMap;