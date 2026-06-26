"use client";

import React, { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet-defaulticon-compatibility';

interface MapInputProps {
  onLocationChange: (location: {
    lat: number;
    lon: number;
    address: string;
    pincode: string;
  }) => void;
  initialPosition?: { lat: number; lon: number } | null;
}

export function MapInput({ onLocationChange, initialPosition }: MapInputProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const [position, setPosition] = useState<L.LatLng | null>(initialPosition ? L.latLng(initialPosition.lat, initialPosition.lon) : null);

  useEffect(() => {
    // Initialize map only if it hasn't been initialized and the container exists
    if (mapContainerRef.current && !mapRef.current) {
      const defaultCenter: [number, number] = initialPosition ? [initialPosition.lat, initialPosition.lon] : [20.5937, 78.9629];
      const initialZoom = initialPosition ? 14 : 5;

      const map = L.map(mapContainerRef.current, {
        center: defaultCenter,
        zoom: initialZoom,
        scrollWheelZoom: false,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);

      mapRef.current = map;

      // Event handler for clicking on the map
      map.on('click', (e) => {
        setPosition(e.latlng);
        map.flyTo(e.latlng, map.getZoom());
      });
      
      // Handle location found
      map.on('locationfound', (e) => {
          setPosition(e.latlng);
          map.flyTo(e.latlng, 16);
      });
      
      // Handle location error
      map.on('locationerror', (e) => {
          console.error(e.message);
          // You could show a toast message here
      });


      // Try to geolocate the user if no initial position is set
      if (!initialPosition) {
        map.locate({ setView: false, maxZoom: 16 }); // setView false, we handle it in 'locationfound'
      }
    }

    // Cleanup function to destroy the map instance
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [initialPosition]);

  useEffect(() => {
    // Effect to handle marker updates and fetching address
    const map = mapRef.current;
    if (map && position) {
      // Update or create marker
      if (markerRef.current) {
        markerRef.current.setLatLng(position);
      } else {
        const marker = L.marker(position, { draggable: true }).addTo(map);
        marker.on('dragend', () => {
          setPosition(marker.getLatLng());
        });
        markerRef.current = marker;
      }

      // Fetch address from coordinates
      const fetchAddress = async (latlng: L.LatLng) => {
        try {
          const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latlng.lat}&lon=${latlng.lng}`);
          const data = await response.json();
          onLocationChange({
            lat: latlng.lat,
            lon: latlng.lng,
            address: data.display_name || '',
            pincode: data.address?.postcode || '',
          });
        } catch (error) {
          console.error('Error fetching address:', error);
        }
      };
      
      fetchAddress(position);
    }
  }, [position, onLocationChange]);

  return (
    <div className="space-y-2">
      <div
        ref={mapContainerRef}
        className="w-full h-80 rounded-lg overflow-hidden relative z-0"
        style={{ height: '320px' }} // Explicit height for Leaflet
      />
      <p className="text-xs text-muted-foreground text-center">Click on the map to set a location, then drag the marker for precision.</p>
    </div>
  );
}
