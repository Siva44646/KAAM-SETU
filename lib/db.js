import mongoose from 'mongoose';



let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

export async function initDb() {
  const MONGODB_URI = process.env.MONGODB_URI;

  if (!MONGODB_URI) {
    throw new Error('Please define the MONGODB_URI environment variable inside .env.local');
  }

  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
    };

    cached.promise = mongoose.connect(MONGODB_URI, opts).then((mongoose) => {
      return mongoose;
    });
  }
  
  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    throw e;
  }

  return cached.conn;
}

// Schemas
const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  username: { type: String, unique: true, sparse: true },
  password_hash: { type: String, required: true },
  phone: { type: String, default: '' },
  role: { type: String, required: true, enum: ['customer', 'worker'], default: 'customer' },
  category: { type: String, default: null },
  profilePicture: { type: String, default: '' },
  bio: { type: String, default: '' },
  isVerified: { type: Boolean, default: false },
  availability: { type: String, enum: ['online', 'offline'], default: 'online' },
  earnings: { type: Number, default: 0 },
  rating: { type: Number, default: 0 },
  reviewCount: { type: Number, default: 0 }
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

const JobSchema = new mongoose.Schema({
  customer_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  category: { type: String, required: true },
  details: { type: String, required: true },
  location_name: { type: String, required: true },
  lat: { type: Number, required: true },
  lng: { type: Number, required: true },
  status: { type: String, enum: ['open', 'bid_received', 'assigned', 'in_progress', 'completed'], default: 'open' },
  assigned_worker_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  completion_image: { type: String, default: null },
  images: [{ type: String }] // Array of image URLs/base64
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

const BidSchema = new mongoose.Schema({
  job_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
  worker_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  price: { type: Number, required: true },
  status: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending' },
  images: [{ type: String }] // Images attached to the bid
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

const ReviewSchema = new mongoose.Schema({
  job_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
  customer_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  worker_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, default: '' }
}, { timestamps: { createdAt: 'created_at', updatedAt: false } });

const MessageSchema = new mongoose.Schema({
  job_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
  sender_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  receiver_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, required: true },
  isRead: { type: Boolean, default: false }
}, { timestamps: { createdAt: 'created_at', updatedAt: false } });

const NotificationSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, required: true }, // 'bid_received', 'bid_accepted', 'message_received', etc.
  message: { type: String, required: true },
  related_id: { type: mongoose.Schema.Types.ObjectId }, // e.g. job_id or bid_id
  isRead: { type: Boolean, default: false }
}, { timestamps: { createdAt: 'created_at', updatedAt: false } });

const ReportSchema = new mongoose.Schema({
  reporter_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  reported_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  job_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', default: null },
  reason: { type: String, required: true },
  status: { type: String, enum: ['pending', 'reviewed', 'resolved'], default: 'pending' }
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

// Prevent mongoose from recompiling models if they are already registered
export const User = mongoose.models.User || mongoose.model('User', UserSchema);
export const Job = mongoose.models.Job || mongoose.model('Job', JobSchema);
export const Bid = mongoose.models.Bid || mongoose.model('Bid', BidSchema);
export const Review = mongoose.models.Review || mongoose.model('Review', ReviewSchema);
export const Message = mongoose.models.Message || mongoose.model('Message', MessageSchema);
export const Notification = mongoose.models.Notification || mongoose.model('Notification', NotificationSchema);
export const Report = mongoose.models.Report || mongoose.model('Report', ReportSchema);
