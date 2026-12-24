/* Atithi: story cards and goals.
   Each option: l = label, c = cost (number or fn), fx(h) does the work and returns what happened.
   h is the Sim: h.earn, h.satAll, h.mood, h.mod, h.breakRoom, h.rep, h.chance ... */
(function () {
  const inMonth = (...m) => (S, h) => m.includes(h.month);
  const has = (h, t) => h.count(t) > 0;
  const scale = S => [0, 1, 1.6, 2.6, 4.5, 7, 10][S.stars];

  HS.EVENTS = [
    {
      id: 'power', w: 5, cd: 9, when: (S, h) => !S.ups.genset && h.guestsIn() > 2,
      t: 'Power cut', d: h => `The whole street is dark. ${h.guestsIn()} guests are in the building and the fans have stopped.`,
      o: [
        { l: 'Rent a generator', c: h => 1800 + h.guestsIn() * 120, fx: h => { h.satAll('power', -2); return 'Lights back in ten minutes. A small cheer from the third floor.'; } },
        { l: 'Candles and cold drinks', c: 600, fx: h => { h.satAll('power', -6); return 'Romantic for four minutes, then sweaty.'; } },
        { l: 'Wait it out', fx: h => { h.satAll('power', -13); return 'It took three hours. Everyone remembers all three.'; } },
      ],
    },
    {
      id: 'monkeys', w: 4, cd: 16, t: 'Monkeys on the terrace', d: () => 'A troop has moved in beside the water tank and is trying on the guests’ laundry.',
      o: [
        { l: 'Call the langur man', c: 900, fx: () => 'He made one loud call. They left in single file.' },
        { l: 'Shoo them with a broom', fx: h => { if (h.chance(0.5)) return 'It worked. You have a new respect for the broom.'; h.cost(3200, 'repairs'); return 'They took the broom, two bedsheets and a mobile phone. ₹3,200 gone.'; } },
        { l: 'Let them be', fx: h => { h.cost(1500, 'supplies'); h.satAll('event', 2); return 'Guests got great photos. You lost ₹1,500 of towels.'; } },
      ],
    },
    {
      id: 'creator', w: 4, cd: 12, when: S => S.stars >= 1, t: 'A creator in your inbox',
      d: () => '“I have two lakh followers and a flexible relationship with paying.” She wants two free nights.',
      o: [
        { l: 'Host her for free', fx: h => { const ok = h.vip('creator', 0, 2); return ok ? 'She arrives today. Whatever she writes, people will read.' : 'No room was free, so she went elsewhere.'; } },
        { l: 'Offer half price', fx: h => { if (h.chance(0.55)) { h.vip('creator', 0.5, 2); return 'She said yes, with three prayer-hands. She arrives today.'; } return 'Seen. Not replied.'; } },
        { l: 'Politely decline', fx: h => { if (h.chance(0.2)) { h.mod('all', 0.92, 3, 'Grumpy creator'); return 'She made a video about it. A small dip in bookings this week.'; } return 'She thanked you for replying at all.'; } },
      ],
    },
    {
      id: 'film', w: 3, cd: 22, when: S => S.stars >= 2, t: 'Lights, camera, lobby',
      d: () => 'A film crew wants your lobby for a day. They promise to be quiet. They have brought a wind machine.',
      o: [
        { l: 'Rent it out', fx: h => { const a = Math.round(11000 * scale(h.S) / 100) * 100; h.earn(a, 'other'); h.satAll('event', -4); return `Paid ₹${a.toLocaleString('en-IN')}. Guests had to walk behind a rain machine.`; } },
        { l: 'Only if the sign is in the shot', fx: h => { if (h.chance(0.65)) { const a = Math.round(5000 * scale(h.S) / 100) * 100; h.earn(a, 'other'); h.mod('all', 1.18, 7, 'Seen on screen'); return 'They agreed. Bookings are up all week.'; } return 'The director said it broke the realism. They left.'; } },
        { l: 'No thanks', fx: () => 'They filmed at the rival hotel. The hero slipped on their stairs.' },
      ],
    },
    {
      id: 'firedept', w: 6, cd: 14, when: S => S.stars >= 2 && !S.ups.fire, t: 'Fire department visit',
      d: () => 'The officer counts your extinguishers. It does not take long.',
      o: [
        { l: 'Install the full system now', c: h => h.cb(HS.UPS.fire.cost * 0.85), cat: 'build', fx: h => { h.S.ups.fire = h.S.day; return 'Certified, at 15% off for ordering on the spot.'; } },
        { l: 'Pay the fine', c: h => 7000 * h.S.stars, cat: 'taxes', fx: () => 'Paid, with a receipt and a look. He will be back.' },
      ],
    },
    {
      id: 'crew', w: 5, cd: 30, when: (S, h) => S.stars >= 2 && h.freeRooms('std') >= 3, t: 'Airline crew contract',
      d: h => `An airline wants 3 Standard rooms every night for two weeks, at 30% under your rate. That is ₹${Math.round(h.S.price.std * 0.7).toLocaleString('en-IN')} a night, guaranteed.`,
      o: [
        { l: 'Sign it', fx: h => { for (let i = 0; i < 3; i++) h.addParty('biz', { nights: 14, price: Math.round(h.S.price.std * 0.7), type: 'std', name: 'Air crew', crew: 1, ota: 0 }); return 'Three rooms full for a fortnight, whatever the season does.'; } },
        { l: 'Ask for full rate', fx: h => { if (h.chance(0.3)) { for (let i = 0; i < 3; i++) h.addParty('biz', { nights: 14, price: h.S.price.std, type: 'std', name: 'Air crew', crew: 1, ota: 0 }); return 'They agreed. You should do this for a living.'; } return 'They landed elsewhere.'; } },
        { l: 'Keep the rooms free', fx: () => 'More risk, more upside. That is hotels.' },
      ],
    },
    {
      id: 'otapush', w: 4, cd: 30, when: S => S.ota, t: 'The travel app wants a word',
      d: () => '“Become a Preferred Partner. Top of search for two weeks, and commission goes from 18% to 25%.”',
      o: [
        { l: 'Take the deal', fx: h => { h.mod('ota', 0.07, 14, 'Preferred Partner'); h.mod('all', 1.28, 14, 'Top of search'); return 'You are first in the list, just above a hotel shaped like a boat.'; } },
        { l: 'Stay at 18%', fx: () => 'The account manager will call again. He always does.' },
      ],
    },
    {
      id: 'bonus', w: 0, sched: '9-3', t: 'Diwali bonus',
      d: h => `${h.S.staff.length} faces are looking at you, then at the calendar, then at you again.`,
      o: [
        { l: 'A proper bonus', c: h => Math.round(h.wageBill() * 3 / 100) * 100, cat: 'wages', fx: h => { h.mood(32); return 'Three days’ pay each. Someone cried. It was you.'; } },
        { l: 'Sweets and ₹300 each', c: h => 420 * h.S.staff.length, cat: 'wages', fx: h => { h.mood(8); return 'Appreciated. The kaju katli went first.'; } },
        { l: 'Just sweets', c: h => 120 * h.S.staff.length, cat: 'wages', fx: h => { h.mood(-14); return 'Soan papdi. They know exactly what it means.'; } },
      ],
    },
    {
      id: 'suitcase', w: 3, cd: 14, when: (S, h) => h.guestsIn() > 5, t: 'A missing suitcase',
      d: () => 'It contained a laptop, a sari and, the owner insists, a very good pickle.',
      o: [
        { l: 'Pay for it', c: 5500, cat: 'other', fx: h => { h.satAll('event', 1); return 'Settled. The pickle was valued generously.'; } },
        { l: 'Search every room', fx: h => { if (h.chance(h.staffN('guard') ? 0.88 : 0.5)) { h.mod('all', 1.05, 3, 'Good story'); return 'Found under another guest’s bed. Honest mix-up, happy ending.'; } h.satAll('event', -5); return 'Nothing found, and now everyone is cross.'; } },
      ],
    },
    {
      id: 'birthday', w: 5, cd: 12, when: (S, h) => S.parties.some(p => p.seg === 'fam' && p.room), t: 'Someone turns seven',
      d: h => { const p = h.S.parties.find(q => q.seg === 'fam' && q.room); return `The girl in room ${h.roomNo(p.room)} has a birthday today. Her parents forgot the cake.`; },
      o: [
        { l: 'Cake, balloons, everyone sings', c: 800, cat: 'supplies', fx: h => { const p = h.S.parties.find(q => q.seg === 'fam' && q.room); if (p) h.sat(p, 'help', 18); h.satAll('event', 2); return 'She ate two slices and named the lift Raju.'; } },
        { l: 'Sing, at least', fx: h => { const p = h.S.parties.find(q => q.seg === 'fam' && q.room); if (p) h.sat(p, 'help', 5); return 'Off key, but from the heart.'; } },
      ],
    },
    {
      id: 'cricket', w: 5, cd: 25, when: (S, h) => h.guestsIn() > 4, t: 'India is in the final',
      d: () => 'Nobody is leaving the building tonight.',
      o: [
        { l: 'Big screen in the lobby', c: 2200, cat: 'mkt', fx: h => { const a = 260 * h.guestsIn(); h.earn(a, 'food'); const w = h.chance(0.55); h.satAll('event', w ? 8 : 3); return (w ? 'India won. A stranger hugged the receptionist. ' : 'India lost. Dinner was quiet, but everyone ordered it. ') + `₹${a.toLocaleString('en-IN')} of snacks sold.`; } },
        { l: 'Normal evening', fx: h => { h.satAll('event', -2); return 'Guests watched on one phone, in the corridor, without you.'; } },
      ],
    },
    {
      id: 'heat', w: 7, cd: 10, when: inMonth(4, 5), t: 'Forty-six degrees',
      d: () => 'Every AC is at full blast and the electricity meter is spinning like a fan.',
      o: [
        { l: 'Let them run', fx: h => { h.mod('power', 1.45, 4, 'Heatwave'); return 'Cool rooms, hot bill. Four days of it.'; } },
        { l: 'Cap every room at 24 degrees', fx: h => { h.mod('power', 1.12, 4, 'Heatwave'); h.satAll('event', -5); return 'Sensible, green, unpopular.'; } },
      ],
    },
    {
      id: 'water', w: 5, cd: 14, when: inMonth(3, 4, 5, 6), t: 'The taps are coughing',
      d: () => 'No municipal water till tomorrow. The tank has two hours left in it.',
      o: [
        { l: 'Order tankers', c: h => 1500 + 220 * h.rooms('guest').length, cat: 'power', fx: () => 'Two tankers, one very loud reverse horn. Crisis over.' },
        { l: 'Ration it', fx: h => { h.satAll('event', -9); return 'Bucket baths. Some guests called it authentic. Most did not.'; } },
      ],
    },
    {
      id: 'fog', w: 9, cd: 9, when: (S, h) => S.city === 'delhi' && (h.month === 11 || h.month === 0), t: 'The airport is shut by fog',
      d: () => 'Hundreds of passengers need a bed tonight, and some of them have found your number.',
      o: [
        { l: 'Normal rates for everyone', fx: h => { h.rush(7, { biz: 3, fam: 1, cpl: 1 }, 1.25); h.rep(0.04); return 'Tired, grateful people are on their way.'; } },
        { l: 'Double the rates tonight', fx: h => { h.mod('rate', 1.9, 1, 'Fog rates'); h.rush(7, { biz: 3, cpl: 1 }, 1.9); h.rep(-0.08); return 'They will pay. They will also remember.'; } },
      ],
    },
    {
      id: 'cow', w: 4, cd: 24, t: 'Someone is blocking the entrance',
      d: () => 'She is large, calm, and chewing your welcome garland.',
      o: [
        { l: 'Offer rotis, gently', c: 120, cat: 'supplies', fx: h => { h.mod('all', 1.05, 3, 'Famous cow'); return 'She followed the rotis down the lane. Nineteen photos were taken.'; } },
        { l: 'Wait respectfully', fx: h => { if (h.chance(0.5)) return 'Forty minutes. She left when she was ready.'; h.satAll('event', -3); return 'She sat down. Guests used the kitchen door till evening.'; } },
      ],
    },
    {
      id: 'fair', w: 5, cd: 16, when: S => S.stars >= 2, t: 'Trade fair in town',
      d: () => 'For three days every salesman in the country needs a bed, a desk and an ironed shirt.',
      o: [
        { l: 'Raise rates 25% for three days', fx: h => { h.mod('rate', 1.25, 3, 'Trade fair'); h.mod('pay', 1.2, 3, ''); h.mod('biz', 1.5, 3, 'Trade fair'); return 'Expense accounts do not blink.'; } },
        { l: 'Hold rates and fill every room', fx: h => { h.mod('biz', 1.9, 3, 'Trade fair'); h.mod('pay', 1.1, 3, ''); return 'Word got round. Expect a queue.'; } },
      ],
    },
    {
      id: 'rival', w: 4, cd: 45, when: S => S.stars >= 2, t: 'A rival opens across the road',
      d: () => 'It is called Hotel Grand Royal Palace Residency International. It has nine rooms.',
      o: [
        { l: 'Out-advertise them', c: h => 6000 * h.S.stars, cat: 'mkt', fx: h => { h.mod('all', 1.06, 8, 'Won the ad war'); return 'Your posters are bigger than their building.'; } },
        { l: 'Cut rates 10% for ten days', fx: h => { h.mod('rate', 0.9, 10, 'Price war'); return 'Nobody wins a price war, but you are not losing this one.'; } },
        { l: 'Ignore them', fx: h => { h.mod('all', 0.85, 9, 'New rival'); return 'Curious guests are trying them out. It will pass.'; } },
      ],
    },
    {
      id: 'convoy', w: 3, cd: 40, when: S => S.stars >= 2, t: 'An important office calls',
      d: () => 'They want the top floor tonight, for someone they cannot name. They have not mentioned payment.',
      o: [
        { l: 'Give it free, for goodwill', fx: h => { h.cost(1800 * h.S.stars, 'supplies'); h.mod('all', 1.1, 6, 'VIP stayed here'); return 'Twelve cars, no thank-you note, and a very good photo for the lobby.'; } },
        { l: 'Send a proper invoice', fx: h => { if (h.chance(0.5)) { const a = 9000 * h.S.stars; h.earn(a, 'rooms'); return `Paid in full, ₹${a.toLocaleString('en-IN')}. Even the accountant was surprised.`; } return 'The line went quiet, then dead.'; } },
        { l: 'We are fully booked, sir', fx: () => 'A pause. “Noted.” Nothing ever came of it.' },
      ],
    },
    {
      id: 'pipe', w: 4, cd: 14, when: (S, h) => h.rooms('guest').length >= 5, t: 'Water through the ceiling',
      d: () => 'A pipe has burst. Two floors now share a bathroom, in a way.',
      o: [
        { l: 'Emergency plumber', c: h => 2600 + 900 * h.S.stars, cat: 'repairs', fx: () => 'He arrived in eleven minutes with one spanner and total confidence.' },
        { l: 'Buckets until morning', fx: h => { h.breakRoom('tap'); h.breakRoom('tap'); h.wear(12); return 'Two rooms are out of action and the carpet squelches.'; } },
      ],
    },
    {
      id: 'photo78', w: 3, cd: 60, t: 'A photograph from 1978',
      d: () => 'An old couple at reception show you a black and white honeymoon photo. It was taken in this building.',
      o: [
        { l: 'Give them their old room, free', fx: h => { h.rep(0.1); h.mod('cpl', 1.35, 8, 'The 1978 story'); return 'They recreated the photo. It has been shared forty thousand times.'; } },
        { l: 'Frame a copy for the lobby', c: 400, cat: 'supplies', fx: h => { h.rep(0.03); return 'It hangs by the lift now. New couples stop to look.'; } },
      ],
    },
    {
      id: 'chefoffer', w: 4, cd: 26, when: (S, h) => h.staffN('chef') > 0, t: 'Your chef has an offer',
      d: () => 'A five-star wants him. They have a tandoor shipped from Italy. He would like to know why.',
      o: [
        { l: 'Match it', c: 7000, cat: 'wages', fx: h => { h.roleMood('chef', 30); return 'He is staying. Dinner tonight is spectacular.'; } },
        { l: 'Wish him well', fx: h => { h.fireOne('chef'); return 'He left you his dal recipe and a very empty kitchen.'; } },
      ],
    },
    {
      id: 'pink', w: 4, cd: 40, when: (S, h) => has(h, 'laundry'), t: 'Everything is pink',
      d: () => 'One red kurta went in with two hundred white sheets.',
      o: [
        { l: 'Buy new linen', c: h => 260 * h.rooms('guest').length + 1000, cat: 'supplies', fx: () => 'White again. The kurta has been retired.' },
        { l: 'Announce a Pink Weekend', fx: h => { if (h.chance(0.6)) { h.mod('cpl', 1.5, 4, 'Pink Weekend'); return 'Couples are booking it. Nobody must ever know.'; } h.satAll('event', -5); return 'Guests noticed the socks were pink too.'; } },
      ],
    },
    {
      id: 'vastu', w: 3, cd: 50, t: 'Money is leaving through the lobby',
      d: () => 'So says a vastu consultant, who arrived without being called. The desk faces the wrong way.',
      o: [
        { l: 'Turn the desk around', c: 2800, cat: 'repairs', fx: h => { h.mood(8); return 'Same desk, new angle. The staff do seem happier.'; } },
        { l: 'Thank him and carry on', fx: h => { if (h.chance(0.3)) { h.breakRoom('geyser'); return 'An hour later a geyser failed. Surely a coincidence.'; } return 'He left his card. It faces north.'; } },
      ],
    },
    {
      id: 'dog', w: 6, cd: 12, when: S => !S.flags.dog && S.day > 5, t: 'Someone has moved in',
      d: () => 'A street dog has slept in the lobby for three nights. The staff call him Manager.',
      o: [
        { l: 'He stays', c: 900, cat: 'supplies', fx: h => { h.S.flags.dog = 1; h.mood(10); return 'Vaccinated, collared, and already ignoring the real manager.'; } },
        { l: 'Find him a home', c: 500, cat: 'supplies', fx: h => { h.mood(-5); return 'The baker took him. The staff visit on breaks.'; } },
      ],
    },
    {
      id: 'towels', w: 4, cd: 18, when: (S, h) => S.day > 8 && !h.staffN('guard'), t: 'The towels are vanishing',
      d: () => 'Forty-two this month. One guest checked out visibly thicker than he checked in.',
      o: [
        { l: 'Replace them quietly', c: h => 1400 * h.S.stars, cat: 'supplies', fx: () => 'New towels, now with your name on them in very large letters.' },
        { l: 'Check bags at the door', fx: h => { h.cost(500, 'supplies'); h.satAll('event', -6); return 'Eleven towels recovered, and one kettle. Guests were not amused.'; } },
      ],
    },
    {
      id: 'gst', w: 3, cd: 35, when: S => S.day > 14, t: 'A GST notice',
      d: () => 'Your books are fine. The portal disagrees.',
      o: [
        { l: 'Hire an accountant', c: h => 2400 * h.S.stars, cat: 'taxes', fx: () => 'Sorted in a day. She asked if you were eating properly.' },
        { l: 'Handle it yourself tonight', fx: h => { if (h.chance(0.45)) return 'Three captchas and it went through. You are a hero.'; const a = 5000 * h.S.stars; h.cost(a, 'taxes'); return `One wrong box. Penalty of ₹${a.toLocaleString('en-IN')}.`; } },
      ],
    },
    {
      id: 'strike', w: 14, cd: 8, when: (S, h) => S.staff.length >= 4 && h.avgMood() < 38, t: 'The staff want to talk',
      d: () => 'All of them. In the lobby. They have put out a chair for you.',
      o: [
        { l: 'Listen, and pay for the overtime', c: h => Math.round(h.wageBill() * 1.6 / 100) * 100, cat: 'wages', fx: h => { h.mood(28); return 'It took an hour and a lot of tea. Things are better.'; } },
        { l: 'Promise to look into it', fx: h => { if (h.chance(0.4)) { h.mood(8); return 'They will give you a month.'; } h.fireOne(); h.fireOne(); return 'Two of them did not come in the next morning.'; } },
      ],
    },
    {
      id: 'drone', w: 4, cd: 30, when: S => S.roof.pool, t: 'A drone in the pool',
      d: () => 'It was filming your pool. It is now part of it.',
      o: [
        { l: 'Fish it out for them', fx: h => { h.mod('cpl', 1.25, 5, 'Pool video'); return 'The last four seconds of footage are the best ad you have ever had.'; } },
        { l: 'Bill them for the cleaning', fx: h => { h.earn(4500, 'other'); h.rep(-0.02); return 'Paid, and mentioned in the comments.'; } },
      ],
    },
    {
      id: 'yoga', w: 3, cd: 26, when: S => S.floors >= 4, t: 'Forty people, forty mats',
      d: () => 'A yoga group wants your roof at 5 am, every day this week.',
      o: [
        { l: 'Yes, with breakfast', fx: h => { const a = 5200 * h.S.stars; h.earn(a, 'food'); h.satAll('noise', -3); return `They paid ₹${a.toLocaleString('en-IN')}. The top floor learned to breathe at dawn.`; } },
        { l: 'Only after 8 am', fx: h => { if (h.chance(0.5)) { const a = 3600 * h.S.stars; h.earn(a, 'food'); return `Agreed, for ₹${a.toLocaleString('en-IN')}. Everyone slept.`; } return 'The sun, they said, does not negotiate.'; } },
      ],
    },
    {
      id: 'leak', w: 8, cd: 12, when: (S, h) => h.rainy && !S.flags.wp, t: 'The monsoon finds a way in',
      d: h => `There is a small waterfall on floor ${h.S.floors - 1}. A child has launched a paper boat.`,
      o: [
        { l: 'Waterproof the roof for good', c: h => 5000 + 3500 * h.S.stars, cat: 'repairs', fx: h => { h.S.flags.wp = 1; return 'Sealed. The boat has been retired with honours.'; } },
        { l: 'Buckets and hope', fx: h => { h.wear(14, h.S.floors - 1); return 'Top-floor rooms took a beating.'; } },
      ],
    },
    {
      id: 'liftjam', w: 4, cd: 16, when: (S, h) => S.floors >= 4 && !S.lift.bad, t: 'Stuck between floors',
      d: () => 'Four guests, one lift, one harmonium.',
      o: [
        { l: 'Call the lift company', c: h => 2200 + 500 * h.S.floors, cat: 'repairs', fx: h => { h.satAll('lift', -1); return 'Out in fifteen minutes. The harmonium played on.'; } },
        { l: 'Leave it to your technician', fx: h => { h.S.lift.bad = 1; return h.staffN('fix') ? 'He is on it. Stairs for everyone until then.' : 'You do not have a technician. Stairs for everyone until you hire one.'; } },
      ],
    },
    {
      id: 'buyer', w: 3, cd: 42, when: (S, h) => S.stars >= 3 && h.value() > 3000000, t: 'An offer on the table',
      d: h => `A hotel chain will pay ₹${HS.short(h.value() * 1.1)} for the whole thing. That is 10% over what your books say it is worth.`,
      o: [
        { l: 'Hear them out', fx: h => { h.S.flags.offer = { v: Math.round(h.value() * 1.1), until: h.S.day + 3 }; return 'The offer stands for three days. You can accept it in Books.'; } },
        { l: 'Not for sale', fx: h => { h.mood(5); return 'The staff heard you say it. They stood a little taller.'; } },
      ],
    },
    {
      id: 'delivery', w: 3, cd: 30, when: (S, h) => has(h, 'rest'), t: 'The neighbourhood is hungry',
      d: () => 'A delivery app wants to list your kitchen for two weeks.',
      o: [
        { l: 'Switch it on', fx: h => { h.mod('delivery', 1, 14, 'Home delivery'); h.roleMood('chef', -10); return 'Riders are queuing at the back door. The chef has started sighing.'; } },
        { l: 'Guests come first', fx: h => { h.roleMood('chef', 6); return 'The chef sent up a thank-you halwa.'; } },
      ],
    },
    {
      id: 'exams', w: 6, cd: 20, when: (S, h) => [2, 3, 4].includes(h.month) && h.freeRooms('std') >= 2, t: 'Exam centre next door',
      d: () => 'Dozens of students need cheap beds and total silence for three days.',
      o: [
        { l: '20% off Standard rooms', fx: h => { h.mod('ratestd', 0.8, 3, 'Student rate'); h.mod('back', 2.4, 3, 'Exam week'); return 'They are here with flasks and highlighters. Quietest guests ever.'; } },
        { l: 'Regular rates', fx: h => { h.mod('back', 1.35, 3, 'Exam week'); return 'A few came anyway, with their parents.'; } },
      ],
    },
    {
      id: 'school', w: 3, cd: 28, when: (S, h) => h.rooms('guest').length >= 8, t: 'School trip',
      d: () => 'Twenty-four children, two teachers, no volume control. They will use your halls and dining space for a day.',
      o: [
        { l: 'Welcome aboard', fx: h => { const a = 6500 * h.S.stars; h.earn(a, 'food'); h.satAll('noise', -5); return `₹${a.toLocaleString('en-IN')} earned. Something sticky is on every handrail.`; } },
        { l: 'Not this week', fx: () => 'You could hear them being disappointed from the bus.' },
      ],
    },
    {
      id: 'band', w: 4, cd: 20, when: (S, h) => h.guestsIn() > 4, t: 'Somebody else’s baraat',
      d: () => 'A wedding band has stopped outside your gate to tune up. It is 11 pm.',
      o: [
        { l: 'Send sweets and a hint', c: 500, cat: 'supplies', fx: () => 'They took the sweets, and eventually the hint.' },
        { l: 'Go out and dance', fx: h => { if (h.chance(0.55)) { h.satAll('event', 5); return 'Half your guests joined in. One caught the turban.'; } h.satAll('noise', -6); return 'You encouraged them. They stayed an hour.'; } },
        { l: 'Shut the windows', fx: h => { h.satAll('noise', -5); return 'The dhol does not respect windows.'; } },
      ],
    },
    {
      id: 'onestar', w: 4, cd: 20, when: S => S.reviews.length > 6, t: 'One star, unless',
      d: () => 'A guest offers not to write a one-star review, in exchange for a free dinner.',
      o: [
        { l: 'Dinner is on us', c: h => 700 * h.S.stars, cat: 'food', fx: () => 'He had seconds. No review appeared.' },
        { l: 'Go ahead, write it', fx: h => { h.review({ seg: 'biz', name: 'Anonymous', stars: 1, text: 'Refused me basic human kindness (free dinner).' }); if (h.chance(0.5)) { h.rep(0.09); return 'He did. Eleven other guests replied defending you.'; } return 'He did. It has nine laughing reactions, at least.'; } },
      ],
    },
    {
      id: 'loan', w: 4, cd: 28, when: (S, h) => S.stars >= 2 && !S.loan.bal && h.loanLimit() > 200000, t: 'The bank likes you',
      d: h => `The branch manager came in person. You are pre-approved for ₹${HS.short(Math.round(h.loanLimit() / 2 / 10000) * 10000)} with the first month’s interest waived.`,
      o: [
        { l: 'Take the loan', fx: h => { const a = Math.round(h.loanLimit() / 2 / 10000) * 10000; h.borrow(a); h.earn(Math.round(a * 0.01), 'other'); return 'The money is in your account. So is the EMI.'; } },
        { l: 'Not now', fx: () => 'He left a calendar and a pen that does not work.' },
      ],
    },
  ];

  /* ---------- Goals. One shows at a time on the main screen. ---------- */
  const g = (h, t) => h.count(t);
  HS.GOALS = [
    { t: 'Build one more Standard room', tip: 'Tap an empty space in the hotel, or open Build.', go: 'build', r: 8000, ok: (S, h) => g(h, 'std') >= 5 },
    { t: 'Build a Chai café', tip: 'Guests with nowhere to eat give fewer stars. The café is under Build, Facilities.', go: 'build', r: 12000, ok: (S, h) => g(h, 'cafe') >= 1 },
    { t: 'Hire someone for Service', tip: 'The café needs a server.', go: 'staff', r: 6000, ok: (S, h) => h.staffN('serve') >= 1 },
    { t: 'Try a new Standard rate', tip: 'In Rates, move the slider and watch how many people would still say yes.', go: 'rates', r: 5000, ok: S => S.flags.priced },
    { t: 'Fill 5 rooms in one night', tip: 'More rooms, clean rooms and a fair price.', go: 'rates', r: 14000, ok: S => S.best.occN >= 5 },
    { t: 'Hire a technician', tip: 'Broken rooms cannot be sold.', go: 'staff', r: 6000, ok: (S, h) => h.staffN('fix') >= 1 },
    { t: 'Have 8 guest rooms', tip: 'If you run out of space, add a floor under Build, Building.', go: 'build', r: 18000, ok: (S, h) => h.rooms('guest').length >= 8 },
    { t: 'Earn 2 stars', tip: 'Open Stars to see the checklist, then invite the inspector.', go: 'stars', r: 10000, ok: S => S.stars >= 2 },
    { t: 'Build a Deluxe room', tip: 'Families will not book a Standard room.', go: 'build', r: 20000, ok: (S, h) => g(h, 'dlx') >= 1 },
    { t: 'Open a Restaurant with a chef', tip: 'It serves three meals and unlocks room service.', go: 'build', r: 30000, ok: (S, h) => g(h, 'rest') >= 1 && h.staffN('chef') >= 1 },
    { t: 'Install Power backup', tip: 'Under Build, Improvements.', go: 'build', r: 12000, ok: S => S.ups.genset !== undefined },
    { t: 'Get your own booking site', tip: 'Travel apps take 18% of every booking they send you.', go: 'build', r: 15000, ok: S => S.ups.web !== undefined },
    { t: 'Buy the plot next door', tip: 'Wider floors fit suites and halls.', go: 'build', r: 40000, ok: S => S.half >= 3 },
    { t: 'Finish a month above ₹1,500 RevPAR', tip: 'RevPAR is room income divided by all rooms, sold or not. Owners live by it.', go: 'books', r: 40000, ok: S => S.hist.some(m => m.revpar >= 1500) },
    { t: 'Earn 3 stars', tip: 'Check the list in Stars.', go: 'stars', r: 40000, ok: S => S.stars >= 3 },
    { t: 'Build a Suite', tip: 'It takes three spaces in a row. Mind the ₹7,500 GST line when you price it.', go: 'build', r: 60000, ok: (S, h) => g(h, 'suite') >= 1 },
    { t: 'Upgrade a guest room to level 3', tip: 'Tap a room, then Upgrade.', go: 'hotel', r: 40000, ok: S => S.rooms.some(r => HS.ROOMS[r.t].g && r.lv >= 3) },
    { t: 'Open a Spa or a Sky bar', tip: 'Things to do in the evening lift every review.', go: 'build', r: 70000, ok: (S, h) => g(h, 'spa') >= 1 || !!S.roof.bar },
    { t: 'Earn 4 stars', tip: 'Two suites, a gym, a conference room.', go: 'stars', r: 120000, ok: S => S.stars >= 4 },
    { t: 'Host a wedding', tip: 'Build a Banquet hall. Enquiries come in season.', go: 'build', r: 200000, ok: S => S.best.weddings >= 1 },
    { t: 'Open the Rooftop pool', tip: 'Under Build, Building.', go: 'build', r: 200000, ok: S => !!S.roof.pool },
    { t: 'Earn 5 stars', tip: 'Spa, pool, banquet hall, five suites.', go: 'stars', r: 300000, ok: S => S.stars >= 5 },
    { t: 'Build a Maharaja suite', tip: 'A whole wing.', go: 'build', r: 400000, ok: (S, h) => g(h, 'royal') >= 1 },
    { t: 'Reach a hotel value of ₹10 crore', tip: 'Value is yearly operating profit times a multiple that rises with stars.', go: 'books', r: 1000000, ok: (S, h) => h.value() >= 1e8 },
    { t: 'Become a Palace hotel', tip: 'The sixth star. Very few get there.', go: 'stars', r: 3000000, ok: S => S.stars >= 6 },
  ];

  /* ---------- Money formatting, Indian style ---------- */
  HS.inr = n => (n < 0 ? '-₹' : '₹') + Math.abs(Math.round(n)).toLocaleString('en-IN');
  HS.short = n => {
    const a = Math.abs(n), s = n < 0 ? '-' : '';
    const f = (v, d) => (+v.toFixed(d)).toString();
    if (a >= 1e7) return s + f(a / 1e7, a >= 1e8 ? 1 : 2) + ' crore';
    if (a >= 1e5) return s + f(a / 1e5, a >= 1e6 ? 1 : 2) + ' lakh';
    return s + Math.round(a).toLocaleString('en-IN');
  };
  HS.sinr = n => (n < 0 ? '-₹' : '₹') + HS.short(Math.abs(n));
})();
