/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';

// Ensure the local database file path exists if we use local DB fallback
const LOCAL_DB_PATH = path.join(process.cwd(), 'src', 'server', 'local_db.json');

// Interface for local database file structure
interface LocalDB {
  users: any[];
  trips: any[];
  savings: any[];
  documents: any[];
  checklists: any[];
  memories: any[];
  guides: any[];
  guideConnections: any[];
  sessions: any[];
  chatMessages: any[];
}

export const SEED_GUIDES: any[] = [];

// Global local database state
let localDBInMemory: LocalDB = {
  users: [],
  trips: [],
  savings: [],
  documents: [],
  checklists: [],
  memories: [],
  guides: [],
  guideConnections: [],
  sessions: [],
  chatMessages: [],
};

// Helper to load local database
function loadLocalDB(): LocalDB {
  try {
    if (fs.existsSync(LOCAL_DB_PATH)) {
      const raw = fs.readFileSync(LOCAL_DB_PATH, 'utf-8');
      localDBInMemory = JSON.parse(raw);
      if (!localDBInMemory.sessions) {
        localDBInMemory.sessions = [];
      }
      if (!localDBInMemory.chatMessages) {
        localDBInMemory.chatMessages = [];
      }
      if (!localDBInMemory.guides) {
        localDBInMemory.guides = [];
        saveLocalDB();
      } else {
        // Ensure any old demo placeholder guide IDs are stripped
        const filtered = localDBInMemory.guides.filter((g: any) => 
          !['guide_arun_wings', 'guide_priya_himalayan', 'guide_marco_tuscany'].includes(g.id) &&
          !['seed_guide_user_1', 'seed_guide_user_2', 'seed_guide_user_3'].includes(g.userId)
        );
        if (filtered.length !== localDBInMemory.guides.length) {
          localDBInMemory.guides = filtered;
          saveLocalDB();
        }
      }
      if (!localDBInMemory.guideConnections) {
        localDBInMemory.guideConnections = [];
        saveLocalDB();
      }
    } else {
      // Create directories if they don't exist
      const dir = path.dirname(LOCAL_DB_PATH);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      localDBInMemory.guides = [];
      localDBInMemory.guideConnections = [];
      localDBInMemory.sessions = [];
      saveLocalDB();
    }
  } catch (err) {
    console.error('Error loading local JSON DB, resetting in-memory database:', err);
    localDBInMemory.guides = [];
    localDBInMemory.guideConnections = [];
    localDBInMemory.sessions = [];
  }
  return localDBInMemory;
}

// Helper to save local database
function saveLocalDB() {
  try {
    const dir = path.dirname(LOCAL_DB_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(localDBInMemory, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error writing local JSON DB:', err);
  }
}

// Initial sync load of local database
loadLocalDB();

// MongoDB schema definitions
const UserSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  password: { type: String, default: '' },
  googleId: { type: String, default: '' },
  profilePhoto: { type: String, default: '' },
  twoFactorEnabled: { type: Boolean, default: false },
  twoFactorSecret: { type: String, default: '' },
  travelPreferences: {
    theme: { type: String, default: 'light' },
    currency: { type: String, default: 'USD' },
    language: { type: String, default: 'en' },
    notificationsEnabled: { type: Boolean, default: true },
    travelStyle: { type: String, default: 'Leisure' },
    budgetPreference: { type: String, default: 'Moderate' },
    foodPreference: { type: String, default: 'No Restriction' },
    pushNotifications: { type: Boolean, default: true },
    emailNotifications: { type: Boolean, default: true },
    tripReminders: { type: Boolean, default: true },
    savingsReminders: { type: Boolean, default: true },
  },
  createdAt: { type: Date, default: Date.now },
});

let MongoUserModel: any;
try {
  MongoUserModel = mongoose.model('User', UserSchema);
} catch {
  MongoUserModel = mongoose.models.User;
}

const TripSchema = new mongoose.Schema({
  title: { type: String, required: true },
  type: { type: String, enum: ['solo', 'friends'], default: 'solo' },
  isDomestic: { type: Boolean, default: true },
  startingLocation: { type: String, required: true },
  country: { type: String, required: true },
  destination: { type: String, required: true },
  startDate: { type: String, required: true },
  endDate: { type: String, required: true },
  coordinates: {
    lat: { type: Number },
    lng: { type: Number }
  },
  startingCoordinates: {
    lat: { type: Number },
    lng: { type: Number }
  },
  attractions: { type: Array, default: [] },
  budget: {
    hotel: { type: Number, default: 0 },
    transport: { type: Number, default: 0 },
    food: { type: Number, default: 0 },
    localTransport: { type: Number, default: 0 },
    activities: { type: Number, default: 0 },
    entryTickets: { type: Number, default: 0 },
    shopping: { type: Number, default: 0 },
    miscellaneous: { type: Number, default: 0 },
    total: { type: Number, default: 0 }
  },
  status: { type: String, enum: ['upcoming', 'active', 'completed'], default: 'upcoming' },
  invitationCode: { type: String },
  members: { type: Array, default: [] },
  expenseMode: { type: String, default: 'shared' },
  expenses: { type: Array, default: [] },
  destinationOptions: { type: Array, default: [] },
  destinationConfirmed: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

let MongoTripModel: any;
try {
  MongoTripModel = mongoose.model('Trip', TripSchema);
} catch {
  MongoTripModel = mongoose.models.Trip;
}

const GuideRatingSchema = new mongoose.Schema({
  id: { type: String, required: true },
  userId: { type: String, required: true },
  userName: { type: String, required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  review: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
});

const GuideSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  name: { type: String, required: true },
  phone: { type: String, required: true },
  email: { type: String, default: '' },
  locationsServed: { type: [String], default: [] },
  companyName: { type: String, default: '' },
  languages: { type: [String], default: [] },
  category: { type: String, default: 'General & Sightseeing' },
  description: { type: String, default: '' },
  availability: { type: String, default: 'Available' },
  profilePhoto: { type: String, default: '' },
  ratings: { type: [GuideRatingSchema], default: [] },
  createdAt: { type: Date, default: Date.now },
});

let MongoGuideModel: any;
try {
  MongoGuideModel = mongoose.model('Guide', GuideSchema);
} catch {
  MongoGuideModel = mongoose.models.Guide;
}

const GuideConnectionSchema = new mongoose.Schema({
  guideId: { type: String, required: true },
  guideUserId: { type: String, required: true },
  guideName: { type: String, default: '' },
  companyName: { type: String, default: '' },
  travelerUserId: { type: String, required: true },
  travelerName: { type: String, required: true },
  travelerEmail: { type: String, required: true },
  destination: { type: String, default: '' },
  status: { type: String, enum: ['pending', 'accepted', 'declined', 'cancelled'], default: 'pending' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

let MongoGuideConnectionModel: any;
try {
  MongoGuideConnectionModel = mongoose.model('GuideConnection', GuideConnectionSchema);
} catch {
  MongoGuideConnectionModel = mongoose.models.GuideConnection;
}

const SessionSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  sessionId: { type: String, required: true, unique: true },
  browser: { type: String, default: 'Web Browser' },
  os: { type: String, default: 'Unknown OS' },
  ip: { type: String, default: '127.0.0.1' },
  location: { type: String, default: 'Current Network' },
  userAgent: { type: String, default: '' },
  lastActive: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true },
  createdAt: { type: Date, default: Date.now }
});

let MongoSessionModel: any;
try {
  MongoSessionModel = mongoose.model('Session', SessionSchema);
} catch {
  MongoSessionModel = mongoose.models.Session;
}

const ChatMessageSchema = new mongoose.Schema({
  tripId: { type: String, required: true, index: true },
  senderId: { type: String, required: true },
  senderEmail: { type: String, required: true },
  senderName: { type: String, required: true },
  message: { type: String, required: true },
  locationData: {
    type: { type: String, enum: ['static', 'live'], default: 'static' },
    latitude: { type: Number },
    longitude: { type: Number },
    address: { type: String },
    durationMinutes: { type: Number },
    expiresAt: { type: Date },
    isActive: { type: Boolean, default: true },
    sessionId: { type: String }
  },
  createdAt: { type: Date, default: Date.now }
});

let MongoChatMessageModel: any;
try {
  MongoChatMessageModel = mongoose.model('ChatMessage', ChatMessageSchema);
} catch {
  MongoChatMessageModel = mongoose.models.ChatMessage;
}

import { connectMongoDB, isMongoDBConnected } from './mongodb.js';

function parseMongoIdQuery(id: string) {
  if (mongoose.Types.ObjectId.isValid(id)) {
    return { $or: [{ _id: id }, { id }] };
  }
  return { id };
}

function formatDoc(doc: any) {
  if (!doc) return null;
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  if (obj._id) {
    obj.id = obj._id.toString();
  }
  return obj;
}

export async function dbConnect(): Promise<boolean> {
  const connected = await connectMongoDB();
  if (!connected) {
    loadLocalDB();
  }
  return connected;
}

// Unified UserModel adapter
export const UserModel = {
  async findOne(query: { email?: string; id?: string; googleId?: string }) {
    await dbConnect();
    if (isMongoDBConnected()) {
      const mongoQuery: any = {};
      if (query.googleId) {
        mongoQuery.googleId = query.googleId;
      }
      if (query.email) {
        mongoQuery.email = query.email.toLowerCase();
      }
      if (query.id) {
        Object.assign(mongoQuery, parseMongoIdQuery(query.id));
      }
      const user = await MongoUserModel.findOne(mongoQuery).lean();
      return formatDoc(user);
    } else {
      loadLocalDB();
      const user = localDBInMemory.users.find(u => {
        if (query.googleId && u.googleId === query.googleId) return true;
        if (query.email && u.email.toLowerCase() === query.email.toLowerCase()) return true;
        if (query.id && u.id === query.id) return true;
        return false;
      });
      return user ? { ...user } : null;
    }
  },

  async findById(id: string) {
    return this.findOne({ id });
  },

  async create(userData: any) {
    await dbConnect();
    if (isMongoDBConnected()) {
      const user = new MongoUserModel(userData);
      const saved = await user.save();
      return formatDoc(saved);
    } else {
      loadLocalDB();
      const newUser = {
        id: Math.random().toString(36).substring(2, 11),
        travelPreferences: {
          theme: 'light',
          currency: 'USD',
          language: 'en',
          notificationsEnabled: true,
        },
        createdAt: new Date().toISOString(),
        ...userData,
      };
      localDBInMemory.users.push(newUser);
      saveLocalDB();
      return { ...newUser };
    }
  },

  async updateOne(id: string, updates: any) {
    await dbConnect();
    if (isMongoDBConnected()) {
      await MongoUserModel.updateOne(parseMongoIdQuery(id), { $set: updates });
      return this.findById(id);
    } else {
      loadLocalDB();
      const index = localDBInMemory.users.findIndex(u => u.id === id);
      if (index !== -1) {
        localDBInMemory.users[index] = {
          ...localDBInMemory.users[index],
          ...updates,
          travelPreferences: {
            ...localDBInMemory.users[index].travelPreferences,
            ...(updates.travelPreferences || {}),
          },
        };
        saveLocalDB();
        return { ...localDBInMemory.users[index] };
      }
      return null;
    }
  },
};

export function computeTripDateStatus(startDateStr?: string | null, endDateStr?: string | null): 'upcoming' | 'active' | 'completed' {
  if (!startDateStr) return 'upcoming';

  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0).getTime();

  const parseToMidnight = (dateStr: string) => {
    if (typeof dateStr === 'string' && /^\d{4}-\d{2}-\d{2}/.test(dateStr)) {
      const parts = dateStr.slice(0, 10).split('-');
      const y = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10) - 1;
      const d = parseInt(parts[2], 10);
      return new Date(y, m, d, 0, 0, 0, 0).getTime();
    }
    const parsed = new Date(dateStr);
    if (isNaN(parsed.getTime())) return todayMidnight;
    return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate(), 0, 0, 0, 0).getTime();
  };

  const startMidnight = parseToMidnight(startDateStr);
  const endMidnight = endDateStr ? parseToMidnight(endDateStr) : startMidnight;

  if (todayMidnight < startMidnight) {
    return 'upcoming';
  } else if (todayMidnight <= endMidnight) {
    return 'active';
  } else {
    return 'completed';
  }
}

export const TripModel = {
  async findByEmail(email: string, userId?: string) {
    await dbConnect();
    const cleanEmail = (email || '').trim().toLowerCase();
    const escapedEmail = cleanEmail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const emailRegex = new RegExp(`^${escapedEmail}$`, 'i');

    let trips: any[] = [];
    if (isMongoDBConnected()) {
      const orConditions: any[] = [
        { 'members.email': { $regex: emailRegex } },
        { userEmail: { $regex: emailRegex } },
        { creatorEmail: { $regex: emailRegex } }
      ];
      if (userId) {
        orConditions.push({ userId });
        orConditions.push({ creatorId: userId });
        orConditions.push({ 'members.id': userId });
      }
      const rawTrips = await MongoTripModel.find({ $or: orConditions }).lean();
      trips = rawTrips.map((t: any) => formatDoc(t));
    } else {
      loadLocalDB();
      trips = (localDBInMemory.trips || []).filter(t => {
        const matchesEmail = cleanEmail && (
          (t.userEmail && t.userEmail.trim().toLowerCase() === cleanEmail) ||
          (t.creatorEmail && t.creatorEmail.trim().toLowerCase() === cleanEmail) ||
          (Array.isArray(t.members) && t.members.some((m: any) => m && m.email && m.email.trim().toLowerCase() === cleanEmail))
        );
        const matchesUserId = userId && (
          t.userId === userId ||
          t.creatorId === userId ||
          (Array.isArray(t.members) && t.members.some((m: any) => m && m.id === userId))
        );
        return matchesEmail || matchesUserId;
      }).map(t => ({ ...t }));
    }

    // Apply automatic date-based status
    let localDBModified = false;
    const enrichedTrips = trips.map(t => {
      const computedStatus = computeTripDateStatus(t.startDate, t.endDate);
      if (t.status !== computedStatus) {
        t.status = computedStatus;
        if (!isMongoDBConnected()) {
          const idx = localDBInMemory.trips.findIndex((lt: any) => lt.id === t.id);
          if (idx !== -1) {
            localDBInMemory.trips[idx].status = computedStatus;
            localDBModified = true;
          }
        } else {
          MongoTripModel.updateOne(parseMongoIdQuery(t.id), { $set: { status: computedStatus } }).catch(() => {});
        }
      }
      return t;
    });

    if (localDBModified) {
      saveLocalDB();
    }

    return enrichedTrips;
  },

  async findByInvitationCode(code: string) {
    await dbConnect();
    const cleanCode = (code || '').trim();
    if (!cleanCode) return null;

    const escaped = cleanCode.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regexPattern = cleanCode.toUpperCase().startsWith('TRIP-')
      ? `^${escaped}$`
      : `^(TRIP-)?${escaped}$`;
    const regex = new RegExp(regexPattern, 'i');

    let trip: any = null;
    if (isMongoDBConnected()) {
      const raw = await MongoTripModel.findOne({ invitationCode: { $regex: regex } }).lean();
      trip = formatDoc(raw);
    } else {
      loadLocalDB();
      const raw = (localDBInMemory.trips || []).find(t => t.invitationCode && regex.test(t.invitationCode.trim()));
      trip = raw ? { ...raw } : null;
    }

    if (trip) {
      trip.status = computeTripDateStatus(trip.startDate, trip.endDate);
    }
    return trip;
  },

  async findById(id: string) {
    await dbConnect();
    let trip: any = null;
    if (isMongoDBConnected()) {
      try {
        const raw = await MongoTripModel.findOne(parseMongoIdQuery(id)).lean();
        trip = formatDoc(raw);
      } catch {
        return null;
      }
    } else {
      loadLocalDB();
      const raw = (localDBInMemory.trips || []).find(t => t.id === id);
      trip = raw ? { ...raw } : null;
    }

    if (trip) {
      trip.status = computeTripDateStatus(trip.startDate, trip.endDate);
    }
    return trip;
  },

  async create(tripData: any) {
    await dbConnect();
    if (isMongoDBConnected()) {
      const trip = new MongoTripModel(tripData);
      const saved = await trip.save();
      return formatDoc(saved);
    } else {
      loadLocalDB();
      const newTrip = {
        id: Math.random().toString(36).substring(2, 11),
        createdAt: new Date().toISOString(),
        expenses: [],
        attractions: [],
        ...tripData,
      };
      if (!localDBInMemory.trips) {
        localDBInMemory.trips = [];
      }
      localDBInMemory.trips.push(newTrip);
      saveLocalDB();
      return { ...newTrip };
    }
  },

  async updateOne(id: string, updates: any) {
    await dbConnect();
    if (isMongoDBConnected()) {
      await MongoTripModel.updateOne(parseMongoIdQuery(id), { $set: updates });
      return this.findById(id);
    } else {
      loadLocalDB();
      const index = localDBInMemory.trips.findIndex(t => t.id === id);
      if (index !== -1) {
        localDBInMemory.trips[index] = {
          ...localDBInMemory.trips[index],
          ...updates,
        };
        saveLocalDB();
        return { ...localDBInMemory.trips[index] };
      }
      return null;
    }
  }
};

const DreamSavingsSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  country: { type: String, required: true },
  destination: { type: String, required: true },
  targetBudget: { type: Number, required: true, default: 0 },
  currentSaved: { type: Number, required: true, default: 0 },
  targetDate: { type: String, required: true },
  history: { type: Array, default: [] },
  createdAt: { type: Date, default: Date.now }
});

let MongoDreamSavingsModel: any;
try {
  MongoDreamSavingsModel = mongoose.model('DreamSavings', DreamSavingsSchema);
} catch {
  MongoDreamSavingsModel = mongoose.models.DreamSavings;
}

export const DreamSavingsModel = {
  async findByUserId(userId: string) {
    await dbConnect();
    if (isMongoDBConnected()) {
      const savingsList = await MongoDreamSavingsModel.find({ userId }).lean();
      return savingsList.map((s: any) => formatDoc(s));
    } else {
      loadLocalDB();
      if (!localDBInMemory.savings) {
        localDBInMemory.savings = [];
      }
      const savingsList = localDBInMemory.savings.filter(s => s.userId === userId);
      return savingsList.map(s => ({ ...s }));
    }
  },

  async findById(id: string) {
    await dbConnect();
    if (isMongoDBConnected()) {
      try {
        const s = await MongoDreamSavingsModel.findOne(parseMongoIdQuery(id)).lean();
        return formatDoc(s);
      } catch {
        return null;
      }
    } else {
      loadLocalDB();
      if (!localDBInMemory.savings) {
        localDBInMemory.savings = [];
      }
      const s = localDBInMemory.savings.find(s => s.id === id);
      return s ? { ...s } : null;
    }
  },

  async create(savingsData: any) {
    await dbConnect();
    if (isMongoDBConnected()) {
      const s = new MongoDreamSavingsModel(savingsData);
      const saved = await s.save();
      return formatDoc(saved);
    } else {
      loadLocalDB();
      if (!localDBInMemory.savings) {
        localDBInMemory.savings = [];
      }
      const newSavings = {
        id: Math.random().toString(36).substring(2, 11),
        currentSaved: 0,
        history: [],
        createdAt: new Date().toISOString(),
        ...savingsData
      };
      localDBInMemory.savings.push(newSavings);
      saveLocalDB();
      return { ...newSavings };
    }
  },

  async updateOne(id: string, updates: any) {
    await dbConnect();
    if (isMongoDBConnected()) {
      await MongoDreamSavingsModel.updateOne(parseMongoIdQuery(id), { $set: updates });
      return this.findById(id);
    } else {
      loadLocalDB();
      if (!localDBInMemory.savings) {
        localDBInMemory.savings = [];
      }
      const index = localDBInMemory.savings.findIndex(s => s.id === id);
      if (index !== -1) {
        localDBInMemory.savings[index] = {
          ...localDBInMemory.savings[index],
          ...updates
        };
        saveLocalDB();
        return { ...localDBInMemory.savings[index] };
      }
      return null;
    }
  },

  async deleteOne(id: string) {
    await dbConnect();
    if (isMongoDBConnected()) {
      await MongoDreamSavingsModel.deleteOne(parseMongoIdQuery(id));
      return true;
    } else {
      loadLocalDB();
      if (!localDBInMemory.savings) {
        localDBInMemory.savings = [];
      }
      localDBInMemory.savings = localDBInMemory.savings.filter(s => s.id !== id);
      saveLocalDB();
      return true;
    }
  }
};

const TravelDocumentSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  title: { type: String, required: true },
  category: { type: String, required: true },
  type: { type: String, enum: ['domestic', 'international'], required: true },
  fileUrl: { type: String },
  fileName: { type: String },
  uploadedAt: { type: String, default: () => new Date().toISOString() }
});

let MongoTravelDocumentModel: any;
try {
  MongoTravelDocumentModel = mongoose.model('TravelDocument', TravelDocumentSchema);
} catch {
  MongoTravelDocumentModel = mongoose.models.TravelDocument;
}

export const TravelDocumentModel = {
  async findByUserId(userId: string) {
    await dbConnect();
    if (isMongoDBConnected()) {
      const docs = await MongoTravelDocumentModel.find({ userId }).lean();
      return docs.map((d: any) => formatDoc(d));
    } else {
      loadLocalDB();
      if (!localDBInMemory.documents) {
        localDBInMemory.documents = [];
      }
      const docs = localDBInMemory.documents.filter(d => d.userId === userId);
      return docs.map(d => ({ ...d }));
    }
  },

  async findById(id: string) {
    await dbConnect();
    if (isMongoDBConnected()) {
      try {
        const d = await MongoTravelDocumentModel.findOne(parseMongoIdQuery(id)).lean();
        return formatDoc(d);
      } catch {
        return null;
      }
    } else {
      loadLocalDB();
      if (!localDBInMemory.documents) {
        localDBInMemory.documents = [];
      }
      const d = localDBInMemory.documents.find(d => d.id === id);
      return d ? { ...d } : null;
    }
  },

  async create(docData: any) {
    await dbConnect();
    if (isMongoDBConnected()) {
      const d = new MongoTravelDocumentModel(docData);
      const saved = await d.save();
      return formatDoc(saved);
    } else {
      loadLocalDB();
      if (!localDBInMemory.documents) {
        localDBInMemory.documents = [];
      }
      const newDoc = {
        id: Math.random().toString(36).substring(2, 11),
        uploadedAt: new Date().toISOString(),
        ...docData
      };
      localDBInMemory.documents.push(newDoc);
      saveLocalDB();
      return { ...newDoc };
    }
  },

  async deleteOne(id: string) {
    await dbConnect();
    if (isMongoDBConnected()) {
      await MongoTravelDocumentModel.deleteOne(parseMongoIdQuery(id));
      return true;
    } else {
      loadLocalDB();
      if (!localDBInMemory.documents) {
        localDBInMemory.documents = [];
      }
      localDBInMemory.documents = localDBInMemory.documents.filter(d => d.id !== id);
      saveLocalDB();
      return true;
    }
  }
};

const PackingItemSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  tripId: { type: String },
  name: { type: String, required: true },
  category: { type: String, required: true },
  packed: { type: Boolean, default: false },
  quantity: { type: Number, default: 1 },
  custom: { type: Boolean, default: false },
  createdAt: { type: String, default: () => new Date().toISOString() }
});

let MongoPackingItemModel: any;
try {
  MongoPackingItemModel = mongoose.model('PackingItem', PackingItemSchema);
} catch {
  MongoPackingItemModel = mongoose.models.PackingItem;
}

export const PackingItemModel = {
  async findByUserId(userId: string) {
    await dbConnect();
    if (isMongoDBConnected()) {
      const items = await MongoPackingItemModel.find({ userId }).lean();
      return items.map((i: any) => formatDoc(i));
    } else {
      loadLocalDB();
      if (!localDBInMemory.checklists) {
        localDBInMemory.checklists = [];
      }
      const items = localDBInMemory.checklists.filter(i => i.userId === userId);
      return items.map(i => ({ ...i }));
    }
  },

  async findByTripId(userId: string, tripId: string) {
    await dbConnect();
    if (isMongoDBConnected()) {
      const items = await MongoPackingItemModel.find({ userId, tripId }).lean();
      return items.map((i: any) => formatDoc(i));
    } else {
      loadLocalDB();
      if (!localDBInMemory.checklists) {
        localDBInMemory.checklists = [];
      }
      const items = localDBInMemory.checklists.filter(i => i.userId === userId && i.tripId === tripId);
      return items.map(i => ({ ...i }));
    }
  },

  async findById(id: string) {
    await dbConnect();
    if (isMongoDBConnected()) {
      try {
        const item = await MongoPackingItemModel.findOne(parseMongoIdQuery(id)).lean();
        return formatDoc(item);
      } catch {
        return null;
      }
    } else {
      loadLocalDB();
      if (!localDBInMemory.checklists) {
        localDBInMemory.checklists = [];
      }
      const item = localDBInMemory.checklists.find(i => i.id === id);
      return item ? { ...item } : null;
    }
  },

  async create(itemData: any) {
    await dbConnect();
    if (isMongoDBConnected()) {
      const i = new MongoPackingItemModel(itemData);
      const saved = await i.save();
      return formatDoc(saved);
    } else {
      loadLocalDB();
      if (!localDBInMemory.checklists) {
        localDBInMemory.checklists = [];
      }
      const newItem = {
        id: Math.random().toString(36).substring(2, 11),
        createdAt: new Date().toISOString(),
        packed: false,
        quantity: 1,
        ...itemData
      };
      localDBInMemory.checklists.push(newItem);
      saveLocalDB();
      return { ...newItem };
    }
  },

  async update(id: string, updateData: any) {
    await dbConnect();
    if (isMongoDBConnected()) {
      await MongoPackingItemModel.updateOne(parseMongoIdQuery(id), { $set: updateData });
      return this.findById(id);
    } else {
      loadLocalDB();
      if (!localDBInMemory.checklists) {
        localDBInMemory.checklists = [];
      }
      const index = localDBInMemory.checklists.findIndex(i => i.id === id);
      if (index !== -1) {
        localDBInMemory.checklists[index] = {
          ...localDBInMemory.checklists[index],
          ...updateData
        };
        saveLocalDB();
        return { ...localDBInMemory.checklists[index] };
      }
      return null;
    }
  },

  async deleteOne(id: string) {
    await dbConnect();
    if (isMongoDBConnected()) {
      await MongoPackingItemModel.deleteOne(parseMongoIdQuery(id));
      return true;
    } else {
      loadLocalDB();
      if (!localDBInMemory.checklists) {
        localDBInMemory.checklists = [];
      }
      localDBInMemory.checklists = localDBInMemory.checklists.filter(i => i.id !== id);
      saveLocalDB();
      return true;
    }
  },

  async clearByTripId(userId: string, tripId: string) {
    await dbConnect();
    if (isMongoDBConnected()) {
      await MongoPackingItemModel.deleteMany({ userId, tripId });
      return true;
    } else {
      loadLocalDB();
      if (!localDBInMemory.checklists) {
        localDBInMemory.checklists = [];
      }
      localDBInMemory.checklists = localDBInMemory.checklists.filter(i => !(i.userId === userId && i.tripId === tripId));
      saveLocalDB();
      return true;
    }
  }
};

const MemorySchema = new mongoose.Schema({
  userId: { type: String, required: true },
  tripId: { type: String, default: 'general' },
  title: { type: String, required: true },
  notes: { type: String, default: '' },
  type: { type: String, enum: ['photo', 'video', 'note'], default: 'note' },
  mediaUrl: { type: String, default: '' },
  location: { type: String, default: '' },
  date: { type: String, default: () => new Date().toISOString().split('T')[0] },
  tags: { type: [String], default: [] },
  isFavorite: { type: Boolean, default: false },
  isBestMemory: { type: Boolean, default: false },
  createdAt: { type: String, default: () => new Date().toISOString() }
});

let MongoMemoryModel: any;
try {
  MongoMemoryModel = mongoose.model('Memory', MemorySchema);
} catch {
  MongoMemoryModel = mongoose.models.Memory;
}

export const MemoryModel = {
  async clearBestMemoryForTrip(userId: string, tripId: string) {
    await dbConnect();
    if (isMongoDBConnected()) {
      await MongoMemoryModel.updateMany({ userId, tripId }, { $set: { isBestMemory: false } });
    } else {
      loadLocalDB();
      if (!localDBInMemory.memories) {
        localDBInMemory.memories = [];
      }
      localDBInMemory.memories.forEach(m => {
        if (m.userId === userId && m.tripId === tripId) {
          m.isBestMemory = false;
        }
      });
      saveLocalDB();
    }
  },

  async findByUserId(userId: string) {
    await dbConnect();
    if (isMongoDBConnected()) {
      const items = await MongoMemoryModel.find({ userId }).lean();
      return items.map((i: any) => formatDoc(i));
    } else {
      loadLocalDB();
      if (!localDBInMemory.memories) {
        localDBInMemory.memories = [];
      }
      const items = localDBInMemory.memories.filter(i => i.userId === userId);
      return items.map(i => ({ ...i }));
    }
  },

  async findByTripId(userId: string, tripId: string) {
    await dbConnect();
    if (isMongoDBConnected()) {
      const items = await MongoMemoryModel.find({ userId, tripId }).lean();
      return items.map((i: any) => formatDoc(i));
    } else {
      loadLocalDB();
      if (!localDBInMemory.memories) {
        localDBInMemory.memories = [];
      }
      const items = localDBInMemory.memories.filter(i => i.userId === userId && i.tripId === tripId);
      return items.map(i => ({ ...i }));
    }
  },

  async findById(id: string) {
    await dbConnect();
    if (isMongoDBConnected()) {
      try {
        const item = await MongoMemoryModel.findOne(parseMongoIdQuery(id)).lean();
        return formatDoc(item);
      } catch {
        return null;
      }
    } else {
      loadLocalDB();
      if (!localDBInMemory.memories) {
        localDBInMemory.memories = [];
      }
      const item = localDBInMemory.memories.find(i => i.id === id);
      return item ? { ...item } : null;
    }
  },

  async create(memoryData: any) {
    await dbConnect();
    if (isMongoDBConnected()) {
      const i = new MongoMemoryModel(memoryData);
      const saved = await i.save();
      return formatDoc(saved);
    } else {
      loadLocalDB();
      if (!localDBInMemory.memories) {
        localDBInMemory.memories = [];
      }
      const newMemory = {
        id: Math.random().toString(36).substring(2, 11),
        createdAt: new Date().toISOString(),
        isFavorite: false,
        isBestMemory: false,
        notes: '',
        ...memoryData
      };
      localDBInMemory.memories.push(newMemory);
      saveLocalDB();
      return { ...newMemory };
    }
  },

  async update(id: string, updateData: any) {
    await dbConnect();
    if (isMongoDBConnected()) {
      await MongoMemoryModel.updateOne(parseMongoIdQuery(id), { $set: updateData });
      return this.findById(id);
    } else {
      loadLocalDB();
      if (!localDBInMemory.memories) {
        localDBInMemory.memories = [];
      }
      const index = localDBInMemory.memories.findIndex(i => i.id === id);
      if (index !== -1) {
        localDBInMemory.memories[index] = {
          ...localDBInMemory.memories[index],
          ...updateData
        };
        saveLocalDB();
        return { ...localDBInMemory.memories[index] };
      }
      return null;
    }
  },

  async deleteOne(id: string) {
    await dbConnect();
    if (isMongoDBConnected()) {
      await MongoMemoryModel.deleteOne(parseMongoIdQuery(id));
      return true;
    } else {
      loadLocalDB();
      if (!localDBInMemory.memories) {
        localDBInMemory.memories = [];
      }
      localDBInMemory.memories = localDBInMemory.memories.filter(i => i.id !== id);
      saveLocalDB();
      return true;
    }
  }
};

export function enrichGuide(guide: any) {
  if (!guide) return null;
  const ratings = Array.isArray(guide.ratings) ? guide.ratings : [];
  const totalReviews = ratings.length;
  let averageRating = 0;
  if (totalReviews > 0) {
    const sum = ratings.reduce((acc: number, r: any) => acc + Number(r.rating || 0), 0);
    averageRating = Math.round((sum / totalReviews) * 100) / 100;
  }
  return {
    ...guide,
    ratings,
    totalReviews,
    averageRating,
  };
}

export const GuideModel = {
  async findAll(locationQuery?: string) {
    await dbConnect();
    const cleanQuery = (locationQuery || '').trim();
    if (isMongoDBConnected()) {
      let queryObj: any = {
        availability: { $nin: ['Not Available', 'not available', 'Unavailable', 'unavailable'] }
      };
      if (cleanQuery) {
        queryObj.locationsServed = { $regex: new RegExp(cleanQuery, 'i') };
      }
      const guides = await MongoGuideModel.find(queryObj).sort({ createdAt: -1 }).lean();
      return guides.map((g: any) => enrichGuide(formatDoc(g)));
    } else {
      loadLocalDB();
      if (!localDBInMemory.guides) {
        localDBInMemory.guides = [];
        saveLocalDB();
      }
      let filtered = (localDBInMemory.guides || []).filter((g: any) => {
        const avail = (g.availability || 'Available').trim().toLowerCase();
        return avail !== 'not available' && avail !== 'unavailable';
      });
      if (cleanQuery) {
        const lowerQ = cleanQuery.toLowerCase();
        filtered = filtered.filter((g: any) => {
          if (!g.locationsServed || !Array.isArray(g.locationsServed)) return false;
          return g.locationsServed.some((loc: string) => {
            const lowerLoc = (loc || '').toLowerCase().trim();
            return lowerLoc.includes(lowerQ) || lowerQ.includes(lowerLoc);
          });
        });
      }
      return filtered.map((g: any) => enrichGuide({ ...g }));
    }
  },

  async findById(id: string) {
    await dbConnect();
    if (isMongoDBConnected()) {
      try {
        const guide = await MongoGuideModel.findOne(parseMongoIdQuery(id)).lean();
        return enrichGuide(formatDoc(guide));
      } catch {
        return null;
      }
    } else {
      loadLocalDB();
      if (!localDBInMemory.guides) {
        localDBInMemory.guides = [];
      }
      const guide = localDBInMemory.guides.find((g: any) => g.id === id);
      return guide ? enrichGuide({ ...guide }) : null;
    }
  },

  async findByUserId(userId: string) {
    await dbConnect();
    if (isMongoDBConnected()) {
      try {
        const guide = await MongoGuideModel.findOne({ userId }).lean();
        return enrichGuide(formatDoc(guide));
      } catch {
        return null;
      }
    } else {
      loadLocalDB();
      if (!localDBInMemory.guides) {
        localDBInMemory.guides = [];
      }
      const guide = localDBInMemory.guides.find((g: any) => g.userId === userId);
      return guide ? enrichGuide({ ...guide }) : null;
    }
  },

  async findByPhone(phone: string) {
    await dbConnect();
    const cleanPhone = (phone || '').trim();
    if (!cleanPhone) return null;
    if (isMongoDBConnected()) {
      try {
        const guide = await MongoGuideModel.findOne({ phone: cleanPhone }).lean();
        return enrichGuide(formatDoc(guide));
      } catch {
        return null;
      }
    } else {
      loadLocalDB();
      if (!localDBInMemory.guides) {
        localDBInMemory.guides = [];
      }
      const guide = localDBInMemory.guides.find((g: any) => (g.phone || '').trim() === cleanPhone);
      return guide ? enrichGuide({ ...guide }) : null;
    }
  },

  async create(guideData: any) {
    await dbConnect();
    if (isMongoDBConnected()) {
      if (guideData.userId) {
        const existing = await MongoGuideModel.findOne({ userId: guideData.userId });
        if (existing) {
          await MongoGuideModel.updateOne({ _id: existing._id }, { $set: guideData });
          const updated = await MongoGuideModel.findById(existing._id).lean();
          return enrichGuide(formatDoc(updated));
        }
      }
      const g = new MongoGuideModel({
        ...guideData,
        ratings: guideData.ratings || [],
      });
      const saved = await g.save();
      return enrichGuide(formatDoc(saved));
    } else {
      loadLocalDB();
      if (!localDBInMemory.guides) {
        localDBInMemory.guides = [];
      }
      if (guideData.userId) {
        const existingIdx = localDBInMemory.guides.findIndex((g: any) => g.userId === guideData.userId);
        if (existingIdx !== -1) {
          localDBInMemory.guides[existingIdx] = {
            ...localDBInMemory.guides[existingIdx],
            ...guideData,
          };
          saveLocalDB();
          return enrichGuide({ ...localDBInMemory.guides[existingIdx] });
        }
      }
      const newGuide = {
        id: 'guide_' + Math.random().toString(36).substring(2, 11),
        createdAt: new Date().toISOString(),
        ratings: [],
        ...guideData,
      };
      localDBInMemory.guides.push(newGuide);
      saveLocalDB();
      return enrichGuide({ ...newGuide });
    }
  },

  async update(id: string, updateData: any) {
    await dbConnect();
    if (isMongoDBConnected()) {
      await MongoGuideModel.updateOne(parseMongoIdQuery(id), { $set: updateData });
      return this.findById(id);
    } else {
      loadLocalDB();
      if (!localDBInMemory.guides) {
        localDBInMemory.guides = [...SEED_GUIDES];
      }
      const index = localDBInMemory.guides.findIndex((g: any) => g.id === id);
      if (index !== -1) {
        localDBInMemory.guides[index] = {
          ...localDBInMemory.guides[index],
          ...updateData
        };
        saveLocalDB();
        return enrichGuide({ ...localDBInMemory.guides[index] });
      }
      return null;
    }
  },

  async deleteByUserId(userId: string) {
    await dbConnect();
    if (isMongoDBConnected()) {
      await MongoGuideModel.deleteMany({ userId });
      return true;
    } else {
      loadLocalDB();
      if (!localDBInMemory.guides) {
        localDBInMemory.guides = [];
      }
      localDBInMemory.guides = localDBInMemory.guides.filter((g: any) => g.userId !== userId);
      saveLocalDB();
      return true;
    }
  },

  async deleteById(id: string) {
    await dbConnect();
    if (isMongoDBConnected()) {
      await MongoGuideModel.deleteOne(parseMongoIdQuery(id));
      return true;
    } else {
      loadLocalDB();
      if (!localDBInMemory.guides) {
        localDBInMemory.guides = [];
      }
      localDBInMemory.guides = localDBInMemory.guides.filter((g: any) => g.id !== id);
      saveLocalDB();
      return true;
    }
  },

  async addRating(guideId: string, ratingData: { userId: string; userName: string; rating: number; review?: string }) {
    await dbConnect();
    const newRating = {
      id: 'r_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
      userId: ratingData.userId,
      userName: ratingData.userName,
      rating: Number(ratingData.rating),
      review: ratingData.review || '',
      createdAt: new Date().toISOString(),
    };

    if (isMongoDBConnected()) {
      const guideDoc = await MongoGuideModel.findOne(parseMongoIdQuery(guideId));
      if (!guideDoc) return null;
      const ratings = guideDoc.ratings || [];
      const existingIdx = ratings.findIndex((r: any) => r.userId === ratingData.userId);
      if (existingIdx !== -1) {
        ratings[existingIdx].rating = newRating.rating;
        ratings[existingIdx].review = newRating.review;
        ratings[existingIdx].userName = newRating.userName;
      } else {
        ratings.push(newRating);
      }
      guideDoc.ratings = ratings;
      await guideDoc.save();
      return enrichGuide(formatDoc(guideDoc));
    } else {
      loadLocalDB();
      if (!localDBInMemory.guides) {
        localDBInMemory.guides = [...SEED_GUIDES];
      }
      const guide = localDBInMemory.guides.find((g: any) => g.id === guideId);
      if (!guide) return null;
      if (!guide.ratings) guide.ratings = [];
      const existingIdx = guide.ratings.findIndex((r: any) => r.userId === ratingData.userId);
      if (existingIdx !== -1) {
        guide.ratings[existingIdx] = {
          ...guide.ratings[existingIdx],
          rating: newRating.rating,
          review: newRating.review,
          userName: newRating.userName,
        };
      } else {
        guide.ratings.push(newRating);
      }
      saveLocalDB();
      return enrichGuide({ ...guide });
    }
  }
};

export const GuideConnectionModel = {
  async findForTraveler(travelerUserId: string) {
    await dbConnect();
    if (isMongoDBConnected()) {
      const conns = await MongoGuideConnectionModel.find({ travelerUserId }).sort({ updatedAt: -1 }).lean();
      return conns.map((c: any) => formatDoc(c));
    } else {
      loadLocalDB();
      if (!localDBInMemory.guideConnections) {
        localDBInMemory.guideConnections = [];
      }
      const conns = localDBInMemory.guideConnections.filter((c: any) => c.travelerUserId === travelerUserId);
      return conns.map((c: any) => ({ ...c }));
    }
  },

  async findForGuide(guideUserId: string) {
    await dbConnect();
    if (isMongoDBConnected()) {
      const conns = await MongoGuideConnectionModel.find({ guideUserId }).sort({ updatedAt: -1 }).lean();
      return conns.map((c: any) => formatDoc(c));
    } else {
      loadLocalDB();
      if (!localDBInMemory.guideConnections) {
        localDBInMemory.guideConnections = [];
      }
      const conns = localDBInMemory.guideConnections.filter((c: any) => c.guideUserId === guideUserId);
      return conns.map((c: any) => ({ ...c }));
    }
  },

  async createRequest(data: {
    guideId: string;
    guideUserId: string;
    guideName?: string;
    companyName?: string;
    travelerUserId: string;
    travelerName: string;
    travelerEmail: string;
    destination?: string;
  }) {
    await dbConnect();
    if (isMongoDBConnected()) {
      let existing = await MongoGuideConnectionModel.findOne({
        guideId: data.guideId,
        travelerUserId: data.travelerUserId,
      });
      if (existing) {
        existing.status = 'pending';
        existing.destination = data.destination || existing.destination;
        existing.updatedAt = new Date();
        await existing.save();
        return formatDoc(existing);
      }
      const conn = new MongoGuideConnectionModel(data);
      const saved = await conn.save();
      return formatDoc(saved);
    } else {
      loadLocalDB();
      if (!localDBInMemory.guideConnections) {
        localDBInMemory.guideConnections = [];
      }
      const existingIdx = localDBInMemory.guideConnections.findIndex(
        (c: any) => c.guideId === data.guideId && c.travelerUserId === data.travelerUserId
      );
      if (existingIdx !== -1) {
        localDBInMemory.guideConnections[existingIdx] = {
          ...localDBInMemory.guideConnections[existingIdx],
          status: 'pending',
          destination: data.destination || localDBInMemory.guideConnections[existingIdx].destination,
          updatedAt: new Date().toISOString(),
        };
        saveLocalDB();
        return { ...localDBInMemory.guideConnections[existingIdx] };
      }
      const newConn = {
        id: 'conn_' + Math.random().toString(36).substring(2, 11),
        status: 'pending',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        ...data,
      };
      localDBInMemory.guideConnections.push(newConn);
      saveLocalDB();
      return { ...newConn };
    }
  },

  async updateStatus(connectionId: string, status: 'pending' | 'accepted' | 'declined' | 'cancelled') {
    await dbConnect();
    if (isMongoDBConnected()) {
      await MongoGuideConnectionModel.updateOne(
        parseMongoIdQuery(connectionId),
        { $set: { status, updatedAt: new Date() } }
      );
      const updated = await MongoGuideConnectionModel.findOne(parseMongoIdQuery(connectionId)).lean();
      return formatDoc(updated);
    } else {
      loadLocalDB();
      if (!localDBInMemory.guideConnections) {
        localDBInMemory.guideConnections = [];
      }
      const index = localDBInMemory.guideConnections.findIndex((c: any) => c.id === connectionId);
      if (index !== -1) {
        localDBInMemory.guideConnections[index] = {
          ...localDBInMemory.guideConnections[index],
          status,
          updatedAt: new Date().toISOString(),
        };
        saveLocalDB();
        return { ...localDBInMemory.guideConnections[index] };
      }
      return null;
    }
  },

  async findById(connectionId: string) {
    await dbConnect();
    if (isMongoDBConnected()) {
      const conn = await MongoGuideConnectionModel.findOne(parseMongoIdQuery(connectionId)).lean();
      return formatDoc(conn);
    } else {
      loadLocalDB();
      if (!localDBInMemory.guideConnections) {
        localDBInMemory.guideConnections = [];
      }
      const conn = localDBInMemory.guideConnections.find((c: any) => c.id === connectionId);
      return conn ? { ...conn } : null;
    }
  },

  async deleteByGuideUserId(guideUserId: string) {
    await dbConnect();
    if (isMongoDBConnected()) {
      await MongoGuideConnectionModel.deleteMany({ guideUserId });
      return true;
    } else {
      loadLocalDB();
      if (!localDBInMemory.guideConnections) {
        localDBInMemory.guideConnections = [];
      }
      localDBInMemory.guideConnections = localDBInMemory.guideConnections.filter((c: any) => c.guideUserId !== guideUserId);
      saveLocalDB();
      return true;
    }
  }
};

export const SessionModel = {
  async create(sessionData: {
    userId: string;
    sessionId: string;
    browser?: string;
    os?: string;
    ip?: string;
    location?: string;
    userAgent?: string;
    lastActive?: Date | string;
    expiresAt: Date | string;
  }) {
    await dbConnect();
    const cleanSession = {
      userId: sessionData.userId,
      sessionId: sessionData.sessionId,
      browser: sessionData.browser || 'Web Browser',
      os: sessionData.os || 'Unknown OS',
      ip: sessionData.ip || '127.0.0.1',
      location: sessionData.location || 'Current Network',
      userAgent: sessionData.userAgent || '',
      lastActive: sessionData.lastActive ? new Date(sessionData.lastActive) : new Date(),
      expiresAt: new Date(sessionData.expiresAt),
      createdAt: new Date()
    };

    if (isMongoDBConnected()) {
      // Remove any duplicate sessionId if exists
      await MongoSessionModel.deleteOne({ sessionId: cleanSession.sessionId });
      const created = new MongoSessionModel(cleanSession);
      const saved = await created.save();
      return formatDoc(saved);
    } else {
      loadLocalDB();
      if (!localDBInMemory.sessions) {
        localDBInMemory.sessions = [];
      }
      // Remove any duplicate sessionId
      localDBInMemory.sessions = localDBInMemory.sessions.filter((s: any) => s.sessionId !== cleanSession.sessionId);
      const newSess = {
        id: cleanSession.sessionId,
        ...cleanSession,
        lastActive: cleanSession.lastActive.toISOString(),
        expiresAt: cleanSession.expiresAt.toISOString(),
        createdAt: cleanSession.createdAt.toISOString()
      };
      localDBInMemory.sessions.push(newSess);
      saveLocalDB();
      return { ...newSess };
    }
  },

  async findByUserId(userId: string) {
    await dbConnect();
    const now = new Date();
    if (isMongoDBConnected()) {
      // Purge expired sessions
      await MongoSessionModel.deleteMany({ userId, expiresAt: { $lt: now } });
      const list = await MongoSessionModel.find({ userId }).sort({ lastActive: -1 }).lean();
      return list.map((s: any) => formatDoc(s));
    } else {
      loadLocalDB();
      if (!localDBInMemory.sessions) {
        localDBInMemory.sessions = [];
      }
      // Purge expired sessions
      localDBInMemory.sessions = localDBInMemory.sessions.filter((s: any) => {
        if (s.userId !== userId) return true;
        return new Date(s.expiresAt) >= now;
      });
      saveLocalDB();

      const userSessions = localDBInMemory.sessions
        .filter((s: any) => s.userId === userId)
        .sort((a: any, b: any) => new Date(b.lastActive).getTime() - new Date(a.lastActive).getTime());
      return userSessions.map((s: any) => ({ ...s }));
    }
  },

  async findBySessionId(sessionId: string) {
    await dbConnect();
    const now = new Date();
    if (isMongoDBConnected()) {
      const doc = await MongoSessionModel.findOne({ sessionId }).lean();
      if (!doc) return null;
      if (new Date(doc.expiresAt) < now) {
        await MongoSessionModel.deleteOne({ sessionId });
        return null;
      }
      return formatDoc(doc);
    } else {
      loadLocalDB();
      if (!localDBInMemory.sessions) {
        localDBInMemory.sessions = [];
      }
      const sess = localDBInMemory.sessions.find((s: any) => s.sessionId === sessionId);
      if (!sess) return null;
      if (new Date(sess.expiresAt) < now) {
        localDBInMemory.sessions = localDBInMemory.sessions.filter((s: any) => s.sessionId !== sessionId);
        saveLocalDB();
        return null;
      }
      return { ...sess };
    }
  },

  async updateLastActive(sessionId: string) {
    await dbConnect();
    const now = new Date();
    if (isMongoDBConnected()) {
      await MongoSessionModel.updateOne({ sessionId }, { $set: { lastActive: now } });
    } else {
      loadLocalDB();
      if (!localDBInMemory.sessions) {
        localDBInMemory.sessions = [];
      }
      const sess = localDBInMemory.sessions.find((s: any) => s.sessionId === sessionId);
      if (sess) {
        sess.lastActive = now.toISOString();
        saveLocalDB();
      }
    }
  },

  async deleteBySessionId(sessionId: string, userId: string) {
    await dbConnect();
    if (isMongoDBConnected()) {
      await MongoSessionModel.deleteOne({ sessionId, userId });
      return true;
    } else {
      loadLocalDB();
      if (!localDBInMemory.sessions) {
        localDBInMemory.sessions = [];
      }
      localDBInMemory.sessions = localDBInMemory.sessions.filter(
        (s: any) => !(s.sessionId === sessionId && s.userId === userId)
      );
      saveLocalDB();
      return true;
    }
  },

  async deleteOtherSessions(currentSessionId: string, userId: string) {
    await dbConnect();
    if (isMongoDBConnected()) {
      await MongoSessionModel.deleteMany({ userId, sessionId: { $ne: currentSessionId } });
      return true;
    } else {
      loadLocalDB();
      if (!localDBInMemory.sessions) {
        localDBInMemory.sessions = [];
      }
      localDBInMemory.sessions = localDBInMemory.sessions.filter(
        (s: any) => !(s.userId === userId && s.sessionId !== currentSessionId)
      );
      saveLocalDB();
      return true;
    }
  },

  async deleteAllForUser(userId: string) {
    await dbConnect();
    if (isMongoDBConnected()) {
      await MongoSessionModel.deleteMany({ userId });
      return true;
    } else {
      loadLocalDB();
      if (!localDBInMemory.sessions) {
        localDBInMemory.sessions = [];
      }
      localDBInMemory.sessions = localDBInMemory.sessions.filter((s: any) => s.userId !== userId);
      saveLocalDB();
      return true;
    }
  }
};

export const ChatMessageModel = {
  async create(data: {
    tripId: string;
    senderId: string;
    senderEmail: string;
    senderName: string;
    message: string;
    locationData?: any;
  }) {
    await dbConnect();
    const cleanMsg = {
      tripId: data.tripId,
      senderId: data.senderId,
      senderEmail: data.senderEmail,
      senderName: data.senderName,
      message: data.message,
      locationData: data.locationData ? {
        type: data.locationData.type || 'static',
        latitude: Number(data.locationData.latitude),
        longitude: Number(data.locationData.longitude),
        address: data.locationData.address || '',
        durationMinutes: data.locationData.durationMinutes || 0,
        expiresAt: data.locationData.expiresAt ? new Date(data.locationData.expiresAt) : undefined,
        isActive: data.locationData.isActive !== false,
        sessionId: data.locationData.sessionId || `loc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`
      } : undefined,
      createdAt: new Date()
    };

    if (isMongoDBConnected()) {
      const doc = new MongoChatMessageModel(cleanMsg);
      const saved = await doc.save();
      return formatDoc(saved);
    } else {
      loadLocalDB();
      if (!localDBInMemory.chatMessages) {
        localDBInMemory.chatMessages = [];
      }
      const newMsg = {
        id: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
        ...cleanMsg,
        createdAt: cleanMsg.createdAt.toISOString()
      };
      localDBInMemory.chatMessages.push(newMsg);
      saveLocalDB();
      return { ...newMsg };
    }
  },

  async updateLocationSession(
    tripId: string,
    sessionId: string,
    senderEmail: string,
    update: { latitude?: number; longitude?: number; isActive?: boolean }
  ) {
    await dbConnect();
    const now = new Date();

    if (isMongoDBConnected()) {
      const msg = await MongoChatMessageModel.findOne({
        tripId,
        'locationData.sessionId': sessionId,
        senderEmail: senderEmail.toLowerCase()
      });
      if (!msg || !msg.locationData) return null;
      if (typeof update.latitude === 'number') msg.locationData.latitude = update.latitude;
      if (typeof update.longitude === 'number') msg.locationData.longitude = update.longitude;
      if (typeof update.isActive === 'boolean') {
        msg.locationData.isActive = update.isActive;
      }
      if (msg.locationData.expiresAt && new Date(msg.locationData.expiresAt) < now) {
        msg.locationData.isActive = false;
      }
      msg.markModified('locationData');
      const saved = await msg.save();
      return formatDoc(saved);
    } else {
      loadLocalDB();
      if (!localDBInMemory.chatMessages) {
        localDBInMemory.chatMessages = [];
      }
      const msg = localDBInMemory.chatMessages.find(
        (m: any) =>
          m.tripId === tripId &&
          m.locationData?.sessionId === sessionId &&
          m.senderEmail?.toLowerCase() === senderEmail.toLowerCase()
      );
      if (!msg || !msg.locationData) return null;
      if (typeof update.latitude === 'number') msg.locationData.latitude = update.latitude;
      if (typeof update.longitude === 'number') msg.locationData.longitude = update.longitude;
      if (typeof update.isActive === 'boolean') {
        msg.locationData.isActive = update.isActive;
      }
      if (msg.locationData.expiresAt && new Date(msg.locationData.expiresAt) < now) {
        msg.locationData.isActive = false;
      }
      saveLocalDB();
      return { ...msg };
    }
  },

  async findByTripId(tripId: string) {
    await dbConnect();
    const now = new Date();

    if (isMongoDBConnected()) {
      const list = await MongoChatMessageModel.find({ tripId }).sort({ createdAt: 1 }).lean();
      return list.map((m: any) => {
        const formatted = formatDoc(m);
        if (formatted.locationData?.isActive && formatted.locationData.expiresAt) {
          if (new Date(formatted.locationData.expiresAt) < now) {
            formatted.locationData.isActive = false;
          }
        }
        return formatted;
      });
    } else {
      loadLocalDB();
      if (!localDBInMemory.chatMessages) {
        localDBInMemory.chatMessages = [];
      }
      return (localDBInMemory.chatMessages || [])
        .filter((m: any) => m.tripId === tripId)
        .map((m: any) => {
          const clone = { ...m };
          if (clone.locationData?.isActive && clone.locationData.expiresAt) {
            if (new Date(clone.locationData.expiresAt) < now) {
              clone.locationData = { ...clone.locationData, isActive: false };
            }
          }
          return clone;
        })
        .sort((a: any, b: any) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    }
  }
};



