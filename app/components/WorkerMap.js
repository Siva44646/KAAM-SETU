"use client";

import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, CircleMarker } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix for default marker icons in Leaflet with Next.js
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Custom component to automatically adjust map bounds based on markers
function MapBounds({ jobs, myLocation }) {
  const map = useMap();
  useEffect(() => {
    if (jobs.length > 0) {
      const bounds = L.latLngBounds(jobs.map(j => [j.lat, j.lng]));
      // Include myLocation in bounds if it exists
      if (myLocation) bounds.extend([myLocation.lat, myLocation.lng]);
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 14 });
    } else if (myLocation) {
      map.setView([myLocation.lat, myLocation.lng], 13);
    } else {
      map.setView([20.5937, 78.9629], 5); // Default India center
    }
  }, [jobs, map, myLocation]);
  return null;
}

export default function WorkerMap({ jobs, onRate, myLocation }) {
  const defaultCenter = myLocation ? [myLocation.lat, myLocation.lng] : [20.5937, 78.9629];
  const defaultZoom = myLocation ? 13 : 5;

  return (
    <div style={{ height: '600px', width: '100%', borderRadius: '12px', overflow: 'hidden', border: '1px solid var(--border)', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}>
      <MapContainer center={defaultCenter} zoom={defaultZoom} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapBounds jobs={jobs} myLocation={myLocation} />
        
        {myLocation && (
          <CircleMarker center={[myLocation.lat, myLocation.lng]} radius={8} pathOptions={{ color: 'white', fillColor: '#007bff', fillOpacity: 1, weight: 2 }}>
            <Popup>You are here</Popup>
          </CircleMarker>
        )}
        {jobs.map(job => (
          <Marker key={job.id} position={[job.lat, job.lng]}>
            <Popup className="worker-popup">
              <div style={{ padding: '8px', minWidth: '200px' }}>
                <span style={{ display: 'inline-block', backgroundColor: 'var(--primary-light)', color: 'var(--primary)', padding: '2px 8px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 'bold', marginBottom: '8px', textTransform: 'capitalize' }}>
                  {job.category}
                </span>
                <h3 style={{ margin: '0 0 4px 0', fontSize: '1.2rem', color: 'var(--secondary)' }}>{job.worker_name}</h3>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '8px' }}>
                  <div style={{ color: 'var(--accent)', fontSize: '1rem' }}>
                    {'★'.repeat(Math.round(job.rating || 0))}{'☆'.repeat(5 - Math.round(job.rating || 0))}
                  </div>
                  <span style={{ fontSize: '0.8rem', color: '#666' }}>({job.rating_count})</span>
                </div>

                <div style={{ backgroundColor: 'var(--background)', padding: '8px', borderRadius: '4px', marginBottom: '8px', textAlign: 'center' }}>
                  <span style={{ display: 'block', fontSize: '0.7rem', color: 'var(--text-muted)' }}>Base Price</span>
                  <strong style={{ fontSize: '1.1rem', color: 'var(--primary)' }}>₹{job.base_price}</strong>
                </div>

                <div style={{ backgroundColor: '#f0f9ff', padding: '8px', borderRadius: '4px', marginBottom: '12px', textAlign: 'center', border: '1px solid #bde4ff' }}>
                  <span style={{ display: 'block', fontSize: '0.7rem', color: '#005599' }}>Contact Number</span>
                  <strong style={{ fontSize: '1rem', color: '#003366' }}>{job.contact_phone}</strong>
                </div>

                <p style={{ fontSize: '0.85rem', color: '#555', margin: '0 0 12px 0', borderTop: '1px solid #eee', paddingTop: '8px' }}>{job.details}</p>

                <div style={{ borderTop: '1px solid #eee', paddingTop: '8px', textAlign: 'center' }}>
                  <span style={{ fontSize: '0.8rem', display: 'block', marginBottom: '4px' }}>Rate this worker:</span>
                  <div style={{ display: 'flex', justifyContent: 'center', gap: '5px' }}>
                    {[1, 2, 3, 4, 5].map(star => (
                      <button 
                        key={star} 
                        onClick={() => onRate(job.id, star)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.2rem', color: 'var(--accent)', padding: '0' }}
                        title={`Rate ${star} stars`}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
