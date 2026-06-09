"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import Link from 'next/link';

// Use the existing LocationPickerMap dynamically
const LocationPickerMap = dynamic(() => import('@/app/components/LocationPickerMap'), { 
  ssr: false,
  loading: () => <div style={{ height: '300px', backgroundColor: '#e5e7eb', borderRadius: '8px' }}>Loading Map...</div>
});

export default function PostJob() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    category: 'plumber',
    details: '',
    location_name: 'Home',
  });
  const [position, setPosition] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  const getGPS = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        pos => setPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        err => setError("Could not fetch location. Please ensure location services are enabled.")
      );
    }
  };

  const searchLocation = async () => {
    if (!searchQuery) return;
    setIsSearching(true);
    setError('');
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}`);
      const data = await res.json();
      if (data && data.length > 0) {
        const { lat, lon, display_name } = data[0];
        setPosition({ lat: parseFloat(lat), lng: parseFloat(lon) });
        setFormData({ ...formData, location_name: display_name });
      } else {
        setError("Location not found. Try a broader search.");
      }
    } catch (e) {
      setError("Search failed. Check your internet connection.");
    } finally {
      setIsSearching(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!position) {
      setError("Please drop a pin on the map or use GPS to set your location.");
      // Scroll to top to see error
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    
    setLoading(true);
    try {
      const res = await fetch('/api/customer/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, lat: position.lat, lng: position.lng })
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to post problem");
      }
      
      // Redirect to jobs view to see bids coming in
      router.push('/customer/jobs');
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <div style={{ paddingBottom: '130px', position: 'relative' }}>
      {/* Header */}
      <div style={{ padding: '20px', backgroundColor: 'var(--surface)', borderBottom: '1px solid var(--border)' }}>
        <h2 style={{ margin: 0, fontSize: '1.5rem', color: 'var(--primary)' }}>Post a Problem</h2>
        <p style={{ margin: 0, opacity: 0.9, fontSize: '0.9rem' }}>Nearby workers will bid on it instantly.</p>
      </div>

      <div className="container animate-slide-up" style={{ padding: '20px' }}>
        {error && (
          <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', border: '1px solid var(--danger)', color: 'var(--danger)', padding: '12px', borderRadius: '8px', marginBottom: '16px', fontWeight: 'bold' }}>
            ⚠️ {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          
          <div className="card" style={{ padding: '16px' }}>
            <label className="form-label">What do you need help with?</label>
            <select className="form-input" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})}>
              <option value="plumber">Plumber</option>
              <option value="electrician">Electrician</option>
              <option value="carpenter">Carpenter</option>
              <option value="painter">Painter</option>
              <option value="gardener">Gardener</option>
            </select>
          </div>

          <div className="card" style={{ padding: '16px' }}>
            <label className="form-label">Describe the problem</label>
            <textarea 
              className="form-input" 
              required 
              rows="3" 
              placeholder="e.g. My kitchen sink pipe is leaking..."
              value={formData.details}
              onChange={e => setFormData({...formData, details: e.target.value})}
            />
          </div>

          <div className="card" style={{ padding: '16px' }}>
            <div className="flex justify-between items-center" style={{ marginBottom: '10px' }}>
              <label className="form-label" style={{ margin: 0 }}>Your Location</label>
              <button type="button" className="btn btn-outline" onClick={getGPS} style={{ padding: '4px 8px', fontSize: '0.8rem' }}>📍 Use GPS</button>
            </div>

            {/* Map Search Feature */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
              <input 
                type="text" 
                className="form-input" 
                placeholder="Search city or area..." 
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); searchLocation(); } }}
                style={{ flex: 1, padding: '8px', fontSize: '0.9rem' }}
              />
              <button 
                type="button" 
                className="btn btn-primary" 
                onClick={searchLocation} 
                disabled={isSearching}
                style={{ padding: '8px 12px', fontSize: '0.9rem' }}
              >
                {isSearching ? '...' : '🔍 Search'}
              </button>
            </div>

            <p className="text-muted" style={{ fontSize: '0.8rem', marginBottom: '10px' }}>Search above, click "Use GPS", or click/drag the pin on the map below.</p>
            <LocationPickerMap position={position} setPosition={setPosition} />
            
            <label className="form-label" style={{ marginTop: '16px' }}>Location Name / Address</label>
            <input 
              type="text" 
              className="form-input" 
              required 
              placeholder="e.g. Flat 402, Sunshine Apts"
              value={formData.location_name}
              onChange={e => setFormData({...formData, location_name: e.target.value})}
            />
          </div>

          <button type="submit" className="btn btn-primary w-full" disabled={loading} style={{ padding: '16px', fontSize: '1.1rem', marginTop: '10px', position: 'relative', zIndex: 10 }}>
            {loading ? 'Posting...' : 'Find Workers Now'}
          </button>
        </form>
      </div>

      {/* Bottom Nav */}
      <div className="bottom-nav">
        <Link href="/customer/post" className="nav-item active">
          <span className="nav-icon">➕</span>
          <span>Post Job</span>
        </Link>
        <Link href="/customer/jobs" className="nav-item">
          <span className="nav-icon">📋</span>
          <span>Posted Jobs</span>
        </Link>
        <Link href="/profile" className="nav-item">
          <span className="nav-icon">👤</span>
          <span>Profile</span>
        </Link>
        <div className="nav-item" onClick={async () => { await fetch('/api/auth/logout', {method: 'POST'}); router.push('/login'); }} style={{ cursor: 'pointer' }}>
          <span className="nav-icon">🚪</span>
          <span>Logout</span>
        </div>
      </div>
    </div>
  );
}
