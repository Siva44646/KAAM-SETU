import { NextResponse } from 'next/server';
import { initDb, Job, Bid } from '@/lib/db';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-for-kaamsetu';

async function getUserFromRequest() {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) return null;
  try { return jwt.verify(token, JWT_SECRET); } catch (e) { return null; }
}

export async function POST(req) {
  try {
    const user = await getUserFromRequest();
    if (!user || user.role !== 'worker') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { job_id, price } = await req.json();

    if (!job_id || !price) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    await initDb();
    
    // Ensure job is still open
    const job = await Job.findById(job_id).select('status');
    if (!job || job.status !== 'open') {
      return NextResponse.json({ error: 'Job is no longer open for bids' }, { status: 400 });
    }

    // Insert bid
    const result = await Bid.create({
      job_id, worker_id: user.userId, price, status: 'pending'
    });

    return NextResponse.json({ success: true, bidId: result._id.toString() });
  } catch (error) {
    console.error('Error placing bid:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
