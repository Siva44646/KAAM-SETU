import { NextResponse } from 'next/server';
import { initDb } from '@/lib/db';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-for-kaamsetu';

async function getUserFromRequest() {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) return null;
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (e) {
    return null;
  }
}

export async function GET() {
  try {
    const db = await initDb();
    // Get all jobs with the user's name
    const jobs = await db.all(`
      SELECT jobs.id, jobs.category, jobs.details, jobs.location, jobs.contact_phone, jobs.base_price, jobs.lat, jobs.lng, jobs.rating, jobs.rating_count, jobs.created_at, users.name as worker_name
      FROM jobs
      JOIN users ON jobs.user_id = users.id
      ORDER BY jobs.created_at DESC
    `);
    return NextResponse.json({ jobs });
  } catch (error) {
    console.error('Error fetching jobs:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const user = await getUserFromRequest();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { category, details, location, contact_phone, base_price, lat, lng } = await req.json();

    if (!category) return NextResponse.json({ error: 'Missing category' }, { status: 400 });
    if (!details) return NextResponse.json({ error: 'Missing details' }, { status: 400 });
    if (!location) return NextResponse.json({ error: 'Missing location' }, { status: 400 });
    if (!contact_phone) return NextResponse.json({ error: 'Missing contact phone' }, { status: 400 });
    if (!base_price) return NextResponse.json({ error: 'Missing base price' }, { status: 400 });
    if (lat === undefined || lat === null) return NextResponse.json({ error: 'Missing latitude' }, { status: 400 });
    if (lng === undefined || lng === null) return NextResponse.json({ error: 'Missing longitude' }, { status: 400 });

    const db = await initDb();
    const result = await db.run(
      'INSERT INTO jobs (user_id, category, details, location, contact_phone, base_price, lat, lng) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [user.userId, category, details, location, contact_phone, base_price, lat, lng]
    );

    return NextResponse.json({ success: true, jobId: result.lastID });
  } catch (error) {
    console.error('Error creating job:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
