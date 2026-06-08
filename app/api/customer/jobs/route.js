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

export async function GET() {
  try {
    const user = await getUserFromRequest();
    if (!user || user.role !== 'customer') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const db = await initDb();
    const jobs = await db.all('SELECT * FROM jobs WHERE customer_id = ? ORDER BY created_at DESC', [user.userId]);
    
    // Attach bids to each job
    for (let job of jobs) {
      const bids = await db.all(`
        SELECT bids.*, users.name as worker_name, users.phone as worker_phone
        FROM bids 
        JOIN users ON bids.worker_id = users.id 
        WHERE bids.job_id = ?
      `, [job.id]);
      
      // If job is assigned, hide phones of rejected bidders, only show assigned worker's phone
      job.bids = bids.map(b => {
        if (job.status !== 'assigned' || job.assigned_worker_id !== b.worker_id) {
          b.worker_phone = 'Hidden until accepted';
        }
        return b;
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

    const db = await initDb();
    const result = await db.run(
      'INSERT INTO jobs (customer_id, category, details, location_name, lat, lng, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [user.userId, category, details, location_name, lat, lng, 'open']
    );

    return NextResponse.json({ success: true, jobId: result.lastID });
  } catch (error) {
    console.error('Error posting job:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
