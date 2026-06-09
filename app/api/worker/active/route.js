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

export async function GET(req) {
  try {
    const user = await getUserFromRequest();
    if (!user || user.role !== 'worker') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    await initDb();
    
    // Get jobs assigned to this worker, along with customer phone and the accepted bid price
    const activeJobsData = await Job.find({ assigned_worker_id: user.userId })
      .populate('customer_id', 'name phone')
      .sort({ created_at: -1 })
      .lean();
      
    // Fetch the accepted bid for each job to get the accepted_price
    const jobs = [];
    for (const j of activeJobsData) {
      const acceptedBid = await Bid.findOne({ job_id: j._id, worker_id: user.userId, status: 'accepted' }).lean();
      
      jobs.push({
        id: j._id.toString(),
        category: j.category,
        details: j.details,
        location_name: j.location_name,
        lat: j.lat,
        lng: j.lng,
        status: j.status,
        created_at: j.created_at,
        completion_image: j.completion_image,
        customer_name: j.customer_id?.name || 'Unknown',
        customer_phone: j.customer_id?.phone || '',
        accepted_price: acceptedBid ? acceptedBid.price : 0
      });
    }

    return NextResponse.json({ jobs });
  } catch (error) {
    console.error('Error fetching active jobs:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
