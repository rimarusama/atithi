/* Atithi: all the game's content and numbers. No logic beyond tiny helpers.
   Units: metres, rupees, sim seconds. One day = K.DAY sim seconds at 1x speed. */
var HS = window.HS || (window.HS = {});

HS.K = {
  SW: 3.0,   // width of one plot column
  FH: 3.2,   // floor to floor height
  RD: 3.4,   // room depth (z from 0 to -RD)
  CD: 1.1,   // corridor in front of the rooms (z from 0 to CD)
  DAY: 100,  // sim seconds in a day at 1x
  LIFTX: -0.75, STAIRX: 0.75,
};

HS.MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
HS.MON3 = HS.MONTHS.map(m => m.slice(0, 3));
HS.DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/* ---------- Cities ---------- */
HS.CITIES = {
  delhi: {
    n: 'Delhi', spot: 'Paharganj', rate: 1, build: 1, start: 90000, startMonth: 9,
    blurb: 'Business travellers on weekdays, weddings in winter, a brutal summer. The best place to learn.',
    season: [0.95, 1.15, 1.1, 0.92, 0.78, 0.72, 0.74, 0.82, 0.9, 1.15, 1.3, 1.15],
    seg: { back: 1.1, biz: 1.25, cpl: 0.9, fam: 1, tour: 1 }, wed: 1,
    sky: ['fog', '', '', '', 'heat', 'heat', 'rain', 'rain', '', '', '', 'fog'],
  },
  goa: {
    n: 'Goa', spot: 'Anjuna', rate: 1.15, build: 1.25, start: 120000, startMonth: 9, needs: 3,
    blurb: 'Couples and holidaymakers pay well from November to February. Then the monsoon empties the beach.',
    season: [1.35, 1.15, 0.98, 0.88, 0.98, 0.62, 0.52, 0.6, 0.72, 1.0, 1.25, 1.65],
    seg: { back: 1.3, biz: 0.5, cpl: 1.5, fam: 1.15, tour: 1.3 }, wed: 1.2,
    sky: ['', '', '', '', 'heat', 'rain', 'rain', 'rain', 'rain', '', '', ''],
  },
  udaipur: {
    n: 'Udaipur', spot: 'Lake Pichola', rate: 1.3, build: 1.5, start: 150000, startMonth: 9, needs: 4,
    blurb: 'Royal weddings and foreign tourists. The highest rates, the fussiest guests, and an empty June.',
    season: [1.2, 1.25, 1.02, 0.78, 0.62, 0.55, 0.7, 0.85, 0.9, 1.25, 1.5, 1.45],
    seg: { back: 0.8, biz: 0.6, cpl: 1.45, fam: 1, tour: 1.6 }, wed: 1.8,
    sky: ['', '', '', 'heat', 'heat', 'heat', 'rain', 'rain', '', '', '', ''],
  },
};

/* ---------- Guests ---------- */
// looks = parties a day who consider you, by star rating (1..6)
HS.SEGS = {
  back: { n: 'Backpacker', pl: 'Backpackers', looks: [2.3, 2.2, 1.8, 0.9, 0.4, 0.2], size: [1, 2], nights: [1, 3], pay: 0.84, pref: { std: 1 }, col: '#1f9e89', fun: { cafe: 3, bar: 3, pool: 1, gym: 0.5, shop: 1 }, want: 'Low prices, a café, no fuss' },
  biz: { n: 'Business traveller', pl: 'Business travellers', looks: [1.5, 2.7, 4.2, 5.8, 7.4, 8.6], size: [1, 1], nights: [1, 2], pay: 1.14, pref: { std: 5, dlx: 4, suite: 1 }, col: '#33549b', fun: { gym: 3, bar: 2, cafe: 2, spa: 0.6 }, want: 'Fast check-in, Wi-Fi, quiet. Mostly Monday to Thursday' },
  cpl: { n: 'Couple', pl: 'Couples', looks: [1.3, 2.0, 3.0, 4.3, 5.6, 6.8], size: [2, 2], nights: [1, 3], pay: 1.06, pref: { std: 4, dlx: 4, suite: 2, royal: 0.5 }, col: '#cf2468', fun: { spa: 3, pool: 3, bar: 3, cafe: 1, shop: 1, gym: 0.5 }, want: 'A view, a spa, peace and quiet. Weekends' },
  fam: { n: 'Family', pl: 'Families', looks: [0.7, 2.2, 3.1, 4.2, 5.2, 6.0], size: [3, 4], nights: [2, 3], pay: 1.04, pref: { dlx: 6, suite: 3, royal: 0.4 }, col: '#e08a00', fun: { pool: 5, kids: 5, shop: 1, cafe: 1 }, want: 'Deluxe rooms, a pool, somewhere for the children' },
  tour: { n: 'Foreign tourist', pl: 'Foreign tourists', looks: [0.3, 0.8, 2.1, 3.8, 5.8, 8.0], size: [1, 2], nights: [2, 4], pay: 1.24, pref: { std: 2, dlx: 5, suite: 3, royal: 1 }, col: '#7a3fa0', fun: { spa: 3, pool: 2, bar: 2, shop: 3, gym: 1 }, want: 'Spotless rooms, good food, a spa. October to March' },
  wed: { n: 'Wedding guest', pl: 'Wedding guests', looks: [0, 0, 0, 0, 0, 0], size: [2, 4], nights: [2, 2], pay: 1.1, pref: { std: 1, dlx: 1, suite: 1 }, col: '#b3202a', fun: { bar: 3, pool: 2, spa: 1 }, want: 'Food, music, and a room near the banquet hall' },
  vip: { n: 'VIP', pl: 'VIPs', looks: [0, 0, 0, 0, 0, 0], size: [1, 2], nights: [1, 2], pay: 1.6, pref: { royal: 5, suite: 5, dlx: 1 }, col: '#2a1030', fun: { spa: 3, bar: 2, gym: 1 }, want: 'Everything, immediately' },
};
HS.SEG_KEYS = ['back', 'biz', 'cpl', 'fam', 'tour'];

/* ---------- Rooms and facilities ----------
   w columns, cost, up = upgrade costs to level 2 and 3, star = unlock.
   Guest rooms: ref = fair price at 1 star, cap = people, cl = seconds to clean, q = quality by level. */
HS.ROOMS = {
  std:   { n: 'Standard room', g: 1, w: 1, cost: 20000, up: [12000, 28000], star: 1, ref: 1600, cap: 2, cl: 6.5, q: [50, 64, 78], build: 6, d: 'A bed, a fan, a window. Sleeps 2.' },
  dlx:   { n: 'Deluxe room', g: 1, w: 2, cost: 54000, up: [28000, 64000], star: 2, ref: 3500, cap: 4, cl: 9, q: [60, 74, 86], build: 8, d: 'King bed and a sofa corner. Families need this.' },
  suite: { n: 'Suite', g: 1, w: 3, cost: 165000, up: [80000, 180000], star: 3, ref: 8600, cap: 4, cl: 12, q: [72, 84, 93], build: 11, d: 'Living room, four-poster, bathtub.' },
  royal: { n: 'Maharaja suite', g: 1, w: 4, cost: 1500000, up: [500000, 1100000], star: 5, ref: 26500, cap: 6, cl: 16, q: [84, 92, 99], build: 15, d: 'A whole wing with its own plunge pool.' },

  cafe:  { n: 'Chai café', w: 1, cost: 35000, up: [22000, 50000], star: 1, noise: 2, tables: 2, fare: [150, 230, 350], power: 160, build: 6, d: 'Chai, samosa, breakfast. Needs service staff.' },
  laundry: { n: 'Laundry', w: 1, cost: 36000, up: [22000, 46000], star: 1, noise: 4, power: 260, build: 6, d: 'Rooms are cleaned faster and linen costs halve. Noisy.' },
  staff: { n: 'Staff room', w: 1, cost: 28000, up: [17000, 36000], star: 1, noise: 1, power: 60, build: 5, d: 'Lockers, tea and a bench. Staff work faster and stay longer.' },
  rest:  { n: 'Restaurant', w: 2, cost: 90000, up: [60000, 140000], star: 2, noise: 3, tables: 4, fare: [460, 780, 1350], power: 520, build: 9, d: 'Three meals a day and room service. Needs a chef and service staff.' },
  kids:  { n: 'Play zone', w: 1, cost: 52000, up: [28000, 60000], star: 2, noise: 5, seats: 2, power: 140, build: 6, d: 'Slide, ball pit, arcade. Families love it. So loud.' },
  gym:   { n: 'Gym', w: 2, cost: 110000, up: [60000, 125000], star: 3, noise: 4, seats: 4, power: 260, build: 8, d: 'Business travellers and couples use it daily.' },
  spa:   { n: 'Spa', w: 2, cost: 180000, up: [90000, 190000], star: 3, noise: 0, seats: 2, fare: [900, 1500, 2600], power: 280, build: 9, d: 'Paid treatments. Needs a therapist.' },
  conf:  { n: 'Conference room', w: 3, cost: 210000, up: [100000, 220000], star: 3, noise: 1, power: 300, build: 10, d: 'Weekday meetings, and more business travellers.' },
  shop:  { n: 'Gift shop', w: 1, cost: 65000, up: [34000, 72000], star: 3, noise: 1, power: 90, build: 6, d: 'Shawls, brass, fridge magnets. Earns from every guest who walks past.' },
  banq:  { n: 'Banquet hall', w: 4, cost: 900000, up: [400000, 900000], star: 4, noise: 7, power: 900, build: 14, d: 'Weddings. Big money, loud nights.' },
};
HS.GUEST_TYPES = ['std', 'dlx', 'suite', 'royal'];
HS.FAC_TYPES = ['cafe', 'laundry', 'staff', 'rest', 'kids', 'gym', 'spa', 'conf', 'shop', 'banq'];

// Two rooftop sites, one each side of the lift
HS.ROOF = {
  bar:  { n: 'Sky bar', side: -1, cost: 300000, star: 3, noise: 5, tables: 4, fare: [640, 640, 640], power: 420, d: 'Evenings on the roof. Loud for the floor below. Needs service staff.' },
  pool: { n: 'Rooftop pool', side: 1, cost: 700000, star: 4, noise: 2, seats: 4, power: 700, d: 'The photo everyone books for. Closed when it rains.' },
};

HS.STAR_RATE = [0, 1, 1.32, 1.75, 2.35, 3.1, 3.9]; // fair price multiplier by star rating
HS.MAX_FLOORS = [0, 4, 6, 8, 10, 12, 12];          // including the ground floor
HS.PLOT = { 3: { cost: 140000, star: 2 }, 4: { cost: 1100000, star: 4 } };
HS.floorCost = floors => Math.round(34000 * Math.pow(1.48, floors - 3) / 1000) * 1000; // cost of the next floor
HS.MULT = [0, 4, 5, 6.5, 8.5, 11, 14]; // hotel value as a multiple of yearly operating profit

/* ---------- Where people stand, in room-local metres ----------
   x from the room's left wall, z negative into the room. */
HS.SPOTS = {
  cafe: { tables: [[2.15, -0.85], [2.15, -2.35]], seat: 0.55, post: [0.75, -2.0], pass: [1.0, -1.2] },
  rest: { tables: [[2.95, -0.8], [4.95, -0.8], [2.95, -2.45], [4.95, -2.45]], seat: 0.62, post: [0.95, -2.2], post2: [0.45, -2.2], pass: [1.75, -1.4] },
  gym: { seats: [[0.95, -1.9, 'run'], [2.2, -1.9, 'run'], [3.75, -1.5, 'work'], [5.1, -1.9, 'work']] },
  spa: { seats: [[1.35, -1.0, 'lie'], [4.15, -1.0, 'lie']], post: [[2.15, -1.8], [4.95, -1.8]] },
  kids: { seats: [[1.0, -1.1, 'dance'], [2.1, -1.0, 'dance']] },
  shop: { seats: [[1.4, -1.0, 'stand'], [2.2, -1.2, 'stand']] },
};
HS.LOBBY = {
  desks: [-3.95, -3.15, -2.35], deskZ: -1.35, postZ: -2.3,
  sofas: [[2.15, -2.35], [3.45, -2.35], [2.2, -0.9], [3.6, -0.9]],
  bell: [[1.75, 0.35], [-1.75, -0.6], [1.95, -1.6]], guard: [1.15, 1.75],
};

/* ---------- Staff ---------- */
HS.ROLES = {
  desk:  { n: 'Front desk', one: 'Receptionist', wage: 620, star: 1, max: 3, col: '#8a1f4d', d: 'Checks guests in and out. Slow queues cost you stars.' },
  house: { n: 'Housekeeping', one: 'Housekeeper', wage: 430, star: 1, max: 14, col: '#0f7f7a', d: 'Turns dirty rooms around and answers towel calls.' },
  fix:   { n: 'Maintenance', one: 'Technician', wage: 560, star: 1, max: 5, col: '#c96a12', d: 'Fixes ACs, taps and the lift. Slows down wear.' },
  serve: { n: 'Service', one: 'Server', wage: 460, star: 1, max: 9, col: '#1b2a4a', d: 'Runs the café, restaurant tables, bar and room service.' },
  chef:  { n: 'Kitchen', one: 'Chef', wage: 880, star: 2, max: 6, col: '#f4f4f2', d: 'Cooks for the restaurant and room service.' },
  bell:  { n: 'Bell desk', one: 'Bellhop', wage: 400, star: 2, max: 3, col: '#b01f2e', d: 'Carries bags. Guests start their stay happier, and they tip.' },
  guard: { n: 'Security', one: 'Guard', wage: 440, star: 2, max: 2, col: '#5b5a3a', d: 'Fewer thefts and fewer bad surprises.' },
  spa:   { n: 'Spa', one: 'Therapist', wage: 780, star: 3, max: 4, col: '#7fae9b', d: 'Each one treats one party at a time.' },
};
HS.ROLE_KEYS = ['desk', 'house', 'fix', 'serve', 'chef', 'bell', 'guard', 'spa'];
HS.PAY = [
  { n: 'Tight', m: 0.85, mood: -22, d: '15% under market. People leave.' },
  { n: 'Fair', m: 1, mood: 0, d: 'Market pay.' },
  { n: 'Generous', m: 1.2, mood: 20, d: '20% over market. Faster, friendlier, loyal.' },
];

/* ---------- One-off improvements ---------- */
HS.UPS = {
  wifi:  { n: 'Fast Wi-Fi', cost: 20000, star: 1, d: 'Business guests stop complaining. They were right.' },
  genset:{ n: 'Power backup', cost: 30000, star: 1, d: 'The lights stay on when the grid does not.' },
  web:   { n: 'Your own booking site', cost: 45000, star: 1, d: 'Cuts travel-app bookings from 60% to 35%, so less commission.' },
  neon:  { n: 'Big neon sign', cost: 28000, star: 1, d: 'Seen from the station. 8% more people look you up.' },
  fire:  { n: 'Fire safety system', cost: 42000, star: 2, d: 'Required from 3 stars. Inspectors check first.' },
  cards: { n: 'Smart key cards', cost: 65000, star: 2, d: 'Check-in is 40% faster and checkout skips the queue.' },
  sound: { n: 'Soundproofing', cost: 100000, star: 2, d: 'Halves noise between rooms.' },
  lift2: { n: 'Faster lift', cost: 95000, star: 2, d: 'Nearly twice as fast, and carries 12.' },
  solar: { n: 'Solar roof', cost: 130000, star: 2, d: 'Cuts the electricity bill by a third.' },
  linen: { n: 'Hotel-grade linen', cost: 110000, star: 3, d: 'Every night feels better. Guests notice sheets.' },
  revmgr:{ n: 'Revenue manager', cost: 120000, star: 3, day: 900, d: 'Sets room prices for you every morning. Costs ₹900 a day.' },
  loyal: { n: 'Loyalty club', cost: 190000, star: 3, d: 'Happy guests come back and book direct.' },
  lift3: { n: 'Express lift', cost: 300000, star: 4, req: 'lift2', d: 'The fastest in the city. Carries 20.' },
  opsmgr:{ n: 'Operations manager', cost: 240000, star: 4, day: 1600, d: 'Hires when a team is overloaded and refurbishes worn rooms. ₹1,600 a day.' },
  conc:  { n: 'Concierge desk', cost: 180000, star: 4, d: 'Sells tours and cabs. More from every guest.' },
};
HS.UP_KEYS = Object.keys(HS.UPS);

/* ---------- Marketing, paid per day ---------- */
HS.MKT = {
  cabs:  { n: 'Cabbies and posters', cost: 700, star: 1, up: { back: 0.45, fam: 0.3 }, d: 'Drivers at the station know your name.' },
  reels: { n: 'Reels and creators', cost: 1900, star: 2, up: { cpl: 0.5, back: 0.25 }, d: 'Couples and backpackers.' },
  sales: { n: 'Corporate sales rep', cost: 2600, star: 2, up: { biz: 0.5 }, d: 'Company tie-ups for weekday nights.' },
  schools: { n: 'Family packages', cost: 2400, star: 2, up: { fam: 0.55 }, d: 'Kids eat free. Strong in school holidays.' },
  fairs: { n: 'Overseas travel fairs', cost: 5200, star: 3, up: { tour: 0.6 }, d: 'Foreign tourists, October to March.' },
  planners: { n: 'Wedding planners', cost: 6000, star: 4, up: { cpl: 0.1 }, wed: 1.7, d: 'Many more wedding enquiries.' },
};

/* ---------- Stars: what the inspector wants ---------- */
HS.STARS = {
  2: { rooms: 8, rating: 3.5, need: { cafe: 1 }, ups: [], fee: 15000, bonus: 40000 },
  3: { rooms: 11, rating: 3.8, need: { dlx: 3, rest: 1 }, ups: ['genset', 'fire'], fee: 40000, bonus: 120000 },
  4: { rooms: 17, rating: 4.0, need: { suite: 2, gym: 1, conf: 1 }, ups: ['wifi', 'lift2'], fee: 90000, bonus: 300000 },
  5: { rooms: 26, rating: 4.2, need: { suite: 5, spa: 1, banq: 1, pool: 1 }, ups: ['cards', 'linen'], fee: 200000, bonus: 600000 },
  6: { rooms: 36, rating: 4.5, need: { royal: 2, suite: 7, bar: 1, shop: 1 }, ups: ['conc', 'lift3'], fee: 500000, bonus: 2500000 },
};
HS.STAR_NAMES = ['', 'Guest house', 'Budget hotel', 'City hotel', 'Grand hotel', 'Luxury hotel', 'Palace hotel'];

/* ---------- Calendar ---------- */
// key: month-day (0 based). fest drives decorations; seg/looks multiply demand that day.
HS.CAL = {
  '0-6': { n: 'Republic Day', fest: 'flag', all: 1.15 },
  '1-3': { n: "Valentine's Day", fest: 'heart', seg: { cpl: 2 } },
  '2-1': { n: 'Eid', fest: 'lights', seg: { fam: 1.5 }, food: 1.4 },
  '2-4': { n: 'Holi', fest: 'holi', seg: { tour: 1.5, back: 1.5, cpl: 1.3 } },
  '7-3': { n: 'Independence Day', fest: 'flag', all: 1.2 },
  '9-5': { n: 'Choti Diwali', fest: 'diwali', seg: { fam: 1.3 } },
  '9-6': { n: 'Diwali', fest: 'diwali', fireworks: 1, seg: { fam: 1.4 } },
  '11-4': { n: 'Christmas', fest: 'xmas', seg: { fam: 1.4, cpl: 1.4 } },
  '11-6': { n: "New Year's Eve", fest: 'xmas', fireworks: 1, all: 1.7, pay: 1.3 },
};
HS.MONTH_NOTE = {
  delhi: ['Morning fog delays flights. Stranded passengers need beds.', 'Wedding season and pleasant weather. Couples on the 14th.', 'Eid, then Holi. The last good month before the heat.', 'Exams are on, families stay home. Business holds up.', 'It is 44 degrees. AC bills climb and tourists vanish.', 'School holidays bring families, if you have a pool.', 'Monsoon. Leaks, damp and fewer tourists.', 'Rain, but Independence Day weekend fills up.', 'Quiet. A good month to build and repair.', 'Festive season opens. Diwali on Sunday, with fireworks.', 'Peak wedding season. Raise your rates.', 'Cold, foggy and busy. New Year’s Eve is the best night of the year.'],
  goa: ['High season. Everyone wants a sea breeze.', 'Still busy. Couples on the 14th.', 'Holi on the beach, then it cools off.', 'Long weekends keep you going.', 'School holidays. Families want a pool.', 'The monsoon lands and the beach empties.', 'The wettest, emptiest month. Cut costs.', 'Rain with a few long weekends.', 'The rain thins out. Repaint now.', 'Shacks reopen. Season begins.', 'Charter flights are back. Rates rise.', 'The biggest month in Goa. Charge accordingly.'],
  udaipur: ['Weddings by the lake and clear skies.', 'Peak winter. Couples on the 14th.', 'Holi with the palace crowd.', 'Getting hot. Tourists thin out.', 'Too hot for the lake. Rates fall.', 'The emptiest month of the year.', 'First rain fills the lake.', 'Green hills, weekend crowds.', 'Quiet before the season.', 'Season opens, Diwali on Sunday.', 'Royal wedding season. Everyone is paying.', 'Full lakeside, full rates, New Year’s Eve.'],
};

/* ---------- Names ---------- */
HS.NAMES = {
  f: ['Ananya', 'Meera', 'Ishita', 'Sana', 'Maria', 'Harleen', 'Lakshmi', 'Dolma', 'Moumita', 'Kavya', 'Zoya', 'Neha', 'Ritu', 'Farah', 'Pooja', 'Shreya', 'Nandini', 'Asha', 'Leela', 'Tara', 'Bhavna', 'Rukhsar', 'Jaya', 'Gauri', 'Mercy', 'Simran', 'Trisha', 'Vidya'],
  m: ['Rohan', 'Kabir', 'Farhan', 'Joseph', 'Gurpreet', 'Naveen', 'Tenzin', 'Debjit', 'Aarav', 'Sameer', 'Yusuf', 'Vikram', 'Manoj', 'Anil', 'Suresh', 'Karthik', 'Dev', 'Nikhil', 'Harsh', 'Bilal', 'Prakash', 'Ravi', 'Thomas', 'Lalit', 'Gopal', 'Ajay', 'Deepak', 'Mohan'],
  xf: ['Emma', 'Yuki', 'Chloe', 'Ingrid', 'Olivia', 'Mei', 'Sofia', 'Hannah', 'Amara', 'Lucia', 'Freya', 'Naomi'],
  xm: ['Lukas', 'Kenji', 'Hugo', 'Liam', 'Mateo', 'Jun', 'Oscar', 'Noah', 'Kofi', 'Pierre', 'Tomas', 'Ethan'],
  l: 'ABCDGHIJKLMNPQRSTV',
};

/* ---------- What guests write. Keys match satisfaction moments. ---------- */
HS.SAY = {
  queue: { g: ['Keys in hand in under a minute.', 'Checked in before my chai cooled.'], b: ['Stood at reception long enough to memorise the carpet.', 'The check-in queue moved like a government file.', 'By the time we got the key, it felt like checkout.'] },
  ready: { b: ['Room was "just being cleaned, sir" for ages.', 'We became part of the lobby furniture.'] },
  clean: { g: ['Spotless. You could eat off the floor. We did not.', 'Sheets so crisp they crackled.'], b: ['Found someone else’s sock. It has been returned.', 'Dust thick enough to sign my name in.'] },
  room: { g: ['Lovely room, did not want to leave it.', 'The bed deserves its own review. Five stars.', 'Room looks better than the photos. Rare.'], b: ['Room has seen things. It needs a rest.', 'The mattress and I did not get along.'] },
  wear: { b: ['Paint peeling, tap dripping, fan wobbling. A trio.', 'Tired furniture. So were we, but it was there first.'] },
  value: { g: ['Honest price for what you get.', 'Checked the bill twice. It really was that reasonable.'], b: ['At this price I expected the bed to make itself.', 'Nice, but my wallet needed the spa more than I did.'] },
  noise: { g: ['Slept like a log. Silent floor.'], b: ['Our wall is shared with what I believe is a percussion school.', 'Heard every plate in the kitchen by name.', 'Bring earplugs. Bring two pairs.'] },
  view: { g: ['Whole city from the window. Ask for a high floor.', 'Watched the sun come up from bed.'] },
  lift: { b: ['The lift runs on its own calendar.', 'Took the stairs. The lift may still be coming.'] },
  food: { g: ['The dal makhani deserves its own booking page.', 'Breakfast alone is worth the stay.', 'Ordered twice, regretted nothing.'], b: ['Ordered dinner. Received breakfast weather.', 'Food came eventually. So did winter.'] },
  nofood: { b: ['Nowhere to eat inside, so dinner was biscuits.', 'Great hotel for people who do not get hungry.'] },
  fun: { g: ['Spent half the trip in the pool and spa.', 'Kids refused to leave. Neither did I.', 'So much to do we skipped the sightseeing.'], b: ['Nothing to do in the evening except count tiles.'] },
  help: { g: ['Asked for towels, had towels. Magic.', 'Staff fixed things before I finished complaining.', 'The owner sorted it personally. Class.'], b: ['Still waiting for those towels. I am home now.', 'Called reception three times. We are on first-name terms.'] },
  broke: { b: ['AC had two settings: off, and thinking about it.', 'Shower had moods.'] },
  wifi: { g: ['Wi-Fi strong enough for three video calls.'], b: ['The Wi-Fi is a rumour.', 'Sent one email. It is still sending.'] },
  power: { b: ['Power went out. Romantic for four minutes.'] },
  staffm: { g: ['Everyone smiled like they meant it.', 'Warmest staff in the city.'], b: ['Staff look like they need a holiday more than us.'] },
  bags: { g: ['Bags upstairs before we were.'] },
  linen: { g: ['Where do they buy these sheets? Asking seriously.'] },
  party: { g: ['What a wedding. What a buffet.', 'Danced till the band gave up.'], b: ['Someone else’s wedding, all night, through the wall.'] },
  fest: { g: ['Diyas on every step. Beautiful.', 'They shared festival sweets with every room.'] },
  event: { g: ['They handled a mess with a smile.'], b: ['A strange day at the hotel. Best not discussed.'] },
};
HS.OPEN = {
  5: ['Will be back.', 'Told my whole family.', 'Best stay in the city.', 'Full marks.'],
  4: ['Good stay.', 'Would stay again.', 'Mostly lovely.'],
  3: ['It was fine.', 'Average.', 'Does the job.'],
  2: ['Not great.', 'Expected more.'],
  1: ['Never again.', 'Avoid.'],
};
HS.MOM_NAMES = { queue: 'Check-in wait', ready: 'Room not ready', clean: 'Cleanliness', room: 'Room comfort', wear: 'Worn-out room', value: 'Value for money', noise: 'Noise', view: 'The view', lift: 'Lift wait', food: 'Food', nofood: 'Nowhere to eat', fun: 'Things to do', help: 'Help when asked', broke: 'Something broke', wifi: 'Wi-Fi', power: 'Power cut', staffm: 'Staff mood', bags: 'Bags carried', linen: 'Linen', party: 'The wedding', fest: 'Festival touches', event: 'That incident' };

HS.REQ = {
  towel: { n: 'More towels', role: 'house', t: 3 },
  ac: { n: 'AC not cooling', role: 'fix', t: 6, br: 1 },
  tap: { n: 'Leaking tap', role: 'fix', t: 5, br: 1 },
  tv: { n: 'TV not working', role: 'fix', t: 4, br: 1 },
  geyser: { n: 'No hot water', role: 'fix', t: 6, br: 1 },
  food: { n: 'Room service', role: 'serve', t: 1 },
};
