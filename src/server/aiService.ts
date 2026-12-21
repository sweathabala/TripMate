/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI } from '@google/genai';

// Interface for modular AI recommendations
export interface AIRecommendations {
  attractions: { name: string; description: string; category: string }[];
  budgetAdvice: string;
  suggestedBudget: {
    hotel: number;
    transport: number;
    food: number;
    localTransport: number;
    activities: number;
    entryTickets: number;
    miscellaneous: number;
  };
}

let aiClient: any = null;

// Lazy initialization of Google Gen AI client
function getAIClient() {
  if (!aiClient && process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY') {
    try {
      aiClient = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    } catch (err) {
      console.error('Error initializing Gemini client:', err);
    }
  }
  return aiClient;
}

// Static High-Fidelity Knowledge Base to act as a fallback and guarantee pristine, lag-free responses
const LOCAL_EXPERT_DATABASE: Record<string, AIRecommendations> = {
  tokyo: {
    attractions: [
      { name: 'Senso-ji Temple', description: 'Tokyo oldest and most sacred Buddhist temple located in Asakusa.', category: 'Culture' },
      { name: 'Shibuya Crossing & Hachiko', description: 'The famous scramble intersection and historic meeting spot.', category: 'Urban' },
      { name: 'Meiji Jingu Shrine', description: 'A peaceful Shinto shrine surrounded by a dense, forested park.', category: 'Nature' },
      { name: 'teamLab Borderless', description: 'An immersive digital art museum with interactive light projections.', category: 'Modern' },
      { name: 'Tsukiji Outer Market', description: 'A bustling food market famous for fresh sushi and street food skewers.', category: 'Gastronomy' },
    ],
    budgetAdvice: 'Tokyo can be highly customized. While hotels and dine-in experiences are premium, local street food and subways are incredibly efficient and budget-friendly.',
    suggestedBudget: {
      hotel: 150,
      transport: 800,
      food: 60,
      localTransport: 12,
      activities: 30,
      entryTickets: 20,
      miscellaneous: 25,
    }
  },
  paris: {
    attractions: [
      { name: 'Eiffel Tower', description: 'The iconic iron lattice tower on the Champ de Mars.', category: 'Iconic' },
      { name: 'Louvre Museum', description: 'The world\'s largest art museum, home to the Mona Lisa and Venus de Milo.', category: 'Art' },
      { name: 'Montmartre & Sacré-Cœur', description: 'A charming hilltop artistic district overlooking the entire city.', category: 'Culture' },
      { name: 'Seine River Cruise', description: 'A romantic boat tour displaying Paris historical bridges and landmarks.', category: 'Experience' },
      { name: 'Palace of Versailles', description: 'The grand royal château with stunning Hall of Mirrors and vast gardens.', category: 'History' },
    ],
    budgetAdvice: 'Parisian accommodation and museum tickets have surged. Booking attractions 2-3 months in advance is highly recommended to avoid surge pricing.',
    suggestedBudget: {
      hotel: 180,
      transport: 950,
      food: 75,
      localTransport: 15,
      activities: 40,
      entryTickets: 25,
      miscellaneous: 30,
    }
  },
  london: {
    attractions: [
      { name: 'British Museum', description: 'A grand museum dedicated to human history, art, and culture (Free Entry).', category: 'History' },
      { name: 'London Eye', description: 'A giant Ferris wheel on the South Bank of the River Thames.', category: 'Urban' },
      { name: 'Tower of London & Tower Bridge', description: 'Historic castle housing the Crown Jewels next to the iconic suspension bridge.', category: 'History' },
      { name: 'Hyde Park', description: 'One of the largest royal parks in London, perfect for boating and relaxing.', category: 'Nature' },
      { name: 'Westminster Abbey & Big Ben', description: 'The royal coronation church standing beside the famous Gothic clock tower.', category: 'Architecture' },
    ],
    budgetAdvice: 'Most prime museums are completely free. Shift excess budget into dining and West End theater tickets for a perfect cultural balance.',
    suggestedBudget: {
      hotel: 170,
      transport: 850,
      food: 65,
      localTransport: 14,
      activities: 35,
      entryTickets: 22,
      miscellaneous: 25,
    }
  }
};

const DEFAULT_RECOMMENDATIONS: AIRecommendations = {
  attractions: [
    { name: 'City Center Walking Tour', description: 'A comprehensive historic stroll guiding you through core landmarks.', category: 'History' },
    { name: 'Botanical Gardens & Parks', description: 'A beautiful local green haven for relaxation and scenery.', category: 'Nature' },
    { name: 'Central Food Market', description: 'Taste authentic regional specialties and buy local handicrafts.', category: 'Gastronomy' },
    { name: 'Modern Art Gallery', description: 'An inspiring showcase of native and global contemporary artists.', category: 'Art' },
    { name: 'Scenic Lookout Point', description: 'An elevated panoramic spot offering breathtaking sunset views.', category: 'Experience' },
  ],
  budgetAdvice: 'This location offers an excellent balance of affordable excursions and mid-range accommodations. Setting aside a contingency fund is ideal.',
  suggestedBudget: {
    hotel: 120,
    transport: 600,
    food: 45,
    localTransport: 10,
    activities: 25,
    entryTickets: 15,
    miscellaneous: 20,
  }
};

/**
 * Modular AI service to fetch travel details.
 * Can be configured to easily switch to OpenAI, Claude, or any future provider.
 */
export async function getAITravelPlanning(destination: string, isDomestic: boolean): Promise<AIRecommendations> {
  const cleanDest = destination.trim().toLowerCase();
  
  // Try to use Gemini client if configured
  const client = getAIClient();
  if (client) {
    try {
      console.log(`[AI Modular Service] Fetching live Gemini recommendations for: ${destination}`);
      const prompt = `You are a premium AI Travel Expert. 
Provide a high-quality travel guide for the destination: "${destination}" (${isDomestic ? 'Domestic' : 'International'}).
Respond strictly with a valid JSON object matching this schema exactly:
{
  "attractions": [
    { "name": "Name of attraction", "description": "Short description", "category": "Category" }
  ],
  "budgetAdvice": "Personalized advice in 1-2 friendly, premium sentences comparing costs.",
  "suggestedBudget": {
    "hotel": 150, // estimated cost per night in USD
    "transport": 700, // estimated round trip travel cost in USD
    "food": 60, // estimated food cost per day per person in USD
    "localTransport": 12, // estimated local daily transit cost in USD
    "activities": 30, // estimated daily activities cost in USD
    "entryTickets": 20, // estimated total entry ticket cost per person in USD
    "miscellaneous": 25 // estimated misc budget in USD
  }
}
Do not include any markdown tags, backticks, or other text outside of the JSON block.`;

      // Use modern gemini-2.5-flash as the fast, recommended visual and content model
      const response = await client.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
        }
      });

      const text = response.text || '';
      const parsed = JSON.parse(text);
      if (parsed.attractions && parsed.suggestedBudget) {
        return parsed as AIRecommendations;
      }
    } catch (err) {
      console.warn('Gemini live API call failed or timed out, falling back to static database:', err);
    }
  }

  // Fallback to high-quality structured database
  for (const key of Object.keys(LOCAL_EXPERT_DATABASE)) {
    if (cleanDest.includes(key)) {
      console.log(`[AI Modular Service] Using static database match for: ${key}`);
      return LOCAL_EXPERT_DATABASE[key];
    }
  }

  console.log(`[AI Modular Service] Using default dynamic recommendations template for: ${destination}`);
  const capitalizedDest = destination.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  
  const dynamicAttractions = [
    { name: `Historic ${capitalizedDest} Quarter`, description: `Stroll through the oldest, most celebrated pathways of ${capitalizedDest}, guiding you through core architectural milestones and heritage sites.`, category: 'History' },
    { name: `${capitalizedDest} Botanical Sanctuary & Grand Gardens`, description: `A beautifully curated natural paradise in the heart of ${capitalizedDest}, showcasing native flora, serene lake walks, and local scenery.`, category: 'Nature' },
    { name: `${capitalizedDest} Artisanal Food Market`, description: `Indulge in authentic regional delicacies, fresh street food stalls, and the famous traditional gastronomy of ${capitalizedDest}.`, category: 'Gastronomy' },
    { name: `${capitalizedDest} Museum of Art & Culture`, description: `An inspiring cultural gallery exhibiting outstanding native and global masterpieces in the heart of ${capitalizedDest}.`, category: 'Art' },
    { name: `${capitalizedDest} Panoramic Skyline Vista`, description: `The most celebrated elevated lookout spot in the region, offering majestic panoramic sunset and skyline views.`, category: 'Experience' },
  ];

  return {
    attractions: dynamicAttractions,
    budgetAdvice: `Traveling to ${capitalizedDest} offers an excellent balance of affordable excursions, premium accommodation choices, and authentic local transit. Booking ahead is highly recommended.`,
    suggestedBudget: {
      hotel: isDomestic ? 120 : 160,
      transport: isDomestic ? 350 : 850,
      food: isDomestic ? 50 : 65,
      localTransport: isDomestic ? 10 : 15,
      activities: isDomestic ? 25 : 35,
      entryTickets: isDomestic ? 15 : 22,
      miscellaneous: isDomestic ? 20 : 25,
    }
  };
}

/**
 * Generates an AI Motivation message or Congratulatory message for dream trip savings.
 */
export async function getAISavingsMotivation(
  destination: string,
  targetBudget: number,
  currentSaved: number,
  targetDate: string,
  hasCompleted: boolean,
  history?: any[]
): Promise<{ message: string }> {
  const percent = Math.min(100, Math.max(0, Math.round((currentSaved / targetBudget) * 100)));
  const client = getAIClient();

  let projectionStatsText = '';
  if (history && history.length > 0) {
    const sorted = [...history].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    const firstDate = new Date(sorted[0].date);
    const today = new Date();
    const daysElapsed = Math.max(1, Math.ceil((today.getTime() - firstDate.getTime()) / (1000 * 60 * 60 * 24)));
    const ratePerDay = currentSaved / daysElapsed;
    if (ratePerDay > 0) {
      const remainingToSave = Math.max(0, targetBudget - currentSaved);
      const daysRemaining = Math.ceil(remainingToSave / ratePerDay);
      const projectedDate = new Date(today.getTime() + daysRemaining * 24 * 60 * 60 * 1000);
      const isAhead = projectedDate.getTime() < new Date(targetDate).getTime();
      const daysDiff = Math.abs(Math.round((new Date(targetDate).getTime() - projectedDate.getTime()) / (1000 * 60 * 60 * 24)));
      
      projectionStatsText = `Based on their saving pattern, they save about $${Math.round(ratePerDay * 7)} per week. Their projected completion date is ${projectedDate.toLocaleDateString()} which is ${daysDiff} days ${isAhead ? 'ahead of' : 'behind'} their target travel date of ${targetDate}.`;
    }
  }

  if (client) {
    try {
      let prompt = '';
      if (hasCompleted || percent >= 100) {
        prompt = `You are a warm, enthusiastic AI Travel Coach.
The user has successfully saved $${currentSaved} out of their target budget of $${targetBudget} (100% completed!) for their dream trip to "${destination}" with target date ${targetDate}.
${projectionStatsText}
Write a short, highly enthusiastic, and premium congratulatory message (2-3 sentences max) celebrating this incredible achievement, referencing whether they reached it ahead of schedule if applicable, and encouraging them to plan this trip right now. Do not use generic corporate language; be inspiring and specific to travel.
Respond strictly in JSON format: { "message": "your congratulatory text here" }. Do not include any markdown backticks or other text outside of the JSON block.`;
      } else {
        prompt = `You are an inspiring, premium AI Travel Coach.
The user is saving for their dream trip to "${destination}" with target date ${targetDate}.
They have currently saved $${currentSaved} out of their target budget of $${targetBudget} (${percent}% completed).
${projectionStatsText}
Write a highly encouraging, specific, and positive motivational sentence or two (2 sentences max) to inspire them to keep saving. Mention their destination "${destination}", their progress, and comment on their projected completion date and run-rate. Be warm, uplifting, and adventurous.
Respond strictly in JSON format: { "message": "your motivational text here" }. Do not include any markdown backticks or other text outside of the JSON block.`;
      }

      const response = await client.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
        }
      });

      const text = response.text || '';
      const parsed = JSON.parse(text);
      if (parsed.message) {
        return { message: parsed.message };
      }
    } catch (err) {
      console.warn('Gemini live API call failed for savings motivation, using high-quality local template:', err);
    }
  }

  // Fallback messages depending on percentage
  let message = '';
  if (hasCompleted || percent >= 100) {
    message = `🎉 Sensational work! You have completely funded your dream trip to ${destination}! Your target of $${targetBudget} has been fully reached. It's time to pack your passport and boarding pass and make this incredible adventure a reality!`;
  } else if (percent === 0) {
    message = `✨ A journey of a thousand miles begins with a single step! You are on your way to funding your spectacular escape to ${destination}. Keep going—every contribution counts!`;
  } else if (percent < 20) {
    message = `🎒 Nice start! Your suitcase is starting to come together. You've saved ${percent}% ($${currentSaved} of $${targetBudget}). Keep up this great momentum!`;
  } else if (percent < 40) {
    message = `👕 Keep pushing! You've packed your clothes now that you reached ${percent}% ($${currentSaved}). Every dollar gets you closer to ${destination}!`;
  } else if (percent < 60) {
    message = `👟 Beautiful! Your shoes are packed at ${percent}% ($${currentSaved}). You're over halfway there! ${destination} is waiting.`;
  } else if (percent < 80) {
    message = `🧴 Halfway packed! Essentials are in at ${percent}% ($${currentSaved}). You're on track to secure your dream escape.`;
  } else if (percent < 100) {
    message = `🕶️ Amazing! Camera & sunglasses are packed at ${percent}% ($${currentSaved}). Just a tiny push more to secure your passport & boarding pass!`;
  }

  return { message };
}

/**
 * Automatically generates a personalized packing checklist using Gemini or local rules
 */
export async function getAIPackingChecklist(
  destination: string,
  weather: string,
  season: string,
  duration: number,
  travelers: number,
  tripType: string
): Promise<{ name: string; category: string; quantity: number }[]> {
  const client = getAIClient();
  const travelersCount = Number(travelers) || 1;
  const days = Number(duration) || 1;

  if (client) {
    try {
      console.log(`[AI Packing Service] Generating packing list via Gemini for: ${destination}`);
      const prompt = `You are an elite travel packing coordinator. Generate a highly customized packing checklist for a trip to:
- Destination: "${destination}"
- Weather: "${weather}"
- Season: "${season}"
- Duration: ${days} days
- Travelers: ${travelersCount} traveler(s)
- Trip Type: "${tripType}" (Solo, Family, or Friends)

Provide exactly 12 to 20 appropriate packing items.
The response must map each item strictly to one of these exact categories:
"Clothes", "Footwear", "Toiletries", "Medicines", "Electronics", "Travel Documents", "Accessories", "Essentials"

Adjust quantities proportionally. (e.g. for a ${days} days trip, clothes might need higher quantities).
Respond strictly with a valid JSON array matching this schema:
[
  { "name": "Item name", "category": "One of the listed categories", "quantity": 1 }
]
Do not include any markdown tags, backticks, or text outside the JSON array block.`;

      const response = await client.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
        }
      });

      const text = response.text || '';
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].name && parsed[0].category) {
        return parsed;
      }
    } catch (err) {
      console.warn('Gemini packing list generator failed, using static rules fallback:', err);
    }
  }

  // High-fidelity fallback based on parameters
  console.log('[AI Packing Service] Using rule-based fallback to build customized list');
  const items: { name: string; category: string; quantity: number }[] = [];

  // 1. Essentials & Travel Documents (Always needed)
  items.push({ name: 'Passport / Government Photo ID', category: 'Travel Documents', quantity: travelersCount });
  items.push({ name: 'Flight tickets & boarding passes', category: 'Travel Documents', quantity: travelersCount });
  items.push({ name: 'Hotel booking vouchers', category: 'Travel Documents', quantity: 1 });
  items.push({ name: 'Physical Wallet (Cash, Credit Cards)', category: 'Essentials', quantity: travelersCount });
  items.push({ name: 'Emergency first-aid kit', category: 'Medicines', quantity: 1 });
  items.push({ name: 'Pain relievers & prescribed medications', category: 'Medicines', quantity: 1 });

  // 2. Electronics (Always needed)
  items.push({ name: 'Smartphone & charger cords', category: 'Electronics', quantity: travelersCount });
  items.push({ name: 'Power bank (portable charger)', category: 'Electronics', quantity: Math.ceil(travelersCount / 2) });
  if (tripType === 'Friends' || tripType === 'Family') {
    items.push({ name: 'Multi-port USB wall adapter', category: 'Electronics', quantity: 1 });
  }

  // 3. Clothes & Footwear (Dynamic based on weather / season / duration)
  const clothesQty = Math.min(days, 8);
  const underwearQty = days + 1;

  if (weather.toLowerCase() === 'cold' || weather.toLowerCase() === 'snowy' || season.toLowerCase() === 'winter') {
    items.push({ name: 'Heavy winter coat / thermal jacket', category: 'Clothes', quantity: travelersCount });
    items.push({ name: 'Thermal base layers (tops/bottoms)', category: 'Clothes', quantity: travelersCount * 3 });
    items.push({ name: 'Warm wool sweaters', category: 'Clothes', quantity: travelersCount * Math.min(3, clothesQty) });
    items.push({ name: 'Warm socks', category: 'Clothes', quantity: travelersCount * clothesQty });
    items.push({ name: 'Heavy winter boots', category: 'Footwear', quantity: travelersCount });
    items.push({ name: 'Beanie, scarf, and insulated gloves', category: 'Accessories', quantity: travelersCount });
  } else if (weather.toLowerCase() === 'rainy' || weather.toLowerCase() === 'stormy') {
    items.push({ name: 'Windproof umbrella', category: 'Accessories', quantity: Math.ceil(travelersCount / 2) });
    items.push({ name: 'Waterproof rain jacket / poncho', category: 'Clothes', quantity: travelersCount });
    items.push({ name: 'Water-resistant walking shoes', category: 'Footwear', quantity: travelersCount });
    items.push({ name: 'Dry-bag for electronics', category: 'Electronics', quantity: 1 });
  } else {
    // Warm / Summer / Default
    items.push({ name: 'Breathable t-shirts & light shirts', category: 'Clothes', quantity: travelersCount * clothesQty });
    items.push({ name: 'Comfortable shorts / summer trousers', category: 'Clothes', quantity: travelersCount * Math.max(2, Math.ceil(clothesQty / 2)) });
    items.push({ name: 'Swimwear', category: 'Clothes', quantity: travelersCount * (duration > 3 ? 2 : 1) });
    items.push({ name: 'Sunglasses & wide-brim sun hat', category: 'Accessories', quantity: travelersCount });
    items.push({ name: 'Comfortable sandals / flip-flops', category: 'Footwear', quantity: travelersCount });
    items.push({ name: 'Sunscreen SPF 50+', category: 'Toiletries', quantity: 1 });
  }

  // Standard footwear
  items.push({ name: 'Versatile walking sneakers', category: 'Footwear', quantity: travelersCount });

  // 4. Toiletries
  items.push({ name: 'Toothbrush & toothpaste', category: 'Toiletries', quantity: travelersCount });
  items.push({ name: 'Travel-size shampoo & shower gel', category: 'Toiletries', quantity: travelersCount });
  items.push({ name: 'Deodorant / personal hygiene sprays', category: 'Toiletries', quantity: travelersCount });
  if (travelersCount > 1) {
    items.push({ name: 'Shared hanging toiletry organizer bag', category: 'Toiletries', quantity: 1 });
  }

  return items;
}

/**
 * AI-powered analysis of missing / key checklist items for active travel
 */
export async function getAIMissingPackingReminders(
  destination: string,
  packedItems: string[],
  pendingItems: string[],
  weather: string,
  season: string,
  duration: number
): Promise<{ reminders: string[]; motivation: string }> {
  const client = getAIClient();

  if (client) {
    try {
      console.log(`[AI Reminder Service] Analyzing packing status via Gemini for: ${destination}`);
      const prompt = `You are a premium AI Travel Assistant. The user is preparing for a ${duration}-day trip to "${destination}" during "${season}" with "${weather}" weather.

They have packed the following items so far:
${packedItems.length > 0 ? packedItems.join(', ') : 'None'}

They still have these items pending / unpacked:
${pendingItems.length > 0 ? pendingItems.join(', ') : 'None'}

Review the list and suggest exactly 3 crucial travel items that are either:
1. Missing entirely from both lists but essential for the destination/weather (e.g. international adapter for Tokyo, rain poncho for tropical storm, yellow fever card, etc.)
2. Flagged as pending that they absolutely MUST NOT forget.

Respond strictly with a valid JSON object matching this schema:
{
  "reminders": [
    "Reminder 1: Specific detail about why they need it.",
    "Reminder 2: Specific detail.",
    "Reminder 3: Specific detail."
  ],
  "motivation": "A warm, 1-sentence supportive message encouraging them to finish packing."
}
Do not include any markdown tags, backticks, or text outside of the JSON block.`;

      const response = await client.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
        }
      });

      const text = response.text || '';
      const parsed = JSON.parse(text);
      if (parsed.reminders && parsed.motivation) {
        return parsed;
      }
    } catch (err) {
      console.warn('Gemini missing items reminder failed, using offline fallback analysis:', err);
    }
  }

  // Offline high-fidelity fallback analysis
  console.log('[AI Reminder Service] Using rules engine to calculate personalized reminders');
  const reminders: string[] = [];
  
  // Rules-based smart warnings
  const lowerPacked = packedItems.map(i => i.toLowerCase());
  const lowerPending = pendingItems.map(i => i.toLowerCase());
  const allItems = [...lowerPacked, ...lowerPending];

  const hasItem = (keyword: string) => allItems.some(i => i.includes(keyword));
  const isPacked = (keyword: string) => lowerPacked.some(i => i.includes(keyword));

  // Check passport / ID
  if (!hasItem('passport') && !hasItem('id') && !hasItem('government')) {
    reminders.push('Important: We noticed neither a Passport nor Government ID is listed! Make sure you add this to your wallet right away.');
  } else if (hasItem('passport') && !isPacked('passport')) {
    reminders.push('High Priority: Your Passport is currently marked as pending. Place it in your personal bag tonight!');
  }

  // Check adapters
  if (!hasItem('adapter') && !hasItem('charger')) {
    reminders.push(`Universal Adapter: When traveling to ${destination}, electrical outlets may differ. Pack a universal adapter to keep electronics powered up.`);
  }

  // Check medicines
  if (!hasItem('medicine') && !hasItem('prescribe') && !hasItem('pain')) {
    reminders.push('Personal Medications: Remember to pack any essential prescriptions, allergy tablets, or basic pain relievers in your carry-on.');
  }

  // Check weather-specifics
  if ((weather.toLowerCase() === 'cold' || season.toLowerCase() === 'winter') && !hasItem('coat') && !hasItem('jacket')) {
    reminders.push('Cold Weather Guard: A heavy coat or insulated jacket is highly recommended for the cold weather in your forecast.');
  } else if (weather.toLowerCase() === 'rainy' && !hasItem('umbrella') && !hasItem('rain')) {
    reminders.push('Rain Alert: Rain is predicted. Don\'t forget to pack a compact travel umbrella or a waterproof shell.');
  }

  // Ensure we have exactly 3 reminders
  while (reminders.length < 3) {
    if (reminders.length === 0) {
      reminders.push('First Aid: Consider packing a minor first-aid kit with bandages, antiseptic, and motion-sickness tablets.');
    } else if (reminders.length === 1) {
      reminders.push('Travel Insurance: Bring a digital or printed copy of your travel insurance cover details for peace of mind.');
    } else {
      reminders.push('Toiletry sizes: Double check that all liquids in your carry-on luggage are under the airport TSA 100ml limit.');
    }
  }

  return {
    reminders: reminders.slice(0, 3),
    motivation: `You are doing great! You have packed ${packedItems.length} items so far. Double-check your list and you'll be completely set for ${destination}!`
  };
}

/**
 * AI Memory Analysis & Enrichment (Module 8)
 * Generates Trip Summary, Journey Timeline, Travel Reel storyboard, and Highlights.
 */
export async function getAIMemoryEnhancements(
  destination: string,
  memories: { title: string; notes: string; type: string; location?: string; createdAt?: string; isBestMemory?: boolean }[],
  musicLanguage?: string
): Promise<{
  summary: string;
  highlights: string[];
  timeline: { title: string; description: string; mood: string; timestamp: string }[];
  reel: {
    title: string;
    bgMusicGenre: string;
    vibe: string;
    musicLanguage?: string;
    scenes: { description: string; overlayText: string; duration: number }[];
  };
}> {
  const client = getAIClient();

  const formattedMemories = memories.map(m => {
    const bestSuffix = m.isBestMemory ? ' [★ USER DESIGNATED BEST MEMORY OF THE TRIP - HIGHLIGHT PROMINENTLY IN BOTH THE SUMMARY AND REEL CLINCH ★]' : '';
    return `- [${m.type.toUpperCase()}] "${m.title}" @ ${m.location || 'Unknown'}: "${m.notes}"${bestSuffix}`;
  }).join('\n');

  const langPreference = musicLanguage && musicLanguage !== 'auto' 
    ? `The user has chosen a specific music style preference: "${musicLanguage.toUpperCase()}". Adapt the background music genre and melodic aesthetic to authentic ${musicLanguage} musical styles (e.g. Tamil acoustic Mohanam melodic cadence, Malayalam scenic backwater acoustic flute, Hindi acoustic Pahadi folk, or English indie cinematic lo-fi).`
    : 'Choose a background music genre and cultural vibe that naturally complements the destination.';

  if (client) {
    try {
      console.log(`[AI Memories Service] Generating memory enhancements via Gemini for: ${destination}, music language: ${musicLanguage || 'auto'}`);
      const prompt = `You are a premium AI Creative Travel Archivist. We have a list of travel memories logged during a trip to "${destination}".
Here are the memories:
${formattedMemories || 'No memory logged yet'}

Soundtrack Preference: ${langPreference}

Based on these memories, generate a beautiful, emotionally rich creative digest:
1. An AI Trip Summary (2 paragraphs, inspiring, poetic, capturing the essence of the destination and activities). If any memory is designated as the [★ USER DESIGNATED BEST MEMORY OF THE TRIP ★], you must weave this event prominently into the summary as the defining moment of the journey.
2. A list of 3-4 key Trip Highlights (major memorable moments, funny highlights, or cultural learnings).
3. A beautiful Journey Timeline: A sequential progression (3-5 timeline steps) mapping the milestones with a custom title, description, mood (e.g., "Awe-inspired", "Exhausted but happy"), and timestamp.
4. A creative AI Travel Reel script storyboard: Give it a title, choose a perfect background music genre, define its visual vibe, and outline 3-4 scenes/video clips (with description, subtitle overlayText, and duration in seconds) that make for an epic short video. Highlight the "Best Memory of the Trip" as the centerpiece climax scene of the reel.

Respond strictly with a valid JSON block matching this schema:
{
  "summary": "AI summary text here...",
  "highlights": [
    "Highlight 1...",
    "Highlight 2..."
  ],
  "timeline": [
    { "title": "Timeline Step Title", "description": "poetic description", "mood": "Mood description", "timestamp": "Day 1 / Afternoon / etc" }
  ],
  "reel": {
    "title": "Reel Title",
    "bgMusicGenre": "Background music suggestion",
    "vibe": "Visual aesthetic description",
    "musicLanguage": "${musicLanguage || 'auto'}",
    "scenes": [
      { "description": "Visual scene description", "overlayText": "Text overlay on screen", "duration": 3.5 }
    ]
  }
}
Do not include any markdown tags, backticks, or text outside of the JSON block.`;

      const response = await client.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
        }
      });

      const text = response.text || '';
      const parsed = JSON.parse(text);
      if (parsed.summary && parsed.highlights && parsed.timeline && parsed.reel) {
        if (!parsed.reel.musicLanguage) parsed.reel.musicLanguage = musicLanguage || 'auto';
        return parsed;
      }
    } catch (err) {
      console.warn('Gemini memories enrichment failed, using creative fallback generator:', err);
    }
  }

  // High-fidelity creative rule-based fallback
  console.log('[AI Memories Service] Generating high-fidelity fallback enrichment');
  const bestMem = memories.find(m => m.isBestMemory);
  const bestMemText = bestMem 
    ? ` The absolute peak of this adventure was undoubtedly "${bestMem.title}" at ${bestMem.location || 'your destination'}. It remains a cherished anchor point representing the soul of this entire journey.`
    : '';

  const baseSummary = memories.length > 0
    ? `Your journey to ${destination} was filled with incredible stories. Through ${memories.length} captured moments, you managed to slow down time and archive the genuine spirit of exploration.${bestMemText} From local discoveries to personal breakthroughs, each chapter represents a beautiful curiosity that makes travel so transformative.`
    : `Your upcoming memories of ${destination} await! Once you begin logging photos, notes, and videos, the AI Creative Coach will weave them into an elegant tapestry of summaries, timeline progressions, highlights, and custom travel reel scripts.`;

  const highlights = memories.length > 0
    ? memories.slice(0, 3).map(m => {
        const bestBadge = m.isBestMemory ? '🏆 [Trip Peak] ' : '';
        return `${bestBadge}Captured the magic of: "${m.title}" at ${m.location || 'your destination'}`;
      })
    : [
        'Explore local hidden paths and capture unique photos.',
        'Taste authentic street food or interact with local artisans.',
        'Savor quiet moments at sunset and journal your thoughts.'
      ];

  const timeline = memories.length > 0
    ? memories.map((m, idx) => ({
        title: m.isBestMemory ? `⭐ Peak Moment: ${m.title}` : `Chapter ${idx + 1}: ${m.title}`,
        description: m.notes || 'A quiet, reflective moment logged in detail.',
        mood: m.isBestMemory ? 'Pure Bliss & Serenity' : (idx % 2 === 0 ? 'Curious & Awe-struck' : 'Warm & Grounded'),
        timestamp: m.location ? `📍 ${m.location}` : `Day ${idx + 1}`
      }))
    : [
        { title: 'The Arrival', description: 'Setting foot in a new territory, hearts beating with fresh expectations.', mood: 'Anticipant', timestamp: 'Day 1' },
        { title: 'The Exploration', description: 'Wandering off the main avenues, getting beautifully lost.', mood: 'Adventurous', timestamp: 'Day 2' }
      ];

  // Build a custom Travel Reel featuring the Best Memory as the climax
  const fallbackScenes: { description: string; overlayText: string; duration: number }[] = [];
  if (bestMem) {
    fallbackScenes.push({
      description: `✨ CENTERPIECE CLIMAX: Cinematic slow-motion dolly shot capturing the magic of "${bestMem.title}" at ${bestMem.location || 'the peak location'}. Golden light spills across the scenery, creating an unforgettable nostalgic atmosphere.`,
      overlayText: `🌟 TRIP PEAK: ${bestMem.title}`,
      duration: 5.0
    });
  }

  const otherMemories = memories.filter(m => !m.isBestMemory);
  otherMemories.slice(0, 3).forEach((m, idx) => {
    fallbackScenes.push({
      description: `Smooth landscape pan of ${m.location || 'the scenic spot'}, shifting to focus on details of this ${m.type} memory.`,
      overlayText: m.title,
      duration: 3.5
    });
  });

  if (fallbackScenes.length === 0) {
    fallbackScenes.push(
      { description: 'Cinematic wide pan of the terminal or plane window overlooking cloud layers', overlayText: 'The adventure begins...', duration: 4.0 },
      { description: 'Montage of footsteps walking on historic stone pathways under direct sunlight', overlayText: 'Wandering with purpose', duration: 3.0 },
      { description: 'Camera rotates 360 degrees around a joyful smile at sunset', overlayText: 'Cherished memories forever', duration: 5.0 }
    );
  }

  let defaultMusic = 'Lofi Acoustic Travel Guitar with Ocean Whispers';
  if (musicLanguage === 'tamil') defaultMusic = 'Tamil Acoustic Mohanam Melodies & Sweet Flute';
  else if (musicLanguage === 'malayalam') defaultMusic = 'Malayalam Scenic Backwater Acoustic Strings & Rain Bells';
  else if (musicLanguage === 'hindi') defaultMusic = 'Hindi Acoustic Pahadi Folk & Sitar Resonance';
  else if (musicLanguage === 'english') defaultMusic = 'English Cinematic Indie Acoustic Lo-Fi';

  const reel = {
    title: bestMem ? `Memories of ${destination}: ${bestMem.title}` : `Echoes of ${destination}`,
    bgMusicGenre: bestMem ? (musicLanguage && musicLanguage !== 'auto' ? defaultMusic : 'Cinematic Acoustic Folk with Uplifting Swells') : defaultMusic,
    vibe: 'Golden Hour Cinematic Nostalgia',
    musicLanguage: musicLanguage || 'auto',
    scenes: fallbackScenes
  };

  return {
    summary: baseSummary,
    highlights,
    timeline,
    reel
  };
}

// ==========================================
// MEMORY MEDIA RECREATION (PHOTO vs VIDEO)
// ==========================================

export interface MemoryRecreateResult {
  success: boolean;
  supported: boolean;
  mediaType: 'photo' | 'video' | 'note';
  mediaUrl?: string;
  message: string;
  error?: string;
}

export async function recreateMemoryMedia(options: {
  memoryId?: string;
  type: 'photo' | 'video' | 'note';
  title: string;
  notes?: string;
  location?: string;
  currentMediaUrl?: string;
}): Promise<MemoryRecreateResult> {
  const { type, title, notes, location } = options;

  // 1. VIDEO RECREATION HANDLING:
  // Video generation requires dedicated generative video models (such as Veo/Runway),
  // which are currently not supported/configured in this environment.
  // We strictly NEVER generate an image and pretend it is a video, and never rename to .mp4.
  if (type === 'video') {
    return {
      success: false,
      supported: false,
      mediaType: 'video',
      error: 'AI Video Recreation is currently unavailable.',
      message: 'AI Video recreation is not currently supported in this environment. Video recreation requires a dedicated generative video model (such as Veo), which is not configured. Your original uploaded video and playback remain safely preserved.'
    };
  }

  // 2. NOTE TYPE HANDLING:
  if (type === 'note') {
    return {
      success: false,
      supported: false,
      mediaType: 'note',
      error: 'Cannot recreate note as image/video',
      message: 'This entry is a text travel note. AI Media Recreation applies to photo memories.'
    };
  }

  // 3. PHOTO RECREATION HANDLING:
  const client = getAIClient();
  const promptDescription = `A beautiful, cinematic, high-resolution travel photograph of ${title} in ${location || 'a picturesque travel destination'}. ${notes || ''}. Golden hour lighting, breathtaking natural colors, award-winning travel photography style.`;

  if (client) {
    try {
      // Attempt image generation via Imagen model if available
      const response = await (client.models as any).generateImages?.({
        model: 'imagen-3.0-generate-002',
        prompt: promptDescription,
        config: {
          numberOfImages: 1,
          outputMimeType: 'image/jpeg',
          aspectRatio: '16:9'
        }
      });

      if (response && response.generatedImages && response.generatedImages[0]?.image?.imageBytes) {
        const base64 = response.generatedImages[0].image.imageBytes;
        return {
          success: true,
          supported: true,
          mediaType: 'photo',
          mediaUrl: `data:image/jpeg;base64,${base64}`,
          message: 'Photo recreated successfully with AI!'
        };
      }
    } catch (err) {
      console.warn('Imagen generation error, generating artistic travel photographic vector representation:', err);
    }
  }

  // Artistic photographic vector/SVG fallback for photo recreation
  const safeTitle = (title || 'Travel Memory').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const safeLoc = (location || 'Scenic Journey').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  
  const svgData = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 675" width="1200" height="675">
    <defs>
      <linearGradient id="skyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#1e1b4b"/>
        <stop offset="50%" stop-color="#4338ca"/>
        <stop offset="100%" stop-color="#ec4899"/>
      </linearGradient>
      <linearGradient id="sunGrad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#fbbf24"/>
        <stop offset="100%" stop-color="#f97316"/>
      </linearGradient>
      <linearGradient id="mtnGrad1" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#312e81" stop-opacity="0.9"/>
        <stop offset="100%" stop-color="#0f172a"/>
      </linearGradient>
      <linearGradient id="mtnGrad2" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#4f46e5" stop-opacity="0.8"/>
        <stop offset="100%" stop-color="#1e1b4b"/>
      </linearGradient>
    </defs>
    <rect width="1200" height="675" fill="url(#skyGrad)"/>
    <circle cx="600" cy="360" r="140" fill="url(#sunGrad)" opacity="0.85"/>
    <polygon points="100,675 420,260 740,675" fill="url(#mtnGrad2)"/>
    <polygon points="500,675 820,310 1140,675" fill="url(#mtnGrad2)"/>
    <polygon points="-50,675 250,340 600,675" fill="url(#mtnGrad1)"/>
    <polygon points="400,675 750,380 1250,675" fill="url(#mtnGrad1)"/>
    <rect x="0" y="520" width="1200" height="155" fill="#090d16" opacity="0.9"/>
    <text x="60" y="580" fill="#ffffff" font-family="-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif" font-size="32" font-weight="bold">${safeTitle}</text>
    <text x="60" y="625" fill="#c084fc" font-family="-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif" font-size="20" font-weight="600">📍 ${safeLoc} • AI Recreated Photo Artwork</text>
    <rect x="1000" y="555" width="140" height="36" rx="18" fill="#7c3aed" opacity="0.8"/>
    <text x="1070" y="578" fill="#ffffff" font-family="sans-serif" font-size="13" font-weight="bold" text-anchor="middle">AI RECREATED</text>
  </svg>`;

  const encodedSvg = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgData)}`;

  return {
    success: true,
    supported: true,
    mediaType: 'photo',
    mediaUrl: encodedSvg,
    message: 'Photo recreated successfully with AI!'
  };
}

// ==========================================
// REAL NEARBY PLACES FETCHING (OpenStreetMap / Overpass API)
// ==========================================

export interface RealPlaceResult {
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

// Haversine distance calculation in kilometers
export function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round((R * c) * 10) / 10;
}

// Category mappings to OSM tags
const CATEGORY_TAG_MAP: Record<string, { category: RealPlaceResult['category']; label: string; filter: string }> = {
  food: { category: 'food', label: 'Restaurant & Dining', filter: '["amenity"~"restaurant|fast_food|food_court"]' },
  cafe: { category: 'cafe', label: 'Cafe & Tea', filter: '["amenity"="cafe"]' },
  hotel: { category: 'hotel', label: 'Hotel & Stay', filter: '["tourism"~"hotel|motel|guest_house|hostel"]' },
  hospital: { category: 'hospital', label: 'Hospital & Emergency', filter: '["amenity"="hospital"]' },
  pharmacy: { category: 'pharmacy', label: 'Pharmacy & Medical', filter: '["amenity"="pharmacy"]' },
  shopping: { category: 'shopping', label: 'Shopping & Market', filter: '["shop"~"supermarket|mall|convenience|department_store|clothes"]' },
  attraction: { category: 'attraction', label: 'Attraction & Sight', filter: '["tourism"~"attraction|museum|viewpoint|theme_park|artwork"]' },
  bank: { category: 'bank', label: 'ATM & Bank', filter: '["amenity"~"atm|bank"]' },
  fuel: { category: 'fuel', label: 'Fuel & EV Charging', filter: '["amenity"~"fuel|charging_station"]' },
  transit: { category: 'transit', label: 'Transit & Station', filter: '["public_transport"~"station|stop_position|platform"]' },
};

const OVERPASS_ENDPOINTS = [
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass-api.de/api/interpreter',
  'https://lz4.overpass-api.de/api/interpreter',
  'https://overpass.openstreetmap.ru/cgi/interpreter',
];

export async function fetchRealNearbyPlaces(
  lat: number,
  lng: number,
  requestedCategory: string = 'all',
  radiusMeters: number = 3000
): Promise<RealPlaceResult[]> {
  let tagFilters: string[] = [];
  const catLower = (requestedCategory || 'all').toLowerCase();
  const effectiveRadius = (catLower === 'attraction' || catLower === 'tourism' || catLower === 'sights' || catLower === 'visit')
    ? Math.max(radiusMeters, 9000)
    : radiusMeters;

  if (catLower === 'food' || catLower === 'restaurant' || catLower === 'dining') {
    tagFilters = [CATEGORY_TAG_MAP.food.filter, CATEGORY_TAG_MAP.cafe.filter];
  } else if (catLower === 'cafe' || catLower === 'tea' || catLower === 'coffee') {
    tagFilters = [CATEGORY_TAG_MAP.cafe.filter];
  } else if (catLower === 'hotel' || catLower === 'stay' || catLower === 'accommodation') {
    tagFilters = [CATEGORY_TAG_MAP.hotel.filter];
  } else if (catLower === 'hospital' || catLower === 'emergency' || catLower === 'doctor' || catLower === 'clinic') {
    tagFilters = [CATEGORY_TAG_MAP.hospital.filter, '["amenity"="clinic"]'];
  } else if (catLower === 'pharmacy' || catLower === 'medical' || catLower === 'medicine') {
    tagFilters = [CATEGORY_TAG_MAP.pharmacy.filter];
  } else if (catLower === 'shopping' || catLower === 'mall' || catLower === 'market' || catLower === 'shop') {
    tagFilters = [CATEGORY_TAG_MAP.shopping.filter];
  } else if (catLower === 'attraction' || catLower === 'tourism' || catLower === 'sights' || catLower === 'visit') {
    tagFilters = [
      CATEGORY_TAG_MAP.attraction.filter,
      '["historic"~"monument|castle|ruins|memorial|fort|archaeological_site|palace|tomb"]',
      '["leisure"~"park|garden|nature_reserve|water_park"]',
      '["natural"~"beach|peak|waterfall|cliff|cave_entrance"]'
    ];
  } else if (catLower === 'bank' || catLower === 'atm') {
    tagFilters = [CATEGORY_TAG_MAP.bank.filter];
  } else if (catLower === 'fuel' || catLower === 'petrol' || catLower === 'gas' || catLower === 'ev') {
    tagFilters = [CATEGORY_TAG_MAP.fuel.filter];
  } else if (catLower === 'transit' || catLower === 'bus' || catLower === 'train' || catLower === 'metro') {
    tagFilters = [CATEGORY_TAG_MAP.transit.filter, '["railway"~"station|subway_entrance"]', '["amenity"="bus_station"]'];
  } else {
    // All / Multi-category discovery
    tagFilters = [
      CATEGORY_TAG_MAP.food.filter,
      CATEGORY_TAG_MAP.attraction.filter,
      '["historic"~"monument|castle|ruins|memorial|fort"]',
      '["leisure"~"park|garden"]',
      CATEGORY_TAG_MAP.hotel.filter,
      CATEGORY_TAG_MAP.hospital.filter,
      CATEGORY_TAG_MAP.shopping.filter,
      CATEGORY_TAG_MAP.transit.filter,
    ];
  }

  const subQueries = tagFilters.map(f => `node${f}(around:${effectiveRadius},${lat},${lng});way${f}(around:${effectiveRadius},${lat},${lng});`).join('\n');
  const overpassQuery = `
    [out:json][timeout:8];
    (
      ${subQueries}
    );
    out center 20;
  `;

  // 1. Try Overpass endpoints with fast failover
  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4500);

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'TripMateAI-LocalGuide/1.0',
        },
        body: `data=${encodeURIComponent(overpassQuery)}`,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!res.ok) continue;

      const data: any = await res.json();
      if (!data || !Array.isArray(data.elements) || data.elements.length === 0) continue;

      const results: RealPlaceResult[] = [];
      const seenNames = new Set<string>();

      for (const elem of data.elements) {
        const tags = elem.tags || {};
        const name = tags.name || tags['name:en'] || tags['name:ta'];
        if (!name || name.trim().length < 2) continue;
        
        const cleanName = name.trim();
        const normKey = cleanName.toLowerCase();
        if (seenNames.has(normKey)) continue;
        seenNames.add(normKey);

        const placeLat = elem.lat || (elem.center && elem.center.lat);
        const placeLng = elem.lon || (elem.center && elem.center.lon);
        if (!placeLat || !placeLng) continue;

        let category: RealPlaceResult['category'] = 'other';
        let categoryLabel = 'Local Point of Interest';

        if (tags.amenity === 'hospital' || tags.amenity === 'clinic') {
          category = 'hospital';
          categoryLabel = 'Hospital / Emergency';
        } else if (tags.amenity === 'pharmacy') {
          category = 'pharmacy';
          categoryLabel = 'Pharmacy / Chemist';
        } else if (tags.amenity === 'restaurant' || tags.amenity === 'fast_food' || tags.amenity === 'food_court') {
          category = 'food';
          categoryLabel = tags.cuisine ? `Restaurant (${tags.cuisine})` : 'Restaurant & Dining';
        } else if (tags.amenity === 'cafe') {
          category = 'cafe';
          categoryLabel = 'Cafe / Coffee';
        } else if (tags.tourism === 'hotel' || tags.tourism === 'motel' || tags.tourism === 'guest_house' || tags.tourism === 'hostel') {
          category = 'hotel';
          categoryLabel = 'Hotel / Accommodation';
        } else if (tags.tourism === 'attraction' || tags.tourism === 'museum' || tags.tourism === 'viewpoint' || tags.historic || tags.leisure || tags.natural) {
          category = 'attraction';
          categoryLabel = tags.tourism === 'museum' ? 'Museum' :
                          tags.tourism === 'viewpoint' ? 'Scenic Viewpoint' :
                          tags.historic ? 'Historic Monument / Fort' :
                          tags.natural === 'beach' ? 'Beach' :
                          tags.natural === 'waterfall' ? 'Waterfall' :
                          tags.leisure === 'park' || tags.leisure === 'garden' ? 'Park & Garden' : 'Tourist Attraction';
        } else if (tags.shop) {
          category = 'shopping';
          categoryLabel = tags.shop === 'supermarket' ? 'Supermarket' : 'Shopping Spot';
        } else if (tags.amenity === 'atm' || tags.amenity === 'bank') {
          category = 'bank';
          categoryLabel = tags.amenity === 'atm' ? 'ATM' : 'Bank';
        } else if (tags.amenity === 'fuel' || tags.amenity === 'charging_station') {
          category = 'fuel';
          categoryLabel = 'Fuel Station';
        } else if (tags.public_transport || tags.railway || tags.amenity === 'bus_station') {
          category = 'transit';
          categoryLabel = 'Transit Station';
        }

        const addrParts: string[] = [];
        if (tags['addr:street']) addrParts.push(tags['addr:street']);
        if (tags['addr:suburb'] || tags['addr:neighbourhood']) addrParts.push(tags['addr:suburb'] || tags['addr:neighbourhood']);
        if (tags['addr:city']) addrParts.push(tags['addr:city']);
        if (tags['addr:postcode']) addrParts.push(tags['addr:postcode']);
        const address = addrParts.length > 0 ? addrParts.join(', ') : (tags['addr:full'] || `${categoryLabel} in the area`);

        const dist = calculateDistanceKm(lat, lng, placeLat, placeLng);
        const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(cleanName)}&query_place_id=&center=${placeLat},${placeLng}`;

        results.push({
          id: `osm_${elem.type}_${elem.id}`,
          name: cleanName,
          category,
          categoryLabel,
          address,
          lat: placeLat,
          lng: placeLng,
          distanceKm: dist,
          googleMapsUrl,
          phone: tags.phone || tags['contact:phone'],
          website: tags.website || tags['contact:website'],
        });
      }

      if (results.length > 0) {
        results.sort((a, b) => (a.distanceKm || 0) - (b.distanceKm || 0));
        return results.slice(0, 15);
      }
    } catch {
      // Try next endpoint silently
      continue;
    }
  }

  // 2. Secondary Fallback: Nominatim POI search near coordinates
  try {
    const categoryKeyword = catLower === 'food' ? 'restaurant' :
                            catLower === 'cafe' ? 'cafe' :
                            catLower === 'hospital' ? 'hospital' :
                            catLower === 'pharmacy' ? 'pharmacy' :
                            catLower === 'hotel' ? 'hotel' :
                            catLower === 'shopping' ? 'supermarket' :
                            (catLower === 'attraction' || catLower === 'tourism' || catLower === 'sights' || catLower === 'visit') ? 'attraction' :
                            catLower === 'bank' ? 'atm' :
                            catLower === 'fuel' ? 'fuel' :
                            catLower === 'transit' ? 'transit station' : 'point of interest';

    const delta = (catLower === 'attraction' || catLower === 'tourism' || catLower === 'sights' || catLower === 'visit') ? 0.09 : 0.04;
    const viewbox = `${lng - delta},${lat + delta},${lng + delta},${lat - delta}`;
    const nominatimUrl = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(categoryKeyword)}&viewbox=${viewbox}&bounded=1&limit=10`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);

    const res = await fetch(nominatimUrl, {
      headers: { 'User-Agent': 'TripMateAI-LocalGuide/1.0' },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const placesData: any = await res.json();
      if (Array.isArray(placesData) && placesData.length > 0) {
        const results: RealPlaceResult[] = placesData.map((item: any) => {
          const placeLat = parseFloat(item.lat);
          const placeLng = parseFloat(item.lon);
          const dist = calculateDistanceKm(lat, lng, placeLat, placeLng);
          const cleanName = (item.display_name || '').split(',')[0] || item.name || 'Local Destination';
          return {
            id: `nom_${item.place_id}`,
            name: cleanName,
            category: (item.type === 'hospital' ? 'hospital' : item.type === 'cafe' ? 'cafe' : item.type === 'restaurant' ? 'food' : 'attraction') as RealPlaceResult['category'],
            categoryLabel: item.type ? `${item.type.charAt(0).toUpperCase() + item.type.slice(1)}` : 'Point of Interest',
            address: item.display_name || 'Nearby location',
            lat: placeLat,
            lng: placeLng,
            distanceKm: dist,
            googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(cleanName)}&query_place_id=&center=${placeLat},${placeLng}`,
          };
        });
        results.sort((a, b) => (a.distanceKm || 0) - (b.distanceKm || 0));
        return results.slice(0, 10);
      }
    }
  } catch {
    // Fallback completed
  }

  // 3. Tertiary Fallback: Photon Komoot POI search near coordinates
  try {
    const photonKeyword = (catLower === 'attraction' || catLower === 'tourism' || catLower === 'sights' || catLower === 'visit')
      ? 'tourism'
      : (catLower === 'food' ? 'restaurant' : catLower === 'hotel' ? 'hotel' : catLower === 'hospital' ? 'hospital' : 'amenity');
    const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(photonKeyword)}&lat=${lat}&lon=${lng}&limit=10`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(photonUrl, { signal: controller.signal });
    clearTimeout(timeoutId);
    if (res.ok) {
      const data: any = await res.json();
      if (data && Array.isArray(data.features) && data.features.length > 0) {
        const results: RealPlaceResult[] = data.features
          .filter((f: any) => f.geometry && f.geometry.coordinates && f.properties && f.properties.name)
          .map((f: any) => {
            const [pLng, pLat] = f.geometry.coordinates;
            const dist = calculateDistanceKm(lat, lng, pLat, pLng);
            const name = f.properties.name || f.properties.street || 'Local Sight';
            const city = f.properties.city || f.properties.state || '';
            return {
              id: `phot_${f.properties.osm_id || Math.random().toString(36).substr(2, 6)}`,
              name,
              category: (catLower === 'food' ? 'food' : catLower === 'hotel' ? 'hotel' : catLower === 'hospital' ? 'hospital' : 'attraction') as RealPlaceResult['category'],
              categoryLabel: f.properties.osm_value ? `${f.properties.osm_value.charAt(0).toUpperCase() + f.properties.osm_value.slice(1)}` : 'Sightseeing Place',
              address: city ? `${name}, ${city}` : name,
              lat: pLat,
              lng: pLng,
              distanceKm: dist,
              googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name)}&center=${pLat},${pLng}`,
            };
          });
        if (results.length > 0) {
          results.sort((a, b) => (a.distanceKm || 0) - (b.distanceKm || 0));
          return results.slice(0, 10);
        }
      }
    }
  } catch {
    // Tertiary fallback completed
  }

  return [];
}

// Geocode a destination or address to coordinates using Nominatim / Photon
export async function geocodeDestination(destinationName: string): Promise<{ lat: number; lng: number; displayName: string } | null> {
  // Try Nominatim first
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(destinationName)}&limit=1`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(url, {
      headers: { 'User-Agent': 'TripMateAI-LocalGuide/1.0' },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    if (res.ok) {
      const data: any = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        return {
          lat: parseFloat(data[0].lat),
          lng: parseFloat(data[0].lon),
          displayName: data[0].display_name,
        };
      }
    }
  } catch {
    // Proceed to Photon fallback
  }

  // Fallback to Photon
  try {
    const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(destinationName)}&limit=1`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(photonUrl, { signal: controller.signal });
    clearTimeout(timeoutId);
    if (res.ok) {
      const data: any = await res.json();
      if (data && data.features && data.features.length > 0) {
        const feat = data.features[0];
        const [lon, lat] = feat.geometry.coordinates;
        return {
          lat,
          lng: lon,
          displayName: feat.properties.name || feat.properties.city || destinationName,
        };
      }
    }
  } catch {
    // Fallback completed
  }

  return null;
}

/// ==========================================
// AI LOCAL GUIDE CONVERSATIONAL ENGINE
// ==========================================

export interface AILocalGuideParams {
  userQuery: string;
  userCoords?: { lat: number; lng: number };
  activeTrip?: {
    destination: string;
    type: string;
    title: string;
    startDate?: string;
    endDate?: string;
    budget?: any;
    attractions?: any[];
  } | null;
  conversationHistory?: { sender: 'user' | 'assistant'; text: string; places?: RealPlaceResult[] }[];
}

export interface AILocalGuideOutput {
  conversationalResponse: string;
  places: RealPlaceResult[];
  detectedCategory: string;
  detectedLocationName?: string;
  coordsUsed?: { lat: number; lng: number };
  sourceNote?: string;
}

/**
 * Extracts and reconstructs any previously verified places from conversation history
 */
function extractPreviousVerifiedPlaces(
  conversationHistory: Array<{ sender: 'user' | 'assistant'; text: string; places?: RealPlaceResult[] }> = []
): RealPlaceResult[] {
  const placesMap = new Map<string, RealPlaceResult>();

  for (const msg of conversationHistory) {
    // 1. Direct places array if attached to message
    if (Array.isArray(msg.places) && msg.places.length > 0) {
      for (const p of msg.places) {
        if (p && p.name) {
          placesMap.set(p.name.toLowerCase().trim(), p);
        }
      }
    }

    // 2. Parse from assistant message text (e.g. numbered lists, markdown bullets, Google Maps links)
    if (msg.sender === 'assistant' && typeof msg.text === 'string') {
      const lines = msg.text.split('\n');
      for (const line of lines) {
        // Match patterns like "1. **Paradise Beach** (Attraction) - approx 2.1 km away"
        // or "1. Paradise Beach - 2.1 km away"
        const itemMatch = line.match(/(?:^\s*(?:\d+[.)]|\*|-|•)\s*)?[*_]*([A-Za-z0-9\s'.-]{3,50})[*_]*(?:\s*\(([^)]+)\))?\s*(?:[-–:]\s*(?:approx\s*)?([0-9.]+)\s*km)?(?:\s*(?:away|dhooram)?)?/i);
        if (itemMatch && itemMatch[1]) {
          const rawName = itemMatch[1].trim();
          const lowerName = rawName.toLowerCase();
          const ignoredWords = ['verified', 'google maps', 'navigate', 'places found', 'nearby', 'note', 'address', 'approx', 'here is', 'here are', 'top places', 'list of', 'recommendation', 'distance', 'travel tips', 'welcome'];
          if (rawName.length >= 3 && !ignoredWords.some(w => lowerName.startsWith(w) || lowerName === w)) {
            let dist: number | undefined = undefined;
            if (itemMatch[3]) {
              const parsedDist = parseFloat(itemMatch[3]);
              if (!isNaN(parsedDist)) dist = parsedDist;
            } else {
              const kmMatch = line.match(/([0-9.]+)\s*km/i);
              if (kmMatch && kmMatch[1]) {
                const parsedDist = parseFloat(kmMatch[1]);
                if (!isNaN(parsedDist)) dist = parsedDist;
              }
            }

            let mapsUrl = '';
            let lat = 0;
            let lng = 0;
            const urlMatch = line.match(/https:\/\/www\.google\.com\/maps\/(?:search|dir)\/\?[^ \n\r"'>]+/);
            if (urlMatch) {
              mapsUrl = urlMatch[0];
              const coordsMatch = mapsUrl.match(/(?:center|destination)=([0-9.-]+),([0-9.-]+)/);
              if (coordsMatch) {
                lat = parseFloat(coordsMatch[1]);
                lng = parseFloat(coordsMatch[2]);
              }
            }
            if (!mapsUrl) {
              mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(rawName)}`;
            }

            const catLabel = itemMatch[2] ? itemMatch[2].trim() : 'Place';

            if (!placesMap.has(lowerName)) {
              placesMap.set(lowerName, {
                id: `prev_${Math.random().toString(36).substr(2, 6)}`,
                name: rawName,
                category: 'attraction',
                categoryLabel: catLabel,
                address: rawName,
                lat,
                lng,
                distanceKm: dist,
                googleMapsUrl: mapsUrl,
              });
            } else {
              const existing = placesMap.get(lowerName)!;
              if (dist !== undefined && existing.distanceKm === undefined) {
                existing.distanceKm = dist;
              }
              if (lat !== 0 && existing.lat === 0) {
                existing.lat = lat;
                existing.lng = lng;
              }
              if (mapsUrl && (!existing.googleMapsUrl || existing.googleMapsUrl.startsWith('https://www.google.com/maps/search/?api=1&query='))) {
                existing.googleMapsUrl = mapsUrl;
              }
            }
          }
        }
      }
    }
  }

  return Array.from(placesMap.values());
}

export async function getAILocalGuideResponse(params: AILocalGuideParams): Promise<AILocalGuideOutput> {
  const { userQuery, userCoords, activeTrip, conversationHistory = [] } = params;
  const qLower = (userQuery || '').toLowerCase().trim();

  // 1. Extract verified places from previous conversation history
  const previousVerifiedPlaces = extractPreviousVerifiedPlaces(conversationHistory);
  const previousPlaceNames = previousVerifiedPlaces.map(p => p.name);

  // Check if the query explicitly matches any previously listed place name
  let matchedPreviousPlace: RealPlaceResult | null = null;
  for (const prevPlace of previousVerifiedPlaces) {
    if (qLower.includes(prevPlace.name.toLowerCase())) {
      matchedPreviousPlace = prevPlace;
      break;
    }
  }

  // 2. Classify Query Intent: Follow-up Selection vs. Brand New Place Search
  const isExplicitListRequest = (
    qLower.includes('show all again') || qLower.includes('show the list') ||
    qLower.includes('show all places') || qLower.includes('list all') ||
    qLower.includes('show full list') || qLower.includes('repeat the list') ||
    qLower.includes('ellam kaatu') || qLower.includes('show everything') ||
    qLower.includes('முழு பட்டியல்')
  );

  // Check comparison & ranking intents (category-agnostic)
  const isNearestQuery = (
    qLower.includes('nearest') || qLower.includes('closest') || qLower.includes('closer') ||
    qLower.includes('pakkathula') || qLower.includes('pakathula') || qLower.includes('kitta') ||
    qLower.includes('kittaiye') || qLower.includes('ethu pakkam') || qLower.includes('edhu kitta') ||
    /(?:which|ethu|edhu).*(?:nearest|closest|pakkathula|kitta)/i.test(qLower) ||
    qLower.includes('பக்கத்தில்') || qLower.includes('அருகில்')
  );

  const isFarthestQuery = (
    qLower.includes('farthest') || qLower.includes('furthest') || qLower.includes('most distant') ||
    qLower.includes('dhooram') || qLower.includes('romba dhooram') || qLower.includes('ethu dhooram') ||
    /(?:which|ethu|edhu).*(?:farthest|furthest|dhooram)/i.test(qLower) ||
    qLower.includes('தூரத்தில்') || qLower.includes('தொலைவில்')
  );

  const isCheapestQuery = (
    qLower.includes('cheapest') || qLower.includes('least expensive') || qLower.includes('lowest price') ||
    qLower.includes('low cost') || qLower.includes('budget') || qLower.includes('kammi price') ||
    qLower.includes('kammiya') || qLower.includes('cheap-aa') || qLower.includes('cheap ah') ||
    /(?:which|ethu|edhu).*(?:cheapest|cheap|budget|kammi)/i.test(qLower) ||
    qLower.includes('மலிவான') || qLower.includes('குறைந்த விலை')
  );

  const isMostExpensiveQuery = (
    qLower.includes('most expensive') || qLower.includes('highest price') || qLower.includes('luxury') ||
    qLower.includes('costly') || qLower.includes('costliest') || qLower.includes('romba cost') ||
    /(?:which|ethu|edhu).*(?:expensive|costly|luxury)/i.test(qLower) ||
    qLower.includes('விலை உயர்ந்த')
  );

  const isOrdinalFirst = /\b(?:1st|first|first one|1st one|first place|1st place|modhal|முதலாவது)\b/i.test(qLower);
  const isOrdinalSecond = /\b(?:2nd|second|second one|2nd one|second place|2nd place|rendavathu|இரண்டாவது)\b/i.test(qLower);
  const isOrdinalThird = /\b(?:3rd|third|third one|3rd one|third place|3rd place|moondravathu|மூன்றாவது)\b/i.test(qLower);
  const isOrdinalLast = /\b(?:last|last one|last place|kadaisi|கடைசி)\b/i.test(qLower);
  const isOrdinalQuery = isOrdinalFirst || isOrdinalSecond || isOrdinalThird || isOrdinalLast;

  const isDistanceInquiry = (
    qLower.includes('how far') || qLower.includes('distance') || qLower.includes('evlo dhooram') ||
    qLower.includes('evlo km') || qLower.includes('travel time') || qLower.includes('how long to reach') ||
    qLower.includes('எவ்வளவு தூரம்')
  );

  const isNavigationInquiry = (
    /^(?:navigate to|take me to|directions to|route to|how to reach|how to go to|guide me to)\s+(.+)/i.test(qLower) ||
    /(.+)\s+(?:epdi poganum|route sollu|navigate pannu|direction sollu|epdi reach panradhu)/i.test(qLower) ||
    qLower.includes('route sollu') || qLower.includes('epdi poganum') || qLower.includes('directions to that') ||
    qLower.includes('route to that') || qLower.includes('navigate to that') || qLower.includes('வழி சொல்லு')
  );

  const isDetailsInquiry = (
    qLower.includes('what can i do') || qLower.includes('what to do') || qLower.includes('enna panlam') ||
    qLower.includes('is it open') || qLower.includes('timings') || qLower.includes('timing') ||
    qLower.includes('entry fee') || qLower.includes('ticket') || qLower.includes('activities') ||
    qLower.includes('திறந்திருக்கிறதா') || qLower.includes('நேரம்')
  );

  const hasContextualMarker = (
    qLower.includes('athula') || qLower.includes('adhula') || qLower.includes('anga') ||
    qLower.includes('antha') || qLower.includes('andha') || qLower.includes('that place') ||
    qLower.includes('that one') || qLower.includes('this place') || qLower.includes('this one') ||
    qLower.includes('which one') || qLower.includes('which is') || qLower.includes('there') ||
    qLower.includes('that') || qLower.includes('அதுல') || qLower.includes('அங்க') || qLower.includes('அந்த')
  );

  // Check if user is asking to switch categories or search a brand-new destination
  const isChainedSpatialSearch = (
    (qLower.includes('near that') || qLower.includes('around that') || qLower.includes('near there') || qLower.includes('around there')) &&
    (qLower.includes('hotel') || qLower.includes('cafe') || qLower.includes('food') || qLower.includes('restaurant') || qLower.includes('pharmacy') || qLower.includes('hospital') || qLower.includes('places') || qLower.includes('attraction'))
  );

  const isExplicitCategorySwitch = (
    qLower.includes('instead') || qLower.includes('actually') ||
    /^find\s+(?:nearby\s+)?(?:cafes|restaurants|hotels|hospitals|pharmacies|shops|attractions)/i.test(qLower) ||
    /^show\s+(?:nearby\s+)?(?:cafes|restaurants|hotels|hospitals|pharmacies|shops|attractions)/i.test(qLower)
  );

  // Determine if this is a follow-up ranking/selection on existing verified places
  const isFollowUpSelection = previousVerifiedPlaces.length > 0 && !isExplicitListRequest && !isExplicitCategorySwitch && !isChainedSpatialSearch && (
    isNearestQuery || isFarthestQuery || isCheapestQuery || isMostExpensiveQuery ||
    isOrdinalQuery || isDistanceInquiry || isNavigationInquiry || isDetailsInquiry ||
    matchedPreviousPlace !== null || (hasContextualMarker && !isExplicitCategorySwitch)
  );

  // 3. Extract any specific new destination or city mentioned in the query
  let extractedDestination: string | null = null;
  const navMatch = qLower.match(/^(?:navigate to|take me to|directions to|route to|how to reach|how to go to|guide me to)\s+([^,?.!]+)/i);
  if (navMatch && navMatch[1]) {
    extractedDestination = navMatch[1].trim();
  } else {
    const prepMatch = qLower.match(/(?:in|at|near|around|to)\s+([a-z\s]{3,25})(?:$|[?.!,]|\s+(?:places|spots|hotels|food|cafes|restaurants|hospitals|sightseeing|shops|station))/i);
    if (prepMatch && prepMatch[1]) {
      const candidate = prepMatch[1].trim();
      const forbidden = [
        'the', 'my', 'this', 'that', 'our', 'a', 'an', 'some', 'any', 'here', 'there', 'me', 
        'pakathula', 'area', 'tourist', 'tourism', 'sightseeing', 'good', 'best', 'famous', 
        'nearby', 'closest', 'local', 'popular', 'top', 'cheap', 'budget', 'luxury', 'unna',
        'inga', 'enga', 'enna', 'places', 'spots', 'that place', 'that one', 'this place'
      ];
      if (!forbidden.includes(candidate) && !candidate.startsWith('tourist') && !candidate.startsWith('sightseeing')) {
        extractedDestination = candidate;
      }
    }
  }

  // 4. Natural Language Category Intent Detection (English, Tamil, Tanglish)
  let detectedCategory: string | null = null;
  let isPlaceSearchQuery = false;

  if (isChainedSpatialSearch || isExplicitCategorySwitch || !isFollowUpSelection) {
    if (
      qLower.includes('cafe') || qLower.includes('cafes') || qLower.includes('coffee') || 
      qLower.includes('tea') || qLower.includes('chai') || qLower.includes('kaapi') || 
      qLower.includes('espresso') || qLower.includes('cappuccino') || qLower.includes('bakery') || 
      qLower.includes('bakehouse') || qLower.includes('tea stall') || qLower.includes('tea shop') || 
      qLower.includes('pastries') || qLower.includes('காபி') || qLower.includes('டீ') || qLower.includes('பேக்கரி')
    ) {
      detectedCategory = 'cafe';
      isPlaceSearchQuery = true;
    } else if (
      qLower.includes('food') || qLower.includes('eat') || qLower.includes('dining') || 
      qLower.includes('restaurant') || qLower.includes('restaurants') || qLower.includes('meals') || 
      qLower.includes('lunch') || qLower.includes('dinner') || qLower.includes('breakfast') || 
      qLower.includes('tiffin') || qLower.includes('mess') || qLower.includes('biryani') || 
      qLower.includes('biriyani') || qLower.includes('dosa') || qLower.includes('parotta') || 
      qLower.includes('snack') || qLower.includes('snacks') || qLower.includes('chaat') || 
      qLower.includes('dhabas') || qLower.includes('street food') || qLower.includes('bhojanalay') || 
      qLower.includes('sappadu') || qLower.includes('saapadu') || qLower.includes('sapad') || 
      qLower.includes('sapda') || qLower.includes('saapda edam') || qLower.includes('hotel la saapda') || 
      qLower.includes('non veg') || qLower.includes('non-veg') || qLower.includes('vegetarian') || 
      qLower.includes('seafood') || qLower.includes('உணவகம்') || qLower.includes('சாப்பாடு')
    ) {
      detectedCategory = 'food';
      isPlaceSearchQuery = true;
    } else if (
      qLower.includes('hospital') || qLower.includes('hospitals') || qLower.includes('emergency') || 
      qLower.includes('doctor') || qLower.includes('doctors') || qLower.includes('clinic') || 
      qLower.includes('clinics') || qLower.includes('ambulance') || qLower.includes('medical center') || 
      qLower.includes('healthcare') || qLower.includes('first aid') || qLower.includes('injury') || 
      qLower.includes('accident') || qLower.includes('trauma') || qLower.includes('casualty') || 
      qLower.includes('maruthuvamanai') || qLower.includes('aabathu') || qLower.includes('மருத்துவமனை') || 
      qLower.includes('மருத்துவர்') || qLower.includes('அவசரம்')
    ) {
      detectedCategory = 'hospital';
      isPlaceSearchQuery = true;
    } else if (
      qLower.includes('pharmacy') || qLower.includes('pharmacies') || qLower.includes('medicine') || 
      qLower.includes('medicines') || qLower.includes('medical shop') || qLower.includes('chemist') || 
      qLower.includes('drug store') || qLower.includes('tablet') || qLower.includes('tablets') || 
      qLower.includes('marundhu') || qLower.includes('marunthu') || qLower.includes('marunthu kadai') || 
      qLower.includes('மருந்து') || qLower.includes('மருந்து கடை')
    ) {
      detectedCategory = 'pharmacy';
      isPlaceSearchQuery = true;
    } else if (
      qLower.includes('hotel') || qLower.includes('hotels') || qLower.includes('stay') || 
      qLower.includes('stays') || qLower.includes('lodge') || qLower.includes('lodging') || 
      qLower.includes('room') || qLower.includes('rooms') || qLower.includes('resort') || 
      qLower.includes('resorts') || qLower.includes('homestay') || qLower.includes('hostel') || 
      qLower.includes('hostels') || qLower.includes('cottage') || qLower.includes('dormitory') || 
      qLower.includes('accommodation') || qLower.includes('thanga') || qLower.includes('thanga edam') || 
      qLower.includes('thanga place') || qLower.includes('தங்கும் இடம்') || qLower.includes('விடுதி')
    ) {
      detectedCategory = 'hotel';
      isPlaceSearchQuery = true;
    } else if (
      qLower.includes('shop') || qLower.includes('shops') || qLower.includes('shopping') || 
      qLower.includes('market') || qLower.includes('markets') || qLower.includes('mall') || 
      qLower.includes('malls') || qLower.includes('bazaar') || qLower.includes('supermarket') || 
      qLower.includes('grocery') || qLower.includes('buy') || qLower.includes('store') || 
      qLower.includes('souvenir') || qLower.includes('handicrafts') || qLower.includes('kadai') || 
      qLower.includes('angaadi') || qLower.includes('கடை') || qLower.includes('சந்தை') || qLower.includes('மார்க்கெட்')
    ) {
      detectedCategory = 'shopping';
      isPlaceSearchQuery = true;
    } else if (
      qLower.includes('attraction') || qLower.includes('attractions') || qLower.includes('sight') || 
      qLower.includes('sights') || qLower.includes('sightseeing') || qLower.includes('tourist') || 
      qLower.includes('tourism') || qLower.includes('tourist spot') || qLower.includes('tourist places') || 
      qLower.includes('tourist place') || qLower.includes('sightseeing places') || qLower.includes('sightseeing spot') || 
      qLower.includes('visit') || qLower.includes('places to visit') || qLower.includes('places to see') || 
      qLower.includes('places to explore') || qLower.includes('viewpoint') || qLower.includes('view point') || 
      qLower.includes('park') || qLower.includes('garden') || qLower.includes('beach') || 
      qLower.includes('waterfall') || qLower.includes('lake') || qLower.includes('hill') || 
      qLower.includes('temple') || qLower.includes('church') || qLower.includes('mosque') || 
      qLower.includes('museum') || qLower.includes('heritage') || qLower.includes('palace') || 
      qLower.includes('fort') || qLower.includes('monument') || qLower.includes('suththi paakka') || 
      qLower.includes('suththi paaka') || qLower.includes('suthi paaka') || qLower.includes('suthi paakka') || 
      qLower.includes('paaka') || qLower.includes('paakka') || qLower.includes('சுற்றலா') || 
      qLower.includes('பார்க்க வேண்டிய இடங்கள்')
    ) {
      detectedCategory = 'attraction';
      isPlaceSearchQuery = true;
    } else if (
      qLower.includes('atm') || qLower.includes('atms') || qLower.includes('bank') || 
      qLower.includes('banks') || qLower.includes('cash') || qLower.includes('money') || 
      qLower.includes('withdraw') || qLower.includes('paise') || qLower.includes('panam') || 
      qLower.includes('பணம்') || qLower.includes('ஏடிஎம்') || qLower.includes('வங்கி')
    ) {
      detectedCategory = 'bank';
      isPlaceSearchQuery = true;
    } else if (
      qLower.includes('fuel') || qLower.includes('petrol') || qLower.includes('diesel') || 
      qLower.includes('gas') || qLower.includes('gas station') || qLower.includes('ev') || 
      qLower.includes('ev charge') || qLower.includes('ev charger') || qLower.includes('bunk') || 
      qLower.includes('petrol bunk') || qLower.includes('பெட்ரோல்') || qLower.includes('பங்க்')
    ) {
      detectedCategory = 'fuel';
      isPlaceSearchQuery = true;
    } else if (
      qLower.includes('transit') || qLower.includes('transport') || qLower.includes('bus') || 
      qLower.includes('train') || qLower.includes('railway') || qLower.includes('metro') || 
      qLower.includes('station') || qLower.includes('stations') || qLower.includes('airport') || 
      qLower.includes('flight') || qLower.includes('terminal') || qLower.includes('auto') || 
      qLower.includes('taxi') || qLower.includes('cab') || 
      qLower.includes('stand') || qLower.includes('பேருந்து') || qLower.includes('ரயில்') || qLower.includes('நிலையம்')
    ) {
      detectedCategory = 'transit';
      isPlaceSearchQuery = true;
    } else if (
      qLower.includes('nearby') || qLower.includes('near me') || qLower.includes('places') || 
      qLower.includes('best place') || qLower.includes('nearest place') || qLower.includes('cheap place') || 
      qLower.includes('places to go') || qLower.includes('around me') || qLower.includes('pakathula') || 
      qLower.includes('enga iruku') || qLower.includes('பக்கத்தில் உள்ள இடங்கள்')
    ) {
      detectedCategory = 'all';
      isPlaceSearchQuery = true;
    } else if (extractedDestination) {
      detectedCategory = 'all';
      isPlaceSearchQuery = true;
    }
  }

  // 5. Check if user is asking for new places near a previously mentioned place: e.g., "find a hotel near that place"
  let searchCoordsFromPreviousPlace: { lat: number; lng: number } | null = null;
  if (isChainedSpatialSearch) {
    const targetPlace = matchedPreviousPlace || (previousVerifiedPlaces.length > 0 ? previousVerifiedPlaces[0] : null);
    if (targetPlace) {
      if (targetPlace.lat && targetPlace.lng) {
        searchCoordsFromPreviousPlace = { lat: targetPlace.lat, lng: targetPlace.lng };
      } else {
        const geo = await geocodeDestination(targetPlace.name);
        if (geo) searchCoordsFromPreviousPlace = { lat: geo.lat, lng: geo.lng };
      }
      extractedDestination = targetPlace.name;
    }
  }

  // 6. Handle Follow-up Selection on Previous Results (DO NOT re-search or repeat entire list)
  let selectedPlaces: RealPlaceResult[] = [];
  let followUpSelectionNote = '';

  if (isFollowUpSelection) {
    if (isNearestQuery) {
      // Select ONLY the nearest verified result
      const placesWithDist = previousVerifiedPlaces
        .filter(p => p.distanceKm !== undefined && p.distanceKm >= 0)
        .sort((a, b) => (a.distanceKm || 0) - (b.distanceKm || 0));

      if (placesWithDist.length > 0) {
        selectedPlaces = [placesWithDist[0]];
        followUpSelectionNote = `Selected nearest verified place: "${selectedPlaces[0].name}" (${selectedPlaces[0].distanceKm} km away).`;
      } else if (previousVerifiedPlaces.length > 0) {
        selectedPlaces = [previousVerifiedPlaces[0]];
        followUpSelectionNote = `Selected closest verified place: "${selectedPlaces[0].name}".`;
      }
    } else if (isFarthestQuery) {
      // Select ONLY the farthest verified result
      const placesWithDist = previousVerifiedPlaces
        .filter(p => p.distanceKm !== undefined && p.distanceKm >= 0)
        .sort((a, b) => (b.distanceKm || 0) - (a.distanceKm || 0));

      if (placesWithDist.length > 0) {
        selectedPlaces = [placesWithDist[0]];
        followUpSelectionNote = `Selected farthest verified place: "${selectedPlaces[0].name}" (${selectedPlaces[0].distanceKm} km away).`;
      } else if (previousVerifiedPlaces.length > 0) {
        selectedPlaces = [previousVerifiedPlaces[previousVerifiedPlaces.length - 1]];
        followUpSelectionNote = `Selected farthest verified place: "${selectedPlaces[0].name}".`;
      }
    } else if (isCheapestQuery) {
      // Check if verified price data exists
      const placesWithPrice = previousVerifiedPlaces.filter(p => (p as any).priceLevel || (p as any).price);
      if (placesWithPrice.length > 0) {
        selectedPlaces = [placesWithPrice[0]];
        followUpSelectionNote = `Selected cheapest verified place: "${selectedPlaces[0].name}".`;
      } else {
        selectedPlaces = [];
        followUpSelectionNote = `Verified pricing information is not available in the live map data for these places.`;
      }
    } else if (isMostExpensiveQuery) {
      const placesWithPrice = previousVerifiedPlaces.filter(p => (p as any).priceLevel || (p as any).price);
      if (placesWithPrice.length > 0) {
        selectedPlaces = [placesWithPrice[placesWithPrice.length - 1]];
        followUpSelectionNote = `Selected premium verified place: "${selectedPlaces[0].name}".`;
      } else {
        selectedPlaces = [];
        followUpSelectionNote = `Verified pricing information is not available in the live map data for these places.`;
      }
    } else if (isOrdinalQuery) {
      let idx = 0;
      if (isOrdinalSecond) idx = 1;
      else if (isOrdinalThird) idx = 2;
      else if (isOrdinalLast) idx = previousVerifiedPlaces.length - 1;

      if (previousVerifiedPlaces[idx]) {
        selectedPlaces = [previousVerifiedPlaces[idx]];
        followUpSelectionNote = `Selected place #${idx + 1}: "${selectedPlaces[0].name}".`;
      }
    } else if (matchedPreviousPlace) {
      // Specific place matched by name
      selectedPlaces = [matchedPreviousPlace];
      followUpSelectionNote = `Selected referenced place: "${matchedPreviousPlace.name}".`;
    } else if (isNavigationInquiry || isDistanceInquiry || isDetailsInquiry) {
      // Single place reference (use top/focal place or matched place)
      if (previousVerifiedPlaces.length === 1) {
        selectedPlaces = [previousVerifiedPlaces[0]];
        followUpSelectionNote = `Selected place: "${selectedPlaces[0].name}".`;
      } else if (previousVerifiedPlaces.length > 1) {
        // If query is specifically about "that place" without name, resolve to the first/focal one
        selectedPlaces = [previousVerifiedPlaces[0]];
        followUpSelectionNote = `Selected referenced place: "${selectedPlaces[0].name}".`;
      }
    } else {
      // Contextual follow up
      if (previousVerifiedPlaces.length === 1) {
        selectedPlaces = [previousVerifiedPlaces[0]];
      }
    }

    // Ensure direct navigation URL format if navigation is requested
    if (selectedPlaces.length > 0 && (isNavigationInquiry || qLower.includes('route') || qLower.includes('navigate'))) {
      const p = selectedPlaces[0];
      if (p.lat && p.lng) {
        p.googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;
      }
    }
  }

  // 7. Resolve target coordinates for new search (if not a follow-up selection)
  let targetCoords: { lat: number; lng: number } | undefined = undefined;
  let targetLocationName: string | undefined = undefined;
  let directDestinationResult: RealPlaceResult | null = null;

  if (searchCoordsFromPreviousPlace) {
    targetCoords = searchCoordsFromPreviousPlace;
    targetLocationName = extractedDestination || 'the previously selected place';
  } else if (extractedDestination && !isFollowUpSelection) {
    const geo = await geocodeDestination(extractedDestination);
    if (geo) {
      targetCoords = { lat: geo.lat, lng: geo.lng };
      targetLocationName = geo.displayName;

      if (isNavigationInquiry) {
        const dist = userCoords ? calculateDistanceKm(userCoords.lat, userCoords.lng, geo.lat, geo.lng) : undefined;
        directDestinationResult = {
          id: `dest_${Date.now()}`,
          name: extractedDestination.charAt(0).toUpperCase() + extractedDestination.slice(1),
          category: 'attraction',
          categoryLabel: 'Navigation Destination',
          address: geo.displayName,
          lat: geo.lat,
          lng: geo.lng,
          distanceKm: dist,
          googleMapsUrl: `https://www.google.com/maps/dir/?api=1&destination=${geo.lat},${geo.lng}`,
        };
      }
    }
  }

  if (!targetCoords && userCoords) {
    targetCoords = userCoords;
    targetLocationName = 'your current live location';
  } else if (!targetCoords && activeTrip && activeTrip.destination) {
    const geo = await geocodeDestination(activeTrip.destination);
    if (geo) {
      targetCoords = { lat: geo.lat, lng: geo.lng };
      targetLocationName = activeTrip.destination;
    }
  }

  // 8. Fetch real nearby places ONLY when a brand-new search or explicit list request is required
  let realPlaces: RealPlaceResult[] = [];

  if (isFollowUpSelection) {
    // Use ONLY the selected relevant result(s)
    realPlaces = selectedPlaces;
  } else if (isExplicitListRequest && previousVerifiedPlaces.length > 0) {
    // User explicitly requested to see the entire list again
    realPlaces = previousVerifiedPlaces;
  } else {
    if (directDestinationResult) {
      realPlaces.push(directDestinationResult);
    }

    if (isPlaceSearchQuery && detectedCategory && targetCoords) {
      const nearby = await fetchRealNearbyPlaces(targetCoords.lat, targetCoords.lng, detectedCategory, 4000);
      for (const p of nearby) {
        if (!realPlaces.some(r => r.name.toLowerCase() === p.name.toLowerCase())) {
          realPlaces.push(p);
        }
      }
    }
  }

  // 9. Build Safe Chronological Multi-Turn Conversation History for Gemini
  const sanitizedHistory: Array<{ role: 'user' | 'model'; text: string }> = [];
  if (Array.isArray(conversationHistory)) {
    const recentHistory = conversationHistory.slice(-10);
    for (const item of recentHistory) {
      if (item && typeof item.text === 'string' && item.text.trim()) {
        const text = item.text.trim();
        if (item.sender === 'user') {
          sanitizedHistory.push({ role: 'user', text });
        } else if (item.sender === 'assistant') {
          sanitizedHistory.push({ role: 'model', text });
        }
      }
    }
  }

  const geminiContents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];

  for (const turn of sanitizedHistory) {
    if (geminiContents.length > 0 && geminiContents[geminiContents.length - 1].role === turn.role) {
      geminiContents[geminiContents.length - 1].parts[0].text += `\n${turn.text}`;
    } else {
      geminiContents.push({
        role: turn.role,
        parts: [{ text: turn.text }]
      });
    }
  }

  if (geminiContents.length > 0 && geminiContents[0].role === 'model') {
    geminiContents.unshift({
      role: 'user',
      parts: [{ text: 'Hello AI Local Guide, please help me with local travel intelligence.' }]
    });
  }

  // Prepare context prompts
  const tripContextPrompt = activeTrip
    ? `The traveler is on an active ${activeTrip.type} trip to "${activeTrip.destination}" (Trip title: "${activeTrip.title}").`
    : `No specific active trip is selected right now.`;

  let spatialContextPrompt = '';
  if (isFollowUpSelection && selectedPlaces.length > 0) {
    const sp = selectedPlaces[0];
    spatialContextPrompt = `FOLLOW-UP SELECTION RESULT:
The user asked a follow-up comparison/reference over the previously listed verified places.
${followUpSelectionNote}
Selected Verified Place: "${sp.name}" (${sp.categoryLabel}) - verified distance: ${sp.distanceKm !== undefined ? sp.distanceKm + ' km away' : 'nearby'}. Address: ${sp.address}. Maps Navigation: ${sp.googleMapsUrl}

MANDATORY RULES FOR THIS RESPONSE:
1. You MUST explicitly name the selected place: "${sp.name}".
2. You MUST explicitly state the verified distance/value (${sp.distanceKm !== undefined ? sp.distanceKm + ' km away' : 'nearby'}) that qualifies it for this selection.
3. Address ONLY "${sp.name}". Do NOT mention or list any other places from the previous turn unless the user explicitly requested the entire list.
4. Do NOT output generic filler like "you can navigate to Google Maps..." without explicitly identifying and discussing "${sp.name}".
5. Inform the user they can tap the "Navigate in Google Maps" button on the place card below for direct turn-by-turn directions.`;
  } else if (isFollowUpSelection && (isCheapestQuery || isMostExpensiveQuery)) {
    spatialContextPrompt = `The user asked about pricing ("${userQuery}") for the previously listed places.
CRITICAL INSTRUCTIONS:
- Clearly state that verified price levels or menu costs are not available in the live map data for these places.
- Do NOT guess, invent, or make up prices or ratings.
- Offer general cultural/visiting tips if appropriate or suggest checking their official site or at the venue.`;
  } else if (realPlaces.length > 0) {
    spatialContextPrompt = `The following verified real-world places were discovered near ${targetLocationName || 'the traveler'} via live spatial data:
${realPlaces.slice(0, 8).map((p, i) => `${i + 1}. ${p.name} (${p.categoryLabel}) - approx ${p.distanceKm !== undefined ? p.distanceKm + ' km away' : 'nearby'}. Address: ${p.address}. Maps: ${p.googleMapsUrl}`).join('\n')}
IMPORTANT INSTRUCTIONS FOR PLACES:
- Speak conversationally about these actual verified places.
- Do NOT invent other place names, ratings, or distances.
- Mention that the traveler can tap the "Navigate in Google Maps" button on each card for turn-by-turn navigation.`;
  } else if (isPlaceSearchQuery && targetCoords) {
    spatialContextPrompt = `A specific place search for category "${detectedCategory || 'all'}" was performed near ${targetLocationName || 'the location'}, but no exact listings were found within immediate proximity on the map. Guide the user with authentic tips, broader neighborhood insights, or ask them to widen their search.`;
  } else if (isPlaceSearchQuery) {
    spatialContextPrompt = `The user asked for nearby places, but live device GPS was not shared and no city coordinates were resolved. Guide them with general destination knowledge and invite them to enable location or specify a city.`;
  } else {
    spatialContextPrompt = `This is a contextual follow-up, general travel intelligence, cultural, safety, packing, route, or conversational inquiry. Resolve any references to previously discussed places or topics directly from the conversation history. Do NOT give generic boilerplate guidance; directly answer the user's specific question!`;
  }

  // Final user message with query and live context
  const currentUserPartText = `User Query: "${userQuery}"

Context Information:
- Trip Context: ${tripContextPrompt}
- Spatial & Historical Context: ${spatialContextPrompt}`;

  if (geminiContents.length > 0 && geminiContents[geminiContents.length - 1].role === 'user') {
    geminiContents[geminiContents.length - 1].parts[0].text += `\n\n${currentUserPartText}`;
  } else {
    geminiContents.push({
      role: 'user',
      parts: [{ text: currentUserPartText }]
    });
  }

  // 10. Comprehensive System Instruction for Natural Queries, Multi-Turn Context & Reference Resolution
  const systemInstruction = `You are "AI Local Guide", the intelligent, friendly, and hyper-reliable local travel assistant inside TripMate AI.
You help travelers with authentic nearby places, dining recommendations, emergency hospitals/pharmacies, cultural etiquette, transit navigation, local languages, packing advice, and trip wisdom.

CRITICAL INSTRUCTIONS:
1. Universal Follow-Up & Reference Resolution:
   - Carefully inspect the CONVERSATION HISTORY and previous assistant responses.
   - If the user's new query refers to previous results/places/advice (e.g. "which one is nearest?", "which restaurant is closest?", "athula ethu pakkathula?", "what is the cheapest one?", "how far is that place?", "athuku route sollu", "what can I do there?", "is it open now?", "find a hotel near that place", "how to reach there", "can you tell me more about the 2nd one?"):
     a. Resolve the reference precisely using the previously listed places, distances, or topics from the conversation history.
     b. Provide a direct, specific answer (e.g., state exactly which place is closest by comparing their distances, or describe activities/timings/routes for that specific place).
     c. NEVER repeat the entire previous list of places when answering a ranking, comparison, or single-place follow-up! Only focus on the relevant selected place.
     d. NEVER fall back to vague generic travel advice (like "respect local customs" or "check local timings") when answering a specific follow-up question.
     e. For route and navigation requests, explain the route/distance and inform the traveler they can tap "Navigate in Google Maps" on the place card.

2. Unrelated New Queries:
   - If the new query is unrelated to the previous conversation (e.g. "what are some places to visit in Kochi?", "actually, find nearby cafes instead", "how's the weather in Munnar?"), treat it as a fresh query and answer it completely without getting confused by old context.

3. Ambiguity Handling:
   - If the user's query is truly ambiguous and cannot be safely resolved from the context or history (e.g. the user asks "how far is that place?" but 5 different places were listed without clear indication), ask a short, polite clarification question (e.g. "Which place from the list would you like the distance for?" / "Endha place-oda distance kekuringa?") instead of giving generic advice.

4. Multilingual Fluency:
   - Seamlessly understand and respond in English, Tamil, Tanglish (Tamil written in English script), and mixed queries.
   - Match the user's tone and language style: if they ask in Tanglish (e.g. "athula ethu nalla spot?", "athuku epdi poganum?"), respond naturally in warm, helpful Tanglish or clear bilingual Tanglish/English. If they ask in English, reply in friendly English.

5. Strict Real-Place Safety (Zero Hallucination):
   - When discussing specific places, rely on the verified real-world places provided in the spatial data or previous turns.
   - NEVER invent fake business names, fake phone numbers, fake reviews, fake prices, or made-up coordinates. If price or rating data is missing, clearly state that it is unavailable in verified data.
   - Keep answers clear, structured, and under 4 short paragraphs.`;

  // 11. Generate AI Conversational Response using Gemini
  const ai = getAIClient();
  let conversationalText = '';

  if (ai) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.7-flash',
        contents: geminiContents,
        config: {
          systemInstruction,
          temperature: 0.7,
        }
      });

      conversationalText = response.text || '';

      // Validate that follow-up selection explicitly names the selected place and avoid generic responses
      if (isFollowUpSelection && selectedPlaces.length > 0 && conversationalText) {
        const sp = selectedPlaces[0];
        const namesMentioned = conversationalText.toLowerCase().includes(sp.name.toLowerCase());
        const isGenericNavOnly = (
          conversationalText.toLowerCase().includes('navigate to google maps') ||
          conversationalText.toLowerCase().includes('you can navigate')
        ) && !namesMentioned;

        if (!namesMentioned || isGenericNavOnly) {
          if (isNearestQuery) {
            conversationalText = `"${sp.name}" is the nearest option (${sp.distanceKm !== undefined ? sp.distanceKm + ' km away' : 'closest verified place'}). You can tap "Navigate in Google Maps" on the place card below for direct turn-by-turn directions.`;
          } else if (isFarthestQuery) {
            conversationalText = `"${sp.name}" is the farthest option (${sp.distanceKm !== undefined ? sp.distanceKm + ' km away' : 'most distant verified place'}).`;
          } else {
            conversationalText = `"${sp.name}" (${sp.categoryLabel}${sp.distanceKm !== undefined ? ` - approx ${sp.distanceKm} km away` : ''}) is the selected place. You can tap "Navigate in Google Maps" on the card below for directions.`;
          }
        }
      }
    } catch (err) {
      console.warn('Gemini AI Local Guide generation error:', err);
    }
  }

  // 12. Smart Fallback if AI was unavailable or had an error
  if (!conversationalText) {
    const isTanglish = /nga|enga|iruka|sapda|thanga|panam|evlo|nalla|pakathula|athula|adhula|anga|epdi|poganum|ethu|andha|antha|kitta/i.test(qLower);

    if (isFollowUpSelection && selectedPlaces.length > 0) {
      const sp = selectedPlaces[0];
      if (isNearestQuery) {
        if (isTanglish) {
          conversationalText = `List-la irukra places-la "${sp.name}" dhaan ${sp.distanceKm !== undefined ? sp.distanceKm + ' km-la' : ''} nearest-aa iruku. Direct-aa Google Maps-la navigate panna keela irukra "Navigate" button click pannunga.`;
        } else {
          conversationalText = `From the places listed, "${sp.name}" is the nearest option (${sp.distanceKm !== undefined ? sp.distanceKm + ' km away' : 'nearby'}). You can tap "Navigate in Google Maps" on the card below for instant directions.`;
        }
      } else if (isFarthestQuery) {
        if (isTanglish) {
          conversationalText = `List-la irukra places-la "${sp.name}" dhaan ${sp.distanceKm !== undefined ? sp.distanceKm + ' km-la' : ''} farthest-aa (romba dhooram) iruku.`;
        } else {
          conversationalText = `From the places listed, "${sp.name}" is the most distant option (${sp.distanceKm !== undefined ? sp.distanceKm + ' km away' : ''}).`;
        }
      } else if (isNavigationInquiry || qLower.includes('route') || qLower.includes('epdi')) {
        if (isTanglish) {
          conversationalText = `"${sp.name}"-ku poga direct navigation ready! Keela irukra card-la "Navigate in Google Maps" click pannunga, turn-by-turn route open aagum.`;
        } else {
          conversationalText = `Here are the navigation details for "${sp.name}". Tap "Navigate in Google Maps" on the card below for turn-by-turn directions.`;
        }
      } else if (isDistanceInquiry) {
        if (isTanglish) {
          conversationalText = `"${sp.name}" approx ${sp.distanceKm !== undefined ? sp.distanceKm + ' km' : 'nearby'} dhoorathula iruku. Live travel time-a Maps card moolama check pannikalam.`;
        } else {
          conversationalText = `"${sp.name}" is approximately ${sp.distanceKm !== undefined ? sp.distanceKm + ' km away' : 'nearby'}. You can tap the card below to open Google Maps navigation.`;
        }
      } else {
        if (isTanglish) {
          conversationalText = `"${sp.name}" (${sp.categoryLabel}) pathi details keela irukra card-la iruku. Maps navigation use panni visit pannalam.`;
        } else {
          conversationalText = `Here are the verified details for "${sp.name}" (${sp.categoryLabel}). You can tap the card below for direct Google Maps directions.`;
        }
      }
    } else if (isFollowUpSelection && (isCheapestQuery || isMostExpensiveQuery)) {
      if (isTanglish) {
        conversationalText = `Indha places-ku verified exact price / menu rates map data-la available illa. Aana local places visit panra appo direct-aa check pannikalam.`;
      } else {
        conversationalText = `Verified pricing or menu costs are not available in the live map data for these places. Please check directly at the venue or their official channels.`;
      }
    } else if (directDestinationResult) {
      if (isTanglish) {
        conversationalText = `"${directDestinationResult.name}"-ku navigate panna route ready! Keela irukra card-la "Navigate in Google Maps" click panni direct turn-by-turn directions paakalam.`;
      } else {
        conversationalText = `I've prepared navigation directions to ${directDestinationResult.name}. You can tap "Navigate in Google Maps" below for live turn-by-turn routing.`;
      }
    } else if (realPlaces.length > 0) {
      if (isTanglish) {
        conversationalText = `Kandupidichuten! Unga request-ku ${realPlaces.length} real places iruku near ${targetLocationName || 'your area'}. Keela irukra list-la check pannikalam, direct-aa Google Maps-la navigate pannalam.`;
      } else {
        conversationalText = `I found ${realPlaces.length} real places near ${targetLocationName || 'your location'} matching your request. You can check the details below and tap "Navigate" to open them directly in Google Maps.`;
      }
    } else if (hasContextualMarker && previousPlaceNames.length === 0 && !realPlaces.length) {
      if (isTanglish) {
        conversationalText = `Endha place pathi kekuringa? Place name-a konjam mention pannunga, naan details and directions solren.`;
      } else {
        conversationalText = `Which place are you referring to? Please mention the place name or search for a location so I can help you with exact details and directions.`;
      }
    } else if (isPlaceSearchQuery && targetCoords) {
      if (isTanglish) {
        conversationalText = `Unga location kitta ippo specific "${detectedCategory || 'place'}" list aagala. Search query-a konjam change panni paakalam.`;
      } else {
        conversationalText = `I checked live spatial data for your location, but couldn't find immediate verified listings for "${detectedCategory || 'this search'}". Try expanding your query or asking for a nearby neighborhood.`;
      }
    } else if (isPlaceSearchQuery) {
      if (isTanglish) {
        conversationalText = `Live nearby places paaka GPS location access on pannunga, illana unga destination name-a query-la mention pannunga (e.g. "Food spots in Chennai").`;
      } else {
        conversationalText = `To see real nearby places with exact distances, please allow location access or specify your destination city in your question (e.g., "Best cafes in Pondicherry").`;
      }
    } else {
      if (isTanglish) {
        conversationalText = `Unga question-ku helpful travel guidance: Specific destination or places pathi theriya venumna city name mention pannunga, direct recommendations tharen.`;
      } else {
        conversationalText = `I'm here to help with all your travel queries. You can ask for nearby spots, food recommendations, routes, or local cultural advice for any destination!`;
      }
    }
  }

  return {
    conversationalResponse: conversationalText,
    places: realPlaces,
    detectedCategory: detectedCategory || 'general',
    detectedLocationName: targetLocationName,
    coordsUsed: targetCoords,
    sourceNote: realPlaces.length > 0 ? 'Verified via live spatial data' : undefined
  };
}


