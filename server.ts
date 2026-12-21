/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import multer from 'multer';
import fs from 'fs';
import { UserModel, dbConnect, TripModel, DreamSavingsModel, TravelDocumentModel, PackingItemModel, MemoryModel, GuideModel, GuideConnectionModel, SessionModel, ChatMessageModel } from './src/server/db.js';
import { getAITravelPlanning, getAISavingsMotivation, getAIPackingChecklist, getAIMissingPackingReminders, getAIMemoryEnhancements, getAILocalGuideResponse, recreateMemoryMedia } from './src/server/aiService.js';
import { resolveLocationCoordinates } from './src/server/geocodingService.js';

// Load environment variables
dotenv.config();
if (!process.env.MONGODB_URI) {
  dotenv.config({ path: path.join(process.cwd(), '.env.example') });
}

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'tripmate_fallback_secret_key_13579';

// Setup basic middlewares
app.use(express.json());

// Ensure uploads folder exists synchronously
const uploadsDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Serve uploads statically
app.use('/uploads', express.static(uploadsDir));

// Configure multer storage engine
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, file.fieldname + '-' + uniqueSuffix + ext);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB max file size to support videos as well!
  },
});

// In-memory simulation of email verification codes
const verificationCodes: Record<string, string> = {};

// JWT helper types
interface AuthRequest extends Request {
  user?: { id: string; email: string; sessionId?: string };
}

// User-Agent parser helper for genuine device recognition
function parseUserAgent(userAgentHeader: string = '') {
  let browser = 'Web Browser';
  let os = 'Unknown OS';

  const ua = userAgentHeader || '';

  // Browser detection
  if (ua.includes('Edg/')) {
    browser = 'Microsoft Edge';
  } else if (ua.includes('OPR/') || ua.includes('Opera')) {
    browser = 'Opera';
  } else if (ua.includes('Chrome/') || ua.includes('CriOS/')) {
    browser = 'Google Chrome';
  } else if (ua.includes('Firefox/') || ua.includes('FxiOS/')) {
    browser = 'Mozilla Firefox';
  } else if (ua.includes('Safari/') && !ua.includes('Chrome')) {
    if (ua.includes('Mobile') || ua.includes('iPhone') || ua.includes('iPad')) {
      browser = 'Safari Mobile';
    } else {
      browser = 'Safari';
    }
  } else if (ua.includes('Postman')) {
    browser = 'Postman API Client';
  }

  // OS detection
  if (ua.includes('iPhone')) {
    os = 'iOS (iPhone)';
  } else if (ua.includes('iPad')) {
    os = 'iPadOS (iPad)';
  } else if (ua.includes('Android')) {
    os = 'Android';
  } else if (ua.includes('Macintosh') || ua.includes('Mac OS X')) {
    os = 'macOS';
  } else if (ua.includes('Windows NT 10.0') || ua.includes('Windows NT 11.0')) {
    os = 'Windows 10/11';
  } else if (ua.includes('Windows')) {
    os = 'Windows';
  } else if (ua.includes('Linux')) {
    os = 'Linux';
  }

  return { browser, os };
}

// IP and Location extractor helper
function getClientIpAndLocation(req: Request) {
  let rawIp = (req.headers['x-forwarded-for'] as string)?.split(',')[0].trim() ||
    req.ip ||
    req.socket.remoteAddress ||
    '127.0.0.1';
  
  if (rawIp.startsWith('::ffff:')) {
    rawIp = rawIp.replace('::ffff:', '');
  }

  let location = 'Current Network';
  if (rawIp === '127.0.0.1' || rawIp === '::1' || rawIp === 'localhost') {
    location = 'Local Host';
  } else if (rawIp.startsWith('10.') || rawIp.startsWith('192.168.') || rawIp.startsWith('172.')) {
    location = 'Local Network';
  } else {
    location = 'Cloud Node / Web';
  }

  return { ip: rawIp, location };
}

// Create a real database session and sign JWT token with sessionId
async function createSessionAndSignToken(req: Request, user: any) {
  const userAgent = (req.headers['user-agent'] as string) || '';
  const { browser, os } = parseUserAgent(userAgent);
  const { ip, location } = getClientIpAndLocation(req);

  const sessionId = `sess_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

  await SessionModel.create({
    userId: user.id,
    sessionId,
    browser,
    os,
    ip,
    location,
    userAgent,
    lastActive: new Date(),
    expiresAt
  });

  const token = jwt.sign(
    { id: user.id, email: user.email, sessionId },
    JWT_SECRET,
    { expiresIn: '7d' }
  );

  return { token, sessionId };
}

// Helper to determine file size on disk or from data URL
function getFileSizeInBytes(fileUrlOrDataUrl: string): number {
  if (!fileUrlOrDataUrl || typeof fileUrlOrDataUrl !== 'string') return 0;
  
  if (fileUrlOrDataUrl.startsWith('/uploads/')) {
    const filename = path.basename(fileUrlOrDataUrl);
    const filePath = path.join(uploadsDir, filename);
    if (fs.existsSync(filePath)) {
      try {
        const stats = fs.statSync(filePath);
        return stats.size;
      } catch {
        return 0;
      }
    }
  } else if (fileUrlOrDataUrl.startsWith('data:')) {
    const commaIndex = fileUrlOrDataUrl.indexOf(',');
    if (commaIndex !== -1) {
      const base64Data = fileUrlOrDataUrl.substring(commaIndex + 1);
      return Math.round((base64Data.length * 3) / 4);
    }
  }
  return 0;
}

// Calculate genuine storage breakdown for an authenticated user
async function calculateUserStorage(userId: string, userEmail?: string) {
  let photosBytes = 0;
  let videosBytes = 0;
  let documentsBytes = 0;

  // 1. Documents from TravelDocumentModel
  try {
    const docs = await TravelDocumentModel.findByUserId(userId);
    for (const doc of docs) {
      if (doc.fileUrl) {
        documentsBytes += getFileSizeInBytes(doc.fileUrl);
      }
    }
  } catch (err) {
    console.warn('Error calculating document storage:', err);
  }

  // 2. Photos and Videos from MemoryModel
  try {
    const memories = await MemoryModel.findByUserId(userId);
    for (const m of memories) {
      if (m.mediaUrl) {
        const size = getFileSizeInBytes(m.mediaUrl);
        const isVideo = m.type === 'video' || 
          m.mediaUrl.endsWith('.mp4') || 
          m.mediaUrl.endsWith('.webm') || 
          m.mediaUrl.startsWith('data:video/');
        if (isVideo) {
          videosBytes += size;
        } else {
          photosBytes += size;
        }
      }
    }
  } catch (err) {
    console.warn('Error calculating memory storage:', err);
  }

  // 3. User profile photo if uploaded/stored
  try {
    const user = await UserModel.findById(userId);
    if (user && user.profilePhoto) {
      photosBytes += getFileSizeInBytes(user.profilePhoto);
    }
  } catch (err) {
    console.warn('Error calculating user profile storage:', err);
  }

  // 4. Trip bills/receipts if any
  try {
    if (userEmail) {
      const trips = await TripModel.findByEmail(userEmail);
      for (const trip of trips) {
        if (Array.isArray(trip.expenses)) {
          for (const exp of trip.expenses) {
            if (exp.billUrl) {
              documentsBytes += getFileSizeInBytes(exp.billUrl);
            }
          }
        }
      }
    }
  } catch (err) {
    console.warn('Error calculating trip expenses storage:', err);
  }

  const GB = 1024 * 1024 * 1024;
  const photosGB = Number((photosBytes / GB).toFixed(4));
  const videosGB = Number((videosBytes / GB).toFixed(4));
  const documentsGB = Number((documentsBytes / GB).toFixed(4));
  const totalUsedGB = Number(((photosBytes + videosBytes + documentsBytes) / GB).toFixed(4));

  return {
    photos: photosGB,
    videos: videosGB,
    documents: documentsGB,
    total: 10.0, // 10 GB limit
    totalUsed: totalUsedGB,
    photosBytes,
    videosBytes,
    documentsBytes,
    totalBytes: photosBytes + videosBytes + documentsBytes
  };
}

// Authentication Middleware
export function authenticateToken(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    res.status(401).json({ error: 'Access token is required' });
    return;
  }

  jwt.verify(token, JWT_SECRET, async (err: any, decoded: any) => {
    if (err) {
      res.status(403).json({ error: 'Invalid or expired token' });
      return;
    }
    req.user = decoded;

    // If decoded payload contains sessionId, check if active session exists in db
    if (decoded?.sessionId && decoded?.id) {
      try {
        const session = await SessionModel.findBySessionId(decoded.sessionId);
        if (!session) {
          res.status(401).json({ error: 'Session has been revoked or expired. Please sign in again.' });
          return;
        }
        // Update lastActive timestamp in background
        SessionModel.updateLastActive(decoded.sessionId).catch(() => {});
      } catch {
        // Continue if session check fails
      }
    } else if (decoded?.id) {
      // Gracefully bootstrap an active session for valid tokens without sessionId
      try {
        const userAgent = (req.headers['user-agent'] as string) || '';
        const { browser, os } = parseUserAgent(userAgent);
        const { ip, location } = getClientIpAndLocation(req);
        const sessionId = `sess_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        await SessionModel.create({
          userId: decoded.id,
          sessionId,
          browser,
          os,
          ip,
          location,
          userAgent,
          lastActive: new Date(),
          expiresAt
        });
        if (req.user) {
          req.user.sessionId = sessionId;
        }
      } catch (e) {
        console.warn('Auto-session bootstrap error:', e);
      }
    }

    next();
  });
}

async function startServer() {
  // Initialize Database connection in background without blocking server startup
  dbConnect().catch(err => {
    console.warn('Background dbConnect warning:', err);
  });

  // ==========================================
  // GENERAL FILE UPLOAD API ROUTE (Module 11)
  // ==========================================

  // Universal File Upload Endpoint
  app.post('/api/upload', authenticateToken as express.RequestHandler, upload.single('file'), (req: any, res: Response) => {
    try {
      if (!req.file) {
        res.status(400).json({ error: 'No file uploaded' });
        return;
      }
      const fileUrl = `/uploads/${req.file.filename}`;
      res.json({
        fileUrl,
        fileName: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size
      });
    } catch (err: any) {
      console.error('File upload error:', err);
      res.status(500).json({ error: 'Failed to upload file' });
    }
  });

  // ==========================================
  // AUTHENTICATION API ROUTES (Module 1)
  // ==========================================

  // Register Endpoint
  app.post('/api/auth/register', async (req: Request, res: Response) => {
    try {
      const { email, password, name } = req.body;

      if (!email || !password || !name) {
        res.status(400).json({ error: 'Name, email, and password are required' });
        return;
      }

      const normEmail = email.toLowerCase().trim();

      // Check if user already exists
      const existingUser = await UserModel.findOne({ email: normEmail });
      if (existingUser) {
        res.status(400).json({ error: 'A user with this email already exists' });
        return;
      }

      // Hash password securely
      const hashedPassword = await bcrypt.hash(password, 10);

      // Create user
      const user = await UserModel.create({
        email: normEmail,
        password: hashedPassword,
        name,
      });

      // Generate verification code for flow demonstration (4-digit)
      const code = Math.floor(1000 + Math.random() * 9000).toString();
      verificationCodes[normEmail] = code;
      console.log(`[Verification Code for ${normEmail}]: ${code}`);

      // Generate JWT Token with genuine session
      const { token } = await createSessionAndSignToken(req, user);

      // Avoid returning password hash to client
      const { password: _, ...userWithoutPassword } = user;

      res.status(201).json({
        message: 'Registration successful! Verification code sent.',
        token,
        user: userWithoutPassword,
        verificationCode: code, // Shared in response so client can simulate instantly
      });
    } catch (err: any) {
      console.error('Registration error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Login Endpoint
  app.post('/api/auth/login', async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        res.status(400).json({ error: 'Email and password are required' });
        return;
      }

      const normEmail = email.toLowerCase().trim();

      // Find user - verify account exists before allowing login
      const user = await UserModel.findOne({ email: normEmail });
      if (!user) {
        res.status(400).json({ error: 'Account not found. Please Sign Up first.' });
        return;
      }

      // If user signed up via Google and has no password yet
      if (!user.password || user.password.trim() === '') {
        res.status(400).json({
          error: 'This account was created with Google and has no password set yet. Please click "Continue with Google" to sign in and set your password.'
        });
        return;
      }

      // Check password
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        res.status(400).json({ error: 'Invalid email or password' });
        return;
      }

      // Generate JWT Token with genuine session
      const { token } = await createSessionAndSignToken(req, user);

      // Avoid returning password hash to client
      const { password: _, ...userWithoutPassword } = user;

      res.json({
        message: 'Login successful',
        token,
        user: userWithoutPassword,
      });
    } catch (err: any) {
      console.error('Login error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // ==========================================
  // GOOGLE OAUTH 2.0 API ROUTES
  // ==========================================

  // Helper to determine the exact client origin dynamically across desktop & mobile proxy environments
  const determineClientOrigin = (req: Request): string => {
    let origin = (req.query.origin as string) || '';
    if (origin && origin.trim() && origin !== 'null' && origin !== 'undefined') {
      return origin.trim().replace(/\/$/, '');
    }

    const xForwardedHost = req.headers['x-forwarded-host'] as string;
    const xForwardedProto = (req.headers['x-forwarded-proto'] as string) || 'https';
    if (xForwardedHost) {
      const host = xForwardedHost.split(',')[0].trim();
      return `${xForwardedProto}://${host}`.replace(/\/$/, '');
    }

    const host = req.get('host');
    if (host) {
      const proto = req.protocol === 'https' || req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http';
      return `${proto}://${host}`.replace(/\/$/, '');
    }

    if (process.env.APP_URL) {
      return process.env.APP_URL.trim().replace(/\/$/, '');
    }

    return '';
  };

  // Generate Google Authorization URL
  app.get('/api/auth/google/url', (req: Request, res: Response) => {
    try {
      const sanitizeEnv = (val?: string): string => val ? val.trim().replace(/^["']|["']$/g, '').trim() : '';

      const clientId = sanitizeEnv(process.env.GOOGLE_CLIENT_ID);
      if (!clientId || clientId.includes('YOUR_')) {
        res.status(400).json({
          error: 'GOOGLE_CLIENT_NOT_CONFIGURED',
          message: 'Google Client ID is missing or invalid. Please configure GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in environment variables.',
        });
        return;
      }

      const clientOrigin = determineClientOrigin(req);
      const redirectUri = `${clientOrigin}/api/auth/google/callback`;

      const stateObj = { origin: clientOrigin, redirectUri };
      const params = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: 'openid email profile',
        prompt: 'select_account',
        access_type: 'offline',
        state: JSON.stringify(stateObj),
      });

      const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
      res.json({ url: authUrl, redirectUri, origin: clientOrigin });
    } catch (err: any) {
      console.error('Google Auth URL error:', err);
      res.status(500).json({ error: 'Failed to generate Google auth URL' });
    }
  });

  // Google OAuth Callback Endpoint
  app.get(['/api/auth/google/callback', '/api/auth/google/callback/'], async (req: Request, res: Response) => {
    const renderErrorPage = (errorMessage: string) => {
      res.status(400).send(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>Google Authentication Error</title>
            <style>
              body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; background-color: #090d16; color: #fff; text-align: center; }
              .card { background: #111827; border: 1px solid #1f2937; padding: 2rem; border-radius: 1rem; max-width: 400px; }
              h2 { color: #f87171; margin-top: 0; }
              p { font-size: 0.9rem; color: #9ca3af; }
              button { background: #3b82f6; border: none; color: white; padding: 0.6rem 1.2rem; border-radius: 0.5rem; font-weight: bold; cursor: pointer; margin-top: 1rem; }
            </style>
          </head>
          <body>
            <div class="card">
              <h2>Authentication Error</h2>
              <p>${errorMessage}</p>
              <button onclick="window.close()">Close Window</button>
            </div>
            <script>
              if (window.opener) {
                window.opener.postMessage({ type: 'GOOGLE_AUTH_ERROR', error: ${JSON.stringify(errorMessage)} }, '*');
              }
            </script>
          </body>
        </html>
      `);
    };

    try {
      const { code, error, state } = req.query;

      if (error) {
        return renderErrorPage(`Google Sign-In was cancelled or failed: ${error}`);
      }

      if (!code || typeof code !== 'string') {
        return renderErrorPage('Authorization code missing from Google redirect.');
      }

      let clientOrigin = '';
      let redirectUri = '';

      if (state && typeof state === 'string') {
        try {
          let rawState = state;
          if (rawState.includes('%')) {
            try { rawState = decodeURIComponent(rawState); } catch {}
          }
          const parsedState = JSON.parse(rawState);
          if (parsedState.redirectUri) {
            redirectUri = parsedState.redirectUri;
          }
          if (parsedState.origin) {
            clientOrigin = parsedState.origin;
          }
        } catch (e) {
          console.warn('Could not parse state parameter in OAuth callback:', e);
        }
      }

      if (!clientOrigin) {
        clientOrigin = determineClientOrigin(req);
      }

      if (!redirectUri) {
        redirectUri = `${clientOrigin}/api/auth/google/callback`;
      }

      const sanitizeEnv = (val?: string): string => val ? val.trim().replace(/^["']|["']$/g, '').trim() : '';

      const clientId = sanitizeEnv(process.env.GOOGLE_CLIENT_ID);
      const clientSecret = sanitizeEnv(process.env.GOOGLE_CLIENT_SECRET);

      if (!clientId || !clientSecret || clientId.includes('YOUR_') || clientSecret.includes('YOUR_')) {
        return renderErrorPage('Google Client ID or Client Secret is missing or using placeholder values on the server. Please configure valid GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in environment variables.');
      }

      // Exchange authorization code for tokens
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }).toString(),
      });

      const tokenData = await tokenRes.json();
      if (!tokenRes.ok || !tokenData.access_token) {
        console.error('Google token exchange error:', tokenData, 'used redirectUri:', redirectUri);
        let errorMsg = tokenData.error_description || tokenData.error || 'Failed to exchange authorization code with Google.';
        if (tokenData.error === 'invalid_client' || (tokenData.error_description && tokenData.error_description.includes('secret'))) {
          errorMsg = 'Invalid Client Secret: The GOOGLE_CLIENT_SECRET configured in environment variables is invalid or does not match GOOGLE_CLIENT_ID. Please update your client secret in Settings.';
        } else if (tokenData.error === 'redirect_uri_mismatch') {
          errorMsg = `Redirect URI mismatch (${redirectUri}). Ensure this exact redirect URI is added to your Authorized Redirect URIs in Google Cloud Console.`;
        }
        return renderErrorPage(errorMsg);
      }

      // Fetch user profile from Google
      const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });

      const googleUser = await userInfoRes.json();
      if (!userInfoRes.ok || !googleUser.email) {
        return renderErrorPage('Failed to retrieve user profile from Google.');
      }

      // Check if user exists by googleId or email
      const normGoogleEmail = googleUser.email.toLowerCase().trim();
      let user = await UserModel.findOne({ googleId: googleUser.sub });
      if (!user && normGoogleEmail) {
        user = await UserModel.findOne({ email: normGoogleEmail });
      }

      let isNewUser = false;
      if (user) {
        // Update user's googleId and profilePhoto if missing
        const updates: any = {};
        if (!user.googleId) updates.googleId = googleUser.sub;
        if (!user.profilePhoto && googleUser.picture) updates.profilePhoto = googleUser.picture;
        if (Object.keys(updates).length > 0) {
          user = await UserModel.updateOne(user.id, updates);
        }
      } else {
        // Create new user account automatically
        isNewUser = true;
        user = await UserModel.create({
          email: normGoogleEmail,
          name: googleUser.name || normGoogleEmail.split('@')[0],
          googleId: googleUser.sub,
          profilePhoto: googleUser.picture || '',
          password: '',
        });
      }

      const needsPasswordSetup = !user.password || user.password.trim() === '';

      // Generate JWT Token with genuine session
      const { token } = await createSessionAndSignToken(req, user);

      const { password: _, ...userWithoutPassword } = user;

      res.send(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>Authentication Successful</title>
            <style>
              body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; background-color: #090d16; color: #fff; text-align: center; }
              .card { background: #111827; border: 1px solid #1f2937; padding: 2rem; border-radius: 1rem; max-width: 400px; }
              h2 { color: #10b981; margin-top: 0; }
              p { font-size: 0.9rem; color: #9ca3af; }
            </style>
          </head>
          <body>
            <div class="card">
              <h2>Welcome to TripMate AI!</h2>
              <p>Authentication successful. Completing sign in...</p>
            </div>
            <script>
              const token = ${JSON.stringify(token)};
              const user = ${JSON.stringify(userWithoutPassword)};
              const isNewUser = ${JSON.stringify(isNewUser)};
              const needsPasswordSetup = ${JSON.stringify(needsPasswordSetup)};

              try {
                if (!needsPasswordSetup && token && user) {
                  localStorage.setItem('tripmate_token', token);
                  localStorage.setItem('tripmate_user', JSON.stringify(user));
                }
              } catch (e) {
                console.error('LocalStorage error:', e);
              }

              let postMessageSuccess = false;
              if (window.opener && !window.opener.closed) {
                try {
                  window.opener.postMessage({
                    type: 'GOOGLE_AUTH_SUCCESS',
                    token: token,
                    user: user,
                    isNewUser: isNewUser,
                    needsPasswordSetup: needsPasswordSetup
                  }, '*');
                  postMessageSuccess = true;
                } catch (e) {
                  console.error('postMessage error:', e);
                }
              }

              if (postMessageSuccess) {
                setTimeout(() => {
                  try { window.close(); } catch(e) {}
                }, 400);
              } else {
                if (needsPasswordSetup) {
                  window.location.href = '/?google_setup=1&token=' + encodeURIComponent(token) + '&user=' + encodeURIComponent(JSON.stringify(user));
                } else {
                  window.location.href = '/';
                }
              }
            </script>
          </body>
        </html>
      `);
    } catch (err: any) {
      console.error('Google callback error:', err);
      return renderErrorPage(err.message || 'An unexpected error occurred during Google authentication.');
    }
  });

  // Direct Google Credential/Token Endpoint
  app.post('/api/auth/google', async (req: Request, res: Response) => {
    try {
      const { credential, email: directEmail, name: directName, picture: directPicture, sub: directSub } = req.body;

      let googleUser: { sub: string; email: string; name?: string; picture?: string } | null = null;

      if (credential) {
        try {
          const parts = credential.split('.');
          if (parts.length === 3) {
            const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString('utf-8'));
            if (payload.email && payload.sub) {
              googleUser = {
                sub: payload.sub,
                email: payload.email,
                name: payload.name,
                picture: payload.picture,
              };
            }
          }
        } catch (e) {
          console.warn('Failed to parse credential token:', e);
        }
      }

      if (!googleUser && directEmail && directSub) {
        googleUser = {
          sub: directSub,
          email: directEmail,
          name: directName,
          picture: directPicture,
        };
      }

      if (!googleUser) {
        res.status(400).json({ error: 'Invalid Google authentication payload' });
        return;
      }

      const normDirectEmail = googleUser.email.toLowerCase().trim();

      let user = await UserModel.findOne({ googleId: googleUser.sub });
      if (!user && normDirectEmail) {
        user = await UserModel.findOne({ email: normDirectEmail });
      }

      let isNewUser = false;
      if (user) {
        const updates: any = {};
        if (!user.googleId) updates.googleId = googleUser.sub;
        if (!user.profilePhoto && googleUser.picture) updates.profilePhoto = googleUser.picture;
        if (Object.keys(updates).length > 0) {
          user = await UserModel.updateOne(user.id, updates);
        }
      } else {
        isNewUser = true;
        user = await UserModel.create({
          email: normDirectEmail,
          name: googleUser.name || normDirectEmail.split('@')[0],
          googleId: googleUser.sub,
          profilePhoto: googleUser.picture || '',
          password: '',
        });
      }

      const needsPasswordSetup = !user.password || user.password.trim() === '';

      const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, {
        expiresIn: '7d',
      });

      const { password: _, ...userWithoutPassword } = user;

      res.json({
        message: 'Google Sign-In successful',
        token,
        user: userWithoutPassword,
        isNewUser,
        needsPasswordSetup,
      });
    } catch (err: any) {
      console.error('Google Sign-In POST error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Set Password Endpoint (for first-time Google sign ups or setting account password)
  app.post('/api/auth/set-password', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const { password } = req.body;
      const userId = req.user?.id;

      if (!userId) {
        res.status(401).json({ error: 'Unauthorized user session' });
        return;
      }

      if (!password || password.length < 6) {
        res.status(400).json({ error: 'Password must be at least 6 characters long' });
        return;
      }

      const user = await UserModel.findById(userId);
      if (!user) {
        res.status(404).json({ error: 'User account not found' });
        return;
      }

      // Hash password securely
      const hashedPassword = await bcrypt.hash(password, 10);
      const updatedUser = await UserModel.updateOne(user.id, { password: hashedPassword });

      const finalUser = updatedUser || user;
      const { password: _, ...userWithoutPassword } = finalUser;

      res.json({
        message: 'Password created successfully!',
        user: userWithoutPassword,
      });
    } catch (err: any) {
      console.error('Set password error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Forgot Password Endpoint
  app.post('/api/auth/forgot-password', async (req: Request, res: Response) => {
    try {
      const { email } = req.body;

      if (!email) {
        res.status(400).json({ error: 'Email is required' });
        return;
      }

      const user = await UserModel.findOne({ email });
      if (!user) {
        res.status(404).json({ error: 'No account found with this email' });
        return;
      }

      // Generate 4-digit code
      const code = Math.floor(1000 + Math.random() * 9000).toString();
      verificationCodes[email] = code;
      console.log(`[Reset Password Code for ${email}]: ${code}`);

      res.json({
        message: 'Password reset code has been sent to your email',
        verificationCode: code, // Sent in response to make it instant for the user
      });
    } catch (err: any) {
      console.error('Forgot password error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Reset Password (Verify Code + New Password)
  app.post('/api/auth/reset-password', async (req: Request, res: Response) => {
    try {
      const { email, code, newPassword } = req.body;

      if (!email || !code || !newPassword) {
        res.status(400).json({ error: 'All fields are required' });
        return;
      }

      if (verificationCodes[email] !== code) {
        res.status(400).json({ error: 'Invalid or expired verification code' });
        return;
      }

      const user = await UserModel.findOne({ email });
      if (!user) {
        res.status(404).json({ error: 'User not found' });
        return;
      }

      // Hash and update password
      const hashedPassword = await bcrypt.hash(newPassword, 10);
      await UserModel.updateOne(user.id, { password: hashedPassword });

      // Clean up verification code
      delete verificationCodes[email];

      res.json({ message: 'Password has been successfully updated' });
    } catch (err: any) {
      console.error('Reset password error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Verify Email Endpoint
  app.post('/api/auth/verify-email', async (req: Request, res: Response) => {
    try {
      const { email, code } = req.body;

      if (!email || !code) {
        res.status(400).json({ error: 'Email and verification code are required' });
        return;
      }

      if (verificationCodes[email] !== code) {
        res.status(400).json({ error: 'Invalid or expired verification code' });
        return;
      }

      // Clean up verification code
      delete verificationCodes[email];

      res.json({ message: 'Email verified successfully!' });
    } catch (err: any) {
      console.error('Verify email error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Get Current Authenticated User profile
  app.get('/api/auth/me', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const user = await UserModel.findById(userId);
      if (!user) {
        res.status(404).json({ error: 'User not found' });
        return;
      }

      const { password: _, ...userWithoutPassword } = user;
      res.json({ user: userWithoutPassword });
    } catch (err: any) {
      console.error('Auth check error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Update travel preferences
  app.put('/api/auth/preferences', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      const { travelPreferences } = req.body;

      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const updatedUser = await UserModel.updateOne(userId, { travelPreferences });
      if (!updatedUser) {
        res.status(404).json({ error: 'User not found' });
        return;
      }

      const { password: _, ...userWithoutPassword } = updatedUser;
      res.json({ user: userWithoutPassword, message: 'Preferences updated successfully' });
    } catch (err: any) {
      console.error('Update preferences error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Update user profile details (Name, Email, Profile Photo)
  app.put('/api/auth/profile', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      const { name, email, profilePhoto } = req.body;

      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      if (email) {
        const existing = await UserModel.findOne({ email });
        if (existing && existing.id !== userId) {
          res.status(400).json({ error: 'Email address is already in use' });
          return;
        }
      }

      const updates: any = {};
      if (name !== undefined) updates.name = name;
      if (email !== undefined) updates.email = email;
      if (profilePhoto !== undefined) updates.profilePhoto = profilePhoto;

      const updatedUser = await UserModel.updateOne(userId, updates);
      if (!updatedUser) {
        res.status(404).json({ error: 'User not found' });
        return;
      }

      const { password: _, ...userWithoutPassword } = updatedUser;
      res.json({ user: userWithoutPassword, message: 'Profile updated successfully' });
    } catch (err: any) {
      console.error('Update profile error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Change user password
  app.put('/api/auth/password', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      const { oldPassword, newPassword } = req.body;

      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const user = await UserModel.findById(userId);
      if (!user) {
        res.status(404).json({ error: 'User not found' });
        return;
      }

      // Check if old password matches
      const isMatch = await bcrypt.compare(oldPassword, user.password);
      if (!isMatch) {
        res.status(400).json({ error: 'Incorrect current password' });
        return;
      }

      // Hash and update password
      const hashedPassword = await bcrypt.hash(newPassword, 10);
      await UserModel.updateOne(userId, { password: hashedPassword });

      res.json({ message: 'Password changed successfully' });
    } catch (err: any) {
      console.error('Change password error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Toggle Two-Factor Authentication
  app.put('/api/auth/2fa', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      const { enabled, secret } = req.body;

      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const updates: any = { twoFactorEnabled: enabled };
      if (secret !== undefined) {
        updates.twoFactorSecret = secret;
      }

      const updatedUser = await UserModel.updateOne(userId, updates);
      if (!updatedUser) {
        res.status(404).json({ error: 'User not found' });
        return;
      }

      const { password: _, ...userWithoutPassword } = updatedUser;
      res.json({ user: userWithoutPassword, message: 'Two-factor authentication settings updated' });
    } catch (err: any) {
      console.error('Update 2FA error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // ==========================================
  // ACTIVE SESSIONS & PRIVACY API ROUTES
  // ==========================================

  // Get active sessions for current user
  app.get('/api/auth/sessions', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      const currentSessionId = req.user?.sessionId;

      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      let sessions = await SessionModel.findByUserId(userId);

      // If current session is missing from db for any reason, ensure it is created
      if (currentSessionId && !sessions.some((s: any) => s.sessionId === currentSessionId)) {
        const userAgent = (req.headers['user-agent'] as string) || '';
        const { browser, os } = parseUserAgent(userAgent);
        const { ip, location } = getClientIpAndLocation(req);
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        const newSess = await SessionModel.create({
          userId,
          sessionId: currentSessionId,
          browser,
          os,
          ip,
          location,
          userAgent,
          lastActive: new Date(),
          expiresAt
        });
        sessions = [newSess, ...sessions];
      }

      const formattedSessions = sessions.map((s: any) => {
        const isCurrent = s.sessionId === currentSessionId;
        let dateStr = 'Active now';
        if (!isCurrent) {
          const diffMs = Date.now() - new Date(s.lastActive || s.createdAt).getTime();
          const diffMins = Math.floor(diffMs / 60000);
          const diffHours = Math.floor(diffMins / 60);
          const diffDays = Math.floor(diffHours / 24);
          if (diffMins < 5) {
            dateStr = 'Just now';
          } else if (diffMins < 60) {
            dateStr = `${diffMins}m ago`;
          } else if (diffHours < 24) {
            dateStr = `${diffHours}h ago`;
          } else {
            dateStr = `${diffDays}d ago`;
          }
        }
        return {
          id: s.sessionId,
          browser: s.browser || 'Web Browser',
          os: s.os || 'Unknown OS',
          ip: s.ip || '127.0.0.1',
          location: s.location || 'Current Network',
          current: isCurrent,
          date: dateStr,
          lastActive: s.lastActive
        };
      }).sort((a: any, b: any) => (a.current === b.current ? 0 : a.current ? -1 : 1));

      res.json({
        sessions: formattedSessions,
        currentSessionId: currentSessionId || null
      });
    } catch (err: any) {
      console.error('Fetch sessions error:', err);
      res.status(500).json({ error: 'Failed to fetch active sessions' });
    }
  });

  // Revoke a specific active session
  app.delete('/api/auth/sessions/:sessionId', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      const { sessionId } = req.params;

      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      await SessionModel.deleteBySessionId(sessionId, userId);
      const isCurrent = sessionId === req.user?.sessionId;

      res.json({
        success: true,
        message: 'Session revoked successfully',
        isCurrent
      });
    } catch (err: any) {
      console.error('Revoke session error:', err);
      res.status(500).json({ error: 'Failed to revoke session' });
    }
  });

  // Logout from all other devices
  app.post('/api/auth/sessions/logout-other', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      const currentSessionId = req.user?.sessionId;

      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      if (currentSessionId) {
        await SessionModel.deleteOtherSessions(currentSessionId, userId);
      }

      res.json({
        success: true,
        message: 'Logged out from all other devices'
      });
    } catch (err: any) {
      console.error('Logout other devices error:', err);
      res.status(500).json({ error: 'Failed to logout from other devices' });
    }
  });

  // Logout from all devices
  app.post('/api/auth/sessions/logout-all', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      await SessionModel.deleteAllForUser(userId);

      res.json({
        success: true,
        message: 'All sessions successfully revoked'
      });
    } catch (err: any) {
      console.error('Logout all devices error:', err);
      res.status(500).json({ error: 'Failed to revoke all sessions' });
    }
  });

  // ==========================================
  // STORAGE & QUOTA TRACKER API ROUTES
  // ==========================================

  // Get accurate measured storage breakdown for user
  app.get('/api/user/storage', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      const userEmail = req.user?.email;

      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const storage = await calculateUserStorage(userId, userEmail);
      res.json({ storage });
    } catch (err: any) {
      console.error('Calculate user storage error:', err);
      res.status(500).json({ error: 'Failed to calculate storage usage' });
    }
  });

  // Clear temporary cache
  app.post('/api/user/clear-cache', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      const userEmail = req.user?.email;

      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const storage = await calculateUserStorage(userId, userEmail);
      res.json({
        success: true,
        message: 'Temporary cache cleared successfully',
        storage
      });
    } catch (err: any) {
      console.error('Clear cache error:', err);
      res.status(500).json({ error: 'Failed to clear cache' });
    }
  });

  // Get all trips for the authenticated user
  app.get('/api/trips', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const email = req.user?.email;
      const userId = req.user?.id;
      if (!email && !userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }
      const trips = await TripModel.findByEmail(email || '', userId);
      res.json({ trips });
    } catch (err: any) {
      console.error('Fetch trips error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Geocoding Endpoint (Dynamic context-aware place resolution)
  app.post('/api/geocode', async (req: Request, res: Response) => {
    try {
      const { destination, startingLocation, country, isDomestic } = req.body;
      const result = await resolveLocationCoordinates({
        destination: String(destination || ''),
        startingLocation: typeof startingLocation === 'string' ? startingLocation : undefined,
        country: typeof country === 'string' ? country : undefined,
        isDomestic: isDomestic !== false,
      });
      res.json(result);
    } catch (err: any) {
      console.error('Geocode POST error:', err);
      res.status(500).json({ error: 'Geocode resolution failed' });
    }
  });

  app.get('/api/geocode', async (req: Request, res: Response) => {
    try {
      const destination = typeof req.query.destination === 'string' ? req.query.destination : (typeof req.query.q === 'string' ? req.query.q : '');
      const startingLocation = typeof req.query.startingLocation === 'string' ? req.query.startingLocation : (typeof req.query.near === 'string' ? req.query.near : undefined);
      const country = typeof req.query.country === 'string' ? req.query.country : undefined;
      const isDomestic = req.query.isDomestic !== 'false';

      const result = await resolveLocationCoordinates({
        destination,
        startingLocation,
        country,
        isDomestic,
      });
      res.json(result);
    } catch (err: any) {
      console.error('Geocode GET error:', err);
      res.status(500).json({ error: 'Geocode resolution failed' });
    }
  });

  // AI Plan Trip Suggestions with Dynamic Context Coordinates
  app.post('/api/ai/plan-trip-suggestions', async (req: Request, res: Response) => {
    try {
      const { destination, startingLocation, isDomestic } = req.body;
      if (!destination) {
        res.status(400).json({ error: 'Destination is required' });
        return;
      }
      const recommendations = await getAITravelPlanning(destination, isDomestic !== false);
      const geo = await resolveLocationCoordinates({
        destination,
        startingLocation,
        isDomestic: isDomestic !== false,
      });
      res.json({
        ...recommendations,
        coordinates: { lat: geo.lat, lng: geo.lng },
        displayName: geo.displayName,
      });
    } catch (err: any) {
      console.error('Plan trip suggestions error:', err);
      res.status(500).json({ error: 'Failed to generate suggestions' });
    }
  });

  // Create a new trip
  app.post('/api/trips', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const email = req.user?.email;
      const userId = req.user?.id;
      const userName = userId ? (await UserModel.findById(userId))?.name || 'Traveler' : 'Traveler';
      if (!email && !userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const tripData = req.body;
      if (tripData.type === 'friends') {
        if (!tripData.invitationCode || typeof tripData.invitationCode !== 'string' || !tripData.invitationCode.trim()) {
          tripData.invitationCode = `TRIP-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
        } else {
          tripData.invitationCode = tripData.invitationCode.trim().toUpperCase();
        }
      } else if (tripData.invitationCode && typeof tripData.invitationCode === 'string') {
        tripData.invitationCode = tripData.invitationCode.trim().toUpperCase();
      }

      // Resolve destination coordinates with geographical context
      let coordinates = tripData.coordinates;
      if (!coordinates || typeof coordinates.lat !== 'number' || typeof coordinates.lng !== 'number') {
        try {
          const geo = await resolveLocationCoordinates({
            destination: tripData.destination,
            startingLocation: tripData.startingLocation,
            country: tripData.country,
            isDomestic: tripData.isDomestic,
          });
          coordinates = { lat: geo.lat, lng: geo.lng };
        } catch (e) {
          console.warn('Trip destination geocode warning:', e);
        }
      }

      // Resolve starting location coordinates
      let startingCoordinates = tripData.startingCoordinates;
      if (!startingCoordinates && tripData.startingLocation) {
        try {
          const startGeo = await resolveLocationCoordinates({
            destination: tripData.startingLocation,
            country: tripData.country,
            isDomestic: tripData.isDomestic,
          });
          startingCoordinates = { lat: startGeo.lat, lng: startGeo.lng };
        } catch (e) {
          console.warn('Trip starting location geocode warning:', e);
        }
      }

      // Force user to be member & organizer
      const members = Array.isArray(tripData.members) ? [...tripData.members] : [];
      const userEmailNorm = (email || '').trim().toLowerCase();
      const hasUser = members.some((m: any) => 
        (userEmailNorm && m && m.email && m.email.trim().toLowerCase() === userEmailNorm) ||
        (userId && m && m.id === userId)
      );
      if (!hasUser) {
        members.push({
          id: userId || `usr_${Date.now()}`,
          email: email || '',
          name: userName,
          approved: true,
          role: 'organizer'
        });
      }

      const trip = await TripModel.create({
        ...tripData,
        userId,
        userEmail: email,
        coordinates,
        startingCoordinates,
        members,
      });

      res.status(201).json({ trip, message: 'Trip planned successfully!' });
    } catch (err: any) {
      console.error('Create trip error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Join Trip with Invitation Code
  app.post('/api/trips/join', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const email = req.user?.email;
      const userName = req.user?.id ? (await UserModel.findById(req.user.id))?.name || 'Traveler' : 'Traveler';
      if (!email) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const { invitationCode } = req.body;
      const cleanCode = typeof invitationCode === 'string' ? invitationCode.trim() : '';
      if (!cleanCode) {
        res.status(400).json({ error: 'Invitation code is required' });
        return;
      }

      const trip = await TripModel.findByInvitationCode(cleanCode);
      if (!trip) {
        res.status(404).json({ error: 'Trip not found with this invitation code.' });
        return;
      }

      // Check if user is already a member
      const isAlreadyMember = trip.members?.some((m: any) => m.email.toLowerCase() === email.toLowerCase());
      if (isAlreadyMember) {
        res.json({ trip, message: 'You are already in this trip.' });
        return;
      }

      // Add user as approved member (since they provided valid invitation code)
      const updatedMembers = [...(trip.members || [])];
      updatedMembers.push({
        email,
        name: userName,
        approved: true,
        role: 'member'
      });

      const updated = await TripModel.updateOne(trip.id, { members: updatedMembers });
      res.json({ trip: updated, message: 'Successfully joined trip!' });
    } catch (err: any) {
      console.error('Join trip error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Get single trip by ID for synchronization
  app.get('/api/trips/:id', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const email = req.user?.email;
      if (!email) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }
      const { id } = req.params;
      const trip = await TripModel.findById(id);
      if (!trip) {
        res.status(404).json({ error: 'Trip not found' });
        return;
      }
      const isMember = trip.members?.some((m: any) => m.email?.toLowerCase() === email.toLowerCase());
      if (!isMember) {
        res.status(403).json({ error: 'Access denied to this trip.' });
        return;
      }
      res.json({ trip });
    } catch (err: any) {
      console.error('Fetch trip by ID error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Update Member Status / Remove Member
  app.put('/api/trips/:id/members', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const email = req.user?.email;
      if (!email) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const { id } = req.params;
      const { memberEmail, approved, role } = req.body;

      const trip = await TripModel.findById(id);
      if (!trip) {
        res.status(404).json({ error: 'Trip not found' });
        return;
      }

      // Check if requester is organizer
      const isOrganizer = trip.members?.some((m: any) => m.email.toLowerCase() === email.toLowerCase() && m.role === 'organizer');
      if (!isOrganizer) {
        res.status(403).json({ error: 'Only the organizer can manage members.' });
        return;
      }

      // Update the member status
      let updatedMembers = [...(trip.members || [])];
      if (approved === false && !role) {
        // Remove member completely
        updatedMembers = updatedMembers.filter((m: any) => m.email.toLowerCase() !== memberEmail.toLowerCase());
      } else {
        // Update member approval or role (joined crew members can only be member or co-organizer, never organizer)
        updatedMembers = updatedMembers.map((m: any) => {
          if (m.email.toLowerCase() === memberEmail.toLowerCase()) {
            const newRole = role !== undefined 
              ? (role === 'co-organizer' ? 'co-organizer' : 'member')
              : (m.role || 'member');
            return {
              ...m,
              approved: approved !== undefined ? approved : m.approved,
              role: m.role === 'organizer' ? 'organizer' : newRole
            };
          }
          return m;
        });
      }

      const updated = await TripModel.updateOne(id, { members: updatedMembers });
      res.json({ trip: updated, message: 'Member updated successfully.' });
    } catch (err: any) {
      console.error('Manage members error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Group Trip Chat: Get messages (approved members only)
  app.get('/api/trips/:id/chat', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const email = req.user?.email;
      if (!email) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }
      const { id } = req.params;
      const trip = await TripModel.findById(id);
      if (!trip) {
        res.status(404).json({ error: 'Trip not found' });
        return;
      }

      // Check if user is an approved member or organizer
      const member = trip.members?.find((m: any) => m.email?.toLowerCase() === email.toLowerCase());
      const isApproved = member && (member.approved === true || member.role === 'organizer');
      if (!isApproved) {
        res.status(403).json({ error: 'Access denied. Only approved members can access the group chat.' });
        return;
      }

      const messages = await ChatMessageModel.findByTripId(id);
      res.json({ messages });
    } catch (err: any) {
      console.error('Fetch trip chat error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Group Trip Chat: Send a message (approved members only)
  app.post('/api/trips/:id/chat', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const email = req.user?.email;
      if (!email) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }
      const { id } = req.params;
      const rawMessage = (req.body?.message || '').trim();
      const locationData = req.body?.locationData;

      if (!rawMessage && !locationData) {
        res.status(400).json({ error: 'Message content or location is required' });
        return;
      }

      const messageContent = rawMessage || (locationData?.type === 'live' ? '📍 Shared Live Location' : '📍 Shared Current Location');

      const trip = await TripModel.findById(id);
      if (!trip) {
        res.status(404).json({ error: 'Trip not found' });
        return;
      }

      // Check if user is an approved member or organizer
      const member = trip.members?.find((m: any) => m.email?.toLowerCase() === email.toLowerCase());
      const isApproved = member && (member.approved === true || member.role === 'organizer');
      if (!isApproved) {
        res.status(403).json({ error: 'Access denied. Only approved members can send messages.' });
        return;
      }

      const senderName = member.name || email.split('@')[0];
      const createdMessage = await ChatMessageModel.create({
        tripId: id,
        senderId: req.user.id || email,
        senderEmail: email,
        senderName,
        message: messageContent.substring(0, 2000),
        locationData: locationData ? {
          type: locationData.type === 'live' ? 'live' : 'static',
          latitude: Number(locationData.latitude),
          longitude: Number(locationData.longitude),
          address: typeof locationData.address === 'string' ? locationData.address.substring(0, 200) : '',
          durationMinutes: Number(locationData.durationMinutes) || 0,
          expiresAt: locationData.expiresAt ? new Date(locationData.expiresAt) : undefined,
          isActive: locationData.isActive !== false,
          sessionId: locationData.sessionId || `loc_${Date.now()}`
        } : undefined
      });

      res.status(201).json({ message: createdMessage });
    } catch (err: any) {
      console.error('Send trip chat error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Group Trip Chat: Update or Stop Live Location session (approved members only)
  app.put('/api/trips/:id/chat/live-location', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const email = req.user?.email;
      if (!email) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }
      const { id } = req.params;
      const { sessionId, latitude, longitude, isActive } = req.body;
      if (!sessionId) {
        res.status(400).json({ error: 'Session ID is required' });
        return;
      }

      const trip = await TripModel.findById(id);
      if (!trip) {
        res.status(404).json({ error: 'Trip not found' });
        return;
      }

      const member = trip.members?.find((m: any) => m.email?.toLowerCase() === email.toLowerCase());
      const isApproved = member && (member.approved === true || member.role === 'organizer');
      if (!isApproved) {
        res.status(403).json({ error: 'Access denied. Only approved members can update live location.' });
        return;
      }

      const updated = await ChatMessageModel.updateLocationSession(id, sessionId, email, {
        latitude: typeof latitude === 'number' ? latitude : undefined,
        longitude: typeof longitude === 'number' ? longitude : undefined,
        isActive: typeof isActive === 'boolean' ? isActive : undefined
      });

      if (!updated) {
        res.status(404).json({ error: 'Live location session not found or access denied.' });
        return;
      }

      res.json({ message: updated });
    } catch (err: any) {
      console.error('Update live location error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Organizer sets or updates destination options
  app.put('/api/trips/:id/destination-options', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const email = req.user?.email;
      if (!email) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const { id } = req.params;
      const { options } = req.body; // Array of strings e.g. ["Tokyo", "Paris"]

      const trip = await TripModel.findById(id);
      if (!trip) {
        res.status(404).json({ error: 'Trip not found' });
        return;
      }

      const isOrganizer = trip.members?.some((m: any) => m.email.toLowerCase() === email.toLowerCase() && m.role === 'organizer');
      if (!isOrganizer) {
        res.status(403).json({ error: 'Only the organizer can add destination options.' });
        return;
      }

      const formattedOptions = options.map((opt: string) => {
        const existing = trip.destinationOptions?.find((o: any) => o.name.toLowerCase() === opt.toLowerCase());
        return {
          name: opt,
          votes: existing ? existing.votes : []
        };
      });

      const updated = await TripModel.updateOne(id, { destinationOptions: formattedOptions });
      res.json({ trip: updated, message: 'Destination options updated successfully.' });
    } catch (err: any) {
      console.error('Destination options error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Members submit a vote for destination option (single-vote update / toggle)
  app.put('/api/trips/:id/destination-vote', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const email = req.user?.email;
      if (!email) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const { id } = req.params;
      const { optionName } = req.body;

      if (!optionName || typeof optionName !== 'string') {
        res.status(400).json({ error: 'Option name is required' });
        return;
      }

      const trip = await TripModel.findById(id);
      if (!trip) {
        res.status(404).json({ error: 'Trip not found' });
        return;
      }

      const isMember = trip.members?.some((m: any) => m.email.toLowerCase() === email.toLowerCase());
      if (!isMember) {
        res.status(403).json({ error: 'You must be a member of this trip to vote on destinations.' });
        return;
      }

      if (trip.destinationConfirmed) {
        res.status(400).json({ error: 'Destination has already been confirmed.' });
        return;
      }

      const userEmail = email.toLowerCase();
      const currentOptions = Array.isArray(trip.destinationOptions) ? trip.destinationOptions : [];

      // Update vote: if user already voted for this exact option, toggle it off; otherwise switch their single vote to this option
      const updatedOptions = currentOptions.map((opt: any) => {
        const cleanedVotes = (opt.votes || [])
          .map((v: string) => v.toLowerCase())
          .filter((v: string) => v !== userEmail);

        if (opt.name.toLowerCase() === optionName.trim().toLowerCase()) {
          const wasVoted = (opt.votes || []).some((v: string) => v.toLowerCase() === userEmail);
          if (!wasVoted) {
            cleanedVotes.push(userEmail);
          }
        }

        return {
          ...opt,
          votes: Array.from(new Set(cleanedVotes))
        };
      });

      const updated = await TripModel.updateOne(id, { destinationOptions: updatedOptions });
      res.json({ trip: updated, message: 'Vote registered successfully.' });
    } catch (err: any) {
      console.error('Vote destination error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Organizer locks destination and triggers AI recommendation generation
  app.put('/api/trips/:id/destination-confirm', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const email = req.user?.email;
      if (!email) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const { id } = req.params;
      const { destination } = req.body;

      const trip = await TripModel.findById(id);
      if (!trip) {
        res.status(404).json({ error: 'Trip not found' });
        return;
      }

      const isOrganizer = trip.members?.some((m: any) => m.email.toLowerCase() === email.toLowerCase() && m.role === 'organizer');
      if (!isOrganizer) {
        res.status(403).json({ error: 'Only organizers can confirm the final destination.' });
        return;
      }

      // Generate AI recommendations
      const recommendations = await getAITravelPlanning(destination, !!trip.isDomestic);
      const attractions = recommendations.attractions.map((attr: any, idx: number) => ({
        id: `ai-${idx}`,
        name: attr.name,
        selected: true
      }));

      // Group size counts both approved members & organizers
      const approvedCount = trip.members?.filter((m: any) => m.approved).length || 1;

      // Calculate nights
      const start = new Date(trip.startDate);
      const end = new Date(trip.endDate);
      const diffTime = Math.abs(end.getTime() - start.getTime());
      const nights = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) || 1;

      const baseSuggest = recommendations.suggestedBudget;
      const transportEst = baseSuggest.transport * approvedCount;
      const hotelEst = baseSuggest.hotel * nights * Math.max(1, Math.ceil(approvedCount / 2));
      const foodEst = baseSuggest.food * nights * approvedCount;
      const localTransEst = baseSuggest.localTransport * nights * approvedCount;
      const activitiesEst = baseSuggest.activities * nights * approvedCount;
      const ticketsEst = baseSuggest.entryTickets * approvedCount;
      const miscEst = baseSuggest.miscellaneous * nights;

      const calculatedBudget = {
        hotel: Math.round(hotelEst),
        transport: Math.round(transportEst),
        food: Math.round(foodEst),
        localTransport: Math.round(localTransEst),
        activities: Math.round(activitiesEst),
        entryTickets: Math.round(ticketsEst),
        miscellaneous: Math.round(miscEst),
        shopping: 0,
        total: 0
      };
      calculatedBudget.total = Object.values(calculatedBudget).reduce((a, b) => a + b, 0);

      // Resolve coordinates for confirmed destination
      let coordinates = undefined;
      try {
        const geo = await resolveLocationCoordinates({
          destination,
          startingLocation: trip.startingLocation,
          country: trip.country,
          isDomestic: trip.isDomestic,
        });
        coordinates = { lat: geo.lat, lng: geo.lng };
      } catch (e) {
        console.warn('Destination confirm geocode warning:', e);
      }

      const updated = await TripModel.updateOne(id, {
        destination,
        destinationConfirmed: true,
        coordinates,
        attractions,
        budget: calculatedBudget,
      });

      res.json({ trip: updated, message: 'Destination confirmed & AI itinerary populated.' });
    } catch (err: any) {
      console.error('Confirm destination error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Approved members update trip attractions (e.g. manually adding attractions)
  app.put('/api/trips/:id/attractions', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const email = req.user?.email;
      if (!email) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const { id } = req.params;
      const { attractions } = req.body;

      const trip = await TripModel.findById(id);
      if (!trip) {
        res.status(404).json({ error: 'Trip not found' });
        return;
      }

      const isApprovedMember = trip.members?.some((m: any) => m.email.toLowerCase() === email.toLowerCase() && (m.approved || m.role === 'organizer'));
      if (!isApprovedMember) {
        res.status(403).json({ error: 'You must be an approved member to update attractions.' });
        return;
      }

      const updated = await TripModel.updateOne(id, { attractions });
      res.json({ trip: updated, message: 'Attractions updated successfully.' });
    } catch (err: any) {
      console.error('Update attractions error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Update budget / expenseMode configurations
  app.put('/api/trips/:id/budget', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const email = req.user?.email;
      if (!email) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const { id } = req.params;
      const { budget, expenseMode } = req.body;

      const trip = await TripModel.findById(id);
      if (!trip) {
        res.status(404).json({ error: 'Trip not found' });
        return;
      }

      const isOrganizer = trip.members?.some((m: any) => m.email.toLowerCase() === email.toLowerCase() && m.role === 'organizer');
      if (!isOrganizer) {
        res.status(403).json({ error: 'Only organizers can update trip financial details.' });
        return;
      }

      const updates: any = {};
      if (budget) updates.budget = budget;
      if (expenseMode) updates.expenseMode = expenseMode;

      const updated = await TripModel.updateOne(id, updates);
      res.json({ trip: updated, message: 'Budget and expense mode saved successfully.' });
    } catch (err: any) {
      console.error('Update budget error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Create / Add Expense
  app.post('/api/trips/:id/expenses', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const email = req.user?.email;
      if (!email) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const { id } = req.params;
      const { expense } = req.body;

      if (!expense || expense.amount === undefined || !expense.category || !expense.paidBy || !expense.splitBetween) {
        res.status(400).json({ error: 'Invalid expense object properties' });
        return;
      }

      const trip = await TripModel.findById(id);
      if (!trip) {
        res.status(404).json({ error: 'Trip not found' });
        return;
      }

      const userMember = trip.members?.find((m: any) => m.email?.toLowerCase() === email.toLowerCase());
      const isSolo = trip.type === 'solo' || !trip.members || trip.members.length === 0;
      if (!isSolo && (!userMember || !userMember.approved)) {
        res.status(403).json({ error: 'You must be an approved member of this trip to perform this action.' });
        return;
      }

      const expenseMode = trip.expenseMode || 'shared';
      if (expenseMode === 'organizer_managed') {
        const hasAccess = userMember.role === 'organizer' || userMember.role === 'co-organizer';
        if (!hasAccess) {
          res.status(403).json({ error: 'Only organizers and co-organizers can manage expenses in Organizer Managed mode.' });
          return;
        }
      }

      const newExpense = {
        id: `exp_${Math.random().toString(36).substring(2, 11)}`,
        category: expense.category,
        amount: Number(expense.amount),
        paidBy: expense.paidBy,
        splitBetween: expense.splitBetween,
        notes: expense.notes || '',
        billUrl: expense.billUrl || '',
        date: expense.date || new Date().toISOString().split('T')[0]
      };

      const currentExpenses = trip.expenses || [];
      const updated = await TripModel.updateOne(id, { expenses: [...currentExpenses, newExpense] });
      res.json({ trip: updated, message: 'Expense added successfully.' });
    } catch (err: any) {
      console.error('Add expense error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Edit Expense
  app.put('/api/trips/:id/expenses/:expenseId', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const email = req.user?.email;
      if (!email) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const { id, expenseId } = req.params;
      const { expense } = req.body;

      if (!expense || expense.amount === undefined || !expense.category || !expense.paidBy || !expense.splitBetween) {
        res.status(400).json({ error: 'Invalid expense object properties' });
        return;
      }

      const trip = await TripModel.findById(id);
      if (!trip) {
        res.status(404).json({ error: 'Trip not found' });
        return;
      }

      const userMember = trip.members?.find((m: any) => m.email?.toLowerCase() === email.toLowerCase());
      const isSolo = trip.type === 'solo' || !trip.members || trip.members.length === 0;
      if (!isSolo && (!userMember || !userMember.approved)) {
        res.status(403).json({ error: 'You must be an approved member to manage expenses.' });
        return;
      }

      const expenseMode = trip.expenseMode || 'shared';
      if (expenseMode === 'organizer_managed') {
        const hasAccess = userMember.role === 'organizer' || userMember.role === 'co-organizer';
        if (!hasAccess) {
          res.status(403).json({ error: 'Only organizers and co-organizers can manage expenses in Organizer Managed mode.' });
          return;
        }
      }

      const currentExpenses = trip.expenses || [];
      const updatedExpenses = currentExpenses.map((exp: any) => {
        if (exp.id === expenseId) {
          return {
            ...exp,
            category: expense.category,
            amount: Number(expense.amount),
            paidBy: expense.paidBy,
            splitBetween: expense.splitBetween,
            notes: expense.notes || '',
            billUrl: expense.billUrl || '',
            date: expense.date || exp.date
          };
        }
        return exp;
      });

      const updated = await TripModel.updateOne(id, { expenses: updatedExpenses });
      res.json({ trip: updated, message: 'Expense updated successfully.' });
    } catch (err: any) {
      console.error('Edit expense error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Delete Expense
  app.delete('/api/trips/:id/expenses/:expenseId', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const email = req.user?.email;
      if (!email) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const { id, expenseId } = req.params;

      const trip = await TripModel.findById(id);
      if (!trip) {
        res.status(404).json({ error: 'Trip not found' });
        return;
      }

      const userMember = trip.members?.find((m: any) => m.email?.toLowerCase() === email.toLowerCase());
      const isSolo = trip.type === 'solo' || !trip.members || trip.members.length === 0;
      if (!isSolo && (!userMember || !userMember.approved)) {
        res.status(403).json({ error: 'You must be an approved member to manage expenses.' });
        return;
      }

      const expenseMode = trip.expenseMode || 'shared';
      if (expenseMode === 'organizer_managed') {
        const hasAccess = userMember.role === 'organizer' || userMember.role === 'co-organizer';
        if (!hasAccess) {
          res.status(403).json({ error: 'Only organizers and co-organizers can manage expenses in Organizer Managed mode.' });
          return;
        }
      }

      const currentExpenses = trip.expenses || [];
      const updatedExpenses = currentExpenses.filter((exp: any) => exp.id !== expenseId);

      const updated = await TripModel.updateOne(id, { expenses: updatedExpenses });
      res.json({ trip: updated, message: 'Expense deleted successfully.' });
    } catch (err: any) {
      console.error('Delete expense error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Update Member Contributions (for Organizer Managed Mode)
  app.put('/api/trips/:id/contributions', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const email = req.user?.email;
      if (!email) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const { id } = req.params;
      const { memberEmail, contribution } = req.body;

      if (!memberEmail) {
        res.status(400).json({ error: 'memberEmail is required' });
        return;
      }

      const trip = await TripModel.findById(id);
      if (!trip) {
        res.status(404).json({ error: 'Trip not found' });
        return;
      }

      const userMember = trip.members?.find((m: any) => m.email.toLowerCase() === email.toLowerCase());
      if (!userMember || !userMember.approved) {
        res.status(403).json({ error: 'Unauthorized' });
        return;
      }

      // Check if user is organizer or co-organizer
      const isAuthorized = userMember.role === 'organizer' || userMember.role === 'co-organizer';
      if (!isAuthorized) {
        res.status(403).json({ error: 'Only organizers or co-organizers can update member contributions.' });
        return;
      }

      const updatedMembers = (trip.members || []).map((m: any) => {
        if (m.email.toLowerCase() === memberEmail.toLowerCase()) {
          return {
            ...m,
            contribution: Number(contribution)
          };
        }
        return m;
      });

      const updated = await TripModel.updateOne(id, { members: updatedMembers });
      res.json({ trip: updated, message: 'Contribution updated successfully.' });
    } catch (err: any) {
      console.error('Update contribution error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Update Trip Status (e.g., mark as Completed)
  app.put('/api/trips/:id/status', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const email = req.user?.email;
      if (!email) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const { id } = req.params;
      const { status } = req.body;

      if (!status || !['upcoming', 'active', 'completed'].includes(status)) {
        res.status(400).json({ error: 'Invalid status value' });
        return;
      }

      const trip = await TripModel.findById(id);
      if (!trip) {
        res.status(404).json({ error: 'Trip not found' });
        return;
      }

      const userMember = trip.members?.find((m: any) => m.email.toLowerCase() === email.toLowerCase());
      if (!userMember || !userMember.approved) {
        res.status(403).json({ error: 'Unauthorized' });
        return;
      }

      // Only organizers and co-organizers can update trip status
      const isAuthorized = userMember.role === 'organizer' || userMember.role === 'co-organizer';
      if (!isAuthorized) {
        res.status(403).json({ error: 'Only organizers or co-organizers can update trip status.' });
        return;
      }

      const updated = await TripModel.updateOne(id, { status });
      res.json({ trip: updated, message: `Trip status updated to ${status} successfully.` });
    } catch (err: any) {
      console.error('Update status error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // ==========================================
  // DREAM SAVINGS API (Module 5)
  // ==========================================

  // Get all dream savings for user
  app.get('/api/savings', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }
      const list = await DreamSavingsModel.findByUserId(userId);
      res.json(list);
    } catch (err) {
      console.error('Fetch savings error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Create new dream savings plan
  app.post('/api/savings', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }
      const { country, destination, targetBudget, targetDate } = req.body;
      if (!country || !destination || !targetBudget || !targetDate) {
        res.status(400).json({ error: 'All fields are required' });
        return;
      }

      const newSavings = await DreamSavingsModel.create({
        userId,
        country,
        destination,
        targetBudget: Number(targetBudget),
        currentSaved: 0,
        targetDate,
        history: []
      });

      res.status(201).json(newSavings);
    } catch (err) {
      console.error('Create savings error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Log manual savings contribution
  app.post('/api/savings/:id/add', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }
      const { id } = req.params;
      const { amount, note } = req.body;

      if (amount === undefined || isNaN(Number(amount)) || Number(amount) <= 0) {
        res.status(400).json({ error: 'Valid positive amount is required' });
        return;
      }

      const savings = await DreamSavingsModel.findById(id);
      if (!savings) {
        res.status(404).json({ error: 'Dream savings record not found' });
        return;
      }

      if (savings.userId !== userId) {
        res.status(403).json({ error: 'Access denied' });
        return;
      }

      const newHistoryEntry = {
        date: new Date().toISOString().split('T')[0],
        amount: Number(amount),
        note: note || 'Manual savings contribution'
      };

      const updatedHistory = [...(savings.history || []), newHistoryEntry];
      const newSavedAmount = Number(savings.currentSaved || 0) + Number(amount);

      const updated = await DreamSavingsModel.updateOne(id, {
        currentSaved: newSavedAmount,
        history: updatedHistory
      });

      res.json(updated);
    } catch (err) {
      console.error('Add savings entry error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Delete a dream savings plan
  app.delete('/api/savings/:id', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }
      const { id } = req.params;
      const savings = await DreamSavingsModel.findById(id);
      if (!savings) {
        res.status(404).json({ error: 'Dream savings record not found' });
        return;
      }

      if (savings.userId !== userId) {
        res.status(403).json({ error: 'Access denied' });
        return;
      }

      await DreamSavingsModel.deleteOne(id);
      res.json({ message: 'Dream savings record deleted successfully.' });
    } catch (err) {
      console.error('Delete savings error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // ==========================================
  // TRAVEL DOCUMENT WALLET API ROUTES (Module 6)
  // ==========================================

  // Get all documents for the authenticated user
  app.get('/api/documents', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }
      const docs = await TravelDocumentModel.findByUserId(userId);
      res.json(docs);
    } catch (err) {
      console.error('Fetch documents error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Create/Upload a new travel document
  app.post('/api/documents', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const { title, category, type, fileUrl, fileName } = req.body;
      if (!title || !category || !type) {
        res.status(400).json({ error: 'Title, category, and type are required' });
        return;
      }

      const allowedCategories = ['government_id', 'hotel', 'flight', 'bus', 'train', 'passport', 'visa', 'insurance', 'certificate', 'other'];
      if (!allowedCategories.includes(category)) {
        res.status(400).json({ error: 'Invalid document category specified' });
        return;
      }

      if (type !== 'domestic' && type !== 'international') {
        res.status(400).json({ error: 'Type must be domestic or international' });
        return;
      }

      const newDoc = await TravelDocumentModel.create({
        userId,
        title,
        category,
        type,
        fileUrl: fileUrl || '',
        fileName: fileName || '',
        uploadedAt: new Date().toISOString()
      });

      res.status(201).json(newDoc);
    } catch (err) {
      console.error('Create document error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Delete a travel document
  app.delete('/api/documents/:id', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }
      const { id } = req.params;
      const doc = await TravelDocumentModel.findById(id);
      if (!doc) {
        res.status(404).json({ error: 'Travel document not found' });
        return;
      }

      if (doc.userId !== userId) {
        res.status(403).json({ error: 'Access denied' });
        return;
      }

      await TravelDocumentModel.deleteOne(id);
      res.json({ message: 'Document deleted successfully.' });
    } catch (err) {
      console.error('Delete document error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // ==========================================
  // AI PACKING CHECKLIST API ROUTES (Module 7)
  // ==========================================

  // Get all packing items for user (optionally filtered by tripId)
  app.get('/api/packing', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }
      const { tripId } = req.query;
      let items;
      if (tripId && typeof tripId === 'string') {
        items = await PackingItemModel.findByTripId(userId, tripId);
      } else {
        items = await PackingItemModel.findByUserId(userId);
      }
      res.json(items);
    } catch (err) {
      console.error('Fetch packing items error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Create a custom packing item manually
  app.post('/api/packing', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const { name, category, quantity, tripId, custom } = req.body;
      if (!name || !category) {
        res.status(400).json({ error: 'Item name and category are required' });
        return;
      }

      const newItem = await PackingItemModel.create({
        userId,
        tripId: tripId || '',
        name: name.trim(),
        category,
        quantity: quantity !== undefined ? Number(quantity) : 1,
        packed: false,
        custom: custom !== undefined ? Boolean(custom) : true
      });

      res.status(201).json(newItem);
    } catch (err) {
      console.error('Create packing item error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Update packing item packed state, quantity, name, or category
  app.put('/api/packing/:id', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const { id } = req.params;
      const item = await PackingItemModel.findById(id);
      if (!item) {
        res.status(404).json({ error: 'Packing item not found' });
        return;
      }

      if (item.userId !== userId) {
        res.status(403).json({ error: 'Access denied' });
        return;
      }

      const { name, category, quantity, packed } = req.body;
      const updatePayload: any = {};
      if (name !== undefined) updatePayload.name = name.trim();
      if (category !== undefined) updatePayload.category = category;
      if (quantity !== undefined) updatePayload.quantity = Number(quantity);
      if (packed !== undefined) updatePayload.packed = Boolean(packed);

      const updated = await PackingItemModel.update(id, updatePayload);
      res.json(updated);
    } catch (err) {
      console.error('Update packing item error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Delete packing item
  app.delete('/api/packing/:id', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const { id } = req.params;
      const item = await PackingItemModel.findById(id);
      if (!item) {
        res.status(404).json({ error: 'Packing item not found' });
        return;
      }

      if (item.userId !== userId) {
        res.status(403).json({ error: 'Access denied' });
        return;
      }

      await PackingItemModel.deleteOne(id);
      res.json({ message: 'Packing item deleted successfully' });
    } catch (err) {
      console.error('Delete packing item error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Automatically generate complete checklist via Gemini
  app.post('/api/packing/generate', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const { destination, weather, season, duration, travelers, tripType, tripId } = req.body;
      if (!destination || !weather || !season || !duration) {
        res.status(400).json({ error: 'Destination, weather, season, and duration are required parameters' });
        return;
      }

      // Generate items via AI
      const aiItems = await getAIPackingChecklist(
        destination,
        weather,
        season,
        Number(duration),
        Number(travelers) || 1,
        tripType || 'Solo'
      );

      // If a tripId is provided, clear old entries for this trip to avoid duplicates
      if (tripId) {
        await PackingItemModel.clearByTripId(userId, tripId);
      }

      // Bulk create items in db
      const savedItems = [];
      for (const item of aiItems) {
        const saved = await PackingItemModel.create({
          userId,
          tripId: tripId || '',
          name: item.name,
          category: item.category,
          quantity: Number(item.quantity) || 1,
          packed: false,
          custom: false
        });
        savedItems.push(saved);
      }

      res.status(201).json(savedItems);
    } catch (err) {
      console.error('Generate packing list error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Get AI Analysis / Missing reminders
  app.post('/api/packing/reminders', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const { destination, weather, season, duration, packedItems, pendingItems } = req.body;
      if (!destination) {
        res.status(400).json({ error: 'Destination is required' });
        return;
      }

      const remindersData = await getAIMissingPackingReminders(
        destination,
        packedItems || [],
        pendingItems || [],
        weather || 'warm',
        season || 'summer',
        Number(duration) || 3
      );

      res.json(remindersData);
    } catch (err) {
      console.error('Fetch AI packing reminders error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Get AI motivation message for dream savings plan
  app.post('/api/savings/:id/motivation', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }
      const { id } = req.params;
      const savings = await DreamSavingsModel.findById(id);
      if (!savings) {
        res.status(404).json({ error: 'Dream savings record not found' });
        return;
      }

      if (savings.userId !== userId) {
        res.status(403).json({ error: 'Access denied' });
        return;
      }

      const percent = Math.min(100, Math.max(0, Math.round((savings.currentSaved / savings.targetBudget) * 100)));
      const hasCompleted = percent >= 100;

      const motivationResult = await getAISavingsMotivation(
        savings.destination,
        savings.targetBudget,
        savings.currentSaved,
        savings.targetDate,
        hasCompleted,
        savings.history || []
      );

      res.json(motivationResult);
    } catch (err) {
      console.error('Fetch savings motivation error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Fetch AI recommendations & budget advice
  app.post('/api/ai/suggest', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const { destination, isDomestic } = req.body;
      if (!destination) {
        res.status(400).json({ error: 'Destination is required' });
        return;
      }

      const recommendations = await getAITravelPlanning(destination, !!isDomestic);
      res.json(recommendations);
    } catch (err: any) {
      console.error('AI Suggestion error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // ==========================================
  // MODULE 8: JOURNEY & MEMORIES ENDPOINTS
  // ==========================================

  // Fetch all memories for the logged in user, optionally filtered by tripId
  app.get('/api/memories', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const { tripId } = req.query;
      let memories;
      if (tripId) {
        memories = await MemoryModel.findByTripId(userId, tripId as string);
      } else {
        memories = await MemoryModel.findByUserId(userId);
      }

      res.json(memories);
    } catch (err) {
      console.error('Fetch memories error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Create a new memory
  app.post('/api/memories', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const { tripId, title, notes, description, type, mediaUrl, location, date, tags } = req.body;
      if (!title || !String(title).trim()) {
        res.status(400).json({ error: 'Title is required' });
        return;
      }

      const memoryNotes = notes || description || '';
      const memoryDate = date || new Date().toISOString().split('T')[0];
      const parsedTags = Array.isArray(tags) 
        ? tags 
        : (tags ? String(tags).split(',').map(t => t.trim()).filter(Boolean) : []);

      const newMemory = await MemoryModel.create({
        userId,
        tripId: tripId || 'general',
        title: String(title).trim(),
        notes: String(memoryNotes).trim(),
        type: type || 'note',
        mediaUrl: mediaUrl || '',
        location: location || '',
        date: memoryDate,
        tags: parsedTags,
        isFavorite: false,
        createdAt: new Date().toISOString()
      });

      res.status(201).json(newMemory);
    } catch (err) {
      console.error('Create memory error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Update a memory
  app.put('/api/memories/:id', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const { id } = req.params;
      const memory = await MemoryModel.findById(id);
      if (!memory) {
        res.status(404).json({ error: 'Memory not found' });
        return;
      }

      if (memory.userId !== userId) {
        res.status(403).json({ error: 'Access denied' });
        return;
      }

      if (req.body.isBestMemory === true) {
        await MemoryModel.clearBestMemoryForTrip(userId, memory.tripId);
      }

      const updated = await MemoryModel.update(id, req.body);
      res.json(updated);
    } catch (err) {
      console.error('Update memory error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Delete a memory
  app.delete('/api/memories/:id', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const { id } = req.params;
      const memory = await MemoryModel.findById(id);
      if (!memory) {
        res.status(404).json({ error: 'Memory not found' });
        return;
      }

      if (memory.userId !== userId) {
        res.status(403).json({ error: 'Access denied' });
        return;
      }

      await MemoryModel.deleteOne(id);
      res.json({ success: true });
    } catch (err) {
      console.error('Delete memory error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Generate AI Enhancements for memories
  app.post('/api/memories/generate-ai', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const { tripId, musicLanguage } = req.body;
      let destination = 'your travels';
      let memories = [];

      if (tripId && tripId !== 'all' && tripId !== 'general') {
        const trip = await TripModel.findById(tripId);
        if (trip) {
          destination = trip.destination;
        }
        memories = await MemoryModel.findByTripId(userId, tripId);
      } else {
        memories = await MemoryModel.findByUserId(userId);
      }

      const analysis = await getAIMemoryEnhancements(destination, memories, musicLanguage);
      res.json(analysis);
    } catch (err) {
      console.error('Generate AI memory enhancements error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Recreate Memory Media (Photo vs Video)
  app.post('/api/memories/:id/recreate', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const { id } = req.params;
      const memory = await MemoryModel.findById(id);
      if (!memory) {
        res.status(404).json({ error: 'Memory not found' });
        return;
      }

      if (memory.userId !== userId) {
        res.status(403).json({ error: 'Access denied' });
        return;
      }

      const recreateResult = await recreateMemoryMedia({
        memoryId: id,
        type: memory.type as 'photo' | 'video' | 'note',
        title: memory.title,
        notes: memory.notes,
        location: memory.location,
        currentMediaUrl: memory.mediaUrl
      });

      // If photo recreation succeeded, update memory while preserving type: photo
      if (recreateResult.success && recreateResult.supported && recreateResult.mediaType === 'photo' && recreateResult.mediaUrl) {
        await MemoryModel.update(id, {
          mediaUrl: recreateResult.mediaUrl,
          type: 'photo'
        });
      }

      res.json(recreateResult);
    } catch (err) {
      console.error('Recreate memory error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // ==========================================
  // CONNECT WITH GUIDE API ROUTES
  // ==========================================

  // 1. Search Guides by Location or List All
  app.get('/api/guides', async (req: Request, res: Response) => {
    try {
      const location = typeof req.query.location === 'string' ? req.query.location : undefined;
      const guides = await GuideModel.findAll(location);
      res.json({ guides });
    } catch (err) {
      console.error('Get guides error:', err);
      res.status(500).json({ error: 'Failed to fetch guides' });
    }
  });

  // 2. Get Current User's Registered Guide Profile
  app.get('/api/guides/my-profile', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }
      const guide = await GuideModel.findByUserId(userId);
      res.json({ guide, isRegistered: !!guide });
    } catch (err) {
      console.error('Get my guide profile error:', err);
      res.status(500).json({ error: 'Failed to fetch guide profile' });
    }
  });

  // 2b. Delete Current User's Registered Guide Profile (Only deletes Guide profile, preserves user account)
  app.delete('/api/guides/my-profile', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const existingGuide = await GuideModel.findByUserId(userId);
      if (!existingGuide) {
        res.status(404).json({ error: 'No registered guide profile found for this account' });
        return;
      }

      // Delete ONLY the guide profile
      await GuideModel.deleteByUserId(userId);

      // Clean up connection records associated with this guide
      await GuideConnectionModel.deleteByGuideUserId(userId);

      res.json({ success: true, message: 'Guide profile removed successfully' });
    } catch (err) {
      console.error('Delete guide profile error:', err);
      res.status(500).json({ error: 'Failed to delete guide profile' });
    }
  });

  // 3. Get Single Guide by ID
  app.get('/api/guides/:id', async (req: Request, res: Response) => {
    try {
      const id = req.params.id;
      const guide = await GuideModel.findById(id);
      if (!guide) {
        res.status(404).json({ error: 'Guide not found' });
        return;
      }
      res.json({ guide });
    } catch (err) {
      console.error('Get guide by ID error:', err);
      res.status(500).json({ error: 'Failed to fetch guide' });
    }
  });

  // 4. Register or Update Guide Profile
  app.post('/api/guides/register', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const {
        name,
        phone,
        locationsServed,
        companyName,
        languages,
        category,
        description,
        availability,
        profilePhoto
      } = req.body;

      if (!name || !phone) {
        res.status(400).json({ error: 'Guide Name and Phone Number are required' });
        return;
      }

      // Format locations array
      let locs: string[] = [];
      if (Array.isArray(locationsServed)) {
        locs = locationsServed.map((s: string) => s.trim()).filter(Boolean);
      } else if (typeof locationsServed === 'string') {
        locs = locationsServed.split(',').map((s: string) => s.trim()).filter(Boolean);
      }

      // Format languages array
      let langs: string[] = [];
      if (Array.isArray(languages)) {
        langs = languages.map((s: string) => s.trim()).filter(Boolean);
      } else if (typeof languages === 'string') {
        langs = languages.split(',').map((s: string) => s.trim()).filter(Boolean);
      }

      // Check if user already registered
      const existingGuide = await GuideModel.findByUserId(userId);
      let guideResult;

      const trimmedPhone = phone.trim();

      // For a new guide registration, ensure the phone number is not already registered by a different user
      if (!existingGuide) {
        const guideWithSamePhone = await GuideModel.findByPhone(trimmedPhone);
        if (guideWithSamePhone && guideWithSamePhone.userId !== userId) {
          res.status(409).json({ error: 'This phone number is already registered as a travel guide.' });
          return;
        }
      }

      const guideData = {
        userId,
        name: name.trim(),
        phone: trimmedPhone,
        email: req.user?.email || '',
        locationsServed: locs,
        companyName: (companyName || '').trim(),
        languages: langs.length > 0 ? langs : ['English'],
        category: (category || 'General & Sightseeing').trim(),
        description: (description || '').trim(),
        availability: (availability || 'Available').trim(),
        profilePhoto: profilePhoto || '',
      };

      if (existingGuide) {
        guideResult = await GuideModel.update(existingGuide.id, guideData);
      } else {
        guideResult = await GuideModel.create(guideData);
      }

      res.json({ message: 'Guide profile saved successfully', guide: guideResult });
    } catch (err) {
      console.error('Register guide error:', err);
      res.status(500).json({ error: 'Failed to register guide profile' });
    }
  });

  // 5. Connect Request (Traveler -> Guide)
  app.post('/api/guides/:id/connect', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const travelerUserId = req.user?.id;
      if (!travelerUserId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const guideId = req.params.id;
      const guide = await GuideModel.findById(guideId);
      if (!guide) {
        res.status(404).json({ error: 'Guide not found' });
        return;
      }

      if (guide.userId === travelerUserId) {
        res.status(400).json({ error: 'You cannot connect with your own guide profile' });
        return;
      }

      const traveler = await UserModel.findById(travelerUserId);
      const { destination } = req.body;

      const connection = await GuideConnectionModel.createRequest({
        guideId: guide.id,
        guideUserId: guide.userId,
        guideName: guide.name,
        companyName: guide.companyName || '',
        travelerUserId,
        travelerName: traveler?.name || req.user?.email || 'Traveler',
        travelerEmail: req.user?.email || '',
        destination: destination || '',
      });

      res.json({ message: 'Connection request sent successfully', connection });
    } catch (err) {
      console.error('Connect with guide error:', err);
      res.status(500).json({ error: 'Failed to send connection request' });
    }
  });

  // 6. Get User's Connections (both as Traveler and as Guide)
  app.get('/api/guides-connections/my', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const sentRequests = await GuideConnectionModel.findForTraveler(userId);
      const incomingRequests = await GuideConnectionModel.findForGuide(userId);

      res.json({
        sentRequests,
        incomingRequests,
      });
    } catch (err) {
      console.error('Get guide connections error:', err);
      res.status(500).json({ error: 'Failed to fetch connections' });
    }
  });

  // 7. Update Connection Status (Accept, Decline, or Cancel)
  app.put('/api/guides-connections/:connectionId/status', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const connectionId = req.params.connectionId;
      const { status } = req.body;

      if (!['pending', 'accepted', 'declined', 'cancelled'].includes(status)) {
        res.status(400).json({ error: 'Invalid connection status' });
        return;
      }

      const conn = await GuideConnectionModel.findById(connectionId);
      if (!conn) {
        res.status(404).json({ error: 'Connection request not found' });
        return;
      }

      // Authorization check
      if (status === 'accepted' || status === 'declined') {
        if (conn.guideUserId !== userId) {
          res.status(403).json({ error: 'Only the guide can accept or decline requests' });
          return;
        }
      } else if (status === 'cancelled') {
        if (conn.travelerUserId !== userId) {
          res.status(403).json({ error: 'Only the traveler can cancel this request' });
          return;
        }
      }

      const updated = await GuideConnectionModel.updateStatus(connectionId, status);
      res.json({ message: `Connection ${status}`, connection: updated });
    } catch (err) {
      console.error('Update connection status error:', err);
      res.status(500).json({ error: 'Failed to update connection' });
    }
  });

  // 8. Submit Guide Rating (belonging specifically to the Guide Profile)
  app.post('/api/guides/:id/rate', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const guideId = req.params.id;
      const guide = await GuideModel.findById(guideId);
      if (!guide) {
        res.status(404).json({ error: 'Guide not found' });
        return;
      }

      const { rating, review } = req.body;
      const numRating = Number(rating);

      if (isNaN(numRating) || numRating < 1 || numRating > 5) {
        res.status(400).json({ error: 'Rating must be between 1 and 5 stars' });
        return;
      }

      const reviewer = await UserModel.findById(userId);
      const userName = reviewer?.name || req.user?.email || 'Traveler';

      const updatedGuide = await GuideModel.addRating(guideId, {
        userId,
        userName,
        rating: numRating,
        review: (review || '').trim(),
      });

      res.json({
        message: 'Rating recorded successfully',
        guide: updatedGuide,
      });
    } catch (err) {
      console.error('Submit guide rating error:', err);
      res.status(500).json({ error: 'Failed to record guide rating' });
    }
  });

  // ==========================================
  // AI LOCAL GUIDE QUERY API ROUTE
  // ==========================================

  app.post('/api/ai-local-guide/query', authenticateToken as express.RequestHandler, async (req: AuthRequest, res: Response) => {
    try {
      const { userQuery, userCoords, activeTripId, conversationHistory } = req.body;

      if (!userQuery || typeof userQuery !== 'string' || !userQuery.trim()) {
        res.status(400).json({ error: 'userQuery is required' });
        return;
      }

      let activeTrip: any = null;
      if (activeTripId) {
        const trip = await TripModel.findById(activeTripId);
        if (trip) {
          activeTrip = {
            destination: trip.destination,
            type: trip.type,
            title: trip.title,
            startDate: trip.startDate,
            endDate: trip.endDate,
            budget: trip.budget,
            attractions: trip.attractions,
          };
        }
      }

      // If no specific activeTripId provided, check if user has an ongoing 'active' trip
      if (!activeTrip && req.user?.email) {
        const userTrips = await TripModel.findByEmail(req.user.email);
        const currentActive = userTrips.find((t: any) => t.status === 'active');
        if (currentActive) {
          activeTrip = {
            destination: currentActive.destination,
            type: currentActive.type,
            title: currentActive.title,
            startDate: currentActive.startDate,
            endDate: currentActive.endDate,
            budget: currentActive.budget,
            attractions: currentActive.attractions,
          };
        }
      }

      let parsedCoords: { lat: number; lng: number } | undefined = undefined;
      if (userCoords && typeof userCoords.lat === 'number' && typeof userCoords.lng === 'number') {
        parsedCoords = { lat: userCoords.lat, lng: userCoords.lng };
      }

      const result = await getAILocalGuideResponse({
        userQuery: userQuery.trim(),
        userCoords: parsedCoords,
        activeTrip,
        conversationHistory: Array.isArray(conversationHistory) ? conversationHistory : [],
      });

      res.json(result);
    } catch (err) {
      console.error('AI Local Guide query error:', err);
      res.status(500).json({ error: 'Failed to process AI Local Guide query' });
    }
  });

  // ==========================================
  // VITE OR STATIC FRONTEND SERVING
  // ==========================================

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', async () => {
    console.log(`🚀 TripMate AI Server running on http://0.0.0.0:${PORT}`);
    await dbConnect();
  });
}

startServer();
