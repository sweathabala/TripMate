/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * TripMate AI - Automatic Domestic/International Detection and Realistic Budget Estimation Engine
 */

export interface BudgetCalcParams {
  startingLocation: string;
  destination: string;
  startDate?: string;
  endDate?: string;
  adults?: number;
  children?: number;
  userCurrency?: string;
}

export interface BudgetRangeTier {
  min: number;
  max: number;
  formattedRange: string;
}

export interface ItemizedBudget {
  hotel: number;
  transport: number;
  food: number;
  localTransport: number;
  activities: number;
  entryTickets: number;
  miscellaneous: number;
  contingencyBuffer: number;
  total: number;
}

export interface RealisticBudgetResult {
  isDomestic: boolean;
  routeLabel: string;
  currencySymbol: string;
  nights: number;
  days: number;
  travelersCount: number;
  seasonLabel: string;
  seasonMultiplier: number;
  ranges: {
    budget: BudgetRangeTier;
    comfort: BudgetRangeTier;
    luxury: BudgetRangeTier;
  };
  breakdowns: {
    budget: ItemizedBudget;
    comfort: ItemizedBudget;
    luxury: ItemizedBudget;
  };
}

/**
 * 1. Automatically detect whether a route is Domestic or International
 */
export function detectIsDomestic(origin: string, dest: string): boolean {
  if (!origin || !dest) return true;

  const normOrigin = origin.toLowerCase().trim();
  const normDest = dest.toLowerCase().trim();

  // Known Indian locations
  const indianKeywords = [
    'india', 'chennai', 'kochi', 'kerala', 'mumbai', 'delhi', 'bangalore', 'bengaluru', 
    'goa', 'jaipur', 'kolkata', 'hyderabad', 'ahmedabad', 'pune', 'shimla', 'manali', 
    'agra', 'mysore', 'pondicherry', 'puducherry', 'amritsar', 'srinagar', 'udaipur', 
    'varanasi', 'rishikesh', 'ooty', 'munnar', 'wayanad', 'kovalam', 'trivandrum', 
    'thiruvananthapuram', 'madurai', 'coimbatore', 'mangalore', 'guwahati', 'darjeeling',
    'andaman', 'lakshadweep', 'ladakh', 'leh', 'gangtok', 'shillong', 'nainital', 'mussoorie',
    'haridwar', 'coorg', 'hampi', 'gokarna', 'alleppey', 'alappuzha', 'varkala', 'kanyakumari',
    'tirupati', 'rameswaram', 'visakhapatnam', 'vizag', 'bhubaneswar', 'jodhpur', 'jaisalmer',
    'bikaner', 'pushkar', 'dehradun', 'dharamshala', 'kasol', 'spiti', 'assam', 'sikkim'
  ];

  const originIsIndia = indianKeywords.some(k => normOrigin.includes(k));
  const destIsIndia = indianKeywords.some(k => normDest.includes(k));

  if (originIsIndia && destIsIndia) return true;
  if (originIsIndia && !destIsIndia) return false;
  if (!originIsIndia && destIsIndia) return false;

  // Known US locations
  const usKeywords = [
    'usa', 'united states', 'america', 'us', 'new york', 'los angeles', 'san francisco', 
    'chicago', 'miami', 'seattle', 'las vegas', 'boston', 'austin', 'hawaii', 'orlando', 
    'denver', 'washington', 'dallas', 'houston', 'atlanta', 'san diego', 'phoenix'
  ];
  const originIsUS = usKeywords.some(k => normOrigin.includes(k));
  const destIsUS = usKeywords.some(k => normDest.includes(k));

  if (originIsUS && destIsUS) return true;
  if (originIsUS && !destIsUS) return false;
  if (!originIsUS && destIsUS) return false;

  // Explicit country comma checks (e.g., "Paris, France" vs "Nice, France")
  const originParts = normOrigin.split(',').map(p => p.trim());
  const destParts = normDest.split(',').map(p => p.trim());
  if (originParts.length > 1 && destParts.length > 1) {
    const originCountry = originParts[originParts.length - 1];
    const destCountry = destParts[destParts.length - 1];
    if (originCountry && destCountry && originCountry === destCountry) return true;
    if (originCountry && destCountry && originCountry !== destCountry) return false;
  }

  // Known international keywords relative to origin
  const intlKeywords = [
    'singapore', 'tokyo', 'japan', 'paris', 'france', 'london', 'uk', 'united kingdom',
    'dubai', 'uae', 'bangkok', 'thailand', 'bali', 'indonesia', 'rome', 'italy', 'barcelona',
    'spain', 'amsterdam', 'netherlands', 'toronto', 'canada', 'sydney', 'australia',
    'zurich', 'switzerland', 'seoul', 'korea', 'phuket', 'kuala lumpur', 'malaysia',
    'maldives', 'hanoi', 'vietnam', 'saigon', 'ho chi minh', 'istanbul', 'turkey',
    'cairo', 'egypt', 'munich', 'germany', 'venice', 'greece', 'athens', 'santorini',
    'prague', 'vienna', 'austria', 'budapest', 'hungary', 'new zealand'
  ];

  if (intlKeywords.some(k => normDest.includes(k)) && !intlKeywords.some(k => normOrigin.includes(k))) {
    return false;
  }

  return true;
}

/**
 * 2. Calculate Practical & Realistic AI Budget Ranges
 */
export function calculateRealisticBudget(params: BudgetCalcParams): RealisticBudgetResult {
  const {
    startingLocation,
    destination,
    startDate,
    endDate,
    adults = 1,
    children = 0,
    userCurrency = 'INR'
  } = params;

  const isDomestic = detectIsDomestic(startingLocation, destination);

  // Nights & Days calculation
  let nights = 6;
  if (startDate && endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    nights = Math.max(1, diffDays);
  }
  const days = nights + 1;

  const travelersCount = Math.max(1, adults + children);
  const roomsCount = Math.ceil(travelersCount / 2);
  const cabsCount = Math.ceil(travelersCount / 4);

  // Seasonality multiplier
  let seasonLabel = 'Regular Season';
  let seasonMultiplier = 1.0;
  if (startDate) {
    const month = new Date(startDate).getMonth(); // 0-11
    if ([9, 10, 11, 0, 1].includes(month)) { // Oct - Feb
      seasonLabel = 'Peak Season';
      seasonMultiplier = 1.25;
    } else if ([5, 6, 7].includes(month)) { // Jun - Aug
      seasonLabel = 'Monsoon / Off-Peak Season';
      seasonMultiplier = 0.85;
    } else {
      seasonLabel = 'Shoulder Season';
      seasonMultiplier = 1.0;
    }
  }

  // Currency detection
  const normOrigin = startingLocation.toLowerCase();
  const normDest = destination.toLowerCase();
  const isINR = userCurrency === 'INR' || userCurrency === '₹' || normOrigin.includes('india') || normDest.includes('india');
  const currencySymbol = isINR ? '₹' : (userCurrency === 'EUR' ? '€' : (userCurrency === 'GBP' ? '£' : '$'));

  const createTierBreakdown = (
    transportPerPerson: number,
    hotelPerRoomNight: number,
    foodPerPersonDay: number,
    localTransitPerCabDay: number,
    activitiesPerPersonTotal: number,
    ticketsPerPersonTotal: number,
    miscTotalPerDay: number
  ): ItemizedBudget => {
    const transport = Math.round(transportPerPerson * travelersCount * seasonMultiplier);
    const hotel = Math.round(hotelPerRoomNight * roomsCount * nights * seasonMultiplier);
    const food = Math.round(foodPerPersonDay * travelersCount * days);
    const localTransport = Math.round(localTransitPerCabDay * cabsCount * days);
    const activities = Math.round(activitiesPerPersonTotal * travelersCount);
    const entryTickets = Math.round(ticketsPerPersonTotal * travelersCount);
    const miscellaneous = Math.round(miscTotalPerDay * days);

    const subtotal = transport + hotel + food + localTransport + activities + entryTickets + miscellaneous;
    const contingencyBuffer = Math.round(subtotal * 0.12); // 12% contingency
    const total = subtotal + contingencyBuffer;

    return {
      hotel,
      transport,
      food,
      localTransport,
      activities,
      entryTickets,
      miscellaneous,
      contingencyBuffer,
      total
    };
  };

  let budgetBreakdown: ItemizedBudget;
  let comfortBreakdown: ItemizedBudget;
  let luxuryBreakdown: ItemizedBudget;

  if (isINR) {
    if (isDomestic) {
      // Domestic India (e.g. Chennai -> Kochi / Kerala)
      // Standard target ranges for 7 days / 6 nights:
      // Budget: ₹18,000 - ₹24,000
      // Comfort: ₹28,000 - ₹40,000
      // Premium: ₹45,000+
      budgetBreakdown = createTierBreakdown(
        3500, // transport
        1600, // hotel room/night
        450,  // food/day/person
        300,  // local transit/day
        1000, // activities/person
        600,  // entry tickets
        250   // misc/day
      );

      comfortBreakdown = createTierBreakdown(
        7000, // transport (flight)
        3800, // hotel 3-4 star
        1200, // food/day
        1500, // local cab/day
        3000, // activities
        1500, // entry tickets
        500   // misc/day
      );

      luxuryBreakdown = createTierBreakdown(
        15000, // premium transport
        9500,  // 5-star hotel/resort
        3000,  // fine dining/day
        3200,  // chauffeur SUV/day
        8000,  // premium excursions
        3000,  // VIP entry
        1200   // misc/day
      );
    } else {
      // International from India (e.g. Chennai -> Singapore)
      budgetBreakdown = createTierBreakdown(
        20000, // flight
        4200,  // hotel
        1800,  // food
        900,   // local transit
        3500,  // activities
        2000,  // tickets
        700    // misc
      );

      comfortBreakdown = createTierBreakdown(
        35000, // flight
        9000,  // 4-star hotel
        3500,  // food
        2500,  // local transit
        8000,  // activities
        4500,  // tickets
        1500   // misc
      );

      luxuryBreakdown = createTierBreakdown(
        75000,  // business flight
        22000,  // 5-star hotel
        7500,   // fine dining
        6500,   // luxury transfer
        20000,  // luxury activities
        9000,   // VIP tickets
        3500    // misc
      );
    }
  } else {
    // Foreign Currency (USD / EUR / GBP)
    if (isDomestic) {
      budgetBreakdown = createTierBreakdown(180, 80, 35, 15, 40, 20, 15);
      comfortBreakdown = createTierBreakdown(350, 160, 70, 35, 90, 45, 30);
      luxuryBreakdown = createTierBreakdown(750, 380, 160, 80, 220, 100, 60);
    } else {
      budgetBreakdown = createTierBreakdown(650, 110, 50, 25, 80, 40, 25);
      comfortBreakdown = createTierBreakdown(1100, 220, 95, 55, 180, 85, 50);
      luxuryBreakdown = createTierBreakdown(2400, 520, 220, 120, 450, 180, 100);
    }
  }

  // Format Tier Ranges:
  // Budget Trip: ₹18,000–₹24,000
  // Comfort Trip: ₹28,000–₹40,000
  // Premium Trip: ₹45,000+
  const formatRange = (b: ItemizedBudget, style: 'budget' | 'comfort' | 'luxury'): BudgetRangeTier => {
    let min = Math.round(b.total * 0.92);
    let max = Math.round(b.total * 1.15);

    if (style === 'budget') {
      min = Math.floor(min / 1000) * 1000;
      max = Math.ceil(max / 1000) * 1000;
      return {
        min,
        max,
        formattedRange: `${currencySymbol}${min.toLocaleString()} – ${currencySymbol}${max.toLocaleString()}`
      };
    } else if (style === 'comfort') {
      min = Math.floor(min / 1000) * 1000;
      max = Math.ceil(max / 1000) * 1000;
      return {
        min,
        max,
        formattedRange: `${currencySymbol}${min.toLocaleString()} – ${currencySymbol}${max.toLocaleString()}`
      };
    } else {
      min = Math.floor(b.total / 5000) * 5000;
      return {
        min,
        max: min * 2,
        formattedRange: `${currencySymbol}${min.toLocaleString()}+`
      };
    }
  };

  return {
    isDomestic,
    routeLabel: isDomestic ? 'Domestic Trip' : 'International Trip',
    currencySymbol,
    nights,
    days,
    travelersCount,
    seasonLabel,
    seasonMultiplier,
    ranges: {
      budget: formatRange(budgetBreakdown, 'budget'),
      comfort: formatRange(comfortBreakdown, 'comfort'),
      luxury: formatRange(luxuryBreakdown, 'luxury')
    },
    breakdowns: {
      budget: budgetBreakdown,
      comfort: comfortBreakdown,
      luxury: luxuryBreakdown
    }
  };
}
