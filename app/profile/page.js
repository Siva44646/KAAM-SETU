"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function Profile() {
  const router = useRouter();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Editable fields
  const [formData, setFormData] = useState({
    name: '',
    username: '',
    phone: '',
    bio: '',
    availability: 'online',
    profilePicture: ''
  });

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const res = await fetch('/api/users/profile');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load profile');
      
      setProfile(data.profile);
      setFormData({
        name: data.profile.name || '',
        username: data.profile.username || '',
        phone: data.profile.phone || '',
        bio: data.profile.bio || '',
        availability: data.profile.availability || 'online',
        profilePicture: data.profile.profilePicture || ''
      });
    } catch (err) {
      if (err.message === 'Unauthorized') {
        router.push('/login');
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const res = await fetch('/api/users/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save profile');
      
      setProfile(data.profile);
      setSuccess('Profile updated successfully!');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="container" style={{ padding: '2rem' }}>
        <div className="card animate-pulse" style={{ height: '400px', backgroundColor: '#f3f4f6' }}></div>
      </div>
    );
  }

  if (!profile) return null;

  return (
    <div className="container" style={{ padding: '2rem 1rem', maxWidth: '800px', margin: '0 auto' }}>
      <h1 style={{ marginBottom: '1.5rem' }}>My Profile</h1>

      {error && <div style={{ color: 'var(--danger)', backgroundColor: '#fee2e2', padding: '10px', borderRadius: '4px', marginBottom: '1rem' }}>{error}</div>}
      {success && <div style={{ color: 'var(--success)', backgroundColor: '#dcfce7', padding: '10px', borderRadius: '4px', marginBottom: '1rem' }}>{success}</div>}

      <div className="card animate-fade-in" style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '2rem' }}>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', paddingBottom: '1.5rem', borderBottom: '1px solid #e5e7eb' }}>
          <div style={{ 
            width: '80px', height: '80px', borderRadius: '50%', 
            backgroundColor: profile.profilePicture ? 'transparent' : 'var(--primary)',
            backgroundImage: profile.profilePicture ? `url(${profile.profilePicture})` : 'none',
            backgroundSize: 'cover', backgroundPosition: 'center',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: 'white', fontSize: '2rem', fontWeight: 'bold'
          }}>
            {!profile.profilePicture && profile.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <h2 style={{ margin: 0 }}>{profile.name}</h2>
            <p className="text-muted" style={{ margin: '0.2rem 0 0 0' }}>{profile.role === 'worker' ? `${profile.category} • ` : ''}{profile.email}</p>
            {profile.isVerified && <span style={{ display: 'inline-block', marginTop: '0.5rem', fontSize: '0.8rem', padding: '2px 8px', backgroundColor: '#dbeafe', color: '#1d4ed8', borderRadius: '12px' }}>✓ Verified Identity</span>}
          </div>
        </div>

        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.5rem' }}>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input type="text" className="form-input" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required />
            </div>
            <div className="form-group">
              <label className="form-label">Username</label>
              <input type="text" className="form-input" value={formData.username} onChange={e => setFormData({...formData, username: e.target.value.toLowerCase().replace(/\s+/g, '')})} placeholder="Optional" />
            </div>
            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input type="tel" className="form-input" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
            </div>
            <div className="form-group">
              <label className="form-label">Profile Picture URL</label>
              <input type="url" className="form-input" value={formData.profilePicture} onChange={e => setFormData({...formData, profilePicture: e.target.value})} placeholder="https://example.com/avatar.jpg" />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Bio / About Me</label>
            <textarea 
              className="form-input" 
              rows="4" 
              value={formData.bio} 
              onChange={e => setFormData({...formData, bio: e.target.value})} 
              placeholder={profile.role === 'worker' ? "Tell customers about your experience..." : "Tell workers about yourself..."}
            ></textarea>
          </div>

          {profile.role === 'worker' && (
            <div className="form-group">
              <label className="form-label">Current Availability</label>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                  <input type="radio" name="availability" value="online" checked={formData.availability === 'online'} onChange={e => setFormData({...formData, availability: e.target.value})} />
                  <span style={{ color: 'var(--success)', fontWeight: 'bold' }}>●</span> Online (Accepting Jobs)
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                  <input type="radio" name="availability" value="offline" checked={formData.availability === 'offline'} onChange={e => setFormData({...formData, availability: e.target.value})} />
                  <span style={{ color: 'var(--muted)', fontWeight: 'bold' }}>●</span> Offline
                </label>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1rem' }}>
            <button type="button" className="btn btn-secondary" onClick={() => router.back()}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
