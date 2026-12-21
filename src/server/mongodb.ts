/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables if not already loaded
dotenv.config();
if (!process.env.MONGODB_URI) {
  dotenv.config({ path: path.join(process.cwd(), '.env.example') });
}

let isConnected = false;
let connectionPromise: Promise<boolean> | null = null;

/**
 * Reusable MongoDB Atlas Connection Module
 * Connects automatically to MongoDB Atlas using process.env.MONGODB_URI
 */
export async function connectMongoDB(): Promise<boolean> {
  const uri = process.env.MONGODB_URI;

  if (
    !uri ||
    uri.trim() === '' ||
    uri.includes('username:password') ||
    uri.includes('YOUR_') ||
    uri.includes('localhost') ||
    uri.includes('127.0.0.1')
  ) {
    console.log('ℹ️ MONGODB_URI is not set to a remote MongoDB Atlas connection string.');
    console.log('⚠️ Operating with local database storage fallback.');
    return false;
  }

  if (mongoose.connection.readyState === 1) {
    isConnected = true;
    return true;
  }

  if (connectionPromise) {
    return connectionPromise;
  }

  connectionPromise = (async () => {
    try {
      console.log('🔄 Connecting to MongoDB Atlas...');
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 5000,
      });
      isConnected = true;
      console.log('✅ Successfully connected to MongoDB Atlas Database!');

      // Ensure required collections are created automatically
      try {
        const db = mongoose.connection.db;
        if (db) {
          const collections = await db.listCollections().toArray();
          const existingNames = collections.map(c => c.name);

          const requiredCollections = ['users', 'trips', 'dreamsavings', 'traveldocuments', 'packingitems', 'memories', 'guides', 'guideconnections', 'sessions'];
          for (const colName of requiredCollections) {
            if (!existingNames.includes(colName)) {
              await db.createCollection(colName);
              console.log(`📁 Auto-created collection: ${colName}`);
            }
          }
        }
      } catch (colErr: any) {
        console.warn('Note on collection auto-creation:', colErr?.message || colErr);
      }

      return true;
    } catch (err: any) {
      console.error('❌ MongoDB Atlas Connection Failed!');
      console.error(`Error details: ${err?.message || err}`);
      console.warn('⚠️ Operating with local database storage fallback.');
      isConnected = false;
      return false;
    } finally {
      connectionPromise = null;
    }
  })();

  return connectionPromise;
}

export function isMongoDBConnected(): boolean {
  return mongoose.connection.readyState === 1;
}
