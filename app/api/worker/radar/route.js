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
    
    // Check if worker is currently busy (has an assigned job that is not completed)
    const activeJob = await db.get(`
      SELECT id FROM jobs WHERE assigned_worker_id = ? AND status = 'assigned'
    `, [user.userId]);

    if (activeJob) {
      return NextResponse.json({ isBusy: true, jobs: [], myBids: [] });
    }

    // Get the worker's category from the database
    const worker = await db.get('SELECT category FROM users WHERE id = ?', [user.userId]);
    const workerCategory = worker ? worker.category : null;

    // Get all open jobs that match the worker's category
    const jobs = await db.all(`
      SELECT jobs.id, jobs.category, jobs.details, jobs.location_name, jobs.lat, jobs.lng, jobs.status, jobs.created_at, users.name as customer_name
      FROM jobs
      JOIN users ON jobs.customer_id = users.id
      WHERE jobs.status = 'open' AND jobs.category = ?
      ORDER BY jobs.created_at DESC
    `, [workerCategory]);
    
    // Get my active bids
    const myBids = await db.all(`SELECT job_id, price, status FROM bids WHERE worker_id = ?`, [user.userId]);

    return NextResponse.json({ jobs, myBids });
  } catch (error) {
    console.error('Error fetching radar:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
