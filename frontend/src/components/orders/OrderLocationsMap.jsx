import { useEffect, useMemo } from "react";
import L from "leaflet";
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";

const UGANDA_CENTER = [1.3733, 32.2903];

function FitOrderLocations({ locations }) {
  const map = useMap();

  useEffect(() => {
    if (locations.length === 0) return;
    const bounds = L.latLngBounds(
      locations.map(({ latitude, longitude }) => [latitude, longitude])
    );
    map.fitBounds(bounds, { padding: [24, 24], maxZoom: 12 });
  }, [locations, map]);

  return null;
}

export default function OrderLocationsMap({ orders }) {
  const locations = useMemo(
    () =>
      orders
        .filter(
          (order) =>
            order.delivery_latitude != null &&
            order.delivery_longitude != null &&
            Number.isFinite(Number(order.delivery_latitude)) &&
            Number.isFinite(Number(order.delivery_longitude))
        )
        .map((order) => ({
          order,
          latitude: Number(order.delivery_latitude),
          longitude: Number(order.delivery_longitude),
        })),
    [orders]
  );

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200">
      <MapContainer
        center={locations[0] ? [locations[0].latitude, locations[0].longitude] : UGANDA_CENTER}
        zoom={6}
        scrollWheelZoom={false}
        className="h-80 w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitOrderLocations locations={locations} />
        {locations.map(({ order, latitude, longitude }) => (
          <CircleMarker
            key={order.id}
            center={[latitude, longitude]}
            pathOptions={{ color: "#166534", fillColor: "#22c55e", fillOpacity: 0.8 }}
            radius={9}
          >
            <Popup>
              <strong>Order #{order.id}</strong>
              <br />
              {order.farmer_name}
              <br />
              {order.delivery_address}
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}
