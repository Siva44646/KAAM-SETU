"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function Dashboard() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchUser() {
      try {
        const res = await fetch('/api/auth/me');
        if (!res.ok) throw new Error('Not authenticated');
        const data = await res.json();
      if (data.user.role === 'customer') {
          router.replace('/customer/post');
        } else {
          router.replace('/worker/radar');
        }
      } catch (err) {
        router.replace('/login');
      }
    }
    fetchUser();
  }, [router]);

  return (
    <div className="flex justify-center items-center h-full" style={{ minHeight: '100vh', backgroundColor: 'var(--primary)' }}>
      <div style={{ color: 'white', fontSize: '1.2rem', fontWeight: 'bold' }}>Loading App...</div>
    </div>
  );
}
