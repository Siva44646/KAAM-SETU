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

export async function GET() {
  try {
    const user = await getUserFromRequest();
    if (!user || user.role !== 'customer') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    await initDb();
    const jobs = await Job.find({ customer_id: user.userId }).sort({ created_at: -1 }).lean();
    
    // Attach bids to each job
    for (let job of jobs) {
      job.id = job._id.toString(); // Frontend uses job.id
      const bids = await Bid.find({ job_id: job._id }).populate('worker_id', 'name phone').lean();
      
      // If job is assigned, hide phones of rejected bidders, only show assigned worker's phone
      job.bids = bids.map(b => {
        let worker_phone = b.worker_id?.phone || '';
        if (job.status !== 'assigned' || String(job.assigned_worker_id) !== String(b.worker_id?._id)) {
          worker_phone = 'Hidden until accepted';
        }
        return {
          id: b._id.toString(),
          worker_id: b.worker_id?._id?.toString(),
          worker_name: b.worker_id?.name || 'Unknown',
          worker_phone: worker_phone,
          price: b.price,
          status: b.status,
          created_at: b.created_at
        };
      });
    }

    return NextResponse.json({ jobs });
  } catch (error) {
    console.error('Error fetching jobs:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const user = await getUserFromRequest();
    if (!user || user.role !== 'customer') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { category, details, location_name, lat, lng } = await req.json();

    if (!category || !details || !location_name || lat === undefined || lng === undefined) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    await initDb();
    const result = await Job.create({
      customer_id: user.userId,
      category, details, location_name, lat, lng, status: 'open'
    });

    return NextResponse.json({ success: true, jobId: result._id.toString() });
  } catch (error) {
    console.error('Error posting job:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
