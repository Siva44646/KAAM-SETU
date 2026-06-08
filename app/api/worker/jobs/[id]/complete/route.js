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

// Handles the worker marking job as complete and uploading a base64 photo
export async function POST(req, { params }) {
  try {
    const user = await getUserFromRequest();
    if (!user || user.role !== 'worker') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const jobId = params.id;
    const { completion_image } = await req.json();

    if (!completion_image) {
      return NextResponse.json({ error: 'A photo is required to complete the job' }, { status: 400 });
    }

    const db = await initDb();
    
    // Ensure worker is assigned to this job
    const job = await db.get('SELECT * FROM jobs WHERE id = ? AND assigned_worker_id = ?', [jobId, user.userId]);
    if (!job) {
      return NextResponse.json({ error: 'Job not found or not assigned to you' }, { status: 404 });
    }

    await db.run(
      "UPDATE jobs SET status = 'completed', completion_image = ? WHERE id = ?",
      [completion_image, jobId]
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error completing job:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
