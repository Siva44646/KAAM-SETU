import { NextResponse } from 'next/server';
import { initDb } from '@/lib/db';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-for-kaamsetu';

export async function POST(req) {
  try {
    const { name, email, password, phone, role, category } = await req.json();

    if (!name || !email || !password || !phone) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const db = await initDb();
    
    // Check if user already exists
    const existingUser = await db.get('SELECT * FROM users WHERE email = ?', [email]);
    if (existingUser) {
      return NextResponse.json({ error: 'User already exists' }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const userRole = role === 'worker' ? 'worker' : 'customer';
    const userCategory = userRole === 'worker' ? category : null;

    const result = await db.run(
      'INSERT INTO users (name, email, password_hash, phone, role, category) VALUES (?, ?, ?, ?, ?, ?)',
      [name, email, hashedPassword, phone, userRole, userCategory]
    );

    const token = jwt.sign({ userId: result.lastID, role: userRole, category: userCategory }, JWT_SECRET, { expiresIn: '7d' });

    // Set cookie
    const cookieStore = await cookies();
    cookieStore.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60 // 7 days
    });

    return NextResponse.json({ success: true, user: { id: result.lastID, name, email, role: userRole } });
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
