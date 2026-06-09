"use client";

import { useEffect, useState, useRef, useMemo } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';

const MapContainer = dynamic(() => import('react-leaflet').then(mod => mod.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import('react-leaflet').then(mod => mod.TileLayer), { ssr: false });
const Marker = dynamic(() => import('react-leaflet').then(mod => mod.Marker), { ssr: false });
const Popup = dynamic(() => import('react-leaflet').then(mod => mod.Popup), { ssr: false });
const CircleMarker = dynamic(() => import('react-leaflet').then(mod => mod.CircleMarker), { ssr: false });

export default function WorkerRadar() {
  const [jobs, setJobs] = useState([]);
  const [myBids, setMyBids] = useState([]);
  const [myLocation, setMyLocation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [viewMode, setViewMode] = useState('map'); // 'map' or 'list'

  // For bidding modal
  const [selectedJob, setSelectedJob] = useState(null);
  const [bidPrice, setBidPrice] = useState('');
  const [bidError, setBidError] = useState('');
  
  // For Search
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState('');

  useEffect(() => {
    // Dynamically import Leaflet on client-side only to fix SSR icon issues
    import('leaflet').then((L) => {
      delete L.Icon.Default.prototype._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      });
    });

    getGPS();
    fetchRadar();
  }, []);

  const getGPS = () => {
    if (navigator.geolocation) {
      setSearchError('');
      navigator.geolocation.getCurrentPosition(
        (pos) => setMyLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        (err) => setSearchError("GPS not available or denied. Use search instead.")
      );
    }
  };

  const searchLocation = async () => {
    if (!searchQuery) return;
    setIsSearching(true);
    setSearchError('');
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}`);
      const data = await res.json();
      if (data && data.length > 0) {
        const { lat, lon } = data[0];
        setMyLocation({ lat: parseFloat(lat), lng: parseFloat(lon) });
      } else {
        setSearchError("Location not found.");
      }
    } catch (e) {
      setSearchError("Search failed.");
    } finally {
      setIsSearching(false);
    }
  };

  const fetchRadar = async () => {
    try {
      const res = await fetch('/api/worker/radar');
      const data = await res.json();
      if (res.ok) {
        if (data.isBusy) {
          setIsBusy(true);
        } else {
          setJobs(data.jobs);
          setMyBids(data.myBids);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon/2) * Math.sin(dLon/2);
    return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)));
  };

  // Filter jobs within 5km if GPS is enabled
  const nearbyJobs = jobs.filter(job => {
    if (!myLocation) return true; // Show all if no GPS
    return calculateDistance(job.lat, job.lng, myLocation.lat, myLocation.lng) <= 5;
  });

  const handleBidSubmit = async (e) => {
    e.preventDefault();
    setBidError('');

    if (!bidPrice || Number(bidPrice) <= 0) {
      setBidError('Please enter a valid price greater than 0.');
      return;
    }

    try {
      const res = await fetch('/api/worker/bids', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ job_id: selectedJob.id, price: Number(bidPrice) })
      });
      if (res.ok) {
        setSelectedJob(null);
        setBidPrice('');
        fetchRadar(); // refresh
      } else {
        const data = await res.json().catch(() => ({}));
        setBidError(data.error || "Failed to submit bid");
      }
    } catch (err) {
      setBidError(err.message || "Error placing bid");
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ padding: '20px', backgroundColor: '#1a1a1a', color: 'white', borderBottomRightRadius: '24px', borderBottomLeftRadius: '24px', boxShadow: 'var(--shadow-md)', zIndex: 10 }}>
        <div className="flex justify-between items-center" style={{ marginBottom: '10px' }}>
          <h2 style={{ margin: 0, fontSize: '1.5rem', color: '#FFC107' }}>Radar</h2>
          <button onClick={getGPS} className="btn btn-outline" style={{ padding: '4px 8px', fontSize: '0.75rem', borderColor: '#333', color: '#888' }}>📍 Refresh GPS</button>
        </div>

        {/* Worker Map Search Feature */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
          <input 
            type="text" 
            className="form-input" 
            placeholder="Search your area manually..." 
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); searchLocation(); } }}
            style={{ flex: 1, padding: '8px', fontSize: '0.9rem', backgroundColor: '#333', color: 'white', border: 'none' }}
          />
          <button 
            type="button" 
            className="btn btn-primary" 
            onClick={searchLocation} 
            disabled={isSearching}
            style={{ padding: '8px 12px', fontSize: '0.9rem', backgroundColor: '#FFC107', color: 'black', border: 'none' }}
          >
            {isSearching ? '...' : '🔍 Search'}
          </button>
        </div>
        
        {searchError && <p style={{ color: '#ef4444', fontSize: '0.8rem', margin: '0 0 10px 0', textAlign: 'center' }}>⚠️ {searchError}</p>}
        
        <div style={{ display: 'flex', backgroundColor: '#333', borderRadius: '8px', padding: '4px', marginBottom: '10px' }}>
          <button 
            onClick={() => setViewMode('map')} 
            style={{ flex: 1, padding: '8px', borderRadius: '4px', border: 'none', backgroundColor: viewMode === 'map' ? '#FFC107' : 'transparent', color: viewMode === 'map' ? 'black' : 'white', fontWeight: 'bold', cursor: 'pointer', transition: '0.2s' }}
          >
            🗺️ Map
          </button>
          <button 
            onClick={() => setViewMode('list')} 
            style={{ flex: 1, padding: '8px', borderRadius: '4px', border: 'none', backgroundColor: viewMode === 'list' ? '#FFC107' : 'transparent', color: viewMode === 'list' ? 'black' : 'white', fontWeight: 'bold', cursor: 'pointer', transition: '0.2s' }}
          >
            📋 List
          </button>
        </div>

        <p style={{ margin: 0, opacity: 0.9, fontSize: '0.9rem', textAlign: 'center' }}>
          {isBusy ? "You are currently busy!" : `${nearbyJobs.length} open jobs near you`}
        </p>
      </div>

      <div style={{ flex: 1, position: 'relative' }}>
        {isBusy ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', padding: '20px', textAlign: 'center', backgroundColor: 'var(--background)' }}>
            <div style={{ fontSize: '4rem', marginBottom: '20px' }}>🚧</div>
            <h3 style={{ fontSize: '1.5rem', color: 'var(--secondary)', marginBottom: '10px' }}>You have an active job!</h3>
            <p className="text-muted" style={{ marginBottom: '20px' }}>You cannot accept new jobs until you complete your currently assigned task.</p>
            <Link href="/worker/active" className="btn btn-primary">Go to Active Job</Link>
          </div>
        ) : viewMode === 'map' ? (
          typeof window !== 'undefined' && (
            <MapContainer center={myLocation ? [myLocation.lat, myLocation.lng] : [20.5937, 78.9629]} zoom={myLocation ? 13 : 5} style={{ height: '100%', width: '100%', zIndex: 1, backgroundColor: '#121315' }}>
              <TileLayer 
                attribution='&copy; <a href="https://carto.com/attributions">CARTO</a>'
                url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" 
              />
            
            {myLocation && (
              <CircleMarker center={[myLocation.lat, myLocation.lng]} radius={8} pathOptions={{ color: 'white', fillColor: '#3b82f6', fillOpacity: 1, weight: 2 }}>
                <Popup>You are here</Popup>
              </CircleMarker>
            )}

            {nearbyJobs.map(job => {
              const hasBidded = myBids.some(b => b.job_id === job.id);
              return (
                <Marker key={job.id} position={[job.lat, job.lng]}>
                  <Popup>
                    <div style={{ textAlign: 'center' }}>
                      <h3 style={{ textTransform: 'capitalize', margin: '0 0 5px 0' }}>{job.category}</h3>
                      <p style={{ margin: '0 0 10px 0', fontSize: '0.85rem', color: '#666' }}>{job.details}</p>
                      {hasBidded ? (
                        <div style={{ backgroundColor: '#fef3c7', padding: '4px 8px', borderRadius: '4px', color: '#d97706', fontSize: '0.8rem', fontWeight: 'bold' }}>Bid Submitted</div>
                      ) : (
                        <button className="btn btn-primary" style={{ padding: '4px 12px', fontSize: '0.85rem', backgroundColor: '#f97316', width: '100%' }} onClick={() => setSelectedJob(job)}>
                          Place Bid
                        </button>
                      )}
                    </div>
                  </Popup>
                </Marker>
              );
            })}
          </MapContainer>
        )) : (
          <div style={{ height: '100%', overflowY: 'auto', padding: '20px', paddingBottom: '100px' }}>
            {nearbyJobs.length === 0 ? (
              <p className="text-center text-muted" style={{ marginTop: '40px' }}>No jobs available right now. Check back later!</p>
            ) : (
              <div className="flex flex-col gap-4">
                {nearbyJobs.map(job => {
                  const hasBidded = myBids.some(b => b.job_id === job.id);
                  const distance = myLocation ? calculateDistance(job.lat, job.lng, myLocation.lat, myLocation.lng).toFixed(1) : '?';
                  return (
                    <div key={job.id} className="card animate-fade-in" style={{ padding: '16px', borderLeft: '4px solid #FFC107' }}>
                      <div className="flex justify-between items-start" style={{ marginBottom: '8px' }}>
                        <h3 style={{ margin: 0, textTransform: 'capitalize', fontSize: '1.2rem' }}>{job.category}</h3>
                        <span style={{ fontSize: '0.8rem', color: '#888', backgroundColor: '#222', padding: '2px 8px', borderRadius: '12px' }}>{distance} km away</span>
                      </div>
                      <p style={{ fontSize: '0.95rem', opacity: 0.9, marginBottom: '16px' }}>{job.details}</p>
                      {hasBidded ? (
                        <div style={{ backgroundColor: 'rgba(255, 193, 7, 0.1)', border: '1px solid #FFC107', padding: '8px', borderRadius: '8px', color: '#FFC107', textAlign: 'center', fontWeight: 'bold' }}>
                          ✓ Bid Submitted
                        </div>
                      ) : (
                        <button className="btn btn-primary w-full" style={{ backgroundColor: '#FFC107', color: 'black' }} onClick={() => setSelectedJob(job)}>
                          Place Bid
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Bid Modal */}
        {selectedJob && (
          <div style={{ position: 'absolute', bottom: 0, left: 0, width: '100%', padding: '20px', paddingBottom: 'env(safe-area-inset-bottom, 20px)', backgroundColor: 'white', borderTopRightRadius: '24px', borderTopLeftRadius: '24px', boxShadow: '0 -4px 20px rgba(0,0,0,0.15)', zIndex: 10000 }}>
            <div className="flex justify-between items-center" style={{ marginBottom: '15px' }}>
              <h3 style={{ margin: 0, color: 'var(--primary)' }}>Bid for {selectedJob.category}</h3>
              <button onClick={() => { setSelectedJob(null); setBidError(''); }} style={{ background: 'none', border: 'none', fontSize: '1.2rem', cursor: 'pointer', color: 'var(--secondary)' }}>✕</button>
            </div>
            <p className="text-muted" style={{ fontSize: '0.9rem', marginBottom: '15px' }}>{selectedJob.details}</p>
            
            {bidError && (
              <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', border: '1px solid var(--danger)', color: 'var(--danger)', padding: '10px', borderRadius: '8px', marginBottom: '15px', fontSize: '0.9rem', fontWeight: 'bold' }}>
                ⚠️ {bidError}
              </div>
            )}

            <form onSubmit={handleBidSubmit}>
              <div className="form-group">
                <label className="form-label">Your Price (₹)</label>
                <input type="number" required className="form-input" placeholder="e.g. 500" value={bidPrice} onChange={e => setBidPrice(e.target.value)} />
              </div>
              <button type="submit" className="btn btn-primary w-full" style={{ backgroundColor: '#FFC107', color: 'black' }}>Submit Bid</button>
            </form>
          </div>
        )}
      </div>

      <div className="bottom-nav">
        <Link href="/worker/radar" className="nav-item active" style={{ color: '#f97316' }}>
          <span className="nav-icon">📡</span>
          <span>Radar</span>
        </Link>
        <Link href="/worker/active" className="nav-item">
          <span className="nav-icon">🤝</span>
        </Link>
        <Link href="/profile" className="nav-item">
          <span className="nav-icon">👤</span>
        </Link>
        <div className="nav-item" onClick={async () => { await fetch('/api/auth/logout', {method: 'POST'}); window.location.href='/login'; }} style={{ cursor: 'pointer' }}>
          <span className="nav-icon">🚪</span>
          <span>Logout</span>
        </div>
      </div>
    </div>
  );
}
