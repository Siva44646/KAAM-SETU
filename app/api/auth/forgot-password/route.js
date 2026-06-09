import { NextResponse } from 'next/server';
import { initDb, User } from '@/lib/db';

export async function POST(req) {
  try {
    const { email } = await req.json();

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    await initDb();
    
    // Check if user exists
    const user = await User.findOne({ email });
    
    // For security reasons, we should always return success even if user not found, 
    // to prevent email enumeration.
    // In a real app, this would send an email with a reset token.
    
    console.log(`[Mock] Password reset requested for: ${email}`);

    return NextResponse.json({ success: true, message: 'If an account with that email exists, a password reset link has been sent.' });
  } catch (error) {
    console.error('Forgot password error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
