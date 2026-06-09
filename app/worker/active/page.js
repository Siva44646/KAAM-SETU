"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function WorkerActiveJobs() {
  const [bids, setBids] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      // In a real app we might have a specific API for worker's assigned jobs,
      // but for this prototype, we can use a new API endpoint or fetch radar and filter.
      // Wait, we need an API to get the specific worker's assigned jobs including customer phone.
      const res = await fetch('/api/worker/active');
      const data = await res.json();
      if (res.ok) {
        setJobs(data.jobs);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleComplete = async (jobId) => {
    // Simulate image upload by just taking a fake string or a real base64 file upload
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64Image = reader.result;
        try {
          const res = await fetch(`/api/worker/jobs/${jobId}/complete`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ completion_image: base64Image })
          });
          if (res.ok) {
            alert("Job marked as complete!");
            fetchData();
          } else {
            alert("Failed to complete job.");
          }
        } catch (err) {
          alert("Error uploading image");
        }
      };
      reader.readAsDataURL(file);
    };
    input.click();
  };

  return (
    <div style={{ paddingBottom: '100px' }}>
      <div style={{ padding: '20px', backgroundColor: 'var(--surface)', borderBottom: '1px solid var(--border)' }}>
        <h2 style={{ margin: 0, fontSize: '1.5rem', color: 'var(--primary)' }}>Accepted Bids</h2>
        <p style={{ margin: 0, opacity: 0.9, fontSize: '0.9rem' }}>Your winning bids and active jobs.</p>
      </div>

      <div className="container animate-fade-in" style={{ padding: '20px' }}>
        {loading ? (
          <p className="text-center">Loading jobs...</p>
        ) : jobs.length === 0 ? (
          <div className="text-center text-muted" style={{ marginTop: '40px' }}>
            <p>You haven't been assigned to any jobs yet.</p>
            <p style={{ fontSize: '0.9rem' }}>Check the radar to place more bids!</p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {jobs.map(job => (
              <div key={job.id} className="card" style={{ borderLeft: job.status === 'completed' ? '4px solid var(--success)' : '4px solid #3b82f6' }}>
                <div className="flex justify-between items-center" style={{ marginBottom: '10px' }}>
                  <span className={`badge badge-${job.status}`}>{job.status.toUpperCase()}</span>
                  <span className="text-muted" style={{ fontSize: '0.8rem' }}>₹{job.accepted_price}</span>
                </div>
                <h3 style={{ fontSize: '1.2rem', marginBottom: '4px', textTransform: 'capitalize' }}>{job.category}</h3>
                <p className="text-muted" style={{ fontSize: '0.9rem', marginBottom: '12px' }}>{job.details}</p>
                
                <div style={{ backgroundColor: '#f3f4f6', padding: '12px', borderRadius: '8px', marginBottom: '16px' }}>
                  <p style={{ fontSize: '0.85rem', fontWeight: 'bold', marginBottom: '4px' }}>📍 {job.location_name}</p>
                  <p style={{ fontSize: '0.85rem', fontWeight: 'bold', color: 'var(--primary)', margin: 0 }}>📞 {job.customer_phone}</p>
                </div>

                {job.status === 'assigned' && (
                  <button className="btn btn-primary w-full" style={{ backgroundColor: 'var(--success)' }} onClick={() => handleComplete(job.id)}>
                    📸 Upload Proof & Complete
                  </button>
                )}

                {job.status === 'completed' && job.completion_image && (
                  <div>
                    <p style={{ fontSize: '0.85rem', color: 'var(--success)', fontWeight: 'bold', marginBottom: '8px' }}>Payment Collected & Verified ✅</p>
                    <img src={job.completion_image} alt="Completion" style={{ width: '100%', borderRadius: '8px', opacity: 0.8 }} />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bottom-nav">
        <Link href="/worker/radar" className="nav-item" style={{ color: '#f97316' }}>
          <span className="nav-icon">📡</span>
          <span>Radar</span>
        </Link>
        <Link href="/worker/active" className="nav-item active">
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
