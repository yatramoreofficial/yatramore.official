/* Two Tables, One Home — countries, chapters, endings, scoring and how a game is mixed.
 * The questions and answers are in story-game-deck.js.
 */
(function (global) {
    'use strict';

    const DEFAULT_PHRASES = {
        hospitalityLine: '"Just one more bite — I made this especially for you!"',
        phraseSample: '"Thank you, this tastes wonderful!"',
        lunchWhisper: '"So when are you two hosting the big Sunday lunch—any big news?"',
        callWhisper: '"We\'ll talk about it later—not right now in front of everyone."',
        baristaLine: '"Just for you—the best smile in the neighborhood."'
    };

    const CULTURES = {
        Italy: {
            reviewed: false,
            languages: ['Italian'],
            lang: 'it',
            dinnerTime: '7:30 PM',
            holiday: 'Christmas',
            decemberHoliday: true,
            comfortFood: 'fresh pasta and slow-simmered ragù',
            dish: 'ragù pasta',
            loan: '€2,000',
            greeting: 'Ciao!',
            relativeTitle: 'Nonna',
            hospitalityLine: '"Mangia, mangia — you look thinner since Tuesday!"',
            phraseSample: '"Che buono, grazie davvero!"',
            lunchWhisper: '"Allora, quando ci invitate a pranzo da voi?"',
            callWhisper: '"Ne parliamo dopo, non adesso davanti a tutti..."',
            baristaLine: '"Solo per te, il sorriso più bello del quartiere."'
        },
        India: {
            reviewed: false,
            languages: ['Hindi', 'English'],
            lang: 'hi-Latn',
            dinnerTime: '9:30 PM',
            holiday: 'Diwali',
            decemberHoliday: false,
            comfortFood: 'dal, hot parathas, and masala chai',
            dish: 'dal',
            loan: '₹200,000',
            greeting: 'Namaste!',
            relativeTitle: 'Auntie',
            hospitalityLine: '"Just half a roti more — this much doesn\'t even count!"',
            phraseSample: '"Bahut swaadisht hai, shukriya!"',
            lunchWhisper: '"Toh agla Sunday khana aapke ghar pakka, hai na?"',
            callWhisper: '"Baad mein baat karte hain, abhi sab sun rahe hain..."',
            baristaLine: '"Aaj aapki smile dekh kar din ban gaya."'
        },
        UK: {
            reviewed: false,
            languages: ['English'],
            lang: 'en',
            dinnerTime: '7:00 PM',
            holiday: 'Christmas',
            decemberHoliday: true,
            comfortFood: 'a Sunday roast and proper tea',
            dish: 'Sunday roast',
            loan: '£2,000',
            greeting: 'Alright?',
            relativeTitle: 'Mum',
            hospitalityLine: '"Have another cuppa — we\'ll sort it out later."',
            phraseSample: '"This is lovely, thank you so much!"',
            lunchWhisper: '"So when are you two hosting Sunday roast—any big news?"',
            callWhisper: '"We\'ll talk about that later—not in front of everyone."',
            baristaLine: '"Right then—always nice seeing the best smile in town."'
        },
        US: {
            reviewed: false,
            languages: ['English'],
            lang: 'en',
            dinnerTime: '6:30 PM',
            holiday: 'Thanksgiving',
            decemberHoliday: true,
            comfortFood: 'warm comfort casseroles and pie',
            dish: 'mac and cheese',
            loan: '$2,000',
            greeting: 'Hey!',
            relativeTitle: 'Mom',
            hospitalityLine: '"Take a plate home — there\'s way too much left!"',
            phraseSample: '"Seriously, this tastes amazing!"',
            lunchWhisper: '"So when are you two hosting the big family dinner—any news?"',
            callWhisper: '"Let\'s talk about it later—not right here in front of everyone."',
            baristaLine: '"Extra foam for my favorite regular—great smile as always."'
        },
        Germany: {
            reviewed: false,
            languages: ['German'],
            lang: 'de',
            dinnerTime: '6:30 PM',
            holiday: 'Christmas',
            decemberHoliday: true,
            comfortFood: 'fresh bread, warm soup, and Kaffee & Kuchen',
            dish: 'potato soup',
            loan: '€2,000',
            greeting: 'Hallo!',
            relativeTitle: 'Oma',
            hospitalityLine: '"One more slice of cake — I baked it at 7 AM."',
            phraseSample: '"Das schmeckt wirklich super, danke!"',
            lunchWhisper: '"Also, wann ladet ihr uns zum großen Sonntagsessen ein?"',
            callWhisper: '"Wir reden später darüber, nicht jetzt vor allen..."',
            baristaLine: '"Nur für dich — das schönste Lächeln im Viertel."'
        },
        Canada: {
            reviewed: false,
            languages: ['English', 'French'],
            lang: 'en',
            dinnerTime: '6:30 PM',
            holiday: 'Christmas',
            decemberHoliday: true,
            comfortFood: 'cozy maple-glazed dishes and hot drinks',
            dish: 'maple salmon',
            loan: '$3,000',
            greeting: 'Hey there!',
            relativeTitle: 'Mom',
            hospitalityLine: '"No worries at all — let me grab you seconds."',
            phraseSample: '"That was so good, thanks for hosting!"',
            lunchWhisper: '"So when are you two having everyone over—any big news to share?"',
            callWhisper: '"Let\'s chat later when we have a quiet minute, okay?"',
            baristaLine: '"Always the nicest smile in the café—on the house next time."'
        },
        Australia: {
            reviewed: false,
            languages: ['English'],
            lang: 'en',
            dinnerTime: '6:30 PM',
            holiday: 'Christmas',
            decemberHoliday: true,
            comfortFood: 'fresh seafood on the barbie and pavlova',
            dish: 'pavlova',
            loan: '$3,000',
            greeting: 'Hey!',
            relativeTitle: 'Mum',
            hospitalityLine: '"Grab another plate, mate — plenty to go around."',
            phraseSample: '"Unreal food, thanks heaps!"',
            lunchWhisper: '"So when are you two hosting the big arvo lunch—any big news?"',
            callWhisper: '"We\'ll sort it later, mate—not right in front of the crowd."',
            baristaLine: '"Best smile on the street—extra shot for you today."'
        },
        France: {
            reviewed: false,
            languages: ['French'],
            lang: 'fr',
            dinnerTime: '8:30 PM',
            holiday: 'Christmas',
            decemberHoliday: true,
            comfortFood: 'warm bread, cheese, and homemade gratin',
            dish: 'gratin',
            loan: '€2,000',
            greeting: 'Bonjour!',
            relativeTitle: 'Maman',
            hospitalityLine: '"Un petit peu de fromage — you can\'t skip the course!"',
            phraseSample: '"C\'est délicieux, merci beaucoup !"',
            lunchWhisper: '"Alors, quand est-ce que vous nous invitez à déjeuner ?"',
            callWhisper: '"On en parle plus tard, pas devant tout le monde..."',
            baristaLine: '"Juste pour vous — le plus beau sourire du quartier."'
        },
        Spain: {
            reviewed: false,
            languages: ['Spanish'],
            lang: 'es',
            dinnerTime: '9:30 PM',
            holiday: 'Christmas',
            decemberHoliday: true,
            comfortFood: 'warm tortilla and home-cooked stew',
            dish: 'tortilla',
            loan: '€2,000',
            greeting: '¡Hola!',
            relativeTitle: 'Abuela',
            hospitalityLine: DEFAULT_PHRASES.hospitalityLine,
            phraseSample: DEFAULT_PHRASES.phraseSample,
            lunchWhisper: DEFAULT_PHRASES.lunchWhisper,
            callWhisper: DEFAULT_PHRASES.callWhisper,
            baristaLine: DEFAULT_PHRASES.baristaLine
        },
        Mexico: {
            reviewed: false,
            languages: ['Spanish'],
            lang: 'es',
            dinnerTime: '8:30 PM',
            holiday: 'Christmas',
            decemberHoliday: true,
            comfortFood: 'homemade tamales and warm soup',
            dish: 'tamales',
            loan: '40,000 pesos',
            greeting: '¡Hola!',
            relativeTitle: 'Abuela',
            hospitalityLine: DEFAULT_PHRASES.hospitalityLine,
            phraseSample: DEFAULT_PHRASES.phraseSample,
            lunchWhisper: DEFAULT_PHRASES.lunchWhisper,
            callWhisper: DEFAULT_PHRASES.callWhisper,
            baristaLine: DEFAULT_PHRASES.baristaLine
        },
        Brazil: {
            reviewed: false,
            languages: ['Portuguese'],
            lang: 'pt-BR',
            dinnerTime: '8:30 PM',
            holiday: 'Christmas',
            decemberHoliday: true,
            comfortFood: 'rice, beans, and homemade feijoada',
            dish: 'feijoada',
            loan: 'R$12,000',
            greeting: 'Oi!',
            relativeTitle: 'Vó',
            hospitalityLine: DEFAULT_PHRASES.hospitalityLine,
            phraseSample: DEFAULT_PHRASES.phraseSample,
            lunchWhisper: DEFAULT_PHRASES.lunchWhisper,
            callWhisper: DEFAULT_PHRASES.callWhisper,
            baristaLine: DEFAULT_PHRASES.baristaLine
        },
        Philippines: {
            reviewed: false,
            languages: ['Filipino', 'English'],
            lang: 'tl',
            dinnerTime: '7:30 PM',
            holiday: 'Christmas',
            decemberHoliday: true,
            comfortFood: 'warm adobo and garlic rice',
            dish: 'adobo',
            loan: '₱120,000',
            greeting: 'Kumusta!',
            relativeTitle: 'Lola',
            hospitalityLine: DEFAULT_PHRASES.hospitalityLine,
            phraseSample: DEFAULT_PHRASES.phraseSample,
            lunchWhisper: DEFAULT_PHRASES.lunchWhisper,
            callWhisper: DEFAULT_PHRASES.callWhisper,
            baristaLine: DEFAULT_PHRASES.baristaLine
        },
        Pakistan: {
            reviewed: false,
            languages: ['Urdu', 'English'],
            lang: 'ur-Latn',
            dinnerTime: '9:00 PM',
            holiday: 'Eid',
            decemberHoliday: false,
            comfortFood: 'biryani, roti, and hot chai',
            dish: 'biryani',
            loan: 'Rs 600,000',
            greeting: 'Assalam-o-Alaikum!',
            relativeTitle: 'Auntie',
            hospitalityLine: DEFAULT_PHRASES.hospitalityLine,
            phraseSample: DEFAULT_PHRASES.phraseSample,
            lunchWhisper: DEFAULT_PHRASES.lunchWhisper,
            callWhisper: DEFAULT_PHRASES.callWhisper,
            baristaLine: DEFAULT_PHRASES.baristaLine
        },
        Japan: {
            reviewed: false,
            languages: ['Japanese'],
            lang: 'ja-Latn',
            dinnerTime: '7:00 PM',
            holiday: 'New Year',
            decemberHoliday: false,
            comfortFood: 'warm miso soup and rice',
            dish: 'miso soup',
            loan: '¥300,000',
            relativeTitle: 'Obaachan',
            hospitalityLine: DEFAULT_PHRASES.hospitalityLine,
            phraseSample: DEFAULT_PHRASES.phraseSample,
            lunchWhisper: DEFAULT_PHRASES.lunchWhisper,
            callWhisper: DEFAULT_PHRASES.callWhisper,
            baristaLine: DEFAULT_PHRASES.baristaLine
        },
        Nigeria: {
            reviewed: false,
            languages: ['English'],
            lang: 'en',
            dinnerTime: '8:00 PM',
            holiday: 'Christmas',
            decemberHoliday: true,
            comfortFood: 'smoky jollof rice and plantain',
            dish: 'jollof rice',
            loan: '₦3 million',
            relativeTitle: 'Auntie',
            hospitalityLine: DEFAULT_PHRASES.hospitalityLine,
            phraseSample: DEFAULT_PHRASES.phraseSample,
            lunchWhisper: DEFAULT_PHRASES.lunchWhisper,
            callWhisper: DEFAULT_PHRASES.callWhisper,
            baristaLine: DEFAULT_PHRASES.baristaLine
        },
        Turkey: {
            reviewed: false,
            languages: ['Turkish'],
            lang: 'tr',
            dinnerTime: '8:00 PM',
            holiday: 'Bayram',
            decemberHoliday: false,
            comfortFood: 'warm soup, borek, and black tea',
            dish: 'börek',
            loan: '₺100,000',
            greeting: 'Merhaba!',
            relativeTitle: 'Teyze',
            hospitalityLine: DEFAULT_PHRASES.hospitalityLine,
            phraseSample: DEFAULT_PHRASES.phraseSample,
            lunchWhisper: DEFAULT_PHRASES.lunchWhisper,
            callWhisper: DEFAULT_PHRASES.callWhisper,
            baristaLine: DEFAULT_PHRASES.baristaLine
        },
        Poland: {
            reviewed: false,
            languages: ['Polish'],
            lang: 'pl',
            dinnerTime: '6:00 PM',
            holiday: 'Christmas',
            decemberHoliday: true,
            comfortFood: 'homemade pierogi and warm soup',
            dish: 'pierogi',
            loan: '8,000 zł',
            greeting: 'Cześć!',
            relativeTitle: 'Babcia',
            hospitalityLine: DEFAULT_PHRASES.hospitalityLine,
            phraseSample: DEFAULT_PHRASES.phraseSample,
            lunchWhisper: DEFAULT_PHRASES.lunchWhisper,
            callWhisper: DEFAULT_PHRASES.callWhisper,
            baristaLine: DEFAULT_PHRASES.baristaLine
        },
        Netherlands: {
            reviewed: false,
            languages: ['Dutch'],
            lang: 'nl',
            dinnerTime: '6:00 PM',
            holiday: 'Christmas',
            decemberHoliday: true,
            comfortFood: 'warm stamppot and homemade soup',
            dish: 'stamppot',
            loan: '€2,000',
            greeting: 'Hoi!',
            relativeTitle: 'Oma',
            hospitalityLine: DEFAULT_PHRASES.hospitalityLine,
            phraseSample: DEFAULT_PHRASES.phraseSample,
            lunchWhisper: DEFAULT_PHRASES.lunchWhisper,
            callWhisper: DEFAULT_PHRASES.callWhisper,
            baristaLine: DEFAULT_PHRASES.baristaLine
        },
        _default: {
            reviewed: true,
            languages: [],
            lang: 'en',
            dinnerTime: '8:00 PM',
            holiday: 'the big family holiday',
            decemberHoliday: false,
            comfortFood: 'the homemade meal everyone fights over',
            dish: 'family soup',
            loan: 'a lot of money',
            greeting: 'Hello!',
            relativeTitle: 'Auntie',
            hospitalityLine: DEFAULT_PHRASES.hospitalityLine,
            phraseSample: DEFAULT_PHRASES.phraseSample,
            lunchWhisper: DEFAULT_PHRASES.lunchWhisper,
            callWhisper: DEFAULT_PHRASES.callWhisper,
            baristaLine: DEFAULT_PHRASES.baristaLine
        }
    };

    const COUNTRY_ALIASES = {
        us: 'US', usa: 'US', unitedstates: 'US', unitedstatesofamerica: 'US', america: 'US',
        uk: 'UK', unitedkingdom: 'UK', england: 'UK', scotland: 'UK', wales: 'UK', greatbritain: 'UK', britain: 'UK',
        italia: 'Italy',
        bharat: 'India',
        deutschland: 'Germany',
        espana: 'Spain', 'españa': 'Spain',
        'méxico': 'Mexico',
        brasil: 'Brazil',
        pilipinas: 'Philippines', republicofthephilippines: 'Philippines', ph: 'Philippines', thephilippines: 'Philippines',
        pk: 'Pakistan',
        nippon: 'Japan', nihon: 'Japan',
        ng: 'Nigeria',
        turkiye: 'Turkey', 'türkiye': 'Turkey',
        polska: 'Poland',
        holland: 'Netherlands', nederland: 'Netherlands', thenetherlands: 'Netherlands'
    };

    const NEEDS_ARTICLE = new Set(['us', 'uk', 'usa', 'unitedstates', 'unitedkingdom', 'netherlands', 'philippines']);

    const CHAPTER_META = {
        1: { title: 'The Holidays', icon: 'fa-calendar-days', mood: 'sunset', category: 'anchor', firstNode: 'ch1_s1' },
        2: { title: 'At the Table', icon: 'fa-utensils', mood: 'terracotta', category: 'family', firstNode: 'ch2_s1' },
        3: { title: 'The Charming Stranger', icon: 'fa-wine-glass', mood: 'plum', category: 'spicy', firstNode: 'ch3_s1' },
        4: { title: 'Lost in Translation', icon: 'fa-language', mood: 'sage', category: 'family', firstNode: 'ch4_s1' },
        5: { title: 'A Message at Night', icon: 'fa-moon', mood: 'midnight', category: 'spicy', firstNode: 'ch5_s1' },
        6: { title: 'What Will People Say?', icon: 'fa-comment-dots', mood: 'slate', category: 'family', firstNode: 'ch6_s1' },
        7: { title: 'Another Country', icon: 'fa-compass', mood: 'teal', category: 'future', firstNode: 'ch7_s1' },
        8: { title: 'Our Home', icon: 'fa-house-chimney', mood: 'gold', category: 'anchor', firstNode: 'ch8_s1' },
        9: { title: 'The Guest List', icon: 'fa-ring', mood: 'champagne', category: 'family', firstNode: 'ch9_s1' },
        10: { title: 'The Phone Call', icon: 'fa-comment-slash', mood: 'rose', category: 'spicy', firstNode: 'ch10_s1' },
        11: { title: 'Two Clocks', icon: 'fa-clock', mood: 'dusk', category: 'lifestyle', firstNode: 'ch11_s1' },
        12: { title: 'Roots', icon: 'fa-seedling', mood: 'forest', category: 'future', firstNode: 'ch12_s1' },
        13: { title: 'Open Door', icon: 'fa-door-closed', mood: 'obsidian', category: 'family', firstNode: 'ch13_s1' },
        14: { title: 'Date Night', icon: 'fa-champagne-glasses', mood: 'crimson', category: 'spicy', firstNode: 'ch14_s1' }
    };

    const CHAPTER_RECAP_RULES = {
        2: [
            { flag: 'holiday_split_style', value: 'hosted_neutral', text: 'The holidays at your place were loud. And lovely.' },
            { flag: 'holiday_split_style', value: 'split_years', text: 'One year here, one year there. The families know the plan.' },
            { flag: 'holiday_split_style', value: 'pushed_own_family', text: 'You promised: next year is the other family\'s turn.' }
        ],
        3: [
            { flag: 'food_honesty', value: 'spoke_up', text: 'You said no to the third plate. You can do anything now.' },
            { flag: 'food_honesty', value: 'polite_silence', text: 'You ate the third plate. Your belt remembers.' }
        ],
        4: [
            { flag: 'spark_reaction', value: 'honest_laugh', text: 'You talked about the party. It feels easy now.' },
            { flag: 'spark_reaction', value: 'quiet_distance', text: 'You still did not talk about the party...' },
            { flag: 'spark_reaction', value: 'overreacted', text: 'You set a clear limit in the taxi.' }
        ],
        5: [
            { flag: 'language_effort', value: 'active_learning', text: 'You tried their words. The family still talks about it!' },
            { flag: 'language_effort', value: 'relied_on_partner', text: 'It was a long lunch. You are both tired.' }
        ],
        6: [
            { flag: 'jealousy_style', value: 'playful_transparency', text: 'You laughed about the message. Same team!' },
            { flag: 'jealousy_style', value: 'calm_direct', text: 'You talked about the message. It is easier now.' },
            { flag: 'jealousy_style', value: 'bottled_it', text: 'You never talked about that message...' }
        ],
        7: [
            { flag: 'boundary_moment', value: 'united_front', text: 'You two answered the family as a team.' },
            { flag: 'boundary_moment', value: 'avoided_talk', text: 'You kept a family comment for later. Is it later now?' }
        ],
        8: [
            { flag: 'relocation_choice', value: 'bridge_plan', text: 'Half here, half there: your suitcase never sleeps.' },
            { flag: 'relocation_choice', value: 'city_a', text: 'You chose one place for two years.' },
            { flag: 'relocation_choice', value: 'city_b', text: 'You took three months to think about the job.' }
        ],
        9: [
            { flag: 'guest_style', value: 'two_lists', text: 'Same number of guests for both. Fair!' }
        ],
        10: [
            { flag: 'call_honesty', value: 'asked_now', text: 'You asked about the phone call. No mystery left.' }
        ],
        11: [
            { flag: 'clock_style', value: 'hybrid_rhythm', text: 'Flights on time, friends can wait.' }
        ],
        12: [
            { flag: 'roots_style', value: 'two_names', text: 'Both names, both cultures.' }
        ],
        13: [
            { flag: 'door_style', value: 'ask_first', text: 'Your family now writes before they come.' }
        ],
        14: [
            { flag: 'date_boundary', value: 'phone_away', text: 'The phone stays away on date night.' }
        ]
    };

    const COUNTRY_LIST = Object.keys(CULTURES).filter(k => k !== '_default');

    const BADGES = {
        calendar_peacekeeper: { label: 'Holiday Hero', icon: 'fa-calendar-check' },
        third_serving_survivor: { label: 'Third Plate Survivor', icon: 'fa-utensils' },
        cool_under_pressure: { label: 'Cool and Calm', icon: 'fa-fire' },
        live_translator: { label: 'Brave Speaker', icon: 'fa-language' },
        midnight_honesty: { label: 'No Secrets', icon: 'fa-moon' },
        read_receipt_survivor: { label: 'Message Master', icon: 'fa-comment-dots' },
        unbothered_by_aunties: { label: 'Aunt-Proof', icon: 'fa-shield-heart' },
        passport_negotiator: { label: 'Passport Pro', icon: 'fa-passport' },
        carry_on_champion: { label: 'Suitcase Champion', icon: 'fa-suitcase-rolling' },
        united_front: { label: 'One Team', icon: 'fa-handshake' }
    };

    const KEEPSAKES = {
        flight_stub: { label: 'Flight Stub', icon: 'fa-ticket' },
        brass_spoon: { label: 'Brass Spoon', icon: 'fa-utensils' },
        cocktail_napkin: { label: 'Cocktail Napkin', icon: 'fa-champagne-glasses' },
        phrase_card: { label: 'Phrase Card', icon: 'fa-book-open' },
        folded_note: { label: 'Folded Note', icon: 'fa-envelope' },
        voicemail_tape: { label: 'Voice Note', icon: 'fa-microphone' },
        boarding_pass: { label: 'Boarding Pass', icon: 'fa-plane-departure' },
        house_key: { label: 'Shared Key', icon: 'fa-key' }
    };

    const ENDINGS = {
        bridge_builders: {
            id: 'bridge_builders',
            title: 'The Bridge Builders',
            tagline: 'Two families, two cultures, one strong bridge.',
            summary: 'You say the truth, and you say it with love. Both families feel welcome, and you two stay in the middle.',
            prompts: [
                'Which tradition from each family do we want to keep?',
                'What did we do really well this year?',
                'Which "no" do we need to say soon, in a kind way?'
            ]
        },
        quiet_diplomats: {
            id: 'quiet_diplomats',
            title: 'The Peacemakers',
            tagline: 'Everybody is happy at your table.',
            summary: 'You are very good with people. Relatives love you! Just do not forget to say what you two want.',
            prompts: [
                'When did one of us last say "it is fine", but it was not?',
                'Which family duty makes us tired?',
                'How can we say "no" more easily?'
            ]
        },
        fierce_team: {
            id: 'fierce_team',
            title: 'The Power Team',
            tagline: 'You two against the world. With snacks.',
            summary: 'You are always on the same side. That is your superpower! Sometimes you can also open the door a little for the family.',
            prompts: [
                'When did you feel that I was really on your side?',
                'Which relative needs a second chance?',
                'What do we want to do as a team next?'
            ]
        },
        divided_map: {
            id: 'divided_map',
            title: 'The Careful Planners',
            tagline: 'First a plan. Then a second plan.',
            summary: 'You care about everybody and you think before you jump. Now and then, try something without a plan.',
            prompts: [
                'Which decision are we waiting too long for?',
                'What would our perfect free year look like?',
                'What is one crazy thing we can do this month?'
            ]
        },
        crossroad: {
            id: 'crossroad',
            title: 'The Tomorrow Talkers',
            tagline: 'You will talk about it. Tomorrow. Maybe.',
            summary: 'You like peace, so some talks wait a long time. Good news: tonight is a good night to start one.',
            prompts: [
                'What did you want to tell me this year, but did not?',
                'When do you feel that you are my number one?',
                'Which small thing can we change tonight?'
            ]
        },
        midnight_renegades: {
            id: 'midnight_renegades',
            title: 'The Midnight Rebels',
            tagline: 'A little crazy, very honest, never boring.',
            summary: 'You say it, you do it, you laugh about it. Rules are for other couples!',
            prompts: [
                'What was the bravest thing we did together?',
                'What should we do again, just for fun?',
                'When should we slow down a little?'
            ]
        },
        fortress_for_two: {
            id: 'fortress_for_two',
            title: 'The Cozy Castle',
            tagline: 'Your home, your rules, your blanket.',
            summary: 'You protect your time and your love. Very good! The castle also has a door. Sometimes you can open it.',
            prompts: [
                'What makes our home feel safe?',
                'Who would we like to invite more often?',
                'Which rule at home is the most important for us?'
            ]
        },
        frequent_flyers: {
            id: 'frequent_flyers',
            title: 'The Frequent Flyers',
            tagline: 'Two countries, one suitcase, zero problems.',
            summary: 'You can change plans faster than an airline. Just check sometimes: is it still good for both of you?',
            prompts: [
                'What makes a new place feel like home?',
                'When is it too much travel for you?',
                'Where do we want to be in two years?'
            ]
        }
    };

    const QUICK_SEQUENCE = ['ch1_s1', 'ch2_s1', 'ch5_s1', 'ch8_s1'];

    // All scenes are in story-game-deck.js
    const NODES = {};

    function normalizeCountryKey(country) {
        return String(country || '').toLowerCase().trim().replace(/^the\s+/, '').replace(/[\s.]+/g, '');
    }

    function resolveCountryId(country) {
        const key = normalizeCountryKey(country);
        if (!key) return null;
        if (COUNTRY_ALIASES[key]) return COUNTRY_ALIASES[key];
        const exact = COUNTRY_LIST.find(c => normalizeCountryKey(c) === key);
        return exact || null;
    }

    function hasCulture(country) {
        return Boolean(resolveCountryId(country));
    }

    function getCulture(country) {
        const id = resolveCountryId(country);
        return id ? CULTURES[id] : CULTURES._default;
    }

    function withArticle(name) {
        const trimmed = String(name || '').trim();
        if (!trimmed) return '';
        const bare = trimmed.replace(/^the\s+/i, '');
        const key = normalizeCountryKey(bare);
        return NEEDS_ARTICLE.has(key) ? `the ${bare}` : bare;
    }

    function sharesLanguage(cA, cB) {
        if (!cA || !cB || !Array.isArray(cA.languages) || !Array.isArray(cB.languages)) return false;
        if (!cA.languages.length || !cB.languages.length) return false;
        return cA.languages[0] === cB.languages[0];
    }

    function getAgeBracket(age) {
        const n = Number(age) || 28;
        if (n < 30) return '20s';
        if (n < 40) return '30s';
        return '40s+';
    }

    function shuffle(arr) {
        const copy = arr.slice();
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = copy[i];
            copy[i] = copy[j];
            copy[j] = tmp;
        }
        return copy;
    }

    function pickChapters(pool, count, seenSet) {
        const unseen = shuffle(pool.filter(ch => !seenSet.has(ch)));
        const seen = shuffle(pool.filter(ch => seenSet.has(ch)));
        return unseen.concat(seen).slice(0, count);
    }

    function getNodeCategory(node) {
        if (!node) return 'lifestyle';
        if (node.category) return node.category;
        const meta = CHAPTER_META[node.chapter];
        return meta ? meta.category : 'lifestyle';
    }

    function pickOneRotating(pool, seenNodeSet) {
        const unseen = shuffle(pool.filter(id => !seenNodeSet.has(id)));
        if (unseen.length > 0) return unseen[0];
        return shuffle(pool)[0];
    }

    const SCORING_KEYS = ['trust', 'respect', 'boundaries', 'adaptability'];
    const SCORING_SPREAD = 14;
    const mean = (n, k) => n.choices.reduce((s, c) => s + ((c.delta && c.delta[k]) || 0), 0) / n.choices.length;
    const variance = (n, k) => {
        const m = mean(n, k);
        return n.choices.reduce((s, c) => s + (((c.delta && c.delta[k]) || 0) - m) ** 2, 0) / n.choices.length;
    };

    function computeGains(sequence, nodesMap) {
        const map = nodesMap || NODES;
        return Object.fromEntries(SCORING_KEYS.map((k) => [
            k,
            SCORING_SPREAD / Math.sqrt(Math.max(1, sequence.reduce((s, id) => {
                const n = map[id];
                return s + (n && Array.isArray(n.choices) && n.choices.length ? variance(n, k) : 0);
            }, 0)))
        ]));
    }

    function applyScore(meters, node, deltas, gains) {
        if (!node || !Array.isArray(node.choices) || !node.choices.length) return;
        const list = Array.isArray(deltas) && deltas.length ? deltas : [{}];
        const boost = list.length > 1 ? 1.4 : 1;
        SCORING_KEYS.forEach((k) => {
            const avg = list.reduce((s, d) => s + ((d && d[k]) || 0), 0) / list.length;
            const g = (gains && gains[k]) || 1;
            meters[k] = (meters[k] ?? 50) + boost * g * (avg - mean(node, k));
        });
    }

    //                      trust respect bound. adapt.  bias
    const PROFILES = {
        bridge_builders:    [ .5,   .5,   .5,   .5,  0.30],
        crossroad:          [-.7,  -.1,  -.7,  -.1,   0.30],
        quiet_diplomats:    [-.45,  .6,  -.55,  .35,  0.01],
        fierce_team:        [ .7,  -.1,   .65, -.3,  -0.23],
        divided_map:        [-.6,   .35,  .1,  -.7,   0.13],
        fortress_for_two:   [-.1,  -.65,  .7,  -.3,  -0.21],
        midnight_renegades: [ .5,  -.6,  -.1,   .6,  -0.33],
        frequent_flyers:    [-.1,   .35, -.5,   .8,   0.04]
    };

    function pickEnding(meters, boldPicks, choseBridgeYear) {
        const z = SCORING_KEYS.map((k) => (Math.min(95, Math.max(5, Math.round(meters[k] ?? 50))) - 50) / SCORING_SPREAD);
        let best = 'bridge_builders';
        let top = -Infinity;
        Object.entries(PROFILES).forEach(([id, p]) => {
            const v = p.slice(0, 4);
            let s = v.reduce((a, x, i) => a + x * z[i], 0) / Math.hypot(...v) + p[4];
            if (id === 'midnight_renegades') s += 0.35 * Math.min(boldPicks || 0, 3);
            if (id === 'frequent_flyers' && choseBridgeYear) s += 0.8;
            if (s > top) { top = s; best = id; }
        });
        return best;
    }

    const SCORING = {
        KEYS: SCORING_KEYS,
        SPREAD: SCORING_SPREAD,
        PROFILES,
        computeGains,
        applyScore,
        pickEnding
    };

    const ARC_ORDER = { lifestyle: 1, money: 1, work: 1, family: 2, social: 2, faith: 2, love: 3, spicy: 3, future: 4, kids: 4, big: 5 };
    const stageOf = (id) => ARC_ORDER[getNodeCategory(NODES[id])] || 2;

    // How many earlier choices this run can refer back to
    function countCallbacks(seq) {
        const possible = new Set();
        let count = 0;
        seq.forEach((id) => {
            const n = NODES[id];
            const rules = (CHAPTER_RECAP_RULES[n.chapter] || []).concat(n.conditionalVariants || []);
            if (n.after || rules.some(r => possible.has(r.flag))) count++;
            n.choices.forEach(c => Object.keys(c.flag || {}).forEach(k => possible.add(k)));
        });
        return count;
    }

    // A unit is a list of scenes that stay together: [scene] or [scene, follow-up, ...]
    function buildCandidate(plan, openerId, finaleId, middle, seen, kidsOf) {
        const used = new Set([openerId, finaleId]);
        const usedChapters = new Set([NODES[openerId].chapter, NODES[finaleId].chapter]);
        const units = [];
        const total = () => units.reduce((n, u) => n + u.length, 0);
        const inCats = (cats) => (id) => !cats || cats.includes(getNodeCategory(NODES[id]));
        const childrenOf = (id) => kidsOf[id] || [];
        const unseenFirst = (list) => {
            const mixed = shuffle(list);
            return mixed.filter(id => !seen.has(id)).concat(mixed.filter(id => seen.has(id)));
        };
        const add = (unit) => {
            units.push(unit);
            unit.forEach((id) => { used.add(id); usedChapters.add(NODES[id].chapter); });
        };

        // Follow-ups of the opener come straight after it
        const openerKids = unseenFirst(childrenOf(openerId));
        const lead = openerKids.length && plan.size > 3 ? [openerKids[0]] : [];
        lead.forEach(id => used.add(id));
        const size = plan.size - lead.length;

        // Short arcs: a first scene plus one or two follow-ups
        plan.arcs.forEach((cats) => {
            const parents = shuffle(middle.filter(id => !used.has(id) && !NODES[id].after && childrenOf(id).length && inCats(cats)(id)));
            if (!parents.length) return;
            const fresh = (id) => [id].concat(childrenOf(id)).filter(x => !seen.has(x)).length;
            parents.sort((x, y) => fresh(y) - fresh(x));
            const kids = unseenFirst(childrenOf(parents[0]));
            const take = plan.size > 3 && Math.random() < 0.35 ? 2 : 1;
            add([parents[0]].concat(kids.slice(0, take).sort()));
        });

        // Fill the rest with single scenes, keeping the category balance
        const fill = (cats, target) => {
            const have = () => units.reduce((n, u) => n + u.filter(inCats(cats)).length, 0);
            const pool = unseenFirst(middle.filter(id => !used.has(id) && !NODES[id].after && inCats(cats)(id)));
            [false, true].forEach((allowSameChapter) => {
                pool.forEach((id) => {
                    if (used.has(id) || total() >= size || have() >= target) return;
                    if (!allowSameChapter && usedChapters.has(NODES[id].chapter)) return;
                    add([id]);
                });
            });
        };
        plan.quotas.forEach(([cats, target]) => fill(cats, target));
        fill(null, size);

        // Home, then families, then tension, then future
        const ordered = shuffle(units).sort((x, y) =>
            (stageOf(x[0]) - stageOf(y[0])) ||
            (NODES[x[0]].chapter === NODES[y[0]].chapter ? x[0].localeCompare(y[0]) : 0));
        return [openerId].concat(lead, ...ordered, [finaleId]);
    }

    const RUN_PLANS = {
        short: { size: 3, arcs: [['spicy', 'family']], quotas: [[['spicy'], 1], [['family'], 1]] },
        spicy: { size: 6, arcs: [['spicy']], quotas: [[['spicy'], 6]] },
        standard: {
            size: 10,
            arcs: [['family'], ['spicy']],
            quotas: [[['work'], 1], [['money'], 1], [['lifestyle'], 1], [['family', 'social'], 3], [['spicy'], 2], [['love', 'future'], 2]]
        },
        life: {
            size: 7,
            arcs: [],
            quotas: [[['kids'], 2], [['work'], 1], [['money'], 1], [['faith'], 1], [['big'], 2]],
            only: ['kids', 'work', 'money', 'faith', 'big', 'future']
        }
    };

    // Is this scene right for this couple? Some need two countries, two languages or a certain age
    function fitsCouple(node, cast) {
        if (!node) return false;
        const a = cast && cast.a;
        const b = cast && cast.b;
        if (!a || !b || !a.country || !b.country) return true;
        const cA = getCulture(a.country);
        const cB = getCulture(b.country);
        const key = (c) => resolveCountryId(c) || normalizeCountryKey(c);
        const ages = [Number(a.age) || 28, Number(b.age) || 28];
        if (node.twoCountries && key(a.country) === key(b.country)) return false;
        if (node.twoLanguages && (!cA.languages[0] || !cB.languages[0] || sharesLanguage(cA, cB))) return false;
        if (node.twoDinners && cA.dinnerTime === cB.dinnerTime) return false;
        if (node.maxAge && Math.max(...ages) > node.maxAge) return false;
        if (node.minAge && Math.min(...ages) < node.minAge) return false;
        return true;
    }

    function buildRunSequence(pacing, seenChapters, seenNodes, cast) {
        const seen = new Set(Array.isArray(seenNodes) ? seenNodes : []);
        const plan = RUN_PLANS[pacing === 'quick' ? 'short' : pacing] || RUN_PLANS.standard;
        const fits = (id) => fitsCouple(NODES[id], cast);
        const openers = global.TwoTablesData.OPENERS.filter(fits);
        const finales = global.TwoTablesData.FINALES.filter(fits);
        const openerId = pickOneRotating(openers, seen);
        const finaleId = pickOneRotating(finales, seen);
        const middle = Object.keys(NODES).filter((id) => {
            const n = NODES[id];
            if (n.category === 'opener' || n.category === 'finale' || !fits(id)) return false;
            return plan.only ? plan.only.includes(n.category) : !n.life;
        });
        const kidsOf = {};
        middle.forEach((id) => {
            const parent = NODES[id].after;
            if (parent) (kidsOf[parent] = kidsOf[parent] || []).push(id);
        });
        // Build several runs and keep the one with the most new scenes and callbacks
        let best = null;
        let top = -Infinity;
        for (let i = 0; i < 12; i++) {
            const seq = buildCandidate(plan, openerId, finaleId, middle, seen, kidsOf);
            const score = seq.filter(id => !seen.has(id)).length + 1.5 * Math.min(3, countCallbacks(seq)) + Math.random();
            if (score > top) { top = score; best = seq; }
        }
        return best;
    }

    global.TwoTablesData = {
        CULTURES,
        CHAPTER_META,
        CHAPTER_RECAP_RULES,
        COUNTRY_LIST,
        BADGES,
        KEEPSAKES,
        ENDINGS,
        QUICK_SEQUENCE,
        NODES,
        SCORING,
        getCulture,
        resolveCountryId,
        hasCulture,
        withArticle,
        sharesLanguage,
        getAgeBracket,
        buildRunSequence,
        fitsCouple
    };
})(window);
