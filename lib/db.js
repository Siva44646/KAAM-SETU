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
  password_hash: { type: String, required: true },
  phone: { type: String, default: '' },
  role: { type: String, required: true, enum: ['customer', 'worker'], default: 'customer' },
  category: { type: String, default: null }
}, { timestamps: { createdAt: 'created_at', updatedAt: false } });

const JobSchema = new mongoose.Schema({
  customer_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  category: { type: String, required: true },
  details: { type: String, required: true },
  location_name: { type: String, required: true },
  lat: { type: Number, required: true },
  lng: { type: Number, required: true },
  status: { type: String, enum: ['open', 'assigned', 'completed'], default: 'open' },
  assigned_worker_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  completion_image: { type: String, default: null }
}, { timestamps: { createdAt: 'created_at', updatedAt: false } });

const BidSchema = new mongoose.Schema({
  job_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
  worker_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  price: { type: Number, required: true },
  status: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending' }
}, { timestamps: { createdAt: 'created_at', updatedAt: false } });

// Prevent mongoose from recompiling models if they are already registered
export const User = mongoose.models.User || mongoose.model('User', UserSchema);
export const Job = mongoose.models.Job || mongoose.model('Job', JobSchema);
export const Bid = mongoose.models.Bid || mongoose.model('Bid', BidSchema);
