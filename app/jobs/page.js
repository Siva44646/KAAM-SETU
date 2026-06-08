"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';

// Dynamically import the map component with ssr: false so Leaflet doesn't crash on the server
const WorkerMap = dynamic(() => import('@/app/components/WorkerMap'), { 
  ssr: false,
  loading: () => <div style={{ height: '600px', width: '100%', borderRadius: '12px', backgroundColor: '#e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Loading Map Engine...</div>
});

export default function ServicesPage() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedLocation, setSelectedLocation] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [customerLocation, setCustomerLocation] = useState(null);
  const [searchRadius, setSearchRadius] = useState(5);

  function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  const handleNearMe = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setCustomerLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          setSelectedLocation(''); // override text filter
        },
        (err) => alert("Could not fetch location. Please enable location services.")
      );
    } else {
      alert("Geolocation is not supported by this browser.");
    }
  };

  const [myLocation, setMyLocation] = useState(null);

  useEffect(() => {
    fetchJobs();
    // Auto-fetch user's location on page load to center the map
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setMyLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        (err) => console.log("Geolocation not granted on load")
      );
    }
  }, []);

  async function fetchJobs() {
    try {
      const res = await fetch('/api/jobs');
      if (!res.ok) throw new Error('Failed to load services');
      const data = await res.json();
      setJobs(data.jobs);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const handleRate = async (jobId, ratingValue) => {
    try {
      const res = await fetch(`/api/jobs/${jobId}/rate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating: ratingValue })
      });
      if (!res.ok) throw new Error('Failed to submit rating');
      alert('Thank you for rating this service!');
      fetchJobs(); // refresh the list
    } catch (err) {
      alert(err.message);
    }
  };

  const hasSelectedFilters = selectedCategory !== '' && (selectedLocation !== '' || customerLocation !== null);

  const filteredJobs = !hasSelectedFilters ? [] : jobs.filter(job => {
    let matchLocation = selectedLocation === '' || job.location === selectedLocation;
    
    // If GPS 'Near Me' is active, filter by selected radius
    if (customerLocation) {
      const distance = calculateDistance(job.lat, job.lng, customerLocation.lat, customerLocation.lng);
      matchLocation = distance <= searchRadius;
    }

    const matchCategory = selectedCategory === '' || job.category === selectedCategory;
    const matchSearch = searchTerm === '' || 
      job.worker_name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      job.details.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.category.toLowerCase().includes(searchTerm.toLowerCase());
    return matchLocation && matchCategory && matchSearch;
  });

  return (
    <div className="container animate-fade-in" style={{ padding: '20px 0 60px 0' }}>
      <div className="flex flex-col gap-4" style={{ marginBottom: '1.5rem' }}>
        <div className="flex justify-between items-center">
          <div>
            <h1 style={{ fontSize: '2rem', color: 'var(--secondary)' }}>Live Service Map</h1>
            <p className="text-muted">Find verified workers near you, instantly.</p>
          </div>
          <Link href="/dashboard" className="btn btn-outline" style={{ padding: '8px 16px' }}>Back to Dashboard</Link>
        </div>
        
        <div className="card flex gap-4 items-center flex-wrap" style={{ padding: '16px', backgroundColor: 'var(--surface)' }}>
          <input 
            type="text" 
            className="form-input" 
            placeholder="Search by name, skill, or keyword..." 
            style={{ flex: '1', minWidth: '200px', margin: 0 }}
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
          <select 
            className="form-input" 
            style={{ width: 'auto', margin: 0 }}
            value={selectedCategory} 
            onChange={e => setSelectedCategory(e.target.value)}
          >
            <option value="">All Categories</option>
            <option value="plumber">Plumbers</option>
            <option value="electrician">Electricians</option>
            <option value="carpenter">Carpenters</option>
            <option value="painter">Painters</option>
            <option value="gardener">Gardeners</option>
          </select>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <select 
              className="form-input" 
              style={{ width: 'auto', margin: 0 }}
              value={selectedLocation} 
              onChange={e => {
                setSelectedLocation(e.target.value);
                setCustomerLocation(null); // Clear GPS if manual selected
              }}
            >
              <option value="">All Locations</option>
              <option value="Mumbai - Andheri">Mumbai - Andheri</option>
              <option value="Mumbai - Bandra">Mumbai - Bandra</option>
              <option value="Delhi - Connaught Place">Delhi - Connaught Place</option>
              <option value="Delhi - Dwarka">Delhi - Dwarka</option>
              <option value="Bangalore - Indiranagar">Bangalore - Indiranagar</option>
              <option value="Bangalore - Koramangala">Bangalore - Koramangala</option>
              <option value="Hyderabad - HITEC City">Hyderabad - HITEC City</option>
            </select>
            {customerLocation ? (
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', backgroundColor: '#e0f2fe', padding: '4px 8px', borderRadius: '4px', border: '1px solid #bae6fd' }}>
                <span style={{ fontSize: '0.85rem', color: '#0369a1', fontWeight: 'bold' }}>📍 GPS Active</span>
                <select 
                  className="form-input" 
                  style={{ width: 'auto', margin: 0, padding: '4px 24px 4px 8px', fontSize: '0.85rem', minHeight: 'auto' }}
                  value={searchRadius}
                  onChange={e => setSearchRadius(Number(e.target.value))}
                >
                  <option value={2}>Within 2 km</option>
                  <option value={5}>Within 5 km</option>
                  <option value={10}>Within 10 km</option>
                  <option value={25}>Within 25 km</option>
                  <option value={50}>Within 50 km</option>
                </select>
                <button className="btn" onClick={() => setCustomerLocation(null)} style={{ padding: '4px 8px', backgroundColor: 'transparent', color: 'var(--danger)', fontSize: '0.85rem', border: 'none' }}>
                  ✕ Clear
                </button>
              </div>
            ) : (
              <button className="btn btn-secondary" onClick={handleNearMe} style={{ padding: '8px 12px' }}>
                📍 Near Me
              </button>
            )}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-center" style={{ padding: '2rem 0' }}>Loading map data...</div>
      ) : error ? (
        <div className="card text-center" style={{ color: 'var(--danger)' }}>{error}</div>
      ) : (
        <div style={{ position: 'relative' }}>
          {!hasSelectedFilters && (
            <div style={{ position: 'absolute', top: '10px', left: '50%', transform: 'translateX(-50%)', zIndex: 1000, backgroundColor: 'rgba(255,255,255,0.9)', padding: '10px 20px', borderRadius: '20px', boxShadow: '0 4px 15px rgba(0,0,0,0.1)', color: 'var(--primary)', fontWeight: 'bold' }}>
              Please select a Category and Location to see workers
            </div>
          )}
          <WorkerMap jobs={filteredJobs} onRate={handleRate} myLocation={myLocation} />
          {hasSelectedFilters && (
            <div style={{ position: 'absolute', bottom: '20px', left: '20px', zIndex: 1000, backgroundColor: 'white', padding: '10px 15px', borderRadius: '8px', boxShadow: '0 2px 10px rgba(0,0,0,0.1)', fontSize: '0.9rem', fontWeight: 'bold' }}>
              Showing {filteredJobs.length} worker{filteredJobs.length !== 1 ? 's' : ''} on the map
            </div>
          )}
        </div>
      )}
    </div>
  );
}
