const TIER = {
  1:{hotel:[1200,2500,5000],food:[400,800,1500],activities:[300,800,2000]},
  2:{hotel:[2500,4500,9000],food:[600,1200,2200],activities:[600,1200,2800]},
  3:{hotel:[5000,9000,20000],food:[1000,2000,4000],activities:[1000,2000,4000]}
};
const TRANSPORT_RATE = {
  flight:{perKm:6.5,base:1500}, train:{perKm:1.8,base:200},
  bus:{perKm:1.2,base:100}, car:{perKm:9.0,base:0}
};

export async function estimateBudget(input) {
  const {
    destination,
    travelers = 1,
    days,
    tier = 2,
    transport = 'flight',
    accommodation = 'standard',
    distanceKm
  } = input;

  const idx =
    accommodation === 'budget'
      ? 0
      : accommodation === 'luxury'
        ? 2
        : 1;

  const km = Number(distanceKm);

  if (!Number.isFinite(km) || km <= 0) {
    throw new Error(
      'distanceKm is required and must be greater than 0.'
    );
  }

  const rate =
    TRANSPORT_RATE[transport] ||
    TRANSPORT_RATE.flight;

  const transportCost =
    (rate.base + rate.perKm * km) *
    2 *
    travelers;

  const nights =
    Math.max(1, days - 1);

  const hotelCost =
    TIER[tier].hotel[idx] *
    nights *
    Math.ceil(travelers / 2);

  const foodCost =
    TIER[tier].food[idx] *
    days *
    travelers;

  const activityCost =
    TIER[tier].activities[idx] *
    days *
    travelers;

  const subtotal =
    transportCost +
    hotelCost +
    foodCost +
    activityCost;

  const buffer =
    subtotal * 0.10;
  return {
    currency: 'INR',
    breakdown: {
      transport: Math.round(transportCost),
      hotel: Math.round(hotelCost),
      food: Math.round(foodCost),
      activities: Math.round(activityCost),
      buffer: Math.round(buffer)
    },
    total: Math.round(subtotal + buffer),
    perPerson: Math.round((subtotal + buffer)/travelers),
    perDay: Math.round((subtotal + buffer)/days),
    confidence: 0.85
  };
}
