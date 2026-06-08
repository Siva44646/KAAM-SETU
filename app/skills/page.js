"use client";

import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function SkillsPage() {
  const router = useRouter();
  return (
    <div className="container animate-fade-in" style={{ padding: '40px 0' }}>
      <div className="flex justify-between items-center" style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2rem', color: 'var(--secondary)' }}>Skill Center</h1>
        <Link href="/dashboard" className="btn btn-outline" style={{ padding: '8px 16px' }}>Back to Dashboard</Link>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
         <div className="card">
            <h3 style={{ fontSize: '1.25rem', marginBottom: '1rem', color: 'var(--primary)' }}>Advanced Plumbing Course</h3>
            <p className="text-muted" style={{ marginBottom: '1.5rem' }}>Learn modern pipe fitting techniques and earn a certified badge on your profile.</p>
            <button className="btn btn-primary" onClick={() => router.push('/skills/plumbing')}>Start Course</button>
         </div>
         <div className="card">
            <h3 style={{ fontSize: '1.25rem', marginBottom: '1rem', color: 'var(--primary)' }}>Customer Service 101</h3>
            <p className="text-muted" style={{ marginBottom: '1.5rem' }}>Improve your communication skills to earn better ratings from customers.</p>
            <button className="btn btn-primary" onClick={() => router.push('/skills/customer-service')}>Start Course</button>
         </div>
      </div>
    </div>
  );
}
