import { NextResponse } from 'next/server';
import { initDb } from '@/lib/db';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-for-kaamsetu';

async function getUserFromRequest() {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) return null;
  try { return jwt.verify(token, JWT_SECRET); } catch (e) { return null; }
}

export async function GET(req) {
  try {
    const user = await getUserFromRequest();
    if (!user || user.role !== 'worker') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const db = await initDb();
    
    // Get jobs assigned to this worker, along with customer phone and the accepted bid price
    const jobs = await db.all(`
      SELECT jobs.*, users.name as customer_name, users.phone as customer_phone, bids.price as accepted_price
      FROM jobs
      JOIN users ON jobs.customer_id = users.id
      JOIN bids ON bids.job_id = jobs.id AND bids.worker_id = ? AND bids.status = 'accepted'
      WHERE jobs.assigned_worker_id = ?
      ORDER BY jobs.created_at DESC
    `, [user.userId, user.userId]);

    return NextResponse.json({ jobs });
  } catch (error) {
    console.error('Error fetching active jobs:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
