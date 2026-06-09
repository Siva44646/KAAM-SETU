"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function CustomerJobs() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    try {
      const res = await fetch('/api/customer/jobs');
      const data = await res.json();
      if (res.ok) setJobs(data.jobs);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const acceptBid = async (bidId) => {
    setActionError('');
    setActionSuccess('');
    try {
      const res = await fetch(`/api/customer/bids/${bidId}/accept`, { method: 'POST' });
      if (res.ok) {
        setActionSuccess("Bid accepted! The worker will contact you shortly.");
        fetchJobs();
      } else {
        const data = await res.json().catch(() => ({}));
        setActionError(data.error || "Failed to accept bid.");
      }
    } catch (err) {
      setActionError(err.message || "An error occurred");
    }
  };

  return (
    <div style={{ paddingBottom: '100px' }}>
      <div style={{ padding: '20px', backgroundColor: 'var(--surface)', borderBottom: '1px solid var(--border)' }}>
        <h2 style={{ margin: 0, fontSize: '1.5rem', color: 'var(--primary)' }}>Posted Jobs</h2>
        <p style={{ margin: 0, opacity: 0.9, fontSize: '0.9rem' }}>Review bids and manage active requests.</p>
      </div>

      <div className="container animate-fade-in" style={{ padding: '20px' }}>
        {actionError && (
          <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', border: '1px solid var(--danger)', color: 'var(--danger)', padding: '12px', borderRadius: '8px', marginBottom: '16px', fontWeight: 'bold' }}>
            ⚠️ {actionError}
          </div>
        )}
        {actionSuccess && (
          <div style={{ backgroundColor: 'rgba(16, 185, 129, 0.1)', border: '1px solid var(--success)', color: 'var(--success)', padding: '12px', borderRadius: '8px', marginBottom: '16px', fontWeight: 'bold' }}>
            ✅ {actionSuccess}
          </div>
        )}

        {loading ? (
          <p className="text-center">Loading jobs...</p>
        ) : jobs.length === 0 ? (
          <div className="text-center text-muted" style={{ marginTop: '40px' }}>
            <p>You haven't posted any jobs yet.</p>
            <Link href="/customer/post" className="btn btn-primary" style={{ marginTop: '10px' }}>Post a Job</Link>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {jobs.map(job => (
              <div key={job.id} className="card">
                <div className="flex justify-between items-center" style={{ marginBottom: '10px' }}>
                  <span className={`badge badge-${job.status}`}>{job.status.toUpperCase()}</span>
                  <span className="text-muted" style={{ fontSize: '0.8rem' }}>{new Date(job.created_at).toLocaleDateString()}</span>
                </div>
                <h3 style={{ fontSize: '1.2rem', marginBottom: '4px', textTransform: 'capitalize' }}>{job.category}</h3>
                <p className="text-muted" style={{ fontSize: '0.9rem', marginBottom: '8px' }}>{job.details}</p>
                <p style={{ fontSize: '0.85rem', fontWeight: 'bold', marginBottom: '16px' }}>📍 {job.location_name}</p>
                
                {job.status === 'completed' && job.completion_image && (
                  <div style={{ marginBottom: '16px', border: '1px solid var(--success)', borderRadius: '8px', padding: '10px', backgroundColor: '#ecfdf5' }}>
                    <p style={{ color: 'var(--success)', fontWeight: 'bold', fontSize: '0.9rem', marginBottom: '8px' }}>✅ Job Completed</p>
                    <img src={job.completion_image} alt="Completion Proof" style={{ width: '100%', borderRadius: '8px' }} />
                  </div>
                )}

                {job.status === 'assigned' && (
                   <div style={{ padding: '12px', backgroundColor: '#eff6ff', borderRadius: '8px', border: '1px solid #bfdbfe' }}>
                     <p style={{ margin: 0, fontWeight: 'bold', color: '#1e3a8a' }}>Assigned Worker Details:</p>
                     <p style={{ margin: 0, fontSize: '0.9rem', color: '#1d4ed8' }}>Phone: {job.bids.find(b => b.worker_id === job.assigned_worker_id)?.worker_phone}</p>
                   </div>
                )}

                {job.status === 'open' && job.bids && job.bids.length > 0 && (
                  <div style={{ borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
                    <h4 style={{ fontSize: '1rem', marginBottom: '10px' }}>Bids Received:</h4>
                    <div className="flex flex-col gap-2">
                      {job.bids.map(bid => (
                        <div key={bid.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#f9fafb', padding: '10px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                          <div>
                            <p style={{ margin: 0, fontWeight: 'bold' }}>{bid.worker_name}</p>
                            <p style={{ margin: 0, color: 'var(--primary)', fontWeight: '800' }}>₹{bid.price}</p>
                          </div>
                          <button className="btn btn-primary" style={{ padding: '6px 12px', fontSize: '0.85rem' }} onClick={() => acceptBid(bid.id)}>
                            Accept
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {job.status === 'open' && (!job.bids || job.bids.length === 0) && (
                  <p className="text-muted" style={{ fontSize: '0.85rem', fontStyle: 'italic' }}>Waiting for workers to bid...</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bottom-nav">
        <Link href="/customer/post" className="nav-item">
          <span className="nav-icon">➕</span>
          <span>Post Job</span>
        </Link>
        <Link href="/customer/jobs" className="nav-item active">
          <span className="nav-icon">📋</span>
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
