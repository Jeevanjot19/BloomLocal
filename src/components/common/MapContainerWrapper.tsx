"use client";

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet-defaulticon-compatibility';
import { Order } from '@/services/order-service';
import { RiderLocation } from '@/services/tracking-service';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';

interface OrderTrackingMapProps {
  order: Order;
  riderLocation: RiderLocation | null;
}

export function OrderTrackingMap({ order, riderLocation }: OrderTrackingMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const riderMarkerRef = useRef<L.Marker | null>(null);
  const shopMarkerRef = useRef<L.Marker | null>(null);
  const customerMarkerRef = useRef<L.Marker | null>(null);

  useEffect(() => {
    if (mapContainerRef.current && !mapRef.current) {
      const map = L.map(mapContainerRef.current, { scrollWheelZoom: false });
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);
      mapRef.current = map;
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Clear existing markers to prevent duplication
    if (shopMarkerRef.current) map.removeLayer(shopMarkerRef.current);
    if (customerMarkerRef.current) map.removeLayer(customerMarkerRef.current);

    const shopLatLng = order.shopDetails?.lat && order.shopDetails?.lon ? L.latLng(order.shopDetails.lat, order.shopDetails.lon) : null;
    const customerLatLng = order.shippingLat && order.shippingLon ? L.latLng(order.shippingLat, order.shippingLon) : null;

    const bounds = L.latLngBounds([]);

    if (shopLatLng) {
      shopMarkerRef.current = L.marker(shopLatLng).addTo(map).bindPopup(`Shop: ${order.shopDetails?.name}`);
      bounds.extend(shopLatLng);
    }
    if (customerLatLng) {
      customerMarkerRef.current = L.marker(customerLatLng).addTo(map).bindPopup("Your Location");
      bounds.extend(customerLatLng);
    }
    
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [50, 50] });
    }

  }, [order]);

  useEffect(() => {
    const map = mapRef.current;
    if (map && riderLocation) {
      const riderLatLng = L.latLng(riderLocation.lat, riderLocation.lon);

      if (riderMarkerRef.current) {
        riderMarkerRef.current.setLatLng(riderLatLng);
      } else {
        const riderIcon = L.icon({
            iconUrl: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9IiNlYTNkM2QiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBjbGFzcz0ibHVjaWRlIGx1Y2lkZS1iaWtlIj48Y2lyY2xlIGN4PSIxOC41IiBjeT0iMTcuNSIgcj0iMy41Ii8+PGNpcmNsZSBjeD0iNS41IiBjeT0iMTcuNSIgcj0iMy41Ii8+PHBhdGggZD0iTTIgMTdoMy4zIi8+PHBhdGggZD0iTTIsMTFoMy4zIi8+PHBhdGggZD0iTTE5IDE3aDIuOCIvPjxwYXRoIGQ9Ik0xOSAxMWgyLjgiLz48cGF0aCBkPSJtMTggMTQtMi00LTEgMy02LTFNOC41IDhhMy41IDMuNSAwIDEgMCAzLjUgMy41Ii8+PC9zdmc+',
            iconSize: [38, 38],
            iconAnchor: [19, 38],
            popupAnchor: [0, -38]
        });
        riderMarkerRef.current = L.marker(riderLatLng, { icon: riderIcon }).addTo(map).bindPopup("Rider's Location");
      }

      // Optionally, re-center the map to include the rider
      const currentBounds = map.getBounds();
      if (!currentBounds.contains(riderLatLng)) {
        currentBounds.extend(riderLatLng);
        map.fitBounds(currentBounds, { padding: [50, 50], maxZoom: 15 });
      }
    }
  }, [riderLocation]);

  if (!order.shopDetails?.lat || !order.shippingLat) {
    return (
      <div className="flex items-center justify-center h-full">
        <Alert variant="destructive">
          <AlertTitle>Location Data Missing</AlertTitle>
          <AlertDescription>Could not retrieve location data for this order.</AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div
      ref={mapContainerRef}
      className="w-full h-full rounded-lg overflow-hidden relative z-0"
      style={{ height: '100%' }}
    />
  );
}