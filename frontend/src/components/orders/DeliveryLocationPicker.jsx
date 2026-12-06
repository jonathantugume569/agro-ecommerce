import { CircleMarker, MapContainer, TileLayer, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";

const UGANDA_CENTER = [1.3733, 32.2903];

function LocationClickHandler({ onChange }) {
  useMapEvents({
    click(event) {
      onChange({
        latitude: event.latlng.lat.toFixed(6),
        longitude: event.latlng.lng.toFixed(6),
      });
    },
  });
  return null;
}

export default function DeliveryLocationPicker({ value, onChange }) {
  const markerPosition = value
    ? [Number(value.latitude), Number(value.longitude)]
    : null;

  return (
    <div>
      <p className="mb-2 text-sm text-slate-600">
        Click the map to pin your delivery point. You can still enter a written address below.
      </p>
      <div className="overflow-hidden rounded-lg border border-slate-200">
        <MapContainer
          center={UGANDA_CENTER}
          zoom={6}
          scrollWheelZoom={false}
          className="h-72 w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <LocationClickHandler onChange={onChange} />
          {markerPosition && (
            <CircleMarker
              center={markerPosition}
              pathOptions={{ color: "#166534", fillColor: "#22c55e", fillOpacity: 0.8 }}
              radius={9}
            />
          )}
        </MapContainer>
      </div>
      {value && (
        <p className="mt-2 text-sm text-slate-600" aria-live="polite">
          Pinned: {value.latitude}, {value.longitude}
          <button
            type="button"
            className="ml-3 text-emerald-800 underline"
            onClick={() => onChange(null)}
          >
            Clear pin
          </button>
        </p>
      )}
    </div>
  );
}
