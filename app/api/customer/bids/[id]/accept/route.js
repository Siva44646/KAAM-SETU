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

export async function POST(req, { params }) {
  try {
    const user = await getUserFromRequest();
    if (!user || user.role !== 'customer') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const bidId = params.id;
    const db = await initDb();
    
    // Verify the bid belongs to a job owned by this customer
    const bid = await db.get(`
      SELECT bids.id, bids.worker_id, jobs.id as job_id, jobs.customer_id 
      FROM bids JOIN jobs ON bids.job_id = jobs.id 
      WHERE bids.id = ?`, [bidId]);
      
    if (!bid || bid.customer_id !== user.userId) {
      return NextResponse.json({ error: 'Bid not found or unauthorized' }, { status: 404 });
    }

    // Accept this bid, reject all others for this job, and update job status
    await db.run("BEGIN TRANSACTION");
    await db.run("UPDATE bids SET status = 'rejected' WHERE job_id = ?", [bid.job_id]);
    await db.run("UPDATE bids SET status = 'accepted' WHERE id = ?", [bidId]);
    await db.run("UPDATE jobs SET status = 'assigned', assigned_worker_id = ? WHERE id = ?", [bid.worker_id, bid.job_id]);
    await db.run("COMMIT");

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error accepting bid:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
