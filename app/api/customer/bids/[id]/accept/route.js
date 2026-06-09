import { NextResponse } from 'next/server';
import { initDb, Bid, Job } from '@/lib/db';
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

    const { id: bidId } = await params;
    await initDb();
    
    // Verify the bid belongs to a job owned by this customer
    const bid = await Bid.findById(bidId).populate('job_id');
      
    if (!bid || !bid.job_id || String(bid.job_id.customer_id) !== user.userId) {
      return NextResponse.json({ error: 'Bid not found or unauthorized' }, { status: 404 });
    }

    // Accept this bid, reject all others for this job, and update job status
    await Bid.updateMany({ job_id: bid.job_id._id }, { status: 'rejected' });
    await Bid.findByIdAndUpdate(bidId, { status: 'accepted' });
    await Job.findByIdAndUpdate(bid.job_id._id, { status: 'assigned', assigned_worker_id: bid.worker_id });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error accepting bid:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
