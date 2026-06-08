"use client";

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import dynamic from 'next/dynamic';

const LocationPickerMap = dynamic(() => import('@/app/components/LocationPickerMap'), { 
  ssr: false,
  loading: () => <div style={{ height: '300px', width: '100%', borderRadius: '8px', backgroundColor: '#e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Loading Map Engine...</div>
});

export default function CreateJobPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({ category: '', details: '', location: '', contact_phone: '', base_price: '' });
  const [position, setPosition] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    if (!position) {
      alert("Please drop a pin on the map to set your location.");
      setLoading(false);
      return;
    }

    try {
      const payload = {
        ...formData,
        lat: position.lat,
        lng: position.lng
      };

      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to post job. Please try logging out and logging back in.');
      }
      alert('Service Profile successfully posted!');
      router.push('/dashboard');
    } catch (err) {
      alert(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="container animate-fade-in" style={{ padding: '40px 0' }}>
      <div className="flex justify-between items-center" style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2rem', color: 'var(--secondary)' }}>Post a Service Profile</h1>
        <Link href="/dashboard" className="btn btn-outline" style={{ padding: '8px 16px' }}>Back to Dashboard</Link>
      </div>

      <div className="card" style={{ maxWidth: '600px', margin: '0 auto' }}>
        <p className="text-muted" style={{ marginBottom: '1.5rem' }}>Describe your service offering, location, and contact details so customers can reach you directly.</p>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Service Category</label>
            <select className="form-input" required value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})}>
              <option value="" disabled>Select a category...</option>
              <option value="plumber">Plumber</option>
              <option value="electrician">Electrician</option>
              <option value="carpenter">Carpenter</option>
              <option value="painter">Painter</option>
              <option value="gardener">Gardener</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Job Details</label>
            <textarea className="form-input" rows="4" required value={formData.details} onChange={e => setFormData({...formData, details: e.target.value})} placeholder="Example: Need a leaking pipe fixed in the kitchen sink..."></textarea>
          </div>
          <div className="form-group">
            <div className="flex justify-between items-center" style={{ marginBottom: '8px' }}>
              <label className="form-label" style={{ margin: 0 }}>Set Your Live Location</label>
              <button 
                type="button" 
                className="btn btn-outline" 
                style={{ padding: '4px 12px', fontSize: '0.85rem' }}
                onClick={() => {
                  if (navigator.geolocation) {
                    navigator.geolocation.getCurrentPosition(
                      (pos) => setPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
                      (err) => alert("Could not fetch location. Please ensure location services are enabled.")
                    );
                  } else {
                    alert("Geolocation is not supported by this browser.");
                  }
                }}
              >
                📍 Use Current GPS Location
              </button>
            </div>
            <p className="text-muted" style={{ fontSize: '0.85rem', marginBottom: '8px' }}>Click on the map to drop a pin, or use the GPS button.</p>
            <LocationPickerMap position={position} setPosition={setPosition} />
          </div>

          <div className="form-group">
            <label className="form-label">Location Area Name</label>
            <input type="text" className="form-input" required value={formData.location} onChange={e => setFormData({...formData, location: e.target.value})} placeholder="e.g. Indiranagar, Bangalore" />
          </div>
          <div className="form-group">
            <label className="form-label">Contact Phone Number</label>
            <input type="tel" className="form-input" required value={formData.contact_phone} onChange={e => setFormData({...formData, contact_phone: e.target.value})} placeholder="+91 9876543210" />
          </div>
          <div className="form-group">
            <label className="form-label">Base Price (₹)</label>
            <input type="number" className="form-input" required value={formData.base_price} onChange={e => setFormData({...formData, base_price: e.target.value})} placeholder="e.g. 500" min="50" />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Posting...' : 'Post Service Profile'}
          </button>
        </form>
      </div>
    </div>
  );
}
