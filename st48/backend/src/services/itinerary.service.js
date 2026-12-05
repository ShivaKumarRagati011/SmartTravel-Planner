const DEST_DATA = {
  goa:     { morning: ['Beach walk at Baga', 'Water sports at Calangute', 'Sunrise at Vagator'], afternoon: ['Fort Aguada', 'Anjuna flea market', 'Spice plantation'], evening: ['Beach shack dinner', 'Night market at Arpora', 'Sunset at Chapora'] },
  manali:  { morning: ['Solang Valley paragliding', 'Hadimba temple', 'Snow trek'], afternoon: ['Old Manali cafes', 'Vashisht hot springs', 'Mall Road shopping'], evening: ['Bonfire at camp', 'Mountain view dinner', 'Stargazing'] },
  kerala:  { morning: ['Houseboat backwaters', 'Tea estate walk', 'Ayurvedic massage'], afternoon: ['Fort Kochi walk', 'Kathakali performance', 'Spice market'], evening: ['Sunset at Kovalam', 'Traditional sadya dinner', 'Beachside cafe'] },
  jaipur:  { morning: ['Amber Fort', 'Hawa Mahal', 'City Palace'], afternoon: ['Johari Bazaar', 'Block printing workshop', 'Albert Hall'], evening: ['Chokhi Dhani', 'Rajasthani thali', 'Light & sound show'] },
  ladakh:  { morning: ['Pangong Tso drive', 'Nubra Valley ride', 'Thiksey monastery'], afternoon: ['Sand dunes', 'Diskit monastery', 'Magnetic Hill'], evening: ['Camp dinner', 'Stargazing', 'Local Ladakhi meal'] },
  default: { morning: ['Explore local market', 'Top attraction', 'Walking tour'], afternoon: ['Local cuisine lunch', 'Heritage walk', 'Scenic viewpoint'], evening: ['Sunset point', 'Local dinner', 'Cultural show'] }
};

function pick(arr, i) { return arr[i % arr.length]; }

export function generateItinerary(input) {
  const { destination = 'Trip', startDate, endDate, travelers = 1, budget = 0 } = input;
  let days = 1;
  if (startDate && endDate) {
    days = Math.max(1, Math.ceil((new Date(endDate) - new Date(startDate)) / 86400000) + 1);
  }
  const key = destination.toLowerCase().split(' ')[0].replace(/[^a-z]/g, '');
  const destinationDefaults = {
    paris: {
      morning: ['Eiffel Tower', 'Louvre Museum', 'Montmartre'],
      afternoon: ['Seine River', 'Notre-Dame area', 'Champs-Élysées'],
      evening: ['Latin Quarter dinner', 'Local French café', 'Evening around the city centre']
    },
    london: {
      morning: ['Tower of London', 'Westminster', 'British Museum'],
      afternoon: ['Thames sightseeing', 'Covent Garden', 'Buckingham Palace'],
      evening: ['South Bank', 'London dinner', 'Evening city walk']
    }
  };
  const data = DEST_DATA[key] || destinationDefaults[key] || {
    morning: [`Explore ${destination} city centre`, `Visit a major attraction in ${destination}`, `Morning walk around ${destination}`],
    afternoon: [`Try local food in ${destination}`, `Explore a cultural area in ${destination}`, `Visit a local market in ${destination}`],
    evening: [`Sunset around ${destination}`, `Local dinner in ${destination}`, `Relax near ${destination} city centre`]
  };
  const dailyBudget = budget > 0 ? Math.round(budget / days) : 0;

  const itinerary = [];
  for (let i = 0; i < days; i++) {
    const isFirst = i === 0;
    const isLast = i === days - 1;
    const activities = [];
    if (isFirst) {
      activities.push({ time: '12:00', title: 'Arrival & check-in', desc: 'Arrive at ' + destination, category: 'Transport' });
      activities.push({ time: '15:00', title: 'Rest & freshen up', desc: 'Settle in', category: 'Rest' });
      activities.push({ time: '18:30', title: pick(data.evening, 0), desc: 'First evening', category: 'Food' });
    } else if (isLast) {
      activities.push({ time: '08:00', title: pick(data.morning, i), desc: 'Last morning', category: 'Activity' });
      activities.push({ time: '11:00', title: 'Hotel check-out', desc: 'Pack up', category: 'Other' });
      activities.push({ time: '16:00', title: 'Departure', desc: 'Head home', category: 'Transport' });
    } else {
      activities.push({ time: '08:00',   title: pick(data.morning, i),     desc: 'Morning',   category: 'Activity' });
      activities.push({ time: '12:30',   title: 'Lunch at local restaurant', desc: 'Try cuisine', category: 'Food' });
      activities.push({ time: '14:00',   title: pick(data.afternoon, i),   desc: 'Afternoon', category: 'Activity' });
      activities.push({ time: '18:30',   title: pick(data.evening, i),     desc: 'Evening',   category: 'Food' });
    }
    const perDay = Math.round((dailyBudget || 5000 * travelers) / travelers);
    itinerary.push({
      day: i + 1,
      date: startDate ? new Date(new Date(startDate).getTime() + i * 86400000).toISOString().split('T')[0] : '',
      title: 'Day ' + (i + 1) + (isFirst ? ' - Arrival' : isLast ? ' - Departure' : ' - Explore'),
      activities,
      estimatedPerPerson: perDay,
      estimatedTotal: perDay * travelers
    });
  }

  return { destination, startDate: startDate || '', endDate: endDate || '', days, travelers, budget,
    estimatedTotalCost: budget, perPerson: travelers > 0 ? Math.round(budget / travelers) : 0,
    perDay: dailyBudget, itinerary };
}
