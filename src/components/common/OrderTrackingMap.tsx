
"use client";

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet-routing-machine';
import { Order } from '@/services/order-service';
import { RiderLocation } from '@/services/tracking-service';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';

// Add leaflet-routing-machine stylesheet
if (typeof window !== 'undefined') {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = 'https://unpkg.com/leaflet-routing-machine@3.2.12/dist/leaflet-routing-machine.css';
  // Prevent duplicate links
  if (!document.querySelector(`link[href="${link.href}"]`)) {
    document.head.appendChild(link);
  }
}

interface OrderTrackingMapProps {
  order: Order;
  riderLocation: RiderLocation | null;
}

export default function OrderTrackingMap({ order, riderLocation }: OrderTrackingMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const riderMarkerRef = useRef<L.Marker | null>(null);
  const shopMarkerRef = useRef<L.Marker | null>(null);
  const customerMarkerRef = useRef<L.Marker | null>(null);
  const routingControlRef = useRef<L.Routing.Control | null>(null);

  // Define custom icons
  const shopIcon = L.icon({
      iconUrl: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImhzbCgxNDIsIDc2JSwgMzYlKSIgc3Ryb2tlLXdpZHRoPSIyIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGNsYXNzPSJsdWNpZGUgbHVjaWRlLXN0b3JlIj48cGF0aCBkPSJtMiA3IDQtNiA0IDYiLz48cGF0aCBkPSJNMTIgMTNWOWE0IDQgMCAwIDAtNCA0SDQiLz48cGF0aCBkPSJNMTYgMTNoMWEzIDMgMCAwIDAgMy0zVjdoLTZ2NCIvPjxwYXRoIGQ9Ik00IDIxVjdIMiIvPjxwYXRoIGQ9Ik03IDIxaDJ2LTYuNU0xNiAyMWgydi02Ii8+PC9zdmc+',
      iconSize: [38, 38], iconAnchor: [19, 38], popupAnchor: [0, -38]
  });

  const homeIcon = L.icon({
      iconUrl: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImhzbCgyMjEsIDg0JSwgNjAlKSIgc3Ryb2tlLXdpZHRoPSIyIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGNsYXNzPSJsdWNpZGUgbHVjaWRlLWhvbWUiPjxwYXRoIGQ9Im0zIDkgOS03IDkgN3YxMWEyIDIgMCAwIDEtMiAySDVhMiAyIDAgMCAxLTItMnoiLz48cG9seWxpbmUgcG9pbnRzPSI5IDIyIDkgMTIgMTUgMTIgMTUgMjIiLz48L3N2Zz4=',
      iconSize: [38, 38], iconAnchor: [19, 38], popupAnchor: [0, -38]
  });
  
  const riderIcon = L.icon({
      iconUrl: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImhzbCg1LCA4MSUsIDU5JSkiIHN0cm9rZS13aWR0aD0iMyIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBjbGFzcz0ibHVjaWRlIGx1Y2lkZS1iaWtlIj48Y2lyY2xlIGN4PSIxOC41IiBjeT0iMTcuNSIgcj0iMy41Ii8+PGNpcmNsZSBjeD0iNS41IiBjeT0iMTcuNSIgcj0iMy41Ii8+PHBhdGggZD0iTTIgMTdoMy4zIi8+PHBhdGggZD0iTTIsMTFoMy4zIi8+PHBhdGggZD0iTTE5IDE3aDIuOCIvPjxwYXRoIGQ9Ik0xOSAxMWgyLjgiLz48cGF0aCBkPSJtMTggMTQtMi00LTEgMy02LTFNOC41IDhhMy41IDMuNSAwIDEgMCAzLjUgMy41Ii8+PC9zdmc+',
      iconSize: [38, 38], iconAnchor: [19, 38], popupAnchor: [0, -38]
  });


  // Initialize map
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

  // Update route and markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !order) return;

    const shopLatLng = order.shopDetails?.lat && order.shopDetails?.lon ? L.latLng(order.shopDetails.lat, order.shopDetails.lon) : null;
    const customerLatLng = order.shippingLat && order.shippingLon ? L.latLng(order.shippingLat, order.shippingLon) : null;
    const riderLatLng = riderLocation ? L.latLng(riderLocation.lat, riderLocation.lon) : null;

    const waypoints: L.LatLng[] = [];
    const bounds = L.latLngBounds([]);

    // Clear previous layers
    if (routingControlRef.current) map.removeControl(routingControlRef.current);
    if (shopMarkerRef.current) map.removeLayer(shopMarkerRef.current);
    if (customerMarkerRef.current) map.removeLayer(customerMarkerRef.current);
    if (riderMarkerRef.current) map.removeLayer(riderMarkerRef.current);

    // Add markers and build waypoints
    if (riderLatLng) {
        riderMarkerRef.current = L.marker(riderLatLng, { icon: riderIcon, zIndexOffset: 1000 }).addTo(map).bindPopup("Rider's Location");
        waypoints.push(riderLatLng);
        bounds.extend(riderLatLng);
    } else if (shopLatLng) {
        // If no rider, start route from shop
        waypoints.push(shopLatLng);
    }

    if (shopLatLng) {
        shopMarkerRef.current = L.marker(shopLatLng, { icon: shopIcon }).addTo(map).bindPopup(`Shop: ${order.shopDetails?.name}`);
        bounds.extend(shopLatLng);
    }

    if (customerLatLng) {
        customerMarkerRef.current = L.marker(customerLatLng, { icon: homeIcon }).addTo(map).bindPopup("Your Location");
        waypoints.push(customerLatLng);
        bounds.extend(customerLatLng);
    }
    
    // Draw route only if we have a start and end point
    if (waypoints.length > 1) {
        routingControlRef.current = L.Routing.control({
            waypoints,
            routeWhileDragging: false,
            addWaypoints: false,
            draggableWaypoints: false,
            fitSelectedRoutes: true,
            show: false, // Hide turn-by-turn instructions panel
            lineOptions: {
              styles: [{ color: 'hsl(var(--primary))', opacity: 0.8, weight: 6 }]
            },
            createMarker: () => false // Markers are handled manually
          }).addTo(map);
    } else if (bounds.isValid()) {
      // If only one point, just fit the map to it
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
    } else {
      // Fallback if no locations are available
      map.setView([20.5937, 78.9629], 5);
    }
    
  }, [order, riderLocation, shopIcon, homeIcon, riderIcon]);

  return (
    <div
      ref={mapContainerRef}
      className="w-full h-full rounded-lg overflow-hidden relative z-0"
      style={{ height: '100%' }}
    />
  );
}
