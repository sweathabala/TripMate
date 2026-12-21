/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface TravelPreferences {
  theme?: 'light' | 'dark' | 'system';
  currency?: string;
  language?: string;
  notificationsEnabled?: boolean;
  travelStyle?: string;
  budgetPreference?: string;
  foodPreference?: string;
  interests?: string[];
  pushNotifications?: boolean;
  emailNotifications?: boolean;
  tripReminders?: boolean;
  savingsReminders?: boolean;
}

export interface User {
  id: string;
  email: string;
  name: string;
  password?: string; // Hashed password, only on server-side
  googleId?: string;
  profilePhoto?: string;
  twoFactorEnabled?: boolean;
  twoFactorSecret?: string;
  travelPreferences?: TravelPreferences;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
  message?: string;
}

export interface Attraction {
  id: string;
  name: string;
  selected: boolean;
  custom?: boolean;
  votes?: string[]; // user IDs
  description?: string;
  category?: string;
  day?: number;
  order?: number;
  coordinates?: { lat: number; lng: number };
  lat?: number;
  lng?: number;
}

export interface TripBudget {
  hotel: number;
  transport: number;
  food: number;
  localTransport: number;
  activities: number;
  entryTickets: number;
  shopping?: number;
  miscellaneous: number;
  total: number;
}

export interface TripMember {
  id?: string;
  email: string;
  name: string;
  approved: boolean;
  role: 'organizer' | 'co-organizer' | 'member';
  contribution?: number; // Organizer-managed collected budget contribution
}

export interface Expense {
  id: string;
  category: 'hotel' | 'food' | 'transport' | 'localTransport' | 'activities' | 'entryTickets' | 'shopping' | 'miscellaneous' | string;
  amount: number;
  paidBy: string; // user ID or name
  splitBetween: string[]; // array of names or emails
  billUrl?: string;
  notes?: string;
  date: string;
}

export interface DestinationOption {
  name: string;
  votes: string[]; // array of user emails or IDs
}

export interface Trip {
  id: string;
  title: string;
  type: 'solo' | 'friends' | 'family';
  isDomestic: boolean;
  startingLocation: string;
  country: string;
  destination: string;
  startDate: string;
  endDate: string;
  coordinates?: { lat: number; lng: number };
  startingCoordinates?: { lat: number; lng: number };
  attractions: Attraction[];
  budget: TripBudget;
  status: 'upcoming' | 'active' | 'completed';
  invitationCode?: string;
  members: TripMember[];
  expenseMode?: 'shared' | 'organizer_managed';
  expenses: Expense[];
  destinationOptions?: DestinationOption[];
  destinationConfirmed?: boolean;
  createdAt: string;
}

export interface DreamSavings {
  id: string;
  userId: string;
  country: string;
  destination: string;
  targetBudget: number;
  currentSaved: number;
  targetDate: string;
  history: { date: string; amount: number; note?: string }[];
}

export interface TravelDocument {
  id: string;
  userId: string;
  title: string;
  category: 'government_id' | 'hotel' | 'flight' | 'bus' | 'train' | 'passport' | 'visa' | 'insurance' | 'certificate' | 'other';
  type: 'domestic' | 'international';
  fileUrl?: string;
  fileName?: string;
  uploadedAt: string;
}

export interface PackingItem {
  id: string;
  userId: string;
  tripId?: string;
  name: string;
  category: 'Clothes' | 'Footwear' | 'Toiletries' | 'Medicines' | 'Electronics' | 'Travel Documents' | 'Accessories' | 'Essentials' | 'Custom Items' | string;
  packed: boolean;
  quantity?: number;
  custom?: boolean;
  createdAt?: string;
}

export interface Memory {
  id: string;
  userId: string;
  tripId: string;
  title: string;
  notes: string;
  type: 'photo' | 'video' | 'note';
  mediaUrl?: string;
  location?: string;
  date?: string;
  tags?: string[];
  isFavorite?: boolean;
  isBestMemory?: boolean;
  createdAt: string;
}

export const CURRENCIES = [
  { id: 'USD', name: 'US Dollar (USD)', symbol: '$' },
  { id: 'INR', name: 'Indian Rupee (INR)', symbol: '₹' },
  { id: 'EUR', name: 'Euro (EUR)', symbol: '€' },
  { id: 'GBP', name: 'British Pound (GBP)', symbol: '£' },
  { id: 'JPY', name: 'Japanese Yen (JPY)', symbol: '¥' },
  { id: 'CAD', name: 'Canadian Dollar (CAD)', symbol: 'C$' },
  { id: 'AUD', name: 'Australian Dollar (AUD)', symbol: 'A$' },
];

export function getCurrencySymbol(currencyCode?: string) {
  const match = CURRENCIES.find(c => c.id === currencyCode);
  return match ? match.symbol : '$';
}

export function formatCurrency(amount: number, currencyCode?: string) {
  const symbol = getCurrencySymbol(currencyCode);
  return `${symbol}${amount.toLocaleString()}`;
}

export interface GuideRating {
  id: string;
  userId: string;
  userName: string;
  rating: number;
  review?: string;
  createdAt: string;
}

export interface GuideProfile {
  id: string;
  userId: string;
  name: string;
  phone: string;
  email?: string;
  locationsServed: string[];
  companyName?: string;
  languages: string[];
  category: string;
  description: string;
  availability: string;
  profilePhoto?: string;
  ratings?: GuideRating[];
  averageRating?: number;
  totalReviews?: number;
  createdAt: string;
}

export interface GuideConnection {
  id: string;
  guideId: string;
  guideUserId: string;
  guideName?: string;
  companyName?: string;
  travelerUserId: string;
  travelerName: string;
  travelerEmail: string;
  destination?: string;
  status: 'pending' | 'accepted' | 'declined' | 'cancelled';
  createdAt: string;
  updatedAt: string;
}

export interface RealPlaceItem {
  id: string;
  name: string;
  category: 'food' | 'hotel' | 'hospital' | 'pharmacy' | 'shopping' | 'attraction' | 'bank' | 'fuel' | 'cafe' | 'transit' | 'other';
  categoryLabel: string;
  address: string;
  lat: number;
  lng: number;
  distanceKm?: number;
  googleMapsUrl: string;
  typeTags?: string[];
  phone?: string;
  website?: string;
}

export interface AILocalGuideMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  places?: RealPlaceItem[];
  detectedCategory?: string;
  detectedLocationName?: string;
  coordsUsed?: { lat: number; lng: number };
  timestamp: string;
}

export interface ChatLocationData {
  type: 'static' | 'live';
  latitude: number;
  longitude: number;
  address?: string;
  durationMinutes?: number;
  expiresAt?: string;
  isActive?: boolean;
  sessionId?: string;
}

export interface ChatMessage {
  id: string;
  tripId: string;
  senderId: string;
  senderEmail: string;
  senderName: string;
  message: string;
  locationData?: ChatLocationData;
  createdAt: string;
}



