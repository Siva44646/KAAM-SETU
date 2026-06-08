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

export async function POST(req, { params }) {
  try {
    const user = await getUserFromRequest();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const jobId = params.id;
    const { rating } = await req.json();

    if (!rating || rating < 1 || rating > 5) {
      return NextResponse.json({ error: 'Invalid rating (1-5 required)' }, { status: 400 });
    }

    const db = await initDb();
    
    // Fetch current rating info
    const job = await db.get('SELECT rating, rating_count FROM jobs WHERE id = ?', [jobId]);
    if (!job) return NextResponse.json({ error: 'Job not found' }, { status: 404 });

    const newCount = job.rating_count + 1;
    const newRating = ((job.rating * job.rating_count) + rating) / newCount;

    await db.run(
      'UPDATE jobs SET rating = ?, rating_count = ? WHERE id = ?',
      [newRating, newCount, jobId]
    );

    return NextResponse.json({ success: true, newRating, newCount });
  } catch (error) {
    console.error('Error rating job:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
