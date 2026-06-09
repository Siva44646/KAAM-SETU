import { NextResponse } from 'next/server';
import { initDb, User } from '@/lib/db';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-for-kaamsetu';

export async function POST(req) {
  try {
    const { name, email, username, password, phone, role, category } = await req.json();

    if (!name || !email || !username || !password || !phone) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    await initDb();
    
    // Check if user already exists
    const existingUser = await User.findOne({ $or: [{ email }, { username }] });
    if (existingUser) {
      const field = existingUser.email === email ? 'Email' : 'Username';
      return NextResponse.json({ error: `${field} is already in use` }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const userRole = role === 'worker' ? 'worker' : 'customer';
    const userCategory = userRole === 'worker' ? category : null;

    const result = await User.create({
      name, email, username, password_hash: hashedPassword, phone, role: userRole, category: userCategory
    });

    const token = jwt.sign({ userId: result._id.toString(), role: userRole, category: userCategory }, JWT_SECRET, { expiresIn: '7d' });

    // Set cookie
    const cookieStore = await cookies();
    cookieStore.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60 // 7 days
    });

    return NextResponse.json({ success: true, user: { id: result._id.toString(), name, email, role: userRole } });
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
