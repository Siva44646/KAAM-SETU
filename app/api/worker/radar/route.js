import { NextResponse } from 'next/server';
import { initDb, Job, Bid, User } from '@/lib/db';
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

    await initDb();
    
    // Check if worker is currently busy (has an assigned job that is not completed)
    const activeJob = await Job.findOne({ assigned_worker_id: user.userId, status: 'assigned' });

    if (activeJob) {
      return NextResponse.json({ isBusy: true, jobs: [], myBids: [] });
    }

    // Get the worker's category from the database
    const workerDoc = await User.findById(user.userId).select('category');
    const workerCategory = workerDoc ? workerDoc.category : null;

    // Get all open jobs that match the worker's category
    const jobsData = await Job.find({ status: 'open', category: workerCategory })
      .populate('customer_id', 'name')
      .sort({ created_at: -1 })
      .lean();
      
    const jobs = jobsData.map(j => ({
      id: j._id.toString(),
      category: j.category,
      details: j.details,
      location_name: j.location_name,
      lat: j.lat,
      lng: j.lng,
      status: j.status,
      created_at: j.created_at,
      customer_name: j.customer_id?.name || 'Unknown'
    }));

    // Get my active bids
    const myBidsData = await Bid.find({ worker_id: user.userId }).lean();
    const myBids = myBidsData.map(b => ({
      job_id: b.job_id.toString(),
      price: b.price,
      status: b.status
    }));

    return NextResponse.json({ jobs, myBids });
  } catch (error) {
    console.error('Error fetching radar:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
