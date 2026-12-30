/* Two Tables, One Home — all 103 scenes of the game. This is the only file with questions and answers.
 *
 * scene(id, topic, options, title, story, question, [answer 1, answer 2, answer 3], 'Talk about it' question)
 * One answer: [text, what happens, [trust, respect, boundaries, flexibility], { tone, flag, badge }]
 *
 * Words that change for every player (A = the person who reads, B = the partner):
 *   {partnerB}  {countryA} {countryB}  {langA} {langB}  {ageA} {ageB} {futureA}
 *   {heB} {himB} {hisB}: he/him/his, she/her/her, or they/them/their when no gender was chosen
 *   {dishA} {dishB}  {relativeA} {relativeB}  {holidayA} {holidayB}  {loanA}: a loan in the money of country A
 *
 * Options: life = only in "Big Life"; twoCountries / twoLanguages / twoDinners = only when they are different;
 *   minAge / maxAge = both players' ages; predict = guess your partner; after = comes after that scene;
 *   versions = another story for a gender ('m' or 'w') or an age.
 */
(function (global) {
    'use strict';

    const Data = global.TwoTablesData;
    if (!Data || !Data.NODES) return;

    const TOPICS = {
        opener: ['The Beginning', 'fa-key', 'sunset'], finale: ['The Last Question', 'fa-champagne-glasses', 'gold'],
        family: ['Family', 'fa-house', 'terracotta'], social: ['Friends', 'fa-user-group', 'slate'],
        lifestyle: ['Daily Life', 'fa-mug-hot', 'teal'], love: ['Love', 'fa-heart', 'rose'], spicy: ['Spicy', 'fa-fire', 'plum'],
        money: ['Money', 'fa-coins', 'gold'], work: ['Work', 'fa-briefcase', 'slate'], future: ['The Future', 'fa-compass', 'forest'],
        kids: ['Kids', 'fa-child', 'sunset'], faith: ['Faith', 'fa-hands', 'sage'], big: ['Big Decisions', 'fa-scale-balanced', 'dusk']
    };
    let extra = 100;

    function scene(id, topic, options, title, story, question, answers, talkPrompt) {
        const chapter = /^ch(\d+)_/.test(id) ? Number(RegExp.$1) : ++extra;
        const [topicName, icon, mood] = TOPICS[topic];
        const node = Object.assign({
            id, chapter, chapterTitle: topicName, category: topic, icon, mood, eyebrow: topicName, title,
            paragraphs: [story], question, talkPrompt,
            choices: answers.map(([text, reaction, d, more]) => Object.assign({
                text, reaction, delta: { trust: d[0], respect: d[1], boundaries: d[2], adaptability: d[3] }
            }, more))
        }, options);
        if (options.slider) {
            const max = [33, 66, 100];
            node.slider = {
                min: 0, max: 100, default: 50, prompt: question, leftLabel: options.slider[0], rightLabel: options.slider[1],
                labels: answers.map((a, i) => ({ max: max[i], text: a[0] })),
                bands: answers.map((a, i) => ({ max: max[i], choiceIndex: i }))
            };
        }
        Data.NODES[id] = node;
    }

    /* ── OPENINGS (one starts every game) ── */
    scene('ch1_s1', 'opener', { predict: true, keepsake: 'flight_stub' },
        'Two Families, One Holiday',
        'Only ten days off. {holidaysAB}.',
        'Where do you go?', [
            ['One family this year, the other next year', 'Fair! Now somebody must call {relativeB}.', [6, 4, 7, -2], { tone: 'Direct', flag: { holiday_split_style: 'split_years' }, badge: 'calendar_peacekeeper' }],
            ['Nobody travels. Everyone comes to us!', 'Two menus, one small kitchen. Good luck!', [4, 7, 4, 6], { tone: 'Warm', flag: { holiday_split_style: 'hosted_neutral' }, badge: 'calendar_peacekeeper' }],
            ['My family first, yours next year', '{partnerB} says: "Okay. But I write it down!"', [4, 3, 8, -3], { tone: 'Guarded', flag: { holiday_split_style: 'pushed_own_family' }, ownSide: true }]
        ],
        'Who would be sadder without us this year?');
    scene('deck_open_lease', 'opener', { keepsake: 'house_key' },
        '24 Hours to Decide',
        'A nice flat! {partnerB} wants a quiet street. You want a balcony in the center.',
        'How do you choose?', [
            ['We both write three wishes and compare', 'Two lists. One match: a big kitchen.', [6, 5, 5, 3], { tone: 'Direct' }],
            ['Take the quiet one, make it cozy', 'Quiet street, best coffee corner.', [5, 6, -1, 7], { tone: 'Warm' }],
            ['Flip a coin', 'The coin is in the air. Now you know what you want!', [6, 4, 2, 6], { tone: 'Playful' }]
        ],
        'What must our home have?');
    scene('deck_open_airport', 'opener', { chat: { sender: '{relativeB}', time: '10:48 PM', text: 'Did {heB} land??' }, chatDraft: true },
        'Three Hours Late',
        '{partnerB}\'s flight from {countryB} is late. You wait at the airport.',
        'What do you write?', [
            ['Not yet! I am here with snacks', '{relativeB} loves you now.', [6, 7, 2, 5], { tone: 'Warm' }],
            ['I will write when we are home', 'Short, clear, calm.', [5, 3, 7, 2], { tone: 'Direct' }],
            ['Still waiting. I made a funny sign!', '{partnerB} sees the sign and laughs {hisB} tiredness away.', [6, 5, 2, 7], { tone: 'Playful' }]
        ],
        'How often should we write to the family?');
    scene('deck_open_vacation', 'opener', {},
        'Plan or No Plan?',
        'First trip together. You booked every dinner. {partnerB} packed only sunglasses.',
        'How do you travel?', [
            ['One plan a day, the rest free', 'One museum, one nap. Perfect.', [6, 6, 4, 6], { tone: 'Direct' }],
            ['No plan. {partnerB} leads!', 'You get lost. You find the best street food.', [4, 6, -2, 8], { tone: 'Playful' }],
            ['Book only dinner. I am dangerous when hungry', 'Now {partnerB} knows the danger.', [8, 4, 5, 3], { tone: 'Warm' }]
        ],
        'Which trip should we do next?');

    /* ── ENDINGS (one closes every game) ── */
    scene('ch8_s1', 'finale', { keepsake: 'house_key', badgeOnComplete: 'united_front' },
        'The First Party',
        'Your home is ready. {partnerB} asks: "What kind of party do we want?"',
        'What do you say?', [
            ['Both cultures, one crazy table', '{dishA} next to {dishB}. Perfect.', [7, 7, 5, 6], { tone: 'Warm' }],
            ['Small, only the closest people', 'Few people, long talks.', [6, 2, 9, 2], { tone: 'Direct' }],
            ['Big and loud, everyone!', 'The neighbors come too. Why not?', [2, 9, -3, 8], { tone: 'Bold' }]
        ],
        'Who must be at our table?');
    scene('ch8_s3', 'finale', {},
        'Before the Doorbell',
        'Guests come in five minutes. You two have one quiet drink.',
        'What do you drink to?', [
            ['To always telling the truth', 'You both mean it. Cheers.', [8, 3, 5, 2], { tone: 'Direct' }],
            ['To both our families', 'Two families, one big thank you.', [4, 8, 2, 5], { tone: 'Warm' }],
            ['To our beautiful chaos', 'The doorbell rings. The chaos is here!', [6, 4, 5, 7], { tone: 'Playful' }]
        ],
        'What did we do well this year?');
    scene('deck_end_midnight', 'finale', { keepsake: 'house_key' },
        'Almost Midnight',
        'One year together. {partnerB} asks: "One promise for next year?"',
        'What do you promise?', [
            ['Never go to sleep angry', 'Some nights will be long. Worth it.', [8, 4, 6, 2], { tone: 'Direct' }],
            ['Never forget where we come from', 'Two countries, one balcony.', [6, 8, 3, 5], { tone: 'Warm' }],
            ['One crazy trip', 'Bags are almost packed.', [6, 5, 3, 8], { tone: 'Playful' }]
        ],
        'What do we promise each other?');
    scene('deck_end_toast', 'finale', {},
        'Speech!',
        'At dinner a friend shouts: "How do you two make it work?"',
        'What do you say?', [
            ['"It is hard, but we are a team!"', 'Big applause. Your best speech.', [7, 5, 5, 6], { tone: 'Playful' }],
            ['"Thanks to both our families"', '{relativeA} cries a little.', [5, 9, 2, 5], { tone: 'Warm' }],
            ['"Clear rules and bad jokes"', 'Three couples write it down.', [8, 5, 7, 3], { tone: 'Direct' }]
        ],
        'What is our secret?');
    scene('deck_end_passports', 'finale', {},
        'Where Next?',
        'Two passports on the table. One free month.',
        'Where do you go?', [
            ['A country new for both', 'Nobody is the guide. Two tourists!', [6, 5, 5, 9], { tone: 'Bold' }],
            ['To both our families', 'Two families, five kilos more.', [6, 9, 3, 5], { tone: 'Warm' }],
            ['Nowhere. Sofa!', 'One month, no alarm clock.', [8, 5, 6, 4], { tone: 'Direct' }]
        ],
        'Where are we really at home?');

    /* ── FAMILY ── */
    scene('ch1_s2', 'family', { after: 'ch1_s1', chat: { sender: 'Family group chat', time: '8:19 PM', text: 'Arriving Thursday or Friday?' }, chatDraft: true },
        'The Family Chat',
        'Your uncle writes in the family chat. Both days are bad for you.',
        'What do you write?', [
            ['We love you! We will come January 3 to 8', 'Four minutes of silence. Then a thumbs up.', [5, 3, 7, -1], { tone: 'Direct' }],
            ['Flights are crazy! Video call instead?', 'Three laughing faces. Nobody is angry.', [3, 5, 3, 5], { tone: 'Playful' }],
            ['We talk tonight and answer tomorrow', 'You decide together first. Smart.', [7, -2, 7, 3], { tone: 'Guarded' }]
        ],
        'Who answers the family chat too fast?');
    scene('ch2_s1', 'family', { keepsake: 'brass_spoon', badgeOnComplete: 'third_serving_survivor' },
        'The Third Plate',
        'You are full. {relativeB} comes with more {dishB} and a big smile.',
        'What do you do?', [
            ['"Delicious, but I will explode!"', 'Big laugh. You are free!', [5, 5, 6, 2], { tone: 'Direct', flag: { food_honesty: 'spoke_up' } }],
            ['Take a little, ask for a box', 'You are the new favorite. And you have lunch for tomorrow.', [2, 7, 2, 6], { tone: 'Warm', flag: { food_honesty: 'polite_silence' } }],
            ['Secretly give it to {partnerB}', '{partnerB} whispers: "You owe me a coffee."', [4, 2, -2, 5], { tone: 'Playful', flag: { food_honesty: 'polite_silence' } }]
        ],
        'How do we say no to food without hurting anyone?');
    scene('ch2_s2', 'family', {},
        'Too Spicy!',
        'You said: "I love spicy food!" One bite later, your mouth is on fire.',
        'What do you do?', [
            ['"I lied! Bring yogurt!"', 'The whole table laughs. They love you now.', [6, 4, 2, 6], { tone: 'Playful' }],
            ['Smile and eat very, very slowly', '{partnerB} sees one tear. You win respect.', [6, 6, 7, -1], { tone: 'Guarded' }],
            ['Ask for the recipe, less spicy', '{relativeB} is very proud and starts to explain.', [4, 7, 4, 3], { tone: 'Warm' }]
        ],
        'Which food was a shock for you?');
    scene('ch4_s1', 'family', { keepsake: 'phrase_card' },
        'Three Hours of Smiling',
        'Lunch with {partnerB}\'s family. Everyone talks fast. You understand half.',
        'What do you do?', [
            ['{phraseB}', 'Everybody stops, then everybody cheers!', [5, 8, 2, 6], { tone: 'Warm', flag: { language_effort: 'active_learning' }, badge: 'live_translator' }],
            ['Ask for ten quiet minutes', '{partnerB} gives you the balcony and a glass of water.', [7, 3, 7, 2], { tone: 'Direct', flag: { language_effort: 'relied_on_partner' } }],
            ['Agree with everything {relativeB} says', 'You just agreed to something. But what?', [2, 4, 1, 6], { tone: 'Playful', flag: { language_effort: 'relied_on_partner' } }]
        ],
        'How can I help you when my family is too much?');
    scene('ch4_s2', 'family', { twoLanguages: true, after: 'ch4_s1' },
        'What Did They Say?',
        '{askFastB} Everyone waits. You understand nothing.',
        'What do you do?', [
            ['"Translate! My lawyer is listening!"', 'The best joke of the day.', [5, 6, 4, 6], { tone: 'Playful', badge: 'live_translator' }],
            ['Ask {partnerB}: "What did they say?"', 'They want lunch at your home. Next Sunday!', [7, 4, 6, 1], { tone: 'Direct' }],
            ['Smile and win some time', '{relativeB} smiles too. Now you must host lunch.', [6, 5, 8, -1], { tone: 'Guarded' }]
        ],
        'Do we ask, or do we pretend to understand?');
    scene('ch6_s1', 'family', { versions: [{ minAge: 46, story: 'Your cousin says: "{ageA} years old, and you still live like students?"' }], keepsake: 'voicemail_tape' },
        'Too Slow for the Family',
        'Your cousin says: "{ageA} years old, and still no house?"',
        'What do you answer?', [
            ['"We go at our own speed"', 'Short, kind, finished.', [7, 4, 9, 1], { tone: 'Direct', flag: { boundary_moment: 'united_front' }, badge: 'unbothered_by_aunties' }],
            ['Laugh, say thanks, promise nothing', 'Everyone is happy. You promised nothing.', [4, 7, 4, 5], { tone: 'Playful', flag: { boundary_moment: 'united_front' }, badge: 'unbothered_by_aunties' }],
            ['Say nothing, talk about it at home', 'A quiet lunch. The talk comes later.', [3, 9, -2, 6], { tone: 'Guarded', flag: { boundary_moment: 'avoided_talk' } }]
        ],
        'Which family question do you hate most?');
    scene('ch9_s1', 'family', {},
        'Thirty Extra Cousins',
        'You plan a party for 40 people. {relativeA} invites 30 more cousins!',
        'What do you do?', [
            ['Same number for both families', 'Fair. {relativeA} needs one day to accept it.', [6, 4, 8, 1], { tone: 'Direct', flag: { guest_style: 'two_lists' } }],
            ['Come all! We spend less elsewhere', 'Fewer flowers, more dancing.', [4, 8, -2, 6], { tone: 'Warm' }],
            ['Two parties: friends, then family', 'Two parties! You need two outfits.', [7, 6, 5, 5], { tone: 'Playful' }]
        ],
        'How many people is a good party?');
    scene('ch9_s2', 'family', { twoLanguages: true, after: 'ch9_s1' },
        'The Silent Table',
        'At your party, two relatives sit together. One speaks {langA}, the other {langB}.',
        'How do you help?', [
            ['Put a friend between them', 'After dessert they show family photos.', [5, 7, 3, 5], { tone: 'Warm' }],
            ['Give them a card with easy words', 'They say it all wrong. Best table of the night!', [4, 6, 2, 7], { tone: 'Playful' }],
            ['Each sits with their own family', 'Everyone relaxes. Nobody is lost.', [6, 7, 8, -2], { tone: 'Guarded' }]
        ],
        'Who from our families would be good friends?');
    scene('ch13_s1', 'family', { slider: ['Always open', 'Ask me first'] },
        'Surprise Visit!',
        'Saturday morning. Your relatives are at the door with cakes. Your home is a mess.',
        'How do you feel about surprise visits?', [
            ['Come in!', 'Nobody sees the mess. They see the cake.', [4, 8, -3, 7], { tone: 'Warm' }],
            ['Write 30 minutes before', 'Enough time to hide the laundry.', [7, 6, 6, 4], { tone: 'Direct', flag: { door_style: 'ask_first' } }],
            ['Ask me one day before', 'Your home, your peace.', [5, 3, 9, -1], { tone: 'Guarded', flag: { door_style: 'ask_first' } }]
        ],
        'Who can come without calling?');
    scene('ch13_s2', 'family', {},
        'The Cousin on the Sofa',
        'Your cousin sleeps on your sofa. "Can I stay ten more days?"',
        'What do you say?', [
            ['"Sorry, you must leave on Sunday"', 'A hug, a train ticket, a free sofa.', [7, 5, 8, 2], { tone: 'Direct' }],
            ['"Five days, okay"', 'Five days. You count them all.', [5, 8, 2, 6], { tone: 'Warm' }],
            ['"I help you find a room"', 'Everyone sleeps better, and you are still friends.', [6, 5, 6, 5], { tone: 'Playful' }]
        ],
        'How long can a guest stay?');
    scene('deck_fam_shoes', 'family', {},
        'Shoes On, Shoes Off',
        'Your guests walk on the clean carpet with their shoes on. {partnerB} looks at you.',
        'What do you do?', [
            ['Put slippers at the door', 'Everyone wants the funny ones.', [5, 7, 6, 5], { tone: 'Warm' }],
            ['"Shoes off, please!"', 'Ten seconds, clean carpet.', [7, 4, 8, 2], { tone: 'Direct' }],
            ['Say nothing this time', 'Nice guests, dirty carpet. Next time!', [6, 9, -1, 7], { tone: 'Guarded' }]
        ],
        'Which house rule is important to you?');
    scene('deck_fam_parenting', 'family', {},
        'Free Advice',
        'An aunt explains how to clean, cook and live. In your own kitchen.',
        'What do you do?', [
            ['"Thank you!" and change the topic', 'She is happy. You change nothing.', [5, 8, 4, 6], { tone: 'Warm' }],
            ['"We like it our way"', 'Friendly and clear.', [8, 4, 8, 2], { tone: 'Direct' }],
            ['Give her more tea', 'Tea is stronger than advice.', [4, 7, 3, 6], { tone: 'Playful' }]
        ],
        'Whose advice do we really want?');
    scene('deck_fam_festival', 'family', {},
        'Two Parties, One Saturday',
        '{holidayB} with {partnerB}\'s family, and a big party with yours. Same day!',
        'What do you do?', [
            ['Lunch with one, dinner with the other', 'Two meals, two families, zero space.', [6, 8, 3, 7], { tone: 'Warm' }],
            ['One this year, one next year', 'Fair. Write it in the calendar!', [7, 5, 6, 4], { tone: 'Direct' }],
            ['One big party for both!', 'Your home is the best party in town.', [5, 7, 4, 8], { tone: 'Playful' }]
        ],
        'Which celebration is most important to you?');
    scene('deck_fam_videocall', 'family', {},
        'Eight Relatives in Your Bed',
        'Sunday, 8 AM. Eight relatives of {partnerB} video call you. You are in bed.',
        'What do you do?', [
            ['Wave for one minute', 'One minute, eight smiles, back to bed.', [4, 8, 3, 6], { tone: 'Warm' }],
            ['"I call you at four!"', 'You sleep. They wait.', [7, 4, 8, 2], { tone: 'Direct' }],
            ['Show them the ceiling', '"Nice lamp!" says {relativeB}.', [5, 5, 2, 7], { tone: 'Playful' }]
        ],
        'How often should we call home?');
    scene('fam_serve', 'family', { versions: [{ sex: 'w', story: 'After lunch, the women clean and the men sit. An aunt gives you a towel.' }, { sex: 'm', story: 'After lunch, the women clean. The men call you to the sofa: "Come, sit!"' }] },
        'Who Cleans the Table?',
        'After the family lunch, some people clean. Others sit on the sofa.',
        'What do you do?', [
            ['Say: "Everybody helps!"', 'A shock. Then ten people in one kitchen.', [8, 1, 4, 7], { tone: 'Direct' }],
            ['Their house, their way', 'A quiet day. You talk about it at home.', [6, 8, 2, 6], { tone: 'Warm' }],
            ['We two clean together', 'Two people, one towel, many smiles.', [5, 5, 3, 7], { tone: 'Playful' }]
        ],
        'Who did the housework in your family?');
    scene('fam_role', 'family', { versions: [{ sex: 'w', story: 'An aunt tells you: "A good woman cooks every day."' }, { sex: 'm', story: 'An uncle tells you: "A real man pays for everything."' }] },
        'The Good Partner',
        'A relative explains to you what a good partner must do.',
        'What do you do?', [
            ['Smile and do it my way', 'A nice smile. Nothing changes.', [5, 5, 9, 0], { tone: 'Guarded' }],
            ['"We do everything together"', '{partnerB} says: "Exactly!"', [7, 5, 6, 3], { tone: 'Direct' }],
            ['Listen. Maybe one thing is true', 'One thing was true. Only one.', [6, 8, 2, 6], { tone: 'Warm' }]
        ],
        'What did people expect from you as a child?');
    scene('fam_tells', 'family', {},
        '{relativeB} Knows Everything',
        'You had a small fight. Next morning {relativeB} calls you: "I heard..."',
        'What is your rule?', [
            ['Our fights stay at home', '{partnerB} says sorry. And calls {relativeB} less.', [5, 5, 9, 0], { tone: 'Guarded' }],
            ['Family can know a little', 'Small news yes, big fights no.', [7, 5, 6, 3], { tone: 'Direct' }],
            ['It is fine, good advice is free', 'The advice was good. Do not tell anyone.', [5, 5, 3, 7], { tone: 'Playful' }]
        ],
        'What can we tell our families?');
    scene('fam_secret', 'family', {},
        'The Second Toothbrush',
        'A few years ago: you live together, but your family does not know. They are at the door!',
        'What do you do?', [
            ['Tell them now', 'Five hard minutes. Then coffee.', [8, 1, 4, 7], { tone: 'Direct' }],
            ['Tell {relativeA} first', '{relativeA} already knew.', [6, 8, 2, 6], { tone: 'Warm' }],
            ['Hide the toothbrush!', 'They find the shoes.', [5, 5, 3, 7], { tone: 'Playful' }]
        ],
        'How did you tell your family about us?');

    /* ── FRIENDS AND PHOTOS ── */
    scene('deck_fut_bestfriend', 'social', {},
        'The Best Friend',
        '{partnerB}\'s best friend is polite with you. Too polite.',
        'What do you do?', [
            ['Ask {partnerB} for help', '{partnerB} tells you what the friend loves: karaoke.', [8, 5, 5, 3], { tone: 'Direct' }],
            ['Invite the friend for coffee', 'After one hour you both laugh.', [6, 7, 3, 6], { tone: 'Warm' }],
            ['Fine. They can meet without me', '{partnerB} has a friend. You have a free evening.', [7, 5, 6, 5], { tone: 'Playful' }]
        ],
        'Which friend was difficult to win?');
    scene('deck_fut_social', 'social', {},
        'Post It?',
        'One of you posts every photo. The other wants a private life.',
        'What is your rule?', [
            ['Only for close friends', 'Twenty hearts from the right people.', [7, 6, 6, 5], { tone: 'Warm' }],
            ['Always ask before posting', '"Can I?" "Not that one!"', [8, 6, 7, 3], { tone: 'Direct' }],
            ['No photos online', 'Your best photos stay yours.', [7, 5, 9, -1], { tone: 'Guarded' }]
        ],
        'What should never be online?');

    /* ── DAILY LIFE ── */
    scene('ch2_s3', 'lifestyle', { twoDinners: true },
        'Two Dinner Times',
        '{dinnerTimes}',
        'When do you eat?', [
            ['In the middle, every day', 'Two stomachs, one peace treaty.', [5, 6, 4, 5], { tone: 'Direct' }],
            ['When the food is ready, we eat', 'Dinner at some time. Very romantic.', [3, 4, 2, 8], { tone: 'Playful' }],
            ['Each when hungry, but we sit together', 'Different plates, same table.', [6, 5, 5, 4], { tone: 'Warm' }]
        ],
        'Which food habit from home do you miss?');
    scene('ch7_s2', 'lifestyle', { badgeOnComplete: 'carry_on_champion' },
        '11.4 Kilos',
        'Airport. Your bag is too heavy. {relativeB} filled it with gifts from {countryB}.',
        'What do you take with you?', [
            ['The scarf from {relativeB}', 'Light, warm and full of love.', [4, 7, 2, 5], { tone: 'Warm' }],
            ['The {dishB}, of course', 'The airport officer is hungry now.', [4, 6, 3, 6], { tone: 'Direct' }],
            ['Everything! I pay extra', 'Your wallet cries. Your heart does not.', [5, 6, -2, 4], { tone: 'Bold' }]
        ],
        'Which object from home would you never leave?');
    scene('ch11_s1', 'lifestyle', {},
        '"On Time"',
        'You must leave at 7:00. At 7:15, {partnerB} goes into the shower.',
        'What do you do?', [
            ['Be on time for flights, not for friends', 'One small rule, many fewer fights.', [6, 6, 5, 6], { tone: 'Direct', flag: { clock_style: 'hybrid_rhythm' } }],
            ['Next time I say 6:30. Secretly!', 'It works. Until {partnerB} finds out.', [1, 5, 2, 7], { tone: 'Playful' }],
            ['"Waiting makes me tired. Please."', '{partnerB} hears you. And showers faster.', [5, 2, 9, -1], { tone: 'Guarded' }]
        ],
        'What does "on time" mean in your family?');
    scene('ch11_s2', 'lifestyle', {},
        'Sunday, 9 AM',
        'One of you has a to-do list. The other is still sleeping.',
        'What is a good Sunday?', [
            ['Work first, relax after lunch', 'The list is done. The sofa is waiting.', [6, 6, 4, 7], { tone: 'Warm' }],
            ['We take turns planning it', 'This week a museum, next week pajamas.', [5, 7, 3, 6], { tone: 'Playful' }],
            ['Morning alone, lunch together', 'You missed each other. Nice!', [7, 5, 7, 4], { tone: 'Direct' }]
        ],
        'What is your perfect Sunday?');
    scene('deck_life_thermostat', 'lifestyle', {},
        'Hot or Cold?',
        'One of you is always cold. The other opens the window in January.',
        'How do you sleep?', [
            ['Cold room, two blankets', 'One is fresh, one is a burrito.', [6, 5, 4, 6], { tone: 'Direct' }],
            ['In the middle, warm socks', 'Cute socks save love.', [7, 6, 3, 6], { tone: 'Warm' }],
            ['I change it in secret', 'Click. {partnerB} heard that.', [7, 4, 3, 7], { tone: 'Playful' }]
        ],
        'What do you need to sleep well?');
    scene('deck_life_clean', 'lifestyle', {},
        'Dishes at 10 PM',
        'Dirty kitchen. One says: "Now!" The other says: "Tomorrow!"',
        'What is fair?', [
            ['One cooks, the other cleans', 'Suddenly nobody wants to use many pans.', [7, 5, 6, 4], { tone: 'Direct' }],
            ['Ten minutes, loud music, together', 'Two songs. Clean kitchen. Good dance.', [7, 6, 3, 7], { tone: 'Playful' }],
            ['One lazy night each per week', 'Tonight the dishes sleep too.', [6, 5, 4, 6], { tone: 'Warm' }]
        ],
        'Which housework do you hate?');

    /* ── LOVE ── */
    scene('ch7_s3', 'love', { twoCountries: true },
        'Homesick',
        'A rainy Tuesday. You miss {countryA} a lot.',
        'What helps you most?', [
            ['Tell {partnerB}, get a hug', 'One long hug. A little better.', [9, 8, 4, 4], { tone: 'Warm' }],
            ['Cook {dishA} and play old songs', 'The kitchen smells like home.', [6, 7, 3, 6], { tone: 'Playful' }],
            ['One quiet evening alone', 'You come back lighter.', [6, 5, 9, 2], { tone: 'Guarded' }]
        ],
        'How do I know when you miss home?');
    scene('love_fight', 'love', { twoLanguages: true },
        'Angry in Two Languages',
        'You are angry. The perfect words come only in {langA}.',
        'What do you do?', [
            ['Say it anyway, translate later', '{partnerB} understands nothing. And everything.', [8, 1, 4, 7], { tone: 'Direct' }],
            ['Breathe and use simple words', 'Small words, big effect.', [7, 5, 6, 3], { tone: 'Direct' }],
            ['Write it in a message', 'You write from the other room.', [5, 5, 9, 0], { tone: 'Guarded' }]
        ],
        'How do you want to stop a fight?');
    scene('love_say', 'love', { predict: true },
        'Three Little Words',
        'One family says "I love you" every day. The other never says it, but cooks for you.',
        'How do you want to feel loved?', [
            ['Say it to me', '"I love you." See? Easy.', [7, 5, 6, 3], { tone: 'Direct' }],
            ['Cook for me', 'Tonight: {dishA}. With love.', [6, 8, 2, 6], { tone: 'Warm' }],
            ['Hug me, no words', 'Quiet. Warm. Perfect.', [5, 5, 9, 0], { tone: 'Guarded' }]
        ],
        'When did you last feel really loved?');
    scene('love_stare', 'love', { life: true, twoCountries: true, predict: true },
        'Eyes on the Train',
        'On the train, someone stares at you two. For a long time.',
        'What do you do?', [
            ['Take {partnerB}\'s hand', '{partnerB} holds it all the way home.', [6, 8, 2, 6], { tone: 'Warm' }],
            ['Ignore it', 'You two have better things to talk about.', [5, 5, 9, 0], { tone: 'Guarded' }],
            ['Smile and say hello', 'Sometimes they smile back.', [5, 5, 3, 7], { tone: 'Playful' }]
        ],
        'Did you ever feel strange looks as a couple?');
    scene('love_gift', 'love', {},
        'The Sweater',
        '{relativeB} gives you a very bright sweater. It is... special.',
        'What do you do?', [
            ['Wear it at every visit', 'You get a second one. In green.', [6, 8, 2, 6], { tone: 'Warm' }],
            ['Say thanks, hide it forever', '"Where is the sweater?" asks {relativeB}.', [5, 5, 3, 7], { tone: 'Playful' }],
            ['"So kind! But not my style"', '{relativeB} laughs: "I also do not like it!"', [7, 5, 6, 3], { tone: 'Direct' }]
        ],
        'What is the strangest gift you ever got?');
    scene('love_match', 'love', { twoCountries: true },
        '{countryA} Against {countryB}',
        'A big final on TV. Your two countries play each other!',
        'What happens at home?', [
            ['War! We talk after the game', '90 minutes of silence. Then a kiss.', [8, 1, 4, 7], { tone: 'Direct' }],
            ['One sofa, two shirts, snacks', 'Everyone wins snacks.', [6, 8, 2, 6], { tone: 'Warm' }],
            ['I support the winner', '{partnerB} calls you a traitor.', [5, 5, 3, 7], { tone: 'Playful' }]
        ],
        'Who wins, honestly?');

    /* ── SPICY ── */
    scene('ch3_s1', 'spicy', { predict: true, keepsake: 'cocktail_napkin' },
        'The Attractive Stranger',
        'At a party, an attractive stranger makes {partnerB} laugh for ten minutes. You feel a little jealous.',
        'What do you do?', [
            ['Bring drinks and join them', '{partnerB} takes your hand and tells you the joke.', [6, 4, 5, 4], { tone: 'Warm', flag: { spark_reaction: 'honest_laugh' }, badge: 'cool_under_pressure' }],
            ['Wait and talk on the way home', 'You stay calm. Now do not forget to talk!', [5, 7, 2, 3], { tone: 'Guarded', flag: { spark_reaction: 'quiet_distance' } }],
            ['Whisper: "I am a bit jealous"', '{partnerB} smiles: "Thank you for telling me."', [10, 3, 6, -6], { tone: 'Bold', flag: { spark_reaction: 'honest_laugh' }, badge: 'cool_under_pressure', risk: true }]
        ],
        'What sign can we use at a party for "come to me"?');
    scene('ch3_s2', 'spicy', { after: 'ch3_s1' },
        'Friendly or Flirty?',
        'The attractive stranger tells {partnerB}: "Let\'s get a coffee, just us two!" Everyone looks at you.',
        'What do you say?', [
            ['"Great, I am coming too!"', 'Message received. With a smile.', [6, 4, 6, 4], { tone: 'Playful' }],
            ['"Good luck, {partnerB} sleeps until ten!"', 'Everyone laughs. No drama.', [3, 5, 1, 6], { tone: 'Warm' }],
            ['"Ooh, a secret date?"', '{partnerB} goes red. Spicy!', [4, 1, 3, 2], { tone: 'Bold' }]
        ],
        'When is a joke too much for you?');
    scene('ch3_s3', 'spicy', { after: 'ch3_s1', slider: ['Relaxed', 'Careful'] },
        'How Friendly Is Too Friendly?',
        'In the taxi, {partnerB} asks: "How close can I be with other people?"',
        'What is okay for you?', [
            ['Everything, if you tell me about it', 'Trust first. Easy air.', [9, 5, 4, 5], { tone: 'Warm' }],
            ['Hugs are okay, flirting is not', 'Clear limits, calm heart.', [7, 4, 8, 1], { tone: 'Direct' }],
            ['No coffee alone with someone attractive', 'You said it honestly. That helps.', [6, 3, 9, -2], { tone: 'Guarded', flag: { spark_reaction: 'overreacted' } }]
        ],
        'Why is your limit there?');
    scene('ch5_s1', 'spicy', { chat: { sender: 'New message', time: '11:42 PM', text: 'I still think about you.' }, keepsake: 'folded_note' },
        '11:42 PM',
        'A message lights up {partnerB}\'s phone. It is {hisB} ex.',
        'What do you do?', [
            ['Joke: "Shall we answer together?"', 'You read it together and laugh. Thirty seconds, done.', [8, 3, 5, 4], { tone: 'Playful', flag: { jealousy_style: 'playful_transparency' }, badge: 'midnight_honesty' }],
            ['"I am a bit jealous. Can we talk?"', '{partnerB} puts the phone away and listens.', [9, 4, 6, 1], { tone: 'Direct', flag: { jealousy_style: 'calm_direct' }, badge: 'read_receipt_survivor' }],
            ['Turn the phone over, say nothing', 'The room is quiet. Too quiet.', [-6, -2, -6, 10], { tone: 'Bold', flag: { jealousy_style: 'bottled_it' }, risk: true }]
        ],
        'Would you want to know about a message like this?');
    scene('ch5_s2', 'spicy', { after: 'ch5_s1' },
        'The Ex Writes Again',
        'Morning coffee. The ex again: "Let\'s meet {whenHomeB}!"',
        'What do you want?', [
            ['One rule about exes for both', 'Same rule for two. Easy to remember.', [8, 5, 7, 2], { tone: 'Direct' }],
            ['{partnerB} decides. I trust you', '{partnerB} feels trusted. Tell {himB} if it hurts.', [5, 6, -2, 5], { tone: 'Warm' }],
            ['Ten minutes alone, then we talk', 'You come back calm. Better talk.', [5, -1, 9, 3], { tone: 'Guarded' }]
        ],
        'Can we be friends with an ex?');
    scene('ch10_s1', 'spicy', {},
        'The Quiet Phone Call',
        'You come in. {partnerB} speaks more quietly and ends the call.',
        'What do you do?', [
            ['Ask now: "Is everything okay?"', 'It was about your birthday surprise. Oops!', [9, 4, 5, 2], { tone: 'Direct', flag: { call_honesty: 'asked_now' } }],
            ['"Hello, secret agent!"', '{partnerB} laughs and tells you everything.', [6, 4, 3, 6], { tone: 'Playful' }],
            ['Wait and ask tonight', 'A calm evening, a calm answer.', [6, 8, 6, -1], { tone: 'Guarded' }]
        ],
        'Which secrets are okay?');
    scene('ch10_s2', 'spicy', { predict: true },
        'Private or Secret?',
        '{partnerB} talked to a friend about your last fight.',
        'What is your rule?', [
            ['Fine, but tell me about it', 'Friends help. Surprises do not.', [8, 5, 7, 2], { tone: 'Direct' }],
            ['First talk to me, then to others', 'The two of you first. Always.', [9, 4, 6, -1], { tone: 'Bold' }],
            ['No rule. I trust you', 'A light heart. Speak up if it changes.', [6, 6, 2, 6], { tone: 'Warm' }]
        ],
        'Who can know about our problems?');
    scene('ch14_s1', 'spicy', { chat: { sender: '{relativeA}', time: '9:10 PM', text: 'Quick question! Call me!' }, chatDraft: true },
        'Date Night Alarm',
        'Date night, no family talk! Then your phone lights up.',
        'What do you write?', [
            ['On a date! I call you tomorrow', 'Phone away. Candles back.', [8, 4, 9, 1], { tone: 'Direct', flag: { date_boundary: 'phone_away' } }],
            ['Busy with dessert. Tomorrow at 11?', '{relativeA} sends a heart. And a cake photo.', [6, 6, 6, 5], { tone: 'Playful', flag: { date_boundary: 'phone_away' } }],
            ['Is it an emergency? If not, tomorrow', 'No emergency. {relativeA} lost the TV remote.', [6, 9, 5, 2], { tone: 'Guarded' }]
        ],
        'When is our phone-free time?');
    scene('deck_spicy_exwedding', 'spicy', { predict: true },
        'The Ex Gets Married',
        '{partnerB}\'s ex invites you both to the wedding.',
        'What do you do?', [
            ['We go, and we dance!', 'You two are the best dancers there.', [10, 4, -6, 10], { tone: 'Bold', risk: true }],
            ['Ask: "Do you really want to go?"', '{partnerB} is happy that you asked.', [9, 5, 6, 3], { tone: 'Direct' }],
            ['Send a gift, stay home', 'A nice gift and a quiet evening.', [6, 5, 9, -1], { tone: 'Guarded' }]
        ],
        'Would you go to my ex\'s wedding?');
    scene('deck_spicy_barista', 'spicy', {},
        'A Heart in the Coffee',
        'Every morning the barista draws a heart for {partnerB}. Only for {himB}.',
        'What do you do?', [
            ['"Do I get a heart too?"', 'You get a dinosaur. Close enough.', [7, 4, 4, 6], { tone: 'Playful' }],
            ['Hold {partnerB}\'s hand', 'The barista understands. Today: a leaf.', [7, 4, 7, 2], { tone: 'Direct' }],
            ['Say nothing, ask later', '{partnerB} never saw the heart!', [5, 7, 9, -1], { tone: 'Guarded' }]
        ],
        'Is it nice or annoying when someone likes me?');
    scene('deck_spicy_pda', 'spicy', { slider: ['Shy', 'Free'] },
        'Kissing in Front of Family',
        'Dinner with relatives. Some of them never kiss in public.',
        'How close are you two at the table?', [
            ['We wait until we are alone', 'Good manners now, kisses later.', [4, 9, 1, 6], { tone: 'Warm' }],
            ['Holding hands is fine', 'Warm, simple, no scandal.', [7, 6, 5, 5], { tone: 'Direct' }],
            ['We kiss, like always', '{relativeB} looks at the ceiling.', [6, -3, 8, 2], { tone: 'Bold' }]
        ],
        'Where do you feel shy with me?');
    scene('deck_spicy_2am', 'spicy', {},
        '2 AM',
        'You wake up. {partnerB} is writing on the phone and smiling.',
        'What do you do?', [
            ['"Everything okay? Who is it?"', 'A cousin with a funny cat video.', [8, 4, 4, 3], { tone: 'Direct' }],
            ['"Is it a surprise for me?"', '{partnerB} shows you the phone. Cats.', [7, 4, 3, 6], { tone: 'Playful' }],
            ['Sleep, ask at breakfast', 'Good sleep. It was only cats.', [5, 8, 7, -1], { tone: 'Guarded' }]
        ],
        'Would you wake me up to ask?');
    scene('deck_spicy_dresscode', 'spicy', {},
        'Too Much?',
        'You are dressed to go out. {partnerB} asks: "Is that okay for my family?"',
        'What do you do?', [
            ['Ask: "What is the problem?"', '{partnerB} is nervous, not angry. Good to know.', [9, 6, 6, 2], { tone: 'Direct' }],
            ['Add a scarf, peace', 'Still great. And warm.', [5, 8, 2, 7], { tone: 'Warm' }],
            ['Go like this. They will survive', 'They survive. One aunt wants the same!', [4, -2, 8, 2], { tone: 'Bold' }]
        ],
        'Do you ever change for my family?');
    scene('spicy_code', 'spicy', {},
        'The Phone Code',
        '{partnerB} needs your phone for a minute. "What is the code?"',
        'What do you do?', [
            ['Say the code', 'Four numbers. No problem.', [6, 8, 2, 6], { tone: 'Warm' }],
            ['Type it myself', '{partnerB} raises one eyebrow.', [5, 5, 9, 0], { tone: 'Guarded' }],
            ['"Why do you ask?"', 'Now {partnerB} really wants to know!', [8, 1, 4, 7], { tone: 'Direct' }]
        ],
        'Should we know each other\'s phone code?');
    scene('spicy_photos', 'spicy', {},
        'The Old Photos',
        'You find old photos: {partnerB} with {hisB} ex, very happy.',
        'What do you do?', [
            ['Look at them together', 'Great photos. Terrible hair.', [5, 5, 3, 7], { tone: 'Playful' }],
            ['Put them back, say nothing', 'You know now. {partnerB} does not know that you know.', [5, 5, 9, 0], { tone: 'Guarded' }],
            ['"Can we throw them away?"', 'You talk about it. Some photos stay, some go.', [8, 1, 4, 7], { tone: 'Direct' }]
        ],
        'Should we keep photos of old love?');
    scene('spicy_colleague', 'spicy', { predict: true },
        'The New Colleague',
        '{partnerB} talks about a new colleague. Every. Single. Day.',
        'What do you do?', [
            ['"Invite them for dinner!"', 'The colleague comes. With three loud children.', [6, 8, 2, 6], { tone: 'Warm' }],
            ['"Should I be worried?"', '{partnerB} laughs: "Only about my boss."', [5, 5, 3, 7], { tone: 'Playful' }],
            ['"It bothers me a little"', '{partnerB} stops, listens and hugs you.', [7, 5, 6, 3], { tone: 'Direct' }]
        ],
        'Who do you talk about too much?');

    /* ── MONEY ── */
    scene('ch6_s2', 'money', {},
        'Family Money',
        'Gifts, trips, help: both families cost money. One of you says: "It is too much."',
        'How do you do it?', [
            ['Three budgets: us, yours, mine', 'Three boxes, no secrets.', [8, 5, 7, 2], { tone: 'Direct' }],
            ['Our plans first, then a fixed amount', 'You help, and you still sleep well.', [6, 6, 6, 3], { tone: 'Warm' }],
            ['Each pays for their own family', 'Simple. Talk again after the next trip.', [4, 6, 3, 8], { tone: 'Guarded' }]
        ],
        'How much help is too much?');
    scene('deck_fam_bill', 'money', {},
        'The Bill Fight',
        'Dinner with the parents. Everyone wants to pay!',
        'What do you do?', [
            ['They pay today, we pay next time', 'No fight. The waiter is relieved.', [7, 6, 6, 3], { tone: 'Direct' }],
            ['Pay in secret at the counter', 'You are a legend. Check your bank account.', [4, 9, 1, 5], { tone: 'Warm' }],
            ['Let them pay, we buy dessert', 'Everyone paid. Everyone won.', [6, 7, 3, 6], { tone: 'Playful' }]
        ],
        'Who paid in your family?');
    scene('deck_life_tipping', 'money', {},
        'The Tip',
        'The restaurant asks for a 20% tip. Normal for one of you, crazy for the other.',
        'What do you do?', [
            ['Do what people do here', 'Local rules. Easy.', [6, 6, 4, 6], { tone: 'Direct' }],
            ['Laugh and split it', 'Half each. Peace.', [6, 5, 3, 7], { tone: 'Playful' }],
            ['Pay now, discuss at home', 'Nice dinner first, math later.', [6, 6, 8, 1], { tone: 'Guarded' }]
        ],
        'When did a price shock you?');
    scene('deck_life_flights', 'money', { twoCountries: true },
        'The Expensive Family',
        'Flights to one family cost twice as much.',
        'Who pays?', [
            ['One shared budget', 'One pot, no counting.', [8, 6, 6, 3], { tone: 'Direct' }],
            ['We take turns', 'This year you, next year me.', [6, 6, 4, 5], { tone: 'Warm' }],
            ['Each pays for their own', 'Simple now. Talk again next summer.', [6, 4, 9, 2], { tone: 'Guarded' }]
        ],
        'What is fair: the same, or what each can pay?');
    scene('money_split', 'money', { predict: true },
        'Who Pays the Rent?',
        'One of you earns double.',
        'How do you split the rent?', [
            ['Half and half', 'Easy math. Not always easy to pay.', [5, 5, 9, 0], { tone: 'Guarded' }],
            ['Who earns more pays more', 'Fair is not always the same number.', [7, 5, 6, 3], { tone: 'Direct' }],
            ['Everything in one pot', 'One pot, one team.', [6, 8, 2, 6], { tone: 'Warm' }]
        ],
        'What does "fair" mean for you?');
    scene('money_price', 'money', {},
        '"Is That New?"',
        'You bought something expensive. {partnerB} asks: "Is that new?"',
        'What do you say?', [
            ['Tell the real price', '{partnerB} breathes in. Breathes out. Okay.', [7, 5, 6, 3], { tone: 'Direct' }],
            ['"This? So old!"', 'The price tag is still on it.', [5, 5, 3, 7], { tone: 'Playful' }],
            ['"It is for both of us!"', '{partnerB} does not need it. But nice try.', [8, 1, 4, 7], { tone: 'Direct' }]
        ],
        'From which price do we ask each other first?');
    scene('money_account', 'money', { predict: true },
        'One Account or Two?',
        'You go to the bank together. The bank asks: "One account or two?"',
        'What do you say?', [
            ['One, for everything', 'No secrets. Surprise gifts are difficult now.', [6, 8, 2, 6], { tone: 'Warm' }],
            ['Two. Freedom!', 'Your money, your shoes.', [5, 5, 9, 0], { tone: 'Guarded' }],
            ['Three: yours, mine, ours', 'The bank person is tired. You are happy.', [7, 5, 6, 3], { tone: 'Direct' }]
        ],
        'How did your parents handle money?');
    scene('money_lottery', 'money', { predict: true },
        'You Win the Lottery!',
        'You two win a lot of money. Suddenly you have 200 cousins.',
        'What comes first?', [
            ['Save the money and tell nobody', 'You eat pasta and smile.', [5, 5, 9, 0], { tone: 'Guarded' }],
            ['Help both families', 'Two new roofs, many tears.', [6, 8, 2, 6], { tone: 'Warm' }],
            ['One year around the world', 'Bye, office!', [8, 1, 4, 7], { tone: 'Direct' }]
        ],
        'What would you buy for me?');
    scene('money_gift', 'money', {},
        'The Expensive Gift',
        '{relativeB} gave you a very expensive gift. Now it is {relativeB}\'s birthday.',
        'What do you give?', [
            ['Something just as expensive', 'Your bank account is quiet and sad.', [6, 8, 2, 6], { tone: 'Warm' }],
            ['Something you made yourself', 'It is not beautiful. {relativeB} loves it.', [5, 5, 3, 7], { tone: 'Playful' }],
            ['{partnerB} must choose!', '{partnerB} buys it at 6 PM. Same day.', [5, 5, 9, 0], { tone: 'Guarded' }]
        ],
        'What was the best gift you ever got?');
    scene('money_send', 'money', { life: true, predict: true },
        'Money for Home',
        'Your family needs money every month. You two are saving for a house.',
        'How do you decide?', [
            ['A fixed amount every month', 'Everyone can plan. You too.', [7, 5, 6, 3], { tone: 'Direct' }],
            ['Only when it is urgent', 'You must decide what "urgent" means.', [5, 5, 9, 0], { tone: 'Guarded' }],
            ['First the house, then help', 'A hard call. They understand slowly.', [8, 1, 4, 7], { tone: 'Direct' }]
        ],
        'How much do we want to help our families?');
    scene('money_cousin', 'money', {},
        '"I Pay You Back Soon"',
        'A cousin asks you for {loanA}. The last loan never came back.',
        'What do you say?', [
            ['Yes. Family is family', '"You are the best!" Wait for it.', [6, 8, 2, 6], { tone: 'Warm' }],
            ['A small gift, not a loan', 'No waiting, no fight.', [7, 5, 6, 3], { tone: 'Direct' }],
            ['No, but I help another way', 'You help with the bank papers.', [5, 5, 9, 0], { tone: 'Guarded' }]
        ],
        'Would you lend money to family?');
    scene('money_house', 'money', { life: true, twoCountries: true, predict: true },
        'One House',
        'You have money for one small house.',
        'Where do you buy it?', [
            ['Where we live now', 'Your keys. Your door.', [7, 5, 6, 3], { tone: 'Direct' }],
            ['In {countryA} or {countryB}', 'The families fight. You drink tea.', [6, 8, 2, 6], { tone: 'Warm' }],
            ['No house. We travel!', 'Your home has wheels.', [8, 1, 4, 7], { tone: 'Direct' }]
        ],
        'Is a house important for you?');

    /* ── WORK ── */
    scene('work_boss', 'work', {},
        'The Easy Name',
        'Your new boss cannot say your name. "Can I call you something easy?"',
        'What do you say?', [
            ['"No. Repeat after me!"', 'After ten tries: almost!', [7, 5, 6, 3], { tone: 'Direct' }],
            ['"Sure, use my nickname"', 'Easy for the boss. A bit strange for you.', [6, 8, 2, 6], { tone: 'Warm' }],
            ['"Then I give you a new name too!"', 'The office laughs. The boss learns it.', [5, 5, 3, 7], { tone: 'Playful' }]
        ],
        'Does anyone say your name wrong?');
    scene('work_diploma', 'work', { twoCountries: true, predict: true },
        'The Diploma',
        '{partnerB}\'s diploma from {countryB} is not accepted here.',
        'What do you two do?', [
            ['Back to school! I pay the rent', 'Two hard years. Then a big party.', [6, 8, 2, 6], { tone: 'Warm' }],
            ['Start lower and grow fast', 'After six months {hisB} boss asks {himB} for advice.', [7, 5, 6, 3], { tone: 'Direct' }],
            ['We open our own business', 'No boss! And no weekend.', [8, 1, 4, 7], { tone: 'Direct' }]
        ],
        'What job would you do in another country?');
    scene('work_cities', 'work', { predict: true },
        'Two Jobs, Two Cities',
        'Two great jobs on the same day. Yours is here. {partnerB}\'s is 500 km away.',
        'What do you do?', [
            ['Take both, weekends together', 'Friday is now the best day.', [5, 5, 3, 7], { tone: 'Playful' }],
            ['One goes, the other follows', 'One brave move. Next time it is the other\'s turn.', [6, 8, 2, 6], { tone: 'Warm' }],
            ['Say no to both, stay together', 'Less money, same sofa.', [5, 5, 9, 0], { tone: 'Guarded' }]
        ],
        'Whose job comes first, and why?');
    scene('work_travel', 'work', {},
        'The Big Promotion',
        'More money, better job! But you are away two weeks every month.',
        'What do you do?', [
            ['Take it. We can do it', 'Many airports, good chocolate.', [8, 1, 4, 7], { tone: 'Direct' }],
            ['No. I want to be home', '{partnerB} cooks your favorite dinner.', [5, 5, 9, 0], { tone: 'Guarded' }],
            ['Try it for six months', 'A date in the calendar. Smart.', [7, 5, 6, 3], { tone: 'Direct' }]
        ],
        'How many days apart is okay?');
    scene('work_quit', 'work', {},
        '"I Want to Quit"',
        '{partnerB} comes home: "I hate my job. I want to stop."',
        'What do you say?', [
            ['"Do it. We live with less"', '{partnerB} sleeps well for the first time.', [6, 8, 2, 6], { tone: 'Warm' }],
            ['"Find a new job first"', '{partnerB} writes ten emails. You help.', [7, 5, 6, 3], { tone: 'Direct' }],
            ['"Take three months and try"', 'Month one: sleep. Month two: ideas!', [5, 5, 3, 7], { tone: 'Playful' }]
        ],
        'What is your dream job?');
    scene('work_holiday', 'work', {},
        'The Boss Calls',
        '{holidayA}. The family is at the table. Your boss calls!',
        'What do you do?', [
            ['Answer, five minutes', 'It was twenty minutes. The food is cold.', [7, 5, 6, 3], { tone: 'Direct' }],
            ['Phone off. Today is family', '{relativeA} is proud of you.', [5, 5, 9, 0], { tone: 'Guarded' }],
            ['Give the phone to {relativeA}', 'Your boss never calls again.', [5, 5, 3, 7], { tone: 'Playful' }]
        ],
        'When can work disturb us?');
    scene('work_family', 'work', { versions: [{ minAge: 46, story: '{relativeA} says: "The family business needs you. Who else can do it?"' }] },
        'The Family Business',
        '{relativeA} says: "Come and work with us. It is your place!"',
        'What do you do?', [
            ['Yes. Family first', 'Your new boss knows you since you were a baby.', [6, 8, 2, 6], { tone: 'Warm' }],
            ['I help on weekends', 'Two jobs, one tired you.', [5, 5, 3, 7], { tone: 'Playful' }],
            ['Thank you, but no', '{relativeA} is quiet for a week. Then calls.', [5, 5, 9, 0], { tone: 'Guarded' }]
        ],
        'Could you work with your family?');
    scene('work_retire', 'work', { minAge: 46 },
        'Stop Working Now?',
        'You are {ageA}. You can stop working early, but with less money.',
        'What do you do?', [
            ['Stop! Life is now', 'Monday morning. You smile at the traffic.', [8, 1, 4, 7], { tone: 'Direct' }],
            ['Work two more years', 'You count the Mondays.', [5, 5, 9, 0], { tone: 'Guarded' }],
            ['Half work, half free', 'Best of both. Fridays are yours.', [7, 5, 6, 3], { tone: 'Direct' }]
        ],
        'What will we do with all the free time?');

    /* ── THE FUTURE ── */
    scene('ch7_s1', 'future', { twoCountries: true, predict: true, keepsake: 'boarding_pass' },
        'The Dream Job',
        'You get your dream job in {countryA}. But {partnerB}\'s family in {countryB} needs help.',
        'What do you do?', [
            ['Take it for two years', 'A clear plan, and many flights to {countryB}.', [5, 3, 6, 4], { tone: 'Direct', flag: { relocation_choice: 'city_a' }, badge: 'passport_negotiator', ownSide: true }],
            ['Half the year here, half there', 'Two homes, one very tired suitcase.', [6, 10, -6, 10], { tone: 'Bold', flag: { relocation_choice: 'bridge_plan' }, badge: 'passport_negotiator', risk: true }],
            ['Wait three months, then decide', 'No rush. Your family sends 40 messages.', [6, 6, 8, -2], { tone: 'Guarded', flag: { relocation_choice: 'city_b' } }]
        ],
        'Which place feels more like our future?');
    scene('ch12_s1', 'future', {},
        'One Surname?',
        'A friend asks: "Which surname will your family have?"',
        'What do you answer?', [
            ['Both names, even if it is long', 'No form has enough space. You love it.', [6, 9, 4, 6], { tone: 'Warm', flag: { roots_style: 'two_names' } }],
            ['One name, both cultures', 'Easy on paper, rich at home.', [7, 5, 6, 4], { tone: 'Direct' }],
            ['"Ask us after dessert"', 'Good dessert. Nobody asks again.', [4, 4, 4, 6], { tone: 'Playful' }]
        ],
        'What does your surname mean to you?');
    scene('ch12_s2', 'future', { twoCountries: true },
        'Far From Home',
        'You live far from {countryB}. Slowly, the traditions disappear.',
        'How do you keep them?', [
            ['{dishB} and music every Sunday', 'Sunday has a smell now.', [6, 8, 3, 6], { tone: 'Warm' }],
            ['A long visit every year', '{relativeB} starts cooking three days before.', [7, 7, 5, 4], { tone: 'Direct' }],
            ['Write down recipes and stories', '{relativeB} never says how much salt. "Enough!"', [7, 8, 2, 5], { tone: 'Playful' }]
        ],
        'Which tradition must not disappear?');
    scene('deck_fut_pet', 'future', {},
        'The Dog Question',
        'You both love a rescue dog. But you travel a lot.',
        'What do you do?', [
            ['Wait until we travel less', 'You visit the dog every Sunday. Just to say hello.', [7, 5, 6, 3], { tone: 'Direct' }],
            ['Yes, if we find a dog sitter', '{relativeA} already bought a dog bed.', [6, 6, 5, 6], { tone: 'Warm' }],
            ['Try it for one month', 'After one day, the dog has your sofa.', [7, 5, 4, 8], { tone: 'Playful' }]
        ],
        'Are we ready for a pet?');
    scene('deck_fut_retirement', 'future', { twoCountries: true, predict: true },
        'When You Are {futureA}',
        'Imagine: you are {futureA}. You drink coffee in the sun with {partnerB}.',
        'Where are you?', [
            ['Half in {countryA}, half in {countryB}', 'Always summer. Clever!', [7, 8, 4, 7], { tone: 'Warm' }],
            ['A new place by the sea', 'Two chairs and a blue view.', [6, 5, 4, 9], { tone: 'Playful' }],
            ['Wherever our people are', 'The table is full. That is the plan.', [9, 6, 5, 5], { tone: 'Direct' }]
        ],
        'Where do you want to grow old?');

    /* ── KIDS (only in Big Life) ── */
    scene('kids_question', 'kids', { life: true, maxAge: 45 },
        '"And the Baby?"',
        'Family dinner. Someone asks it again: "So, when do we get a grandchild?"',
        'What do you answer?', [
            ['"You will be the first to know"', 'Everyone is quiet and happy. For now.', [6, 8, 2, 6], { tone: 'Warm' }],
            ['"First we want a cat"', 'Now they all talk about cats.', [5, 5, 3, 7], { tone: 'Playful' }],
            ['"That question is private"', 'A short silence. Then: "More salad?"', [5, 5, 9, 0], { tone: 'Guarded' }]
        ],
        'What do we want to tell our families about this?');
    scene('kids_name', 'kids', { life: true, maxAge: 45, predict: true },
        'The Name',
        'Imagine: a baby is coming. Both families have already chosen a name.',
        'Which name wins?', [
            ['One that both families can say', 'It works in {langA} and {langB}. Magic!', [6, 8, 2, 6], { tone: 'Warm' }],
            ['Two names, one from each side', 'Long name, happy grandparents.', [5, 5, 3, 7], { tone: 'Playful' }],
            ['We choose alone. Surprise!', 'They hear it when the baby is here.', [5, 5, 9, 0], { tone: 'Guarded' }]
        ],
        'Which names do you love?');
    scene('kids_language', 'kids', { life: true, twoLanguages: true, maxAge: 45, predict: true },
        'The First Word',
        'Imagine: your child is learning to speak.',
        'Which language do you use at home?', [
            ['I speak {langA}, {partnerB} {langB}', 'The first word is a mix. And it means "food".', [7, 5, 6, 3], { tone: 'Direct' }],
            ['One language for everybody', 'Easy at dinner. {relativeB} needs a translator.', [5, 5, 9, 0], { tone: 'Guarded' }],
            ['A happy mix of everything', 'Nobody else understands your family. Perfect.', [5, 5, 3, 7], { tone: 'Playful' }]
        ],
        'Which words must our child know?');
    scene('kids_faith', 'kids', { life: true, maxAge: 45 },
        'The Big Question',
        'The grandparents ask: "Which religion will the child have?"',
        'What do you say?', [
            ['Both. The child chooses later', 'Two traditions, double sweets.', [6, 8, 2, 6], { tone: 'Warm' }],
            ['One, so it is clear', 'One path. You explain it with love.', [7, 5, 6, 3], { tone: 'Direct' }],
            ['None, but good values', 'Be kind, be honest, share your cake.', [5, 5, 9, 0], { tone: 'Guarded' }]
        ],
        'What do we want to teach a child?');
    scene('kids_help', 'kids', { life: true, maxAge: 45 },
        'Three Months of Help',
        'Your baby is one week old. {relativeA} arrives with four suitcases: "I stay three months!"',
        'What do you say?', [
            ['"Thank you! We need sleep"', 'You sleep six hours. A miracle.', [6, 8, 2, 6], { tone: 'Warm' }],
            ['"Two weeks, then we try alone"', 'Two weeks of help and hot soup.', [7, 5, 6, 3], { tone: 'Direct' }],
            ['"Come every day, sleep nearby"', 'Close, but not too close.', [5, 5, 9, 0], { tone: 'Guarded' }]
        ],
        'How much help would we want?');
    scene('kids_candy', 'kids', { life: true, maxAge: 45 },
        'Candy Before Dinner',
        'Your child wants candy. {partnerB} says no. {relativeB} says yes!',
        'Who wins?', [
            ['The parents, always', 'The child cries. {relativeB} too.', [7, 5, 6, 3], { tone: 'Direct' }],
            ['{relativeB}. Their house, their rules', '{partnerB} looks at you. Long look.', [6, 8, 2, 6], { tone: 'Warm' }],
            ['One candy, and peace', 'One became three. Of course.', [5, 5, 3, 7], { tone: 'Playful' }]
        ],
        'What can grandparents decide?');
    scene('kids_bedtime', 'kids', { life: true, maxAge: 45 },
        '10 PM on the Dance Floor',
        'Big family party. It is 10 PM and your child is still dancing.',
        'Bedtime or party?', [
            ['Party! Tomorrow we sleep', 'The child sleeps on two chairs at midnight.', [5, 5, 3, 7], { tone: 'Playful' }],
            ['Bed. A rule is a rule', 'Easy morning. You missed the cake.', [5, 5, 9, 0], { tone: 'Guarded' }],
            ['One last song, then bed', 'One last song. Five times.', [6, 8, 2, 6], { tone: 'Warm' }]
        ],
        'What time did you go to bed as a child?');
    scene('kids_lunch', 'kids', { life: true, maxAge: 45, predict: true },
        'The Lunch Box',
        'Your child comes home sad: "They laughed at my {dishB}."',
        'What do you do?', [
            ['Same food tomorrow, with pride', 'Tomorrow one friend wants to try it.', [8, 1, 4, 7], { tone: 'Direct' }],
            ['Pack a normal sandwich', 'No jokes today. {dishB} for dinner.', [5, 5, 9, 0], { tone: 'Guarded' }],
            ['Cook it for the whole class', 'Now 20 children want the recipe.', [6, 8, 2, 6], { tone: 'Warm' }]
        ],
        'Did anyone ever laugh at your food?');
    scene('kids_summer', 'kids', { life: true, maxAge: 45 },
        'The Long Summer',
        'Both grandparents want your child for the whole summer.',
        'What do you do?', [
            ['Half and half', 'The child comes back with two accents.', [7, 5, 6, 3], { tone: 'Direct' }],
            ['Only if we go too', 'A family holiday. Nobody rests.', [5, 5, 9, 0], { tone: 'Guarded' }],
            ['They come to us', 'Four grandparents, one bathroom.', [5, 5, 3, 7], { tone: 'Playful' }]
        ],
        'What was your best summer as a child?');
    scene('kids_where', 'kids', { life: true, maxAge: 45, predict: true },
        'Where to Grow Up',
        'Imagine: you can choose where your child grows up.',
        'What matters most?', [
            ['Grandparents close by', 'Free babysitters and a lot of love.', [6, 8, 2, 6], { tone: 'Warm' }],
            ['The best school and jobs', 'A strong start. Many video calls.', [7, 5, 6, 3], { tone: 'Direct' }],
            ['A place that is only ours', 'New place, new rules: yours.', [8, 1, 4, 7], { tone: 'Direct' }]
        ],
        'What was good about the place you grew up?');
    scene('kids_grown', 'kids', { life: true, minAge: 46 },
        'Just Like You Two',
        'Your grown child says: "I am in love. I move to another country!"',
        'What do you say?', [
            ['"Like us! Go!"', 'You two know how this story starts.', [8, 1, 4, 7], { tone: 'Direct' }],
            ['"Go, but come every summer"', 'A deal. And a big suitcase.', [6, 8, 2, 6], { tone: 'Warm' }],
            ['"Are you really sure?"', 'A long talk. Then you help to pack.', [5, 5, 9, 0], { tone: 'Guarded' }]
        ],
        'What did our parents feel when we met?');
    scene('kids_grandchild', 'kids', { life: true, twoLanguages: true, minAge: 46 },
        'Grandchild, One Language',
        'Imagine: your grandchild does not speak {langA}.',
        'What do you do?', [
            ['Teach it, every weekend', 'First word: "again!"', [7, 5, 6, 3], { tone: 'Direct' }],
            ['Songs, food and funny words', 'The best school is your kitchen.', [5, 5, 3, 7], { tone: 'Playful' }],
            ['Leave it to the parents', 'You stay the fun one.', [5, 5, 9, 0], { tone: 'Guarded' }]
        ],
        'What do we want to pass on?');

    /* ── FAITH AND FOOD (only in Big Life) ── */
    scene('faith_food', 'faith', { life: true },
        'Not in This Kitchen',
        '{partnerB}\'s family never eats your favorite food. Now you two live together.',
        'What do you do at home?', [
            ['I stop eating it at home', '{partnerB} knows what this costs you.', [6, 8, 2, 6], { tone: 'Warm' }],
            ['I eat it only outside', 'You and your secret restaurant.', [5, 5, 9, 0], { tone: 'Guarded' }],
            ['Everyone eats what they like', 'Two pans, two shelves, one kitchen.', [7, 5, 6, 3], { tone: 'Direct' }]
        ],
        'Which food rule is important to you?');
    scene('faith_ceremony', 'faith', { life: true },
        'When Do We Stand Up?',
        'A religious ceremony in {partnerB}\'s family. You do not know the rules.',
        'What do you do?', [
            ['Copy what everyone does', 'You sit alone for one second. Nobody saw. Everybody saw.', [5, 5, 3, 7], { tone: 'Playful' }],
            ['Watch quietly from the back', 'Calm and respectful.', [5, 5, 9, 0], { tone: 'Guarded' }],
            ['Ask for a lesson before', '{partnerB} is happy to teach you.', [6, 8, 2, 6], { tone: 'Warm' }]
        ],
        'Which ceremony should I see one day?');
    scene('faith_change', 'faith', { life: true, predict: true },
        '"Become One of Us"',
        '{partnerB}\'s family says: "We would be so happy if you took our religion."',
        'What do you say?', [
            ['"I want to learn, but I stay me"', 'You ask good questions. They like that.', [6, 8, 2, 6], { tone: 'Warm' }],
            ['"I will think about it, for us"', 'A big step. {partnerB} says: "Only if you want."', [8, 1, 4, 7], { tone: 'Direct' }],
            ['"No. Our love is enough"', 'Honest and calm. {partnerB} stands next to you.', [5, 5, 9, 0], { tone: 'Guarded' }]
        ],
        'How important is faith for you?');

    /* ── BIG DECISIONS (only in Big Life) ── */
    scene('fam_accept', 'big', { life: true, twoCountries: true },
        'The Cold Hello',
        '{partnerB}\'s parents say: "We hoped for someone from {countryB}."',
        'What do you do?', [
            ['Be kind and give them time', 'Slow, but the tea gets warmer.', [6, 8, 2, 6], { tone: 'Warm' }],
            ['Ask {partnerB} to talk to them', '{partnerB} says: "This is the person I love."', [7, 5, 6, 3], { tone: 'Direct' }],
            ['See them less for now', 'Fewer visits, less pain.', [5, 5, 9, 0], { tone: 'Guarded' }]
        ],
        'How can I support you with my family?');
    scene('fam_joke', 'big', { life: true, twoCountries: true, predict: true },
        'The Bad Joke',
        'Your uncle makes a joke about {countryB}. Everyone laughs. {partnerB} does not.',
        'What do you do?', [
            ['Stop him in front of everyone', 'Silence. {partnerB} takes your hand.', [8, 1, 4, 7], { tone: 'Direct' }],
            ['Talk to him alone, later', 'He did not know. Now he knows.', [6, 8, 2, 6], { tone: 'Warm' }],
            ['Ask {partnerB} what to do', '{partnerB} decides. You are {hisB} team.', [7, 5, 6, 3], { tone: 'Direct' }]
        ],
        'Did a joke about your country ever hurt you?');
    scene('big_passport', 'big', { life: true, twoCountries: true, predict: true },
        'One Passport',
        'Imagine: you can get a passport from {countryB}. But you must give back the one from {countryA}.',
        'What do you do?', [
            ['Take it. I am still me', 'New passport, same accent.', [8, 1, 4, 7], { tone: 'Direct' }],
            ['Never. {countryA} is my home', 'Some papers are more than paper.', [5, 5, 9, 0], { tone: 'Guarded' }],
            ['Wait and stay with a visa', 'More forms. You know them by heart.', [7, 5, 6, 3], { tone: 'Direct' }]
        ],
        'What does your passport mean to you?');
    scene('big_visa', 'big', { life: true, twoCountries: true },
        '90 Days',
        'A few years ago: {partnerB}\'s visa ends in 90 days. A wedding would solve it.',
        'What do you do?', [
            ['Marry now, party later', 'Ten people, one cake, one big yes.', [8, 1, 4, 7], { tone: 'Direct' }],
            ['Never because of a paper', 'You want a yes for love, not for an office.', [5, 5, 9, 0], { tone: 'Guarded' }],
            ['Find another visa first', '42 pages. You fill them in together.', [7, 5, 6, 3], { tone: 'Direct' }]
        ],
        'Would you marry for a visa?');
    scene('big_parents', 'big', { life: true, predict: true, versions: [{ maxAge: 32, story: 'One of your grandparents is old and needs help every day. They live far away.' }] },
        'Who Takes Care?',
        'One of your parents is old and needs help every day. They live far away.',
        'What do you do?', [
            ['They come to live with us', 'A full house. More noise, more love.', [6, 8, 2, 6], { tone: 'Warm' }],
            ['We move near them', 'New town, old kitchen.', [8, 1, 4, 7], { tone: 'Direct' }],
            ['We pay for good care there', 'You call every evening at six.', [7, 5, 6, 3], { tone: 'Direct' }]
        ],
        'What do we do when our parents are old?');
    scene('big_call', 'big', { life: true },
        'The Call at Night',
        'Day two of your dream holiday. A close relative of {partnerB} is in hospital, far away.',
        'What do you do?', [
            ['We both fly today', 'You hold {hisB} hand for the whole flight.', [6, 8, 2, 6], { tone: 'Warm' }],
            ['{partnerB} flies, I follow', '{partnerB} is there tonight. You come tomorrow.', [7, 5, 6, 3], { tone: 'Direct' }],
            ['Call the doctor first, then decide', 'Better news than you thought. You breathe.', [5, 5, 9, 0], { tone: 'Guarded' }]
        ],
        'Who do you call first in an emergency?');

    const idsOf = (topic) => Object.keys(Data.NODES).filter((id) => Data.NODES[id].category === topic);
    Data.OPENERS = idsOf('opener');
    Data.FINALES = idsOf('finale');
})(window);
