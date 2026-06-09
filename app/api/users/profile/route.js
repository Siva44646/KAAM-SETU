import { NextResponse } from 'next/server';
import { initDb, User } from '@/lib/db';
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
    const authUser = await getUserFromRequest();
    if (!authUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    await initDb();
    
    const user = await User.findById(authUser.userId).select('-password_hash').lean();
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });
    
    // Ensure id exists for frontend
    user.id = user._id.toString();

    return NextResponse.json({ profile: user });
  } catch (error) {
    console.error('Profile fetch error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(req) {
  try {
    const authUser = await getUserFromRequest();
    if (!authUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const updates = await req.json();

    // Prevent users from changing sensitive fields via profile update
    delete updates.password_hash;
    delete updates.email;
    delete updates.role;
    delete updates.earnings;
    delete updates.rating;
    delete updates.reviewCount;
    delete updates.isVerified;

    await initDb();
    
    if (updates.username) {
      // Check for username collision
      const existing = await User.findOne({ username: updates.username, _id: { $ne: authUser.userId } });
      if (existing) return NextResponse.json({ error: 'Username is already taken' }, { status: 400 });
    }

    const updatedUser = await User.findByIdAndUpdate(
      authUser.userId, 
      { $set: updates },
      { new: true }
    ).select('-password_hash').lean();

    updatedUser.id = updatedUser._id.toString();

    return NextResponse.json({ success: true, profile: updatedUser });
  } catch (error) {
    console.error('Profile update error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
