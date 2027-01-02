/* Two Tables, One Home — Core Story Engine (Phase 1)
 * Supports Solo, Couch (Pass-the-Phone), #compare= Partner Challenge, and Live 2-Phone Mode hook.
 */
(function() {
    'use strict';

    const SAVE_KEY = 'ym_two_tables_v1';
    const DAILY_KEY = 'ym_two_tables_daily_v1';
    // Only scenes that also work before we know the couple's countries
    const DAILY_LIST = [
        'deck_life_thermostat', 'money_account', 'deck_fam_bill', 'ch11_s2', 'work_quit',
        'deck_fut_social', 'ch13_s2', 'money_price', 'deck_life_tipping', 'work_boss',
        'deck_life_clean', 'spicy_code', 'deck_fam_parenting', 'ch11_s1', 'money_split', 'work_travel'
    ];
    const Data = window.TwoTablesData;
    const Live = window.TwoTablesLive;

    if (!Data) return;

    function track(eventName, params) {
        try {
            if (typeof window.gtag === 'function') {
                window.gtag('event', eventName, params || {});
            }
        } catch (e) {}
    }

    function clamp(val, min, max) {
        return Math.min(max, Math.max(min, Math.round(Number(val) || 0)));
    }

    function defaultState() {
        return {
            version: 1,
            mode: 'couch',
            pacing: 'standard',
            cast: {
                a: { name: 'Sofia', age: 29, country: 'Italy', bracket: '20s', look: 0 },
                b: { name: 'Aarav', age: 31, country: 'India', bracket: '30s', look: 1 }
            },
            sequence: [],
            sequenceIndex: 0,
            currentNodeId: null,
            meters: { trust: 50, respect: 50, boundaries: 50, adaptability: 50 },
            lastDelta: null,
            flags: {},
            flagsBy: { a: {}, b: {} },
            keepsakes: [],
            badges: [],
            chaptersSeen: [],
            nodesSeen: [],
            boldPicks: 0,
            scoreGains: null,
            choiceOrder: [],
            choiceOrderNodeId: null,
            couch: { syncMatches: 0, syncTotal: 0, streak: 0, mindReader: 0, mindReaderA: 0, mindReaderB: 0, lead: 'a', nodeId: null, awaitingB: false, pickA: null, pickB: null, sliderA: null, sliderB: null, predictA: null, predictB: null },
            resolvedNode: null,
            lastEnding: null,
            isPracticeRun: false,
            soloPicks: {},
            runPicks: {},
            talks: {},
            liveRoomCode: '',
            liveRole: 'host',
            undoAllowed: false,
            undoSnapshot: null,
            endingsUnlocked: [],
            compareBaseline: null,
            prefs: {}
        };
    }

    function loadSave() {
        try {
            const raw = localStorage.getItem(SAVE_KEY);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (parsed && parsed.version === 1) {
                const merged = Object.assign(defaultState(), parsed);
                if (merged.flags && merged.flags.holiday_split_style === 'gave_in_early') {
                    merged.flags.holiday_split_style = 'pushed_own_family';
                }
                if (Array.isArray(merged.sequence) && merged.sequence.some((id) => !Object.prototype.hasOwnProperty.call(Data.NODES, id))) {
                    const here = merged.sequence.slice(merged.sequenceIndex || 0).find((id) => Data.NODES[id]);
                    merged.sequence = merged.sequence.filter((id) => Data.NODES[id]);
                    merged.sequenceIndex = Math.max(0, merged.sequence.indexOf(here));
                    if (merged.currentNodeId && !Data.NODES[merged.currentNodeId]) {
                        merged.currentNodeId = here || null;
                        merged.resolvedNode = null;
                    }
                }
                return merged;
            }
        } catch (e) {}
        return null;
    }

    function persist() {
        try {
            localStorage.setItem(SAVE_KEY, JSON.stringify(state));
        } catch (e) {}
    }

    let state = loadSave() || defaultState();
    let talkTimer = null;
    let choiceLocked = false;
    let splashTimer = null;
    let splashStartedAt = 0;
    let splashRemainingMs = 0;
    let splashGoFn = null;
    let typingTimer = null;
    let lastFocusedBeforeMenu = null;
    let badgeQueue = [];
    let badgeShowing = false;
    const GUEST_PROFILE_KEY = 'ym_two_tables_guest_profile';
    let liveSession = {
        active: false,
        role: 'host',
        roomCode: '',
        partnerStatus: 'waiting',
        roomStarted: false,
        guestProfileReady: false,
        guestProfile: null,
        guestSentProfile: null,
        lastGuestProfileSentAt: 0,
        lockA: null,
        lockB: null,
        revealed: false,
        readyA: false,
        readyB: false,
        locksByNode: {},
        pendingCard: null,
        pendingChoices: null,
        pendingNode: null
    };

    // Elements
    const stage = document.getElementById('tt-stage');
    const hud = document.getElementById('tt-hud');
    const artWrap = document.getElementById('tt-art-wrap');
    const miniMetersEl = document.getElementById('tt-mini-meters');
    const hudChapter = document.getElementById('tt-hud-chapter');
    const syncPill = document.getElementById('tt-sync-pill');
    const liveStatusRow = document.getElementById('tt-live-status-row');
    const livePill = document.getElementById('tt-live-pill');
    const pulseToggle = document.getElementById('tt-pulse-toggle');
    const pulseDrawer = document.getElementById('tt-pulse-drawer');
    const meterGrid = document.getElementById('tt-meter-grid');
    const keepsakeList = document.getElementById('tt-keepsake-list');
    const progressWrap = document.getElementById('tt-progress-wrap');
    const progressFill = document.getElementById('tt-progress-fill');
    const undoBtn = document.getElementById('tt-undo-btn');
    const menuBtn = document.getElementById('tt-menu-btn');
    const announcerEl = document.getElementById('tt-announcer');
    const menuModal = document.getElementById('tt-menu-modal');
    const menuClose = document.getElementById('tt-menu-close');
    const resumeBtn = document.getElementById('tt-resume-btn');
    const restartBtn = document.getElementById('tt-restart-btn');
    const menuEndings = document.getElementById('tt-menu-endings');
    const menuChapters = document.getElementById('tt-menu-chapters');
    const toastEl = document.getElementById('tt-toast');
    const badgeRibbonEl = document.getElementById('tt-badge-ribbon');
    let lastRenderedChapter = null;
    let lobbyOpen = false; // a live room screen is showing, not a scene
    let art = null;
    if (artWrap && window.TwoTablesArt && typeof window.TwoTablesArt.create === 'function') {
        try {
            art = window.TwoTablesArt.create(artWrap);
        } catch (e) {
            art = null;
        }
    }

    // Sounds live in story-game-sound.js. Without that file the game is silent and works the same
    let verdictAt = 0;
    function sound(name, wait) {
        const S = window.TwoTablesSound;
        if (!S) return;
        const c = state.cast || {};
        S.play(name, {
            a: Data.resolveCountryId((c.a && c.a.country) || ''),
            b: Data.resolveCountryId((c.b && c.b.country) || '')
        }, wait);
    }

    function soundIsOn() {
        return Boolean(window.TwoTablesSound && window.TwoTablesSound.isOn());
    }

    function vibrate(ms) {
        try {
            if (navigator.vibrate) navigator.vibrate(ms);
        } catch (e) {}
    }

    function showToast(msg) {
        if (!toastEl) return;
        toastEl.textContent = msg;
        toastEl.classList.toggle('tt-toast--offset', Boolean(badgeRibbonEl && !badgeRibbonEl.hidden));
        toastEl.hidden = false;
        clearTimeout(showToast._t);
        showToast._t = setTimeout(() => {
            toastEl.hidden = true;
            toastEl.classList.remove('tt-toast--offset');
        }, 2600);
    }

    function el(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (tag === 'i') node.setAttribute('aria-hidden', 'true');
        if (text !== undefined && text !== null) node.textContent = String(text);
        return node;
    }

    function announce(msg) {
        if (!announcerEl || !msg) return;
        announcerEl.textContent = '';
        requestAnimationFrame(() => {
            announcerEl.textContent = msg;
        });
    }

    function focusHeading(headingEl) {
        if (!headingEl || typeof headingEl.focus !== 'function') return;
        headingEl.setAttribute('tabindex', '-1');
        try { headingEl.focus({ preventScroll: true }); } catch (e) { headingEl.focus(); }
    }

    // A quick double tap by the first player must never answer for the second player
    let handedOverAt = 0;
    function justHandedOver() {
        return Date.now() - handedOverAt < 700;
    }

    // A drawn face for a player. Only fixed drawings, never player text
    function faceEl(side, mood, look) {
        const wrap = el('span', `tt-face tt-face-${side}`);
        wrap.setAttribute('aria-hidden', 'true');
        if (window.TwoTablesArt && typeof window.TwoTablesArt.face === 'function') {
            const n = look !== undefined ? look : (state.cast && state.cast[side] ? (side === 'b' ? shownLookB(state.cast) : state.cast[side].look) : undefined);
            wrap.innerHTML = window.TwoTablesArt.face(n, mood, side);
        }
        return wrap;
    }

    function cleanLook(v, side) {
        const Art = window.TwoTablesArt;
        return Art && Art.cleanLook ? Art.cleanLook(v, side) : (side === 'b' ? 1 : 0);
    }

    // Both players chose the same character: the second one gets other hair and clothes, so you see who is who
    function shownLookB(cast) {
        const Art = window.TwoTablesArt;
        const b = cleanLook(cast.b.look, 'b');
        if (!Art || !Art.lookInfo) return b;
        const one = Art.lookInfo(cleanLook(cast.a.look, 'a'));
        const two = Art.lookInfo(b);
        if (one.who !== two.who || one.hairIs !== two.hairIs || one.colourIs !== two.colourIs) return b;
        return Art.makeLook({
            who: two.who,
            skin: two.skin,
            glasses: two.glasses,
            hair: one.hairIs === 3 ? 1 : 3,
            colour: one.colourIs === 2 ? 1 : 2
        });
    }

    // The button after an answer says what really comes next
    function nextButtonText(normal) {
        const seq = getSequence();
        if (state.sequenceIndex < seq.length - 1) return normal;
        return state.isPracticeRun ? 'Finish' : (state.mode === 'solo' ? 'See my result' : 'See our result');
    }

    function cleanSex(v) {
        return ['w', 'm', 'all'].includes(v) ? v : '';
    }

    function popConfetti() {
        if (prefersReducedMotion()) return;
        const layer = el('div', 'tt-confetti');
        layer.setAttribute('aria-hidden', 'true');
        const colours = ['#FF5D5D', '#FFC83D', '#2F6FDB', '#2FAE66', '#F0527A', '#FFFFFF'];
        for (let i = 0; i < 44; i++) {
            const bit = el('i', '');
            bit.style.left = `${Math.random() * 100}%`;
            bit.style.background = colours[i % colours.length];
            bit.style.animationDelay = `${Math.random() * 0.35}s`;
            bit.style.setProperty('--dx', `${Math.round(Math.random() * 160 - 80)}px`);
            layer.appendChild(bit);
        }
        document.body.appendChild(layer);
        setTimeout(() => layer.remove(), 2600);
    }

    function buildVerdict(aligned, celebrate) {
        const v = el('div', `tt-verdict ${aligned ? 'same' : 'twist'}`, aligned ? 'Same answer!' : 'Plot twist!');
        if (celebrate) {
            verdictAt = Date.now();
            sound(aligned ? 'same' : 'different');
            if (aligned) popConfetti();
        }
        return v;
    }

    function fillTurnBanner(banner, turn, nameA, nameB) {
        banner.dataset.turn = turn;
        banner.appendChild(faceEl(turn, 'idle'));
        const words = el('span', 'tt-turn-words');
        words.appendChild(el('strong', '', turn === 'b' ? `Pass the phone to ${nameB}` : `${nameA}'s turn`));
        words.appendChild(el('span', '', turn === 'b' ? `${nameA}'s answer is hidden` : `${nameB}, no peeking!`));
        banner.appendChild(words);
    }

    function prefersReducedMotion() {
        return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }

    function scrollToTopCalm() {
        try {
            window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
        } catch (e) {}
    }

    // Safely render *word* as <em> using DOM nodes only (zero innerHTML)
    function appendRichText(parent, str) {
        const s = String(str || '');
        const re = /\*([^*]+)\*/g;
        let last = 0;
        let m;
        while ((m = re.exec(s)) !== null) {
            if (m.index > last) parent.appendChild(document.createTextNode(s.slice(last, m.index)));
            parent.appendChild(el('em', '', m[1]));
            last = re.lastIndex;
        }
        if (last < s.length) parent.appendChild(document.createTextNode(s.slice(last)));
        return parent;
    }

    function richEl(tag, className, text) {
        const node = el(tag, className);
        appendRichText(node, text);
        return node;
    }

    function activeViewer() {
        if (state.mode === 'live' && liveSession.active) {
            return liveSession.role === 'guest' ? 'b' : 'a';
        }
        if (state.mode === 'couch' && !state.resolvedNode && state.couch && state.couch.pickA !== null && state.couch.pickB === null) {
            return 'b';
        }
        return 'a';
    }

    function coupleSharesLanguage() {
        if (!Data.sharesLanguage) return false;
        return Data.sharesLanguage(Data.getCulture(state.cast.a.country), Data.getCulture(state.cast.b.country));
    }

    // True when we have real phrases in another language, not the English stand-in text
    function hasOwnPhrases(c) {
        return Boolean(c && c.lang && c.lang !== 'en' && c.callWhisper !== Data.CULTURES._default.callWhisper);
    }

    function partnerLangTag(viewer) {
        if (coupleSharesLanguage()) return '';
        const view = viewer || activeViewer();
        const otherCountry = view === 'b' ? state.cast.a.country : state.cast.b.country;
        const c = Data.getCulture(otherCountry);
        return hasOwnPhrases(c) ? c.lang : '';
    }

    function choiceTextFor(node, idx) {
        if (!node || !node.choices || !node.choices[idx]) return '';
        if (coupleSharesLanguage() && node.sharedLanguage && Array.isArray(node.sharedLanguage.choices) && node.sharedLanguage.choices[idx] && node.sharedLanguage.choices[idx].text) {
            return node.sharedLanguage.choices[idx].text;
        }
        return node.choices[idx].text;
    }

    function choiceReactionFor(node, idx) {
        if (!node || !node.choices || !node.choices[idx]) return '';
        if (coupleSharesLanguage() && node.sharedLanguage && Array.isArray(node.sharedLanguage.choices) && node.sharedLanguage.choices[idx] && node.sharedLanguage.choices[idx].reaction) {
            return node.sharedLanguage.choices[idx].reaction;
        }
        return node.choices[idx].reaction;
    }

    function appendWithForeignLang(parent, rawTemplate, text, viewer) {
        const lTag = partnerLangTag(viewer);
        if (!lTag) {
            appendRichText(parent, text);
            return parent;
        }
        const raw = String(rawTemplate || '');
        const hasForeign = (/\{(phraseB|askFastB)\}/.test(raw) && hasOwnPhrases(Data.getCulture((viewer || activeViewer()) === 'b' ? state.cast.a.country : state.cast.b.country)));
        if (!hasForeign) {
            appendRichText(parent, text);
            return parent;
        }
        const parts = raw.split(/(\{(?:phraseB|askFastB)\})/);
        parts.forEach((part) => {
            if (part === '{phraseB}' || part === '{askFastB}') {
                // 'Say: "Che buono!"' - only the words after the colon are in the other language
                const said = interpolate(part, viewer);
                const from = said.indexOf(': ') + 2;
                appendRichText(parent, said.slice(0, from));
                const sp = el('span', 'notranslate', said.slice(from));
                sp.setAttribute('lang', lTag);
                parent.appendChild(sp);
            } else if (part) {
                appendRichText(parent, interpolate(part, viewer));
            }
        });
        return parent;
    }

    function interpolate(str, viewer) {
        const view = viewer || activeViewer();
        const isB = view === 'b';
        const a = isB ? state.cast.b : state.cast.a;
        const b = isB ? state.cast.a : state.cast.b;
        const cA = Data.getCulture(a.country);
        const cB = Data.getCulture(b.country);
        const holidayA = (a.holiday || '').trim() || cA.holiday;
        const holidayB = (b.holiday || '').trim() || cB.holiday;
        const relativeA = (a.relativeTitle || '').trim() || cA.relativeTitle;
        const relativeB = (b.relativeTitle || '').trim() || cB.relativeTitle;
        const shared = coupleSharesLanguage();
        const sameCountry = Data.withArticle(a.country).toLowerCase() === Data.withArticle(b.country).toLowerCase() || (cA === cB && cA !== Data.CULTURES._default);
        const ageA = clamp(a.age || 28, 18, 99);
        const ageB = clamp(b.age || 28, 18, 99);
        const words = { m: ['he', 'him', 'his'], w: ['she', 'her', 'her'] }[b.sex] || ['they', 'them', 'their'];
        const countryB = Data.withArticle(b.country || 'Home B');
        const map = {
            partnerA: a.name || 'Partner A',
            partnerB: b.name || 'Partner B',
            countryA: Data.withArticle(a.country || 'Home A'),
            countryB,
            ageA,
            ageB,
            futureA: Math.max(70, Math.ceil((ageA + 10) / 10) * 10),
            heB: words[0],
            himB: words[1],
            hisB: words[2],
            langA: cA.languages[0] || 'your language',
            langB: cB.languages[0] || 'another language',
            dinnerA: cA.dinnerTime,
            dinnerB: cB.dinnerTime,
            dinnerTimes: `You are hungry at ${cA.dinnerTime}. ${b.name || 'Partner B'} is hungry at ${cB.dinnerTime}.`,
            holidayA,
            holidayB,
            holidaysAB: holidayA.toLowerCase() === holidayB.toLowerCase()
                ? `Both families want you for ${holidayA}`
                : `Your family wants you for ${holidayA}, ${b.name || 'your partner'}'s family for ${holidayB}`,
            dishA: (a.comfortFood || '').trim() || cA.dish,
            dishB: (b.comfortFood || '').trim() || cB.dish,
            loanA: cA.loan,
            relativeA,
            relativeB,
            whenHomeB: sameCountry ? 'for a coffee' : `when you are in ${countryB}`,
            // Real words in the partner's language when we have them
            phraseB: shared ? 'Tell my one good joke' : (hasOwnPhrases(cB) ? `Say: ${cB.phraseSample}` : 'Say "thank you" in their language'),
            askFastB: hasOwnPhrases(cB) && !shared ? `${relativeB} asks you: ${cB.lunchWhisper}` : `${relativeB} asks you something very fast.`
        };
        // A word at the start of a sentence gets a capital letter ("the UK", "he")
        return String(str || '').replace(/\{(\w+)\}/g, (all, k, at, full) => {
            if (map[k] === undefined) return all;
            const v = String(map[k]);
            return at === 0 || /[.!?]\s["“]?$/.test(full.slice(0, at)) ? v.charAt(0).toUpperCase() + v.slice(1) : v;
        });
    }

    // The choices each player made themselves, so "because you..." is only told to the right person
    function flagsFor(viewer) {
        const by = state.flagsBy || {};
        const known = Object.keys(by.a || {}).length + Object.keys(by.b || {}).length > 0;
        if ((state.mode !== 'couch' && state.mode !== 'live') || !known) return state.flags;
        return by[viewer] || {};
    }

    // Guest: a different story from the host means the answers of the old story no longer count
    function takeLiveSequence(seq) {
        if (!seq.length) return;
        if (JSON.stringify(seq) !== JSON.stringify(state.sequence)) {
            state.flagsBy = { a: {}, b: {} };
            state.runPicks = {};
            state.talks = {};
            state.lastDelta = null;
        }
        state.sequence = seq;
    }

    function recordFlagsBy(node, pickA, pickB) {
        if (!node) return;
        const by = state.flagsBy || {};
        state.flagsBy = {
            a: Object.assign({}, by.a, (node.choices[pickA] || {}).flag),
            b: Object.assign({}, by.b, (node.choices[pickB] || {}).flag)
        };
        if (!state.runPicks || typeof state.runPicks !== 'object') state.runPicks = {};
        state.runPicks[node.id] = { a: pickA, b: pickB };
    }

    // Same answer? Choices marked ownSide mean a different country for each partner.
    function isSameMove(node, pickA, pickB) {
        return pickA === pickB && !(node.choices[pickA] || {}).ownSide;
    }

    // A guest who continues alone becomes "you" in the solo story
    function continueAsSolo() {
        const wasGuest = state.mode === 'live' && state.liveRole === 'guest';
        const rn = state.resolvedNode;
        if (rn && rn.mode === 'live') {
            const mine = wasGuest ? rn.pickB : rn.pickA;
            state.resolvedNode = { nodeId: rn.nodeId, mode: 'solo', choiceIdx: mine ?? 0, timedOut: false };
        } else {
            state.resolvedNode = null;
        }
        const own = (state.flagsBy || {})[wasGuest ? 'b' : 'a'];
        state.flags = Object.assign({}, state.flags, own);
        state.soloPicks = {};
        Object.keys(state.runPicks || {}).forEach((id) => {
            state.soloPicks[id] = state.runPicks[id][wasGuest ? 'b' : 'a'];
        });
        if (wasGuest) state.cast = { a: state.cast.b, b: state.cast.a };
        state.flagsBy = { a: {}, b: {} };
        state.mode = 'solo';
        state.liveRole = 'host';
        state.liveRoomCode = '';
    }

    function getSequence() {
        if (Array.isArray(state.sequence) && state.sequence.length > 0) {
            return state.sequence;
        }
        return Data.buildRunSequence ? Data.buildRunSequence(state.pacing, state.chaptersSeen, state.nodesSeen, state.cast) : Data.QUICK_SEQUENCE;
    }

    function clearTimers() {
        if (talkTimer) { clearInterval(talkTimer); talkTimer = null; }
        if (typingTimer) { clearTimeout(typingTimer); typingTimer = null; }
        if (splashTimer) { clearTimeout(splashTimer); splashTimer = null; }
        splashGoFn = null;
        splashRemainingMs = 0;
    }

    function isTimerPaused() {
        return Boolean((menuModal && !menuModal.hidden) || document.hidden);
    }

    function pauseActiveTimers() {
        if (splashTimer && splashGoFn) {
            clearTimeout(splashTimer);
            splashTimer = null;
            splashRemainingMs = Math.max(0, splashRemainingMs - (Date.now() - splashStartedAt));
        }
    }

    function resumeActiveTimers() {
        if (!isTimerPaused() && !splashTimer && splashGoFn && splashRemainingMs > 0) {
            splashStartedAt = Date.now();
            const fn = splashGoFn;
            splashTimer = setTimeout(() => {
                splashTimer = null;
                splashRemainingMs = 0;
                splashGoFn = null;
                fn();
            }, splashRemainingMs);
        }
    }

    function spawnDeltas(delta) {
        if (!delta) return;
        ['trust', 'respect', 'boundaries', 'adaptability'].forEach((k) => {
            const d = Number(delta[k] || 0);
            if (!d) return;
            const slot = document.getElementById(`tt-delta-${k}`);
            const box = document.querySelector(`.tt-mini-meter[data-meter="${k}"]`);
            if (slot) {
                const chip = el('span', `tt-delta-pop ${d > 0 ? 'up' : 'down'}`, d > 0 ? `+${d}` : String(d));
                slot.appendChild(chip);
                setTimeout(() => chip.remove(), 1150);
            }
            if (box) {
                box.classList.remove('glow-up', 'glow-down');
                void box.offsetWidth;
                box.classList.add(d > 0 ? 'glow-up' : 'glow-down');
                setTimeout(() => box.classList.remove('glow-up', 'glow-down'), 950);
            }
        });
    }

    function flushNextBadge() {
        if (!badgeRibbonEl || badgeShowing || !badgeQueue.length) return;
        const label = badgeQueue.shift();
        badgeShowing = true;
        if (toastEl) {
            toastEl.hidden = true;
            toastEl.classList.remove('tt-toast--offset');
            clearTimeout(showToast._t);
        }
        badgeRibbonEl.innerHTML = '';
        badgeRibbonEl.appendChild(el('i', 'fas fa-trophy'));
        badgeRibbonEl.appendChild(document.createTextNode(`Badge Unlocked: ${label}`));
        badgeRibbonEl.hidden = false;
        // Not on top of the music for the answer
        sound('badge', Date.now() - verdictAt < 1500 ? 2.2 : 0);
        clearTimeout(showBadgeRibbon._t);
        showBadgeRibbon._t = setTimeout(() => {
            badgeRibbonEl.hidden = true;
            badgeShowing = false;
            flushNextBadge();
        }, 2500);
    }

    function showBadgeRibbon(label) {
        if (!badgeRibbonEl) return;
        badgeQueue.push(label);
        flushNextBadge();
    }

    function displayMeter(val) {
        return Math.min(95, Math.max(5, Math.round(Number(val ?? 50))));
    }

    function updateMiniMeters() {
        if (!miniMetersEl) return;
        ['trust', 'respect', 'boundaries', 'adaptability'].forEach((k) => {
            const val = displayMeter(state.meters[k]);
            const fill = document.getElementById(`tt-mm-fill-${k}`);
            const num = document.getElementById(`tt-mm-val-${k}`);
            if (fill) fill.style.width = `${val}%`;
            if (num) {
                num.textContent = '';
                num.appendChild(document.createTextNode(String(val)));
                num.appendChild(el('span', 'tt-mini-pct', '%'));
            }
        });
    }

    function cultureKeyFor(country) {
        if (!country || !Data.getCulture || !Data.COUNTRY_LIST) return 'default';
        const c = Data.getCulture(country);
        const match = Data.COUNTRY_LIST.find(k => Data.getCulture(k) === c);
        return match || 'default';
    }

    function artLightForNode(node) {
        if (!node) return 'morning';
        const ch = Number(node.chapter);
        if ([1, 7, 11, 12, 13].includes(ch)) return 'morning';
        if ([2, 4, 6, 8].includes(ch)) return 'dinner';
        if ([5, 10].includes(ch)) return 'night';
        if ([3, 9, 14].includes(ch)) return 'party';
        const mood = node.mood || '';
        if (mood === 'midnight' || mood === 'obsidian') return 'night';
        if (mood === 'plum' || mood === 'crimson' || mood === 'rose') return 'party';
        if (mood === 'terracotta' || mood === 'sunset') return 'dinner';
        return 'morning';
    }

    function artStateForRun() {
        const hasScored = Boolean(state.resolvedNode || state.sequenceIndex > 0 || state.lastDelta);
        if (!hasScored) return 'far';
        const m = state.meters || {};
        const avg = (Number(m.trust ?? 50) + Number(m.respect ?? 50) + Number(m.boundaries ?? 50) + Number(m.adaptability ?? 50)) / 4;
        if (avg < 48) return 'far';
        if (avg < 55) return 'closer';
        return 'together';
    }

    // How to reach an ending. (The teaser in the data points away from it, to another ending.)
    const ENDING_HINTS = {
        bridge_builders: 'Be honest and kind, with each other and with both families.',
        quiet_diplomats: 'Keep every relative happy.',
        fierce_team: 'Tell each other everything and stay on the same side.',
        divided_map: 'Respect both families, but do not change your plans.',
        crossroad: 'Wait with the difficult talks.',
        midnight_renegades: 'Be brave, joke, and forget about being polite.',
        fortress_for_two: 'Protect your home and your free time.',
        frequent_flyers: 'Say yes to both countries and change plans often.'
    };

    function artStateForEnding(endingId) {
        if (endingId === 'bridge_builders' || endingId === 'midnight_renegades') return 'one';
        if (endingId === 'fierce_team' || endingId === 'fortress_for_two' || endingId === 'frequent_flyers') return 'together';
        if (endingId === 'quiet_diplomats') return 'closer';
        return 'far';
    }

    // Who is at the table and how they feel
    function artPeople(opts) {
        const people = {
            lookA: opts && opts.lookA !== undefined ? opts.lookA : cleanLook(state.cast.a.look, 'a'),
            lookB: opts && opts.lookB !== undefined ? opts.lookB : shownLookB(state.cast),
            moodA: 'idle',
            moodB: 'idle'
        };
        if (opts && opts.mood) {
            people.moodA = people.moodB = opts.mood;
        } else if (state.resolvedNode && state.resolvedNode.nodeId === state.currentNodeId && state.currentNodeId) {
            people.moodA = people.moodB = state.resolvedNode.aligned === false ? 'wow' : 'happy';
        } else if (state.mode === 'couch' && state.currentNodeId) {
            // The other player covers their eyes
            const second = state.couch && state.couch.pickA !== null && state.couch.pickA !== undefined && state.couch.pickB === null;
            people[second ? 'moodA' : 'moodB'] = 'hide';
        }
        return people;
    }

    function updateArt(opts) {
        if (!artWrap) return;
        const isOverride = Boolean(opts && opts.forceShow);
        const inPlay = Boolean(art && ((state.currentNodeId && !lobbyOpen) || isOverride));
        artWrap.hidden = !inPlay;
        if (!inPlay) return;
        const node = (opts && !isOverride) ? opts : (opts && opts.node) || Data.NODES[state.currentNodeId];
        art.update({
            ...artPeople(opts),
            countryA: (opts && opts.countryA) || cultureKeyFor(state.cast.a.country),
            countryB: (opts && opts.countryB) || cultureKeyFor(state.cast.b.country),
            state: (opts && opts.state) || artStateForRun(),
            light: (opts && opts.light) || artLightForNode(node),
            keepsakes: (opts && Array.isArray(opts.keepsakes)) ? opts.keepsakes : (Array.isArray(state.keepsakes) ? state.keepsakes : [])
        });
    }

    function buildMeterWords(delta) {
        if (!delta) return null;
        const labels = {
            trust: 'More trust',
            respect: 'More respect',
            boundaries: 'Clear limits',
            adaptability: 'More flexible'
        };
        const items = Object.keys(labels)
            .map((k) => ({ k, v: Number(delta[k] || 0) }))
            .filter((x) => x.v >= 1) // only the good news: a "minus" feels like a wrong answer
            .sort((a, b) => b.v - a.v)
            .slice(0, 2);
        if (!items.length) return null;
        const row = el('div', 'tt-meter-words');
        items.forEach(({ k }) => row.appendChild(el('span', 'tt-word-chip up', labels[k])));
        return row;
    }

    function foldAndFocusReaction(card, rx) {
        if (!card) return;
        card.classList.add('tt-resolved');
        const parts = Array.from(card.querySelectorAll('.tt-scene-text, .tt-think-box, .tt-whisper-card, .tt-wildcard-card, .tt-chat-card'))
            .filter(part => !part.querySelector('.tt-chat-sent-wrap'));
        const title = card.querySelector('.tt-title');
        if (parts.length && title && !card.querySelector('.tt-reread-btn')) {
            parts.forEach(part => part.classList.add('tt-folded'));
            const again = el('button', 'tt-reread-btn');
            again.type = 'button';
            again.appendChild(el('i', 'fas fa-book-open'));
            again.appendChild(document.createTextNode('Read the scene again'));
            again.addEventListener('click', () => {
                parts.forEach(part => part.classList.remove('tt-folded'));
                again.remove();
            });
            title.after(again);
        }
        // With story-game-fit.js everything is on one screen, so there is nothing to scroll to
        if (rx && typeof rx.scrollIntoView === 'function' && !document.querySelector('.tt-fit')) {
            const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            requestAnimationFrame(() => {
                try { rx.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'nearest' }); } catch (e) {}
            });
        }
    }

    // The way through the story as a board game: one stop per scene, a house at the end
    function buildBoard(total, at) {
        let board = document.getElementById('tt-board');
        if (!board) {
            board = el('div', 'tt-board');
            board.id = 'tt-board';
            board.setAttribute('aria-hidden', 'true');
            progressWrap.after(board);
        }
        const looks = `${state.mode}|${state.cast.a.look}|${state.cast.b.look}|${total}`;
        if (board.dataset.key !== looks) {
            board.dataset.key = looks;
            board.innerHTML = '';
            for (let i = 0; i < total; i++) board.appendChild(el('span', 'tt-stop'));
            const home = el('span', 'tt-home');
            home.appendChild(el('i', 'fas fa-house'));
            board.appendChild(home);
            const pawn = el('span', 'tt-pawn');
            pawn.appendChild(faceEl('a', 'idle'));
            pawn.appendChild(faceEl('b', 'idle'));
            board.appendChild(pawn);
        }
        board.querySelectorAll('.tt-stop').forEach((stop, i) => {
            stop.classList.toggle('done', i < at);
            stop.classList.toggle('here', i === at);
        });
        board.style.setProperty('--at', String(total > 0 ? at / total : 0));
    }

    function updateHUD() {
        const inPlay = Boolean(state.currentNodeId) && !lobbyOpen;
        hud.hidden = !inPlay;
        if (miniMetersEl) miniMetersEl.hidden = true;
        progressWrap.hidden = !inPlay;
        updateArt();
        if (!inPlay) {
            pulseDrawer.hidden = true;
            return;
        }
        updateMiniMeters();
        const seq = getSequence();
        const node = Data.NODES[state.currentNodeId];
        hudChapter.textContent = node
            ? `Scene ${Math.min(state.sequenceIndex + 1, seq.length)} of ${seq.length}`
            : 'Finale';
        const pct = Math.min(100, Math.round(((state.sequenceIndex + 1) / seq.length) * 100));
        progressFill.style.width = `${pct}%`;
        buildBoard(seq.length, Math.min(state.sequenceIndex, seq.length - 1));

        if (state.mode === 'couch' || state.mode === 'live') {
            // Hearts instead of a percentage; nothing to show before the first shared answer
            syncPill.hidden = !(state.couch.syncTotal > 0);
            syncPill.textContent = `\u2665 ${state.couch.syncMatches} of ${state.couch.syncTotal} the same`;
        } else {
            syncPill.hidden = true;
        }

        if (liveSession.active) {
            if (liveStatusRow) liveStatusRow.hidden = false;
            livePill.hidden = false;
            livePill.dataset.status = liveSession.partnerStatus === 'connected' ? 'connected' : (liveSession.partnerStatus === 'reconnecting' ? 'reconnecting' : 'left');
            livePill.textContent = liveSession.partnerStatus === 'connected'
                ? `Room ${liveSession.roomCode} • Connected`
                : (liveSession.partnerStatus === 'reconnecting' ? 'Reconnecting...' : `Room ${liveSession.roomCode} • Waiting`);
        } else {
            if (liveStatusRow) liveStatusRow.hidden = true;
            livePill.hidden = true;
        }

        const isTimedResolved = Boolean(state.resolvedNode && state.resolvedNode.timedOut);
        undoBtn.disabled = !state.undoSnapshot || isTimedResolved || (choiceLocked && !state.undoAllowed) || state.mode === 'couch' || state.mode === 'live';
        // Undo only exists when playing solo, so other modes do not show a dead button
        undoBtn.hidden = state.mode === 'couch' || state.mode === 'live';
        renderPulseDrawer();
    }

    function renderPulseDrawer() {
        meterGrid.innerHTML = '';
        const defs = [
            { key: 'trust', label: 'Trust' },
            { key: 'respect', label: 'Respect' },
            { key: 'boundaries', label: 'Clear limits' },
            { key: 'adaptability', label: 'Flexibility' }
        ];
        defs.forEach((d) => {
            const val = displayMeter(state.meters[d.key]);
            const item = el('div', 'tt-meter-item');
            if (state.lastDelta && state.lastDelta[d.key] > 0) item.classList.add('pulse-up');
            if (state.lastDelta && state.lastDelta[d.key] < 0) item.classList.add('pulse-down');
            const head = el('div', 'tt-meter-head');
            head.appendChild(el('span', '', d.label));
            head.appendChild(el('span', '', `${val}%`));
            const track = el('div', 'tt-meter-track');
            const fill = el('div', 'tt-meter-fill');
            fill.style.width = `${val}%`;
            track.appendChild(fill);
            item.appendChild(head);
            item.appendChild(track);
            meterGrid.appendChild(item);
        });

        keepsakeList.innerHTML = '';
        if (!state.keepsakes.length) {
            keepsakeList.appendChild(el('span', 'tt-meta-line', 'None yet. Play to collect them.'));
        } else {
            state.keepsakes.forEach((kId) => {
                const k = Data.KEEPSAKES[kId];
                if (!k) return;
                const chip = el('span', 'tt-keepsake-chip');
                const icon = el('i', `fas ${k.icon}`);
                chip.appendChild(icon);
                chip.appendChild(document.createTextNode(k.label));
                keepsakeList.appendChild(chip);
            });
        }
    }

    function encodeUtf8Base64(str) {
        const bytes = new TextEncoder().encode(str);
        let binary = '';
        for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
        return btoa(binary);
    }

    function decodeUtf8Base64(b64) {
        const binary = atob(b64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        return new TextDecoder().decode(bytes);
    }

    // Look up ids from a link safely (words like "constructor" are not scenes)
    const hasKey = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

    function parseCompareHash() {
        try {
            const hash = location.hash || '';
            if (!hash.startsWith('#compare=')) return null;
            const raw = decodeURIComponent(hash.slice('#compare='.length));
            const data = JSON.parse(decodeUtf8Base64(raw));
            if (!data || typeof data !== 'object' || !hasKey(Data.ENDINGS, String(data.e))) {
                return { error: true };
            }
            const cleanStr = (v, max, fallback) => {
                const s = String(v === undefined || v === null ? '' : v).trim().slice(0, max);
                return s || fallback;
            };
            const isV2 = data.v === 2;
            let seq = null;
            let picks = null;
            if (isV2) {
                if (!Array.isArray(data.seq) || !Array.isArray(data.pk)) return { error: true };
                const seenIds = new Set();
                const cleanSeq = [];
                const cleanPicks = [];
                for (let i = 0; i < data.seq.length && cleanSeq.length < 20; i++) {
                    const id = String(data.seq[i] || '');
                    if (!hasKey(Data.NODES, id) || seenIds.has(id)) continue;
                    const n = Data.NODES[id];
                    seenIds.add(id);
                    const rawPick = data.pk[i];
                    const validPick = (rawPick === null || rawPick === undefined)
                        ? null
                        : (Number.isInteger(rawPick) && rawPick >= 0 && rawPick < n.choices.length ? rawPick : null);
                    cleanSeq.push(id);
                    cleanPicks.push(validPick);
                }
                if (!cleanSeq.length) return { error: true };
                seq = cleanSeq;
                picks = cleanPicks;
            }
            const ageA = isV2 ? clamp(data.aa, 18, 99) : 29;
            const ageB = isV2 ? clamp(data.ab, 18, 99) : 29;
            const ageBracket = ['20s', '30s', '40s+'].includes(data.br)
                ? data.br
                : (['20s', '30s', '40s+'].includes(data.ab) ? data.ab : Data.getAgeBracket(ageA));
            return {
                error: false,
                v: isV2 ? 2 : 1,
                nameA: cleanStr(data.a, 40, 'Partner A'),
                nameB: cleanStr(data.b, 40, 'Partner B'),
                countryA: cleanStr(data.ca, 40, 'Italy'),
                countryB: cleanStr(data.cb, 40, 'India'),
                ageA,
                ageB,
                sexA: cleanSex(data.sa),
                sexB: cleanSex(data.sb),
                ageBracket,
                foodA: cleanStr(data.fa, 60, ''),
                foodB: cleanStr(data.fb, 60, ''),
                holidayA: cleanStr(data.ha, 60, ''),
                holidayB: cleanStr(data.hb, 60, ''),
                relativeA: cleanStr(data.ra, 60, ''),
                relativeB: cleanStr(data.rb, 60, ''),
                pacing: ['quick', 'short', 'standard', 'spicy', 'life'].includes(data.p) ? data.p : 'standard',
                seq,
                picks,
                endingId: data.e,
                meters: {
                    trust: clamp(data.t, 0, 100),
                    respect: clamp(data.r, 0, 100),
                    boundaries: clamp(data.bd, 0, 100),
                    adaptability: clamp(data.ad, 0, 100)
                }
            };
        } catch (e) {
            return { error: true };
        }
    }

    function buildCompareUrl(endingId, runState) {
        const src = runState || state;
        const seq = (Array.isArray(src.sequence) && src.sequence.length ? src.sequence : getSequence()).slice(0, 20);
        const picksMap = src.soloPicks || {};
        const pk = seq.map(id => (Object.prototype.hasOwnProperty.call(picksMap, id) ? picksMap[id] : null));
        const castA = src.cast.a;
        const castB = src.cast.b;
        const payload = {
            v: 2,
            a: String(castA.name || 'Partner A').slice(0, 40),
            b: String(castB.name || 'Partner B').slice(0, 40),
            ca: String(castA.country || 'Italy').slice(0, 40),
            cb: String(castB.country || 'India').slice(0, 40),
            aa: clamp(castA.age, 18, 99),
            ab: clamp(castB.age, 18, 99),
            sa: cleanSex(castA.sex),
            sb: cleanSex(castB.sex),
            br: castA.bracket || '30s',
            fa: String(castA.comfortFood || '').slice(0, 60),
            fb: String(castB.comfortFood || '').slice(0, 60),
            ha: String(castA.holiday || '').slice(0, 60),
            hb: String(castB.holiday || '').slice(0, 60),
            ra: String(castA.relativeTitle || '').slice(0, 60),
            rb: String(castB.relativeTitle || '').slice(0, 60),
            p: src.pacing || 'standard',
            seq,
            pk,
            e: endingId,
            t: clamp(src.meters.trust, 0, 100),
            r: clamp(src.meters.respect, 0, 100),
            bd: clamp(src.meters.boundaries, 0, 100),
            ad: clamp(src.meters.adaptability, 0, 100)
        };
        const encoded = encodeURIComponent(encodeUtf8Base64(JSON.stringify(payload)));
        return `${location.origin}${location.pathname}#compare=${encoded}`;
    }

    function buildCountryDatalist() {
        const dataList = el('datalist');
        dataList.id = 'tt-country-list';
        Data.COUNTRY_LIST.forEach((c) => {
            const opt = el('option');
            opt.value = c;
            dataList.appendChild(opt);
        });
        return dataList;
    }

    function buildLookPicker(side, person, onChange, onShowAll) {
        const Art = window.TwoTablesArt;
        const list = (!person.showAll && Art.groups[person.sex]) || Art.groups.all;
        const total = list.length;
        const HAIR_NAMES = ['Black', 'Dark brown', 'Brown', 'Blond', 'Red', 'Grey', 'White', 'Pink'];
        const COLOUR_NAMES = ['Coral', 'Blue', 'Yellow', 'Purple', 'Green', 'Pink', 'Navy', 'Saffron', 'Maroon', 'White'];
        person.look = cleanLook(person.look, side);
        const wrap = el('div', 'tt-look');
        const top = el('div', 'tt-look-picker');
        const show = el('div', 'tt-look-face');
        const strip = el('div', 'tt-look-strip');
        strip.setAttribute('role', 'group');
        strip.setAttribute('aria-label', 'Choose a character');
        const rows = el('div', 'tt-look-rows');
        rows.hidden = true;

        const set = (change) => {
            const now = Art.lookInfo(person.look);
            // A new character starts with its own hair and colour, but keeps the skin you chose
            const base = change.who !== undefined ? { skin: now.skin } : { who: now.who, skin: now.skin, hair: now.hair, colour: now.colour, glasses: now.glasses };
            person.look = Art.makeLook(Object.assign(base, change));
            draw();
            onChange();
        };
        const thumbs = list.map((i) => {
            const name = Art.people[i];
            const b = el('button', 'tt-look-thumb');
            b.type = 'button';
            b.setAttribute('aria-label', name);
            b.addEventListener('click', () => set({ who: i }));
            strip.appendChild(b);
            return b;
        });
        const dotRow = (label, list, names, prop) => {
            const row = el('div', 'tt-look-row');
            const title = el('span', 'tt-look-label', label);
            row.appendChild(title);
            const dots = el('div', 'tt-look-dots');
            dots.setAttribute('role', 'group');
            dots.setAttribute('aria-label', label);
            const all = list.map((c, i) => {
                const b = el('button', 'tt-look-dot');
                b.type = 'button';
                b.style.setProperty('--dot', c);
                b.setAttribute('aria-label', `${label}: ${names ? names[i] : i + 1}`);
                b.addEventListener('click', () => set({ [prop]: i + 1 }));
                dots.appendChild(b);
                return b;
            });
            row.appendChild(dots);
            rows.appendChild(row);
            return { row, title, all, mark: (n) => all.forEach((b, i) => b.setAttribute('aria-pressed', String(i + 1 === n))) };
        };
        const skinRow = dotRow('Skin', Art.skins, null, 'skin');
        const hairRow = dotRow('Hair', Art.hairs, HAIR_NAMES, 'hair');
        const colourRow = dotRow('Colour', Art.colours, COLOUR_NAMES, 'colour');

        const glassRow = el('div', 'tt-look-row');
        glassRow.appendChild(el('span', 'tt-look-label', 'Glasses'));
        const glassPair = el('div', 'tt-sex-pair');
        const glassBtns = [['No', 2], ['Yes', 1]].map(([text, val]) => {
            const b = el('button', 'tt-sex-btn', text);
            b.type = 'button';
            b.setAttribute('aria-label', `Glasses: ${text}`);
            b.addEventListener('click', () => set({ glasses: val }));
            glassPair.appendChild(b);
            return b;
        });
        glassRow.appendChild(glassPair);
        rows.appendChild(glassRow);

        let shownSkin = null;
        const draw = () => {
            const info = Art.lookInfo(person.look);
            show.innerHTML = '';
            show.appendChild(faceEl(side, 'idle', person.look));
            thumbs.forEach((b, at) => {
                const i = list[at];
                if (shownSkin !== info.skin) {
                    b.innerHTML = '';
                    b.appendChild(faceEl(side, 'idle', Art.makeLook({ who: i, skin: info.skin })));
                }
                b.setAttribute('aria-pressed', String(i === info.who));
            });
            shownSkin = info.skin;
            skinRow.mark(info.skinIs);
            hairRow.mark(info.hairIs);
            colourRow.mark(info.colourIs);
            hairRow.row.hidden = !info.hasHair;
            hairRow.title.textContent = info.hairFor;
            colourRow.title.textContent = info.colourFor;
            glassBtns.forEach((b, i) => b.setAttribute('aria-pressed', String((i === 1) === info.hasGlasses)));
            const at = thumbs[Math.max(0, list.indexOf(info.who))];
            if (strip.clientWidth) strip.scrollTo({ left: at.offsetLeft - (strip.clientWidth - at.offsetWidth) / 2, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
        };
        const arrow = (label, icon, step) => {
            const b = el('button', 'tt-look-arrow');
            b.type = 'button';
            b.setAttribute('aria-label', label);
            b.appendChild(el('i', `fas ${icon}`));
            b.addEventListener('click', () => set({ who: list[(list.indexOf(Art.lookInfo(person.look).who) + step + total) % total] }));
            return b;
        };
        const more = el('button', 'tt-look-more', 'Make it yours');
        more.type = 'button';
        more.setAttribute('aria-expanded', 'false');
        more.addEventListener('click', () => {
            rows.hidden = !rows.hidden;
            more.setAttribute('aria-expanded', String(!rows.hidden));
        });
        top.appendChild(arrow('Previous character', 'fa-chevron-left', -1));
        top.appendChild(show);
        top.appendChild(arrow('Next character', 'fa-chevron-right', 1));
        wrap.appendChild(top);
        wrap.appendChild(strip);
        const links = el('div', 'tt-look-links');
        links.appendChild(more);
        if (!person.showAll && person.sex !== 'all' && onShowAll) {
            const allBtn = el('button', 'tt-look-all', 'Show all');
            allBtn.type = 'button';
            allBtn.setAttribute('aria-label', 'Show all characters');
            allBtn.addEventListener('click', onShowAll);
            links.appendChild(allBtn);
        }
        wrap.appendChild(links);
        wrap.appendChild(rows);
        draw();
        requestAnimationFrame(draw);
        return wrap;
    }

    function buildCastBox(opts) {
        const { key, heading, person, personalOpen, selectOnFocus, onCountryInput, onFieldInput } = opts;
        const box = el('div', 'tt-cast-box');
        box.appendChild(el('h2', '', heading));

        const fName = el('div', 'tt-field');
        const lName = el('label', '', 'Name');
        lName.htmlFor = `tt-name-${key}`;
        fName.appendChild(lName);
        const iName = el('input');
        iName.type = 'text';
        iName.id = `tt-name-${key}`;
        iName.value = String(person.name || '').slice(0, 40);
        iName.maxLength = 40;
        const nameErr = el('div', 'tt-field-error', '');
        nameErr.id = `tt-name-err-${key}`;
        nameErr.hidden = true;
        if (selectOnFocus) iName.addEventListener('focus', () => iName.select());
        iName.addEventListener('input', () => {
            person.name = iName.value.slice(0, 40);
            if (person.name.trim()) nameErr.hidden = true;
            if (onFieldInput) onFieldInput();
        });
        fName.appendChild(iName);
        fName.appendChild(nameErr);

        const fAge = el('div', 'tt-field');
        const lAge = el('label', '', 'Age');
        lAge.htmlFor = `tt-age-${key}`;
        fAge.appendChild(lAge);
        const iAge = el('input');
        iAge.type = 'number';
        iAge.id = `tt-age-${key}`;
        iAge.min = '18';
        iAge.max = '99';
        iAge.value = String(person.age || 28);
        iAge.addEventListener('input', () => {
            const n = parseInt(iAge.value, 10);
            if (!isNaN(n)) person.age = n;
            if (onFieldInput) onFieldInput();
        });
        fAge.appendChild(iAge);

        const fCountry = el('div', 'tt-field');
        const lCountry = el('label', '', 'Country');
        lCountry.htmlFor = `tt-country-${key}`;
        fCountry.appendChild(lCountry);
        const iCountry = el('input');
        iCountry.type = 'text';
        iCountry.id = `tt-country-${key}`;
        iCountry.setAttribute('list', 'tt-country-list');
        iCountry.value = String(person.country || '').slice(0, 40);
        iCountry.maxLength = 40;
        fCountry.appendChild(iCountry);
        const countryErr = el('div', 'tt-field-error', '');
        countryErr.id = `tt-country-err-${key}`;
        countryErr.hidden = true;
        fCountry.appendChild(countryErr);
        const countryNote = el('div', 'tt-meta-line tt-country-note', 'We don\'t have stories for this country yet. Add your own food, holiday and family name below and we\'ll use them.');
        countryNote.id = `tt-country-note-${key}`;
        countryNote.hidden = true;
        fCountry.appendChild(countryNote);

        const optWrap = el('div', 'tt-personal-fields');
        optWrap.hidden = !personalOpen;

        const makeOptField = (fieldKey, labelText, propName) => {
            const wrap = el('div', 'tt-field');
            const lbl = el('label', '', labelText);
            lbl.htmlFor = `tt-${fieldKey}-${key}`;
            wrap.appendChild(lbl);
            const inp = el('input');
            inp.type = 'text';
            inp.id = `tt-${fieldKey}-${key}`;
            inp.value = String(person[propName] || '').slice(0, 60);
            inp.maxLength = 60;
            inp.addEventListener('input', () => {
                person[propName] = inp.value.slice(0, 60);
                if (onFieldInput) onFieldInput();
            });
            wrap.appendChild(inp);
            return { wrap, inp };
        };
        const fFood = makeOptField('food', 'Favorite food', 'comfortFood');
        const fHoliday = makeOptField('holiday', 'Favorite celebration (family festivity)', 'holiday');
        const fRelative = makeOptField('relative', 'A relative (who visits/texts)', 'relativeTitle');
        optWrap.appendChild(fFood.wrap);
        optWrap.appendChild(fHoliday.wrap);
        optWrap.appendChild(fRelative.wrap);

        const syncPlaceholders = () => {
            const val = String(iCountry.value || '').trim();
            person.country = iCountry.value.slice(0, 40);
            const cDef = Data.getCulture(val);
            fFood.inp.placeholder = cDef.comfortFood;
            fHoliday.inp.placeholder = cDef.holiday;
            fRelative.inp.placeholder = cDef.relativeTitle;
            countryNote.hidden = !val || (Data.hasCulture ? Data.hasCulture(val) : true);
            if (val) countryErr.hidden = true;
        };
        syncPlaceholders();
        iCountry.addEventListener('input', () => {
            syncPlaceholders();
            if (onCountryInput) onCountryInput();
            if (onFieldInput) onFieldInput();
        });

        const nameAgeRow = el('div', 'tt-name-age-row');
        nameAgeRow.appendChild(fName);
        nameAgeRow.appendChild(fAge);
        box.appendChild(nameAgeRow);
        // Woman or man, next to the country. It decides which characters are shown and the words he, she or they in the story
        const countryRow = el('div', 'tt-country-row');
        countryRow.appendChild(fCountry);
        box.appendChild(countryRow);
        const Art = window.TwoTablesArt;
        if (Art && Art.people) {
            const side = key === 'a' ? 'a' : 'b';
            const slot = el('div', 'tt-look-slot');
            const changed = () => {
                if (onCountryInput) onCountryInput();
                if (onFieldInput) onFieldInput();
            };
            const fSex = el('div', 'tt-field tt-sex-field');
            const sexLabel = el('span', 'tt-sex-label', 'I am');
            sexLabel.id = `tt-sex-label-${key}`;
            fSex.appendChild(sexLabel);
            const pair = el('div', 'tt-sex-pair');
            pair.setAttribute('role', 'group');
            pair.setAttribute('aria-labelledby', sexLabel.id);
            const sexBtns = [['m', 'Male'], ['w', 'Female']].map(([val, text]) => {
                const b = el('button', 'tt-sex-btn', text);
                b.type = 'button';
                b.dataset.sex = val;
                b.addEventListener('click', () => choose(val));
                pair.appendChild(b);
                return b;
            });
            fSex.appendChild(pair);
            countryRow.appendChild(fSex);
            const drawSlot = (fresh) => {
                sexBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.sex === person.sex)));
                slot.innerHTML = '';
                if (!['w', 'm', 'all'].includes(person.sex)) {
                    const lock = el('div', 'tt-look-locked');
                    lock.appendChild(el('i', 'fas fa-lock'));
                    lock.appendChild(el('span', '', 'Tap Male or Female to unlock your characters'));
                    slot.appendChild(lock);
                } else {
                    slot.appendChild(buildLookPicker(side, person, () => {
                        changed();
                    }, () => {
                        person.showAll = true;
                        drawSlot(false);
                    }));
                    if (fresh) slot.firstChild.classList.add('tt-unlock');
                }
            };
            const choose = (val) => {
                const fresh = !person.sex;
                person.sex = val;
                person.showAll = false;
                const list = Art.groups[val];
                const now = Art.lookInfo(cleanLook(person.look, side));
                if (!list.includes(now.who)) person.look = Art.makeLook({ who: list[side === 'b' ? 1 : 0], skin: now.skin });
                if (fresh) { sound('unlock'); vibrate(20); }
                drawSlot(fresh);
                changed();
            };
            drawSlot(false);
            box.appendChild(slot);
        } else {
            countryRow.classList.add('tt-alone');
        }
        box.appendChild(optWrap);
        return { box, optWrap, iName, iAge, iCountry, nameErr, countryErr };
    }

    function setAboutVisible(visible) {
        const aboutEl = document.getElementById('tt-about-faq');
        if (aboutEl) aboutEl.hidden = !visible;
    }

    function renderSetup(initialStep) {
        setAboutVisible(true);
        clearTimers();
        lobbyOpen = false;
        state.currentNodeId = null;
        const pageEl = document.querySelector('.tt-page');
        if (pageEl) pageEl.removeAttribute('data-active-mood');
        updateHUD();

        let setupStep = clamp(initialStep || 1, 1, 3);
        const draftCast = JSON.parse(JSON.stringify(state.cast));
        // The optional box always starts closed: on phones it takes the place of name and country
        let personalOpen = false;

        const updateSetupArt = () => {
            updateArt({
                forceShow: true,
                state: 'far',
                light: 'morning',
                keepsakes: [],
                lookA: cleanLook(draftCast.a.look, 'a'),
                lookB: cleanLook(draftCast.b.look, 'b'),
                mood: 'idle',
                countryA: cultureKeyFor(draftCast.a.country),
                countryB: cultureKeyFor(draftCast.b.country)
            });
        };

        const goToStep = (n) => {
            personalOpen = false;
            setupStep = n;
            renderStep();
            window.scrollTo({ top: 0, behavior: 'auto' });
            const label = stage.querySelector('.tt-step-label');
            if (label) label.focus({ preventScroll: true });
        };

        const renderStep = () => {
            updateSetupArt();
            stage.innerHTML = '';

            const card = el('article', 'tt-card tt-setup-card');
            card.appendChild(el('span', 'tt-eyebrow', 'Interactive Couple Story • YatrAmore'));
            card.appendChild(el('h1', 'tt-title notranslate', 'Two Tables, One Home'));
            card.appendChild(el('p', 'tt-subtitle', 'Funny and honest questions for couples from two cultures.'));

            const stepHead = el('div', 'tt-step-head');
            const stepLabel = el('span', 'tt-step-label', `Step ${setupStep} of 3`);
            stepLabel.tabIndex = -1;
            stepHead.appendChild(stepLabel);
            const stepBars = el('div', 'tt-step-bars');
            stepBars.setAttribute('aria-hidden', 'true');
            [1, 2, 3].forEach((n) => {
                stepBars.appendChild(el('span', `tt-step-bar ${n <= setupStep ? 'active' : ''}`));
            });
            stepHead.appendChild(stepBars);
            card.appendChild(stepHead);

            if (setupStep === 1) {
                const existing = loadSave();
                if (existing && existing.currentNodeId && Data.NODES[existing.currentNodeId]) {
                    const savedNode = Data.NODES[existing.currentNodeId];
                    const locLabel = savedNode.chapter > 100 ? savedNode.chapterTitle : `Ch ${savedNode.chapter}`;
                    const resumeWrap = el('div', 'tt-room-box tt-resume-banner');
                    const isSavedLive = existing.mode === 'live' && !liveSession.active;
                    resumeWrap.appendChild(el('span', 'tt-resume-text', isSavedLive
                        ? `Saved live room (${existing.liveRoomCode || 'room'}): ${existing.cast.a.name} & ${existing.cast.b.name} (${locLabel}).`
                        : `Saved run found: ${existing.cast.a.name} & ${existing.cast.b.name} (${locLabel}).`));
                    const rActions = el('div', 'tt-resume-actions');
                    if (isSavedLive && existing.liveRoomCode && Live && Live.isConfigured()) {
                        const rejoinBtn = el('button', 'tt-btn tt-btn-primary tt-resume-btn', 'Rejoin room');
                        rejoinBtn.type = 'button';
                        rejoinBtn.addEventListener('click', () => {
                            state = existing;
                            const savedRole = existing.liveRole === 'host' ? 'host' : 'guest';
                            if (savedRole === 'host') {
                                rejoinLiveAsHost(Live.sanitizeRoomCode(existing.liveRoomCode));
                            } else {
                                renderLiveGuestJoin(Live.sanitizeRoomCode(existing.liveRoomCode));
                            }
                        });
                        const soloBtn = el('button', 'tt-btn tt-btn-outline tt-resume-btn', 'Continue solo');
                        soloBtn.type = 'button';
                        soloBtn.addEventListener('click', () => {
                            state = existing;
                            continueAsSolo();
                            persist();
                            renderNode(state.currentNodeId);
                        });
                        rActions.appendChild(rejoinBtn);
                        rActions.appendChild(soloBtn);
                    } else {
                        const rBtn = el('button', 'tt-btn tt-btn-primary tt-resume-btn', 'Resume');
                        rBtn.type = 'button';
                        rBtn.addEventListener('click', () => {
                            state = existing;
                            renderNode(state.currentNodeId);
                        });
                        rActions.appendChild(rBtn);
                    }
                    const dBtn = el('button', 'tt-btn tt-btn-outline tt-discard-btn');
                    dBtn.type = 'button';
                    dBtn.id = 'tt-discard-save-btn';
                    dBtn.appendChild(el('i', 'fas fa-trash-can'));
                    dBtn.appendChild(document.createTextNode(' Discard'));
                    dBtn.addEventListener('click', () => {
                        state.endingsUnlocked = Array.isArray(existing.endingsUnlocked) ? existing.endingsUnlocked.slice() : state.endingsUnlocked;
                        state.chaptersSeen = Array.isArray(existing.chaptersSeen) ? existing.chaptersSeen.slice() : state.chaptersSeen;
                        state.nodesSeen = Array.isArray(existing.nodesSeen) ? existing.nodesSeen.slice() : state.nodesSeen;
                        state.lastEnding = existing.lastEnding || state.lastEnding;
                        state.prefs = Object.assign({}, state.prefs, existing.prefs || {});
                        state.currentNodeId = null;
                        state.resolvedNode = null;
                        state.liveRoomCode = '';
                        state.sequence = [];
                        state.sequenceIndex = 0;
                        state.undoSnapshot = null;
                        persist();
                        resumeWrap.remove();
                        showToast('Saved run discarded.');
                    });
                    rActions.appendChild(dBtn);
                    resumeWrap.appendChild(rActions);
                    card.appendChild(resumeWrap);
                }

                card.appendChild((() => {
                    const today = getDailyInfo();
                    const dailySaved = loadDailySave(today);
                    const dNode = Data.NODES[today.nodeId];
                    const dTitle = dNode ? withDailyState('Partner A', 'Partner B', () => interpolate(resolveNodeVariant(dNode).title, 'a')) : 'Question of the day';
                    const done = Boolean(dailySaved && typeof dailySaved.a === 'number' && typeof dailySaved.b === 'number');
                    const dBox = el('div', 'tt-daily-card');
                    const dMeta = el('div', 'tt-daily-meta');
                    dMeta.appendChild(el('span', 'tt-daily-eyebrow', done ? 'Done for today' : 'Question of the day'));
                    dMeta.appendChild(el('strong', 'tt-daily-title', dTitle));
                    dBox.appendChild(dMeta);
                    const dBtn = el('button', 'tt-btn tt-btn-outline tt-btn-sm tt-daily-open-btn', done ? 'See your answers' : 'Play in 1 minute');
                    dBtn.type = 'button';
                    dBtn.id = 'tt-daily-open-btn';
                    dBtn.addEventListener('click', () => renderDailyQuestion());
                    dBox.appendChild(dBtn);
                    return dBox;
                })());

                card.appendChild(el('div', 'tt-setup-label', '1. How you play'));
                const modeList = el('div', 'tt-mode-list');
                modeList.setAttribute('role', 'group');
                modeList.setAttribute('aria-label', 'How you play');
                const liveReady = Live && Live.isConfigured();
                let roomJoinRow = null;
                let typedCode = () => '';
                let joinTypedCode = null;
                let refreshNext = () => {};

                const modes = [
                    {
                        id: 'couch',
                        icon: 'fa-people-arrows',
                        title: 'One phone together',
                        desc: 'Take turns on one screen with secret choices.'
                    },
                    {
                        id: 'solo',
                        icon: 'fa-user',
                        title: 'Play solo',
                        desc: 'Play alone, then send a compare link.'
                    },
                    {
                        id: 'live',
                        icon: 'fa-tower-broadcast',
                        title: 'Two phones live',
                        desc: liveReady ? 'Play at the same time on two screens.' : 'Live rooms are not configured yet.',
                        disabled: !liveReady
                    }
                ];

                modes.forEach((m) => {
                    const b = el('button', `tt-select-card tt-mode-option ${state.mode === m.id ? 'selected' : ''}`);
                    b.type = 'button';
                    b.setAttribute('aria-pressed', String(state.mode === m.id));
                    if (m.disabled) b.disabled = true;
                    const icWrap = el('span', 'tt-mode-icon');
                    icWrap.appendChild(el('i', `fas ${m.icon}`));
                    b.appendChild(icWrap);

                    const body = el('span', 'tt-mode-body');
                    const topRow = el('span', 'tt-mode-top');
                    topRow.appendChild(el('strong', 'tt-mode-title', m.title));
                    body.appendChild(topRow);
                    body.appendChild(el('span', 'tt-mode-desc', m.desc));
                    b.appendChild(body);

                    b.addEventListener('click', () => {
                        state.mode = m.id;
                        Array.from(modeList.children).forEach((c) => {
                            c.classList.remove('selected');
                            c.setAttribute('aria-pressed', 'false');
                        });
                        b.classList.add('selected');
                        b.setAttribute('aria-pressed', 'true');
                        if (roomJoinRow) roomJoinRow.hidden = !(liveReady && state.mode === 'live');
                        refreshNext();
                    });
                    modeList.appendChild(b);
                });
                card.appendChild(modeList);

                if (liveReady) {
                    roomJoinRow = el('div', 'tt-room-join-row');
                    roomJoinRow.id = 'tt-room-join-row';
                    roomJoinRow.hidden = state.mode !== 'live';
                    roomJoinRow.appendChild(el('span', 'tt-room-join-label', 'Have a room code?'));

                    const controls = el('div', 'tt-room-join-controls');
                    const codeInput = el('input', 'tt-room-code-input');
                    codeInput.type = 'text';
                    codeInput.id = 'tt-room-code-input';
                    codeInput.placeholder = 'X7K2M9';
                    codeInput.maxLength = 6;
                    codeInput.setAttribute('autocapitalize', 'characters');
                    codeInput.setAttribute('autocomplete', 'off');
                    codeInput.setAttribute('spellcheck', 'false');
                    codeInput.setAttribute('aria-label', '6-character Live room code');

                    const joinCodeBtn = el('button', 'tt-btn tt-btn-outline tt-room-join-btn', 'Join');
                    joinCodeBtn.type = 'button';
                    joinCodeBtn.id = 'tt-room-join-btn';

                    const codeErr = el('div', 'tt-room-code-error');
                    codeErr.id = 'tt-room-code-error';
                    codeErr.hidden = true;

                    const showCodeError = (text) => {
                        codeErr.textContent = text;
                        codeErr.hidden = !text;
                        codeInput.setAttribute('aria-invalid', String(Boolean(text)));
                    };
                    let checking = false;
                    const tryJoinCode = async () => {
                        if (checking) return;
                        const clean = Live.sanitizeRoomCode(codeInput.value);
                        codeInput.value = clean;
                        if (clean.length !== 6) {
                            showCodeError('The code has 6 letters and numbers.');
                            codeInput.focus();
                            return;
                        }
                        showCodeError('');
                        checking = true;
                        codeInput.readOnly = true;
                        joinCodeBtn.disabled = true;
                        joinCodeBtn.textContent = 'Checking...';
                        refreshNext();
                        const found = await Live.findRoom(clean);
                        // The player went somewhere else while we were looking
                        if (!codeInput.isConnected) return;
                        checking = false;
                        codeInput.readOnly = false;
                        joinCodeBtn.disabled = false;
                        joinCodeBtn.textContent = 'Join';
                        refreshNext();
                        if (state.mode !== 'live') return;
                        if (found === 'open') {
                            renderLiveGuestJoin(clean);
                            return;
                        }
                        showCodeError(found === 'full'
                            ? `Room ${clean} already has two players.`
                            : found === 'offline'
                                ? 'No connection. Check your internet and try again.'
                                : `Room ${clean} not found. Check the code. Is your partner's game open?`);
                        codeInput.focus();
                        codeInput.select();
                    };
                    typedCode = () => (state.mode === 'live' ? codeInput.value : '');
                    joinTypedCode = tryJoinCode;
                    refreshNext = () => {
                        const next = document.getElementById('tt-step-next-btn');
                        if (!next) return;
                        next.textContent = typedCode() ? (checking ? 'Checking the code...' : "Join your partner's room") : 'Next: Your couple';
                        next.disabled = checking && Boolean(typedCode());
                    };

                    codeInput.addEventListener('input', () => {
                        const clean = Live.sanitizeRoomCode(codeInput.value);
                        if (codeInput.value !== clean) codeInput.value = clean;
                        if (!codeErr.hidden) showCodeError('');
                        refreshNext();
                    });
                    codeInput.addEventListener('keydown', (e) => {
                        if (e.key === 'Enter') {
                            e.preventDefault();
                            tryJoinCode();
                        }
                    });
                    joinCodeBtn.addEventListener('click', tryJoinCode);

                    controls.appendChild(codeInput);
                    controls.appendChild(joinCodeBtn);
                    roomJoinRow.appendChild(controls);
                    roomJoinRow.appendChild(codeErr);
                    card.appendChild(roomJoinRow);
                }

                const actions = el('div', 'tt-actions tt-setup-actions tt-step-actions');
                const nextBtn = el('button', 'tt-btn tt-btn-primary', 'Next: Your couple');
                nextBtn.type = 'button';
                nextBtn.id = 'tt-step-next-btn';
                nextBtn.addEventListener('click', () => {
                    // A typed code means "join my partner", never "open a new room"
                    if (joinTypedCode && typedCode()) {
                        joinTypedCode();
                        return;
                    }
                    goToStep(2);
                });
                actions.appendChild(nextBtn);
                card.appendChild(actions);

                if (state.lastEnding && Data.ENDINGS[state.lastEnding.id]) {
                    const lastWrap = el('div', 'tt-setup-actions tt-last-result-wrap');
                    const lastBtn = el('button', 'tt-btn tt-btn-outline tt-btn-sm', 'See your last result');
                    lastBtn.type = 'button';
                    lastBtn.id = 'tt-last-result-btn';
                    lastBtn.addEventListener('click', () => {
                        renderEnding(true);
                    });
                    lastWrap.appendChild(lastBtn);
                    card.appendChild(lastWrap);
                }

                const unlocked = state.endingsUnlocked ? state.endingsUnlocked.length : 0;
                const totalEndings = Object.keys(Data.ENDINGS).length;
                card.appendChild(el('div', 'tt-meta-line tt-setup-footnote', `Endings discovered: ${unlocked} / ${totalEndings} • Auto-saved locally`));
            } else if (setupStep === 2) {
                card.appendChild(el('div', 'tt-setup-label', '2. Your couple'));

                card.appendChild(buildCountryDatalist());

                const castGrid = el('div', 'tt-cast-grid');
                const optBoxes = [];
                const isLiveMode = state.mode === 'live';

                const castA = buildCastBox({
                    key: 'a',
                    heading: isLiveMode ? 'About you' : 'You (Partner A)',
                    person: draftCast.a,
                    personalOpen,
                    selectOnFocus: true,
                    onCountryInput: updateSetupArt
                });
                optBoxes.push(castA.optWrap);
                castGrid.appendChild(castA.box);

                if (!isLiveMode) {
                    const castB = buildCastBox({
                        key: 'b',
                        heading: 'Partner B',
                        person: draftCast.b,
                        personalOpen,
                        selectOnFocus: true,
                        onCountryInput: updateSetupArt
                    });
                    optBoxes.push(castB.optWrap);
                    castGrid.appendChild(castB.box);
                }
                card.appendChild(castGrid);
                if (isLiveMode) {
                    card.appendChild(el('p', 'tt-meta-line tt-live-cast-note', 'Your partner will add their own details on their phone.'));
                }

                const personalBtn = el('button', 'tt-btn tt-btn-outline tt-personal-toggle');
                personalBtn.type = 'button';
                personalBtn.id = 'tt-personal-toggle';
                personalBtn.setAttribute('aria-expanded', String(personalOpen));
                const renderPersonalBtnLabel = () => {
                    personalBtn.innerHTML = '';
                    personalBtn.appendChild(el('i', `fas ${personalOpen ? 'fa-chevron-up' : 'fa-sliders'}`));
                    personalBtn.appendChild(document.createTextNode(personalOpen ? ' Close' : ' Make it more personal (optional)'));
                };
                renderPersonalBtnLabel();
                personalBtn.addEventListener('click', () => {
                    personalOpen = !personalOpen;
                    optBoxes.forEach(w => { w.hidden = !personalOpen; });
                    personalBtn.setAttribute('aria-expanded', String(personalOpen));
                    renderPersonalBtnLabel();
                });
                card.appendChild(personalBtn);

                const actions = el('div', 'tt-actions tt-setup-actions tt-step-actions');
                const backBtn = el('button', 'tt-btn tt-btn-outline tt-step-back', 'Back');
                backBtn.type = 'button';
                backBtn.id = 'tt-step-back-btn';
                backBtn.addEventListener('click', () => {
                    goToStep(1);
                });
                const nextBtn = el('button', 'tt-btn tt-btn-primary', 'Next: Story length');
                nextBtn.type = 'button';
                nextBtn.id = 'tt-step-next-btn';
                nextBtn.addEventListener('click', () => {
                    goToStep(3);
                });
                actions.appendChild(backBtn);
                actions.appendChild(nextBtn);
                card.appendChild(actions);
            } else {
                card.appendChild(el('div', 'tt-setup-label', '3. Story length'));
                const paceGrid = el('div', 'tt-pacing-grid');
                paceGrid.setAttribute('role', 'group');
                paceGrid.setAttribute('aria-label', 'Story length');
                [
                    { id: 'quick', title: 'Short', sub: '~6 min', desc: 'Five quick questions.' },
                    { id: 'standard', title: 'Standard', sub: '~15 min', desc: 'A bit of everything.' },
                    { id: 'spicy', title: 'Spicy Mix', sub: '~8 min', desc: 'Exes, jealousy, secrets.' },
                    { id: 'life', title: 'Big Life', sub: '~10 min', desc: 'Kids, money, jobs, faith.' }
                ].forEach((p) => {
                    const b = el('button', `tt-select-card tt-pill-card ${state.pacing === p.id ? 'selected' : ''}`);
                    b.type = 'button';
                    b.setAttribute('aria-pressed', String(state.pacing === p.id));
                    b.appendChild(el('strong', 'tt-pill-title', p.title));
                    b.appendChild(el('span', 'tt-pill-sub', p.sub));
                    b.appendChild(el('span', 'tt-pill-desc', p.desc));
                    b.addEventListener('click', () => {
                        state.pacing = p.id;
                        Array.from(paceGrid.children).forEach((c) => {
                            c.classList.remove('selected');
                            c.setAttribute('aria-pressed', 'false');
                        });
                        b.classList.add('selected');
                        b.setAttribute('aria-pressed', 'true');
                    });
                    paceGrid.appendChild(b);
                });
                card.appendChild(paceGrid);

                const actions = el('div', 'tt-actions tt-setup-actions tt-step-actions');
                const backBtn = el('button', 'tt-btn tt-btn-outline tt-step-back', 'Back');
                backBtn.type = 'button';
                backBtn.id = 'tt-step-back-btn';
                backBtn.addEventListener('click', () => {
                    goToStep(2);
                });

                const startBtn = el('button', 'tt-btn tt-btn-primary', 'Begin Story');
                startBtn.type = 'button';
                startBtn.id = 'tt-start-btn';
                startBtn.addEventListener('click', () => {
                    const isLiveSetup = state.mode === 'live' && Live && Live.isConfigured();
                    const nameA = (draftCast.a.name || 'Partner A').trim().slice(0, 40) || 'Partner A';
                    const ageA = clamp(draftCast.a.age, 18, 99);
                    const countryA = (draftCast.a.country || 'Italy').trim().slice(0, 40) || 'Italy';
                    const cleanOpt = (v) => String(v || '').trim().slice(0, 60);

                    const nextB = isLiveSetup && state.cast && state.cast.b
                        ? Object.assign({}, state.cast.b)
                        : {
                            name: (draftCast.b.name || 'Partner B').trim().slice(0, 40) || 'Partner B',
                            age: clamp(draftCast.b.age, 18, 99),
                            country: (draftCast.b.country || 'India').trim().slice(0, 40) || 'India',
                            bracket: Data.getAgeBracket(clamp(draftCast.b.age, 18, 99)),
                            comfortFood: cleanOpt(draftCast.b.comfortFood),
                            holiday: cleanOpt(draftCast.b.holiday),
                            relativeTitle: cleanOpt(draftCast.b.relativeTitle),
                            look: cleanLook(draftCast.b.look, 'b'),
                            sex: cleanSex(draftCast.b.sex)
                        };

                    state.cast = {
                        a: {
                            name: nameA,
                            age: ageA,
                            country: countryA,
                            bracket: Data.getAgeBracket(ageA),
                            comfortFood: cleanOpt(draftCast.a.comfortFood),
                            holiday: cleanOpt(draftCast.a.holiday),
                            relativeTitle: cleanOpt(draftCast.a.relativeTitle),
                            look: cleanLook(draftCast.a.look, 'a'),
                            sex: cleanSex(draftCast.a.sex)
                        },
                        b: nextB
                    };
                    persist();
                    if (isLiveSetup) {
                        startLiveHostLobby();
                    } else {
                        startNewRun();
                    }
                });
                actions.appendChild(backBtn);
                actions.appendChild(startBtn);
                card.appendChild(actions);

                const unlocked = state.endingsUnlocked ? state.endingsUnlocked.length : 0;
                const totalEndings = Object.keys(Data.ENDINGS).length;
                card.appendChild(el('div', 'tt-meta-line tt-setup-footnote', `Endings discovered: ${unlocked} / ${totalEndings} • Auto-saved locally`));
            }

            stage.appendChild(card);
        };

        renderStep();
    }

    function renderCompareWelcome(cmp) {
        setAboutVisible(false);
        clearTimers();
        state.currentNodeId = null;
        stage.innerHTML = '';
        updateHUD();
        const card = el('article', 'tt-card');
        card.appendChild(el('span', 'tt-eyebrow', 'Your turn'));
        card.appendChild(el('h1', 'tt-title', `${cmp.nameA} finished the story.`));
        card.appendChild(el('p', 'tt-subtitle', `Ready to play your side, ${cmp.nameB}? Your countries (${cmp.countryB} ↔ ${cmp.countryA}) are already loaded. At the end, you'll see how your answers compare.`));
        const btn = el('button', 'tt-btn tt-btn-primary', `Play as ${cmp.nameB}`);
        btn.type = 'button';
        btn.addEventListener('click', () => {
            try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
            const keepEndings = Array.isArray(state.endingsUnlocked) ? state.endingsUnlocked.slice() : [];
            const keepChapters = Array.isArray(state.chaptersSeen) ? state.chaptersSeen.slice() : [];
            const keepNodes = Array.isArray(state.nodesSeen) ? state.nodesSeen.slice() : [];
            const keepPrefs = Object.assign({}, state.prefs || {});
            const keepLastEnding = state.lastEnding || null;
            state = defaultState();
            state.endingsUnlocked = keepEndings;
            state.chaptersSeen = keepChapters;
            state.nodesSeen = keepNodes;
            state.prefs = keepPrefs;
            state.lastEnding = keepLastEnding;
            state.mode = 'solo';
            state.pacing = (cmp.v === 2 && cmp.pacing) ? cmp.pacing : 'quick';
            state.compareBaseline = cmp;
            state.cast = {
                a: {
                    name: cmp.nameB,
                    age: cmp.ageB || 29,
                    sex: cmp.sexB || '',
                    country: cmp.countryB,
                    bracket: cmp.v === 2 ? Data.getAgeBracket(cmp.ageB) : cmp.ageBracket,
                    comfortFood: cmp.foodB || '',
                    holiday: cmp.holidayB || '',
                    relativeTitle: cmp.relativeB || ''
                },
                b: {
                    name: cmp.nameA,
                    age: cmp.ageA || 29,
                    sex: cmp.sexA || '',
                    country: cmp.countryA,
                    bracket: cmp.v === 2 ? Data.getAgeBracket(cmp.ageA) : cmp.ageBracket,
                    comfortFood: cmp.foodA || '',
                    holiday: cmp.holidayA || '',
                    relativeTitle: cmp.relativeA || ''
                }
            };
            startNewRun(null, (cmp.v === 2 && Array.isArray(cmp.seq) && cmp.seq.length) ? cmp.seq : null, cmp);
        });
        const skip = el('button', 'tt-btn tt-btn-outline', 'Start my own game');
        skip.type = 'button';
        skip.addEventListener('click', () => {
            history.replaceState(null, '', location.pathname + location.search);
            renderSetup();
        });
        const actions = el('div', 'tt-actions');
        actions.appendChild(btn);
        actions.appendChild(skip);
        card.appendChild(actions);
        stage.appendChild(card);
    }

    function startNewRun(presetPacing, fixedSequence, compareWith) {
        // Only a run started from a partner link is compared with that partner
        state.compareBaseline = compareWith || null;
        if (presetPacing) state.pacing = presetPacing;
        state.sequence = (Array.isArray(fixedSequence) && fixedSequence.length > 0)
            ? fixedSequence.slice()
            : (Data.buildRunSequence
                ? Data.buildRunSequence(state.pacing, state.chaptersSeen, state.nodesSeen, state.cast)
                : Data.QUICK_SEQUENCE.slice());
        const seq = state.sequence;
        state.sequenceIndex = 0;
        state.currentNodeId = seq[0];
        state.meters = { trust: 50, respect: 50, boundaries: 50, adaptability: 50 };
        state.lastDelta = null;
        state.flags = {};
        state.flagsBy = { a: {}, b: {} };
        state.keepsakes = [];
        state.badges = [];
        state.boldPicks = 0;
        state.isPracticeRun = false;
        state.soloPicks = {};
        state.runPicks = {};
        state.talks = {};
        state.scoreGains = (Data.SCORING && Data.SCORING.computeGains)
            ? Data.SCORING.computeGains(seq, Data.NODES)
            : null;
        state.choiceOrder = [];
        state.choiceOrderNodeId = null;
        state.couch = { syncMatches: 0, syncTotal: 0, streak: 0, mindReader: 0, mindReaderA: 0, mindReaderB: 0, lead: 'a', nodeId: null, awaitingB: false, pickA: null, pickB: null, sliderA: null, sliderB: null, predictA: null, predictB: null };
        state.resolvedNode = null;
        state.undoAllowed = false;
        state.undoSnapshot = null;
        state.liveRoomCode = liveSession.active ? liveSession.roomCode : '';
        state.liveRole = liveSession.active ? liveSession.role : 'host';
        if (liveSession.active) {
            liveSession.lockA = null;
            liveSession.lockB = null;
            liveSession.revealed = false;
            liveSession.readyA = false;
            liveSession.readyB = false;
            liveSession.locksByNode = {};
        }
        lastRenderedChapter = null;
        persist();
        track('game_start', { mode: state.mode, pacing: state.pacing });
        if (state.mode === 'couch') track('couch_mode_used');
        sound('start');
        renderNode(state.currentNodeId);
    }

    function applyScoreForNode(node, deltas) {
        if (!node) return;
        if (!state.scoreGains && Data.SCORING && Data.SCORING.computeGains) {
            state.scoreGains = Data.SCORING.computeGains(getSequence(), Data.NODES);
        }
        const before = Object.assign({}, state.meters);
        if (Data.SCORING && Data.SCORING.applyScore) {
            Data.SCORING.applyScore(state.meters, node, deltas, state.scoreGains);
        }
        const shownDelta = {};
        ['trust', 'respect', 'boundaries', 'adaptability'].forEach((k) => {
            shownDelta[k] = Math.round(state.meters[k] - before[k]);
        });
        state.lastDelta = shownDelta;
        spawnDeltas(shownDelta);
    }

    function applyChoiceEffects(choice) {
        if (choice.flag) {
            Object.assign(state.flags, choice.flag);
        }
        if (choice.tone === 'Bold' || choice.risk === true) {
            state.boldPicks = (state.boldPicks || 0) + 1;
        }
        if (choice.badge && !state.badges.includes(choice.badge)) {
            state.badges.push(choice.badge);
            const bDef = Data.BADGES[choice.badge];
            if (bDef) showBadgeRibbon(bDef.label);
        }
    }

    function getOrCreateChoiceOrder(node) {
        if (!node || !Array.isArray(node.choices)) return [];
        const len = node.choices.length;
        if (state.choiceOrderNodeId === node.id &&
            Array.isArray(state.choiceOrder) &&
            state.choiceOrder.length === len) {
            return state.choiceOrder;
        }
        const order = Array.from({ length: len }, (_, i) => i);
        for (let i = order.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = order[i];
            order[i] = order[j];
            order[j] = tmp;
        }
        state.choiceOrder = order;
        state.choiceOrderNodeId = node.id;
        persist();
        return order;
    }

    function resolveNodeVariant(node) {
        let title = node.title;
        let paragraphs = node.paragraphs;
        let chat = node.chat;
        let thinkLine = node.thinkLine;
        // The same scene can have its own story for a man, a woman or an age
        const reader = state.cast[activeViewer() === 'b' ? 'b' : 'a'];
        const age = clamp(reader.age || 28, 18, 99);
        const own = (node.versions || []).find((v) => (!v.sex || v.sex === reader.sex) &&
            (!v.minAge || age >= v.minAge) && (!v.maxAge || age <= v.maxAge));
        if (own) paragraphs = [own.story];
        return { title, paragraphs, chat, thinkLine };
    }

    function flushChatTyping(node) {
        if (!node || !node.chat) return;
        const dots = stage.querySelector('.tt-typing-dots');
        if (dots && dots.parentNode) {
            const resolved = resolveNodeVariant(node);
            if (resolved.chat) {
                dots.replaceWith(el('div', 'tt-chat-bubble', interpolate(resolved.chat.text)));
            }
        }
    }

    function getChapterRecap(chapterNum) {
        const rules = Data.CHAPTER_RECAP_RULES && Data.CHAPTER_RECAP_RULES[chapterNum];
        if (!Array.isArray(rules)) return '';
        const recapFor = (viewer) => {
            const own = flagsFor(viewer);
            const match = rules.find(r => r && own[r.flag] === r.value);
            if (!match) return '';
            return interpolate((coupleSharesLanguage() && match.sharedText) || match.text, viewer);
        };
        if (state.mode !== 'couch') return recapFor(activeViewer());
        // Same device: both read this screen, so say whose choice it was
        const forA = recapFor('a');
        const forB = recapFor('b');
        if (forA === forB) return forA;
        return forA ? `${state.cast.a.name}: ${forA}` : `${state.cast.b.name}: ${forB}`;
    }

    function buildChoiceTagRow(choice) {
        if (!choice.tone && !choice.risk) return null;
        const row = el('span', 'tt-choice-tags');
        if (choice.tone) {
            const t = el('span', 'tt-tone-tag', choice.tone);
            t.dataset.tone = choice.tone;
            row.appendChild(t);
        }
        if (choice.risk) {
            const r = el('span', 'tt-risk-tag');
            r.appendChild(el('i', 'fas fa-dice'));
            r.appendChild(document.createTextNode('Risk'));
            row.appendChild(r);
        }
        return row;
    }

    function sliderValueToChoiceIdx(sliderCfg, val) {
        const v = clamp(val, sliderCfg.min, sliderCfg.max);
        for (let i = 0; i < sliderCfg.bands.length; i++) {
            if (v <= sliderCfg.bands[i].max) return sliderCfg.bands[i].choiceIndex;
        }
        return sliderCfg.bands.length - 1;
    }

    function sliderValueToLabel(sliderCfg, val) {
        const v = clamp(val, sliderCfg.min, sliderCfg.max);
        const list = sliderCfg.labels || [];
        for (let i = 0; i < list.length; i++) {
            if (v <= list[i].max) return list[i].text;
        }
        return `${v}%`;
    }

    function appendSliderReveal(card, sliderCfg, valA, valB) {
        const barWrap = el('div', 'tt-slider-wrap');
        barWrap.appendChild(el('div', 'tt-slider-prompt', 'Your two answers'));
        const track = el('div', 'tt-slider-reveal-bar');
        const mA = el('div', 'tt-slider-marker a');
        mA.style.left = `${clamp(valA, 0, 100)}%`;
        mA.appendChild(el('span', 'tt-slider-marker-tag above', `${state.cast.a.name} (${valA})`));
        const mB = el('div', 'tt-slider-marker b');
        mB.style.left = `${clamp(valB, 0, 100)}%`;
        mB.appendChild(el('span', 'tt-slider-marker-tag below', `${state.cast.b.name} (${valB})`));
        track.appendChild(mA);
        track.appendChild(mB);
        barWrap.appendChild(track);
        const gap = Math.abs(clamp(valA, 0, 100) - clamp(valB, 0, 100));
        const gapLine = el('div', 'tt-slider-gap-line');
        gapLine.appendChild(el('span', '', sliderCfg.leftLabel));
        gapLine.appendChild(el('span', '', `Gap: ${gap} pts`));
        gapLine.appendChild(el('span', '', sliderCfg.rightLabel));
        barWrap.appendChild(gapLine);
        card.appendChild(barWrap);
    }

    function appendTalkBox(parent, node) {
        if (!node || !node.talkPrompt) return null;
        if (!state.talks || typeof state.talks !== 'object') state.talks = {};
        const box = el('div', 'tt-talk-box');
        box.appendChild(el('strong', 'tt-talk-title', 'Talk about it'));
        box.appendChild(el('p', 'tt-talk-prompt', node.talkPrompt));

        const actions = el('div', 'tt-talk-actions');
        const talkedBtn = el('button', 'tt-btn tt-btn-outline tt-talk-btn', 'We talked');
        talkedBtn.type = 'button';
        const laterBtn = el('button', 'tt-btn tt-btn-outline tt-talk-btn', 'Save for later');
        laterBtn.type = 'button';
        const timerBtn = el('button', 'tt-btn tt-btn-outline tt-talk-btn tt-talk-timer-btn', 'Start 60 seconds');
        timerBtn.type = 'button';

        const syncTalkBtns = () => {
            const cur = state.talks[node.id];
            talkedBtn.classList.toggle('selected', cur === 'talked');
            talkedBtn.setAttribute('aria-pressed', String(cur === 'talked'));
            laterBtn.classList.toggle('selected', cur === 'later');
            laterBtn.setAttribute('aria-pressed', String(cur === 'later'));
        };
        syncTalkBtns();

        talkedBtn.addEventListener('click', () => {
            // A second tap takes it back
            if (state.talks[node.id] === 'talked') delete state.talks[node.id];
            else state.talks[node.id] = 'talked';
            persist();
            syncTalkBtns();
        });
        laterBtn.addEventListener('click', () => {
            if (state.talks[node.id] === 'later') {
                delete state.talks[node.id];
            } else {
                state.talks[node.id] = 'later';
                showToast('Saved! You will see it at the end.');
            }
            persist();
            syncTalkBtns();
        });
        timerBtn.addEventListener('click', () => {
            if (talkTimer) return;
            let left = 60;
            timerBtn.disabled = true;
            timerBtn.textContent = `${left}s`;
            talkTimer = setInterval(() => {
                left -= 1;
                if (left <= 0) {
                    clearInterval(talkTimer);
                    talkTimer = null;
                    timerBtn.textContent = 'Keep going if you like';
                    sound('bell');
                } else {
                    timerBtn.textContent = `${left}s`;
                }
            }, 1000);
        });

        actions.appendChild(talkedBtn);
        actions.appendChild(laterBtn);
        actions.appendChild(timerBtn);
        box.appendChild(actions);
        parent.appendChild(box);
        return box;
    }

    function renderNode(nodeId, skipSplash) {
        setAboutVisible(false);
        clearTimers();
        lobbyOpen = false;
        choiceLocked = false;
        const node = Data.NODES[nodeId];
        if (!node) {
            renderEnding();
            return;
        }
        const chMeta = (Data.CHAPTER_META && Data.CHAPTER_META[node.chapter]) || {
            title: node.chapterTitle,
            icon: node.icon || 'fa-book-open',
            mood: node.mood || 'gold'
        };
        const lastTopic = lastRenderedChapter;
        const topicNow = chMeta.title;
        const sameTopic = lastTopic === topicNow && !getChapterRecap(node.chapter);
        if (!skipSplash && lastTopic !== null && !sameTopic) {
            lastRenderedChapter = topicNow;
            updateArt({ forceShow: true, node: node, light: artLightForNode(node) });
            stage.innerHTML = '';
            const splash = el('article', 'tt-card tt-splash-card tt-splash-compact');
            const splashTitle = el('h1', 'tt-title', chMeta.title);
            splash.appendChild(splashTitle);
            const recap = getChapterRecap(node.chapter);
            if (recap) {
                splash.appendChild(el('div', 'tt-splash-recap', recap));
            }
            const go = () => {
                if (splashTimer) { clearTimeout(splashTimer); splashTimer = null; }
                renderNode(nodeId, true);
            };
            const srContBtn = el('button', 'tt-sr-only', 'Continue');
            srContBtn.type = 'button';
            srContBtn.addEventListener('click', (e) => { e.stopPropagation(); go(); });
            splash.appendChild(srContBtn);
            splash.addEventListener('click', go);
            stage.appendChild(splash);
            focusHeading(splashTitle);
            splashGoFn = go;
            splashRemainingMs = recap ? 1900 : 1050;
            splashStartedAt = Date.now();
            if (!isTimerPaused()) {
                splashTimer = setTimeout(() => {
                    splashTimer = null;
                    splashRemainingMs = 0;
                    splashGoFn = null;
                    go();
                }, splashRemainingMs);
            }
            return;
        }
        lastRenderedChapter = topicNow;
        state.currentNodeId = nodeId;
        if (!Array.isArray(state.chaptersSeen)) state.chaptersSeen = [];
        if (node.chapter <= 100 && !state.chaptersSeen.includes(node.chapter)) state.chaptersSeen.push(node.chapter);
        if (!Array.isArray(state.nodesSeen)) state.nodesSeen = [];
        if (!state.nodesSeen.includes(nodeId)) state.nodesSeen.push(nodeId);
        const pageEl = document.querySelector('.tt-page');
        if (pageEl) pageEl.dataset.activeMood = chMeta.mood;
        const isResumingResolved = Boolean(state.resolvedNode && state.resolvedNode.nodeId === nodeId);
        const isResumingCouchB = Boolean(state.mode === 'couch' && !isResumingResolved && state.couch.nodeId === nodeId && state.couch.pickA !== null && state.couch.pickB === null && state.couch.handedOver);
        if (!isResumingResolved && !isResumingCouchB) {
            state.couch.nodeId = nodeId;
            state.couch.awaitingB = false;
            state.couch.handedOver = false;
            state.couch.pickA = null;
            state.couch.pickB = null;
            state.couch.sliderA = null;
            state.couch.sliderB = null;
            state.couch.predictA = null;
            state.couch.predictB = null;
        }
        // The second player sees their question at once; there is no extra hand-over screen
        const isCouchB = Boolean(state.mode === 'couch' && !isResumingResolved && state.couch.pickA !== null && state.couch.pickB === null);
        state.couch.awaitingB = false;
        persist();
        updateHUD();

        const resolved = resolveNodeVariant(node);
        stage.innerHTML = '';
        const card = el('article', 'tt-card tt-card-enter');
        const banner = el('div', 'tt-mood-banner');
        banner.dataset.mood = chMeta.mood;
        const eyebrowRaw = String(node.eyebrow || '');
        const eyebrowText = (state.mode === 'couch' || state.mode === 'live')
            ? eyebrowRaw.replace(/\s*•\s*Lightning Round/i, '').replace(/\s*Lightning Round/i, '')
            : eyebrowRaw;
        banner.appendChild(el('span', '', eyebrowText));
        banner.appendChild(el('i', `fas ${chMeta.icon}`));
        card.appendChild(banner);
        const sceneTitle = el('h1', 'tt-title', interpolate(resolved.title));
        sceneTitle.id = 'tt-scene-title';
        card.appendChild(sceneTitle);

        const textWrap = el('div', 'tt-scene-text');
        resolved.paragraphs.forEach((p) => {
            const pEl = el('p', '');
            appendWithForeignLang(pEl, p, interpolate(p));
            textWrap.appendChild(pEl);
        });
        const questionLine = node.question && !node.slider ? el('p', 'tt-question', interpolate(node.question)) : null;
        if (questionLine && !resolved.chat) textWrap.appendChild(questionLine);
        card.appendChild(textWrap);

        // Hidden Wildcard / Twist mini-event interruption
        if (node.wildcard) {
            const wc = el('div', 'tt-wildcard-card');
            wc.dataset.kind = node.wildcard.kind || 'call';
            const wcIcon = el('div', 'tt-wildcard-icon');
            wcIcon.appendChild(el('i', `fas ${node.wildcard.icon || 'fa-bolt'}`));
            const wcBody = el('div', 'tt-wildcard-body');
            const wcHead = el('strong', '');
            wcHead.appendChild(el('span', 'tt-wildcard-badge', node.wildcard.label || 'Twist'));
            wcHead.appendChild(document.createTextNode(interpolate(node.wildcard.title)));
            wcBody.appendChild(wcHead);
            wcBody.appendChild(el('div', '', interpolate(node.wildcard.text)));
            const dismiss = el('button', 'tt-wildcard-dismiss', node.wildcard.dismissLabel || 'Got it');
            dismiss.type = 'button';
            dismiss.addEventListener('click', () => {
                wc.remove();
            });
            wcBody.appendChild(dismiss);
            wc.appendChild(wcIcon);
            wc.appendChild(wcBody);
            card.appendChild(wc);
        }

        // Animated "Typing..." chat bubble (+ optional Draft-a-Reply container)
        let chatCardEl = null;
        if (resolved.chat) {
            const chatCard = el('div', 'tt-chat-card');
            chatCardEl = chatCard;
            chatCard.dataset.mood = chMeta.mood;
            const head = el('div', 'tt-chat-head');
            const senderWrap = el('span', '');
            senderWrap.appendChild(el('i', 'fas fa-message'));
            senderWrap.appendChild(document.createTextNode(' ' + interpolate(resolved.chat.sender)));
            head.appendChild(senderWrap);
            head.appendChild(el('span', '', resolved.chat.time));
            chatCard.appendChild(head);

            if (node.chatDraft) {
                chatCard.appendChild(el('div', 'tt-chat-bubble', interpolate(resolved.chat.text)));
            } else {
                const dots = el('div', 'tt-typing-dots');
                dots.innerHTML = '<span></span><span></span><span></span>';
                chatCard.appendChild(dots);
                typingTimer = setTimeout(() => {
                    if (dots.parentNode) {
                        dots.replaceWith(el('div', 'tt-chat-bubble', interpolate(resolved.chat.text)));
                        sound('message');
                    }
                }, 650);
            }
            card.appendChild(chatCard);
            // First the message, then the question about it
            if (questionLine) (node.chatDraft ? chatCard : card).appendChild(questionLine);
        }

        // Inner monologue beat
        if (resolved.thinkLine) {
            const think = el('div', 'tt-think-box');
            think.appendChild(el('small', '', 'What you think before speaking'));
            think.appendChild(document.createTextNode(interpolate(resolved.thinkLine)));
            card.appendChild(think);
        }

        // Tap-to-translate whisper bubble (hidden when couple shares first language)
        if (node.whisper && !coupleSharesLanguage()) {
            const wCard = el('div', 'tt-whisper-card');
            const wOrig = el('div', 'tt-whisper-orig notranslate', '');
            const lTag = partnerLangTag();
            // No phrase in that language yet: never show an English line to "translate"
            wOrig.textContent = lTag ? interpolate(node.whisper.original) : 'A quick sentence in a language you are still learning. You catch the tone, not the words.';
            if (lTag) wOrig.setAttribute('lang', lTag);
            wCard.appendChild(wOrig);
            const wBtn = el('button', 'tt-whisper-btn');
            wBtn.type = 'button';
            wBtn.appendChild(el('i', 'fas fa-language'));
            wBtn.appendChild(document.createTextNode(' Tap to translate'));
            wBtn.addEventListener('click', () => {
                wBtn.replaceWith(el('div', 'tt-whisper-translation', interpolate(node.whisper.translation)));
            });
            wCard.appendChild(wBtn);
            card.appendChild(wCard);
        }

        // Couch / Live mode header indicator
        let turnPrompt = null;
        if (state.mode === 'couch') {
            turnPrompt = el('div', 'tt-turn-banner');
            fillTurnBanner(turnPrompt, isCouchB ? 'b' : 'a', state.cast.a.name, state.cast.b.name);
            sceneTitle.before(turnPrompt);
        } else if (state.mode === 'live') {
            turnPrompt = el('div', 'tt-meta-line tt-live-hint', `Live Room ${liveSession.roomCode} — pick secretly on your screen. Both reveal together!`);
            card.appendChild(turnPrompt);
        }

        if (isResumingResolved && state.mode === 'live') {
            liveSession.pendingCard = card;
            liveSession.pendingChoices = el('div', 'tt-choices');
            liveSession.pendingNode = node;
            liveSession.revealed = true;
            card.appendChild(liveSession.pendingChoices);
            stage.appendChild(card);
            renderLiveSceneState();
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }
        if (isResumingResolved) {
            choiceLocked = true;
            state.undoAllowed = !state.resolvedNode.timedOut;
            updateHUD();
            card.classList.add('tt-resolved');
            const rn = state.resolvedNode;
            if (rn.mode === 'couch' && rn.pickA !== null && rn.pickB !== null) {
                if (node.slider && rn.sliderA !== null && rn.sliderB !== null) {
                    appendSliderReveal(card, node.slider, rn.sliderA, rn.sliderB);
                }
                card.appendChild(buildVerdict(rn.aligned, false));
                const rev = el('div', 'tt-reveal-grid');
                const cA = el('div', `tt-reveal-card ${rn.aligned ? 'match' : ''}`);
                cA.appendChild(faceEl('a', rn.aligned ? 'happy' : 'wow'));
        cA.appendChild(el('small', 'notranslate', state.cast.a.name));
                cA.appendChild(richEl('div', '', interpolate(choiceTextFor(node, rn.pickA), 'a')));
                const cB = el('div', `tt-reveal-card ${rn.aligned ? 'match' : ''}`);
                cB.appendChild(faceEl('b', rn.aligned ? 'happy' : 'wow'));
        cB.appendChild(el('small', 'notranslate', state.cast.b.name));
                cB.appendChild(richEl('div', '', interpolate(choiceTextFor(node, rn.pickB), 'b')));
                rev.appendChild(cA);
                rev.appendChild(cB);
                card.appendChild(rev);
                const rx = el('div', 'tt-reaction-box');
                rx.appendChild(el('strong', '', rn.aligned ? 'You think alike' : 'Both answers shape your story'));
                const mw = buildMeterWords(state.lastDelta);
                if (mw) rx.appendChild(mw);
                appendReactions(rx, node, rn.pickA, rn.pickB);
                card.appendChild(rx);
                if (!rn.aligned) appendTalkBox(card, node);
            } else if (rn.timedOut && node.lightning) {
                const rx = el('div', 'tt-reaction-box');
                rx.appendChild(el('strong', '', 'Time Up!'));
                const mw = buildMeterWords(state.lastDelta);
                if (mw) rx.appendChild(mw);
                rx.appendChild(richEl('span', '', interpolate(node.lightning.timeoutText)));
                card.appendChild(rx);
            } else if (typeof rn.choiceIdx === 'number' && node.choices[rn.choiceIdx]) {
                const rx = el('div', 'tt-reaction-box');
                rx.appendChild(el('strong', '', 'Moment after'));
                const mw = buildMeterWords(state.lastDelta);
                if (mw) rx.appendChild(mw);
                rx.appendChild(richEl('span', '', interpolate(choiceReactionFor(node, rn.choiceIdx))));
                card.appendChild(rx);
            }
            const nextFooter = el('div', 'tt-thumb-footer');
            const nextBtn = el('button', 'tt-btn tt-btn-primary', nextButtonText('Continue'));
            nextBtn.type = 'button';
            nextBtn.addEventListener('click', advanceSequence);
            nextFooter.appendChild(nextBtn);
            card.appendChild(nextFooter);
            stage.appendChild(card);
            focusHeading(sceneTitle);
            scrollToTopCalm();
            return;
        }

        if (state.mode === 'live') {
            if (liveSession.pendingNode && liveSession.pendingNode.id !== nodeId) {
                liveSession.lockA = null;
                liveSession.lockB = null;
                liveSession.revealed = false;
                liveSession.readyA = false;
                liveSession.readyB = false;
            }
            liveSession.pendingCard = card;
            liveSession.pendingChoices = null;
            liveSession.pendingNode = node;
        }

        const choicesWrap = el('div', node.chatDraft && chatCardEl ? 'tt-chat-draft-list' : 'tt-choices');
        if (!node.slider) {
            choicesWrap.setAttribute('role', 'group');
            choicesWrap.setAttribute('aria-labelledby', 'tt-scene-title');
        }
        if (state.mode === 'live') liveSession.pendingChoices = choicesWrap;
        const dispatchPick = (idx, extra) => {
            if (choiceLocked) return;
            if (state.mode === 'couch' && justHandedOver()) return;
            vibrate(18);
            if (state.mode === 'couch') {
                handleCouchPick(node, idx, card, choicesWrap, turnPrompt, extra);
            } else if (state.mode === 'live') {
                handleLivePick(node, idx, card, choicesWrap, turnPrompt, extra);
            } else {
                handleSoloChoice(node, idx, card, choicesWrap, extra);
            }
        };

        if (node.slider) {
            const sCfg = node.slider;
            const sWrap = el('div', 'tt-slider-wrap');
            sWrap.appendChild(el('div', 'tt-slider-prompt', interpolate(sCfg.prompt)));
            const input = document.createElement('input');
            input.type = 'range';
            input.className = 'tt-slider-input';
            input.min = String(sCfg.min);
            input.max = String(sCfg.max);
            input.value = String(sCfg.default);
            input.setAttribute('aria-label', interpolate(sCfg.prompt));
            input.setAttribute('aria-valuetext', `${input.value}% — ${sliderValueToLabel(sCfg, input.value)}`);
            const labels = el('div', 'tt-slider-labels');
            labels.appendChild(el('span', '', sCfg.leftLabel));
            labels.appendChild(el('span', '', sCfg.rightLabel));
            const status = el('div', 'tt-slider-status', `${input.value}% — ${sliderValueToLabel(sCfg, input.value)}`);
            input.addEventListener('input', () => {
                const txt = `${input.value}% — ${sliderValueToLabel(sCfg, input.value)}`;
                status.textContent = txt;
                input.setAttribute('aria-valuetext', txt);
            });
            const lockBtn = el('button', 'tt-btn tt-btn-primary', 'This is my answer');
            lockBtn.type = 'button';
            lockBtn.addEventListener('click', () => {
                const sv = clamp(input.value, sCfg.min, sCfg.max);
                const mappedIdx = sliderValueToChoiceIdx(sCfg, sv);
                input.value = String(sCfg.default);
                const txt = `${input.value}% — ${sliderValueToLabel(sCfg, input.value)}`;
                status.textContent = txt;
                input.setAttribute('aria-valuetext', txt);
                dispatchPick(mappedIdx, { sliderVal: sv });
            });
            sWrap.appendChild(input);
            sWrap.appendChild(labels);
            sWrap.appendChild(status);
            sWrap.appendChild(lockBtn);
            choicesWrap.appendChild(sWrap);
            card.appendChild(choicesWrap);
        } else if (node.chatDraft && chatCardEl) {
            const order = getOrCreateChoiceOrder(node);
            order.forEach((origIdx, shownIdx) => {
                const choice = node.choices[origIdx];
                if (!choice) return;
                const btn = el('button', 'tt-chat-draft-btn tt-choice-btn-hook');
                btn.type = 'button';
                btn.dataset.origIdx = String(origIdx);
                btn.appendChild(el('span', 'tt-choice-key', String(shownIdx + 1)));
                const body = el('span', 'tt-choice-body');
                body.appendChild(richEl('span', '', interpolate(choice.replyPreview || choice.text)));
                btn.appendChild(body);
                btn.addEventListener('click', () => {
                    dispatchPick(origIdx, { chatCardEl, draftPreview: interpolate(choice.replyPreview || choice.text) });
                });
                choicesWrap.appendChild(btn);
            });
            chatCardEl.appendChild(choicesWrap);
        } else {
            const order = getOrCreateChoiceOrder(node);
            order.forEach((origIdx, shownIdx) => {
                const choice = node.choices[origIdx];
                if (!choice) return;
                const btn = el('button', 'tt-choice-btn');
                btn.type = 'button';
                btn.dataset.origIdx = String(origIdx);
                btn.appendChild(el('span', 'tt-choice-key', String(shownIdx + 1)));
                const body = el('span', 'tt-choice-body');
                const cRaw = choiceTextFor(node, origIdx);
                const label = el('span', '');
                appendWithForeignLang(label, cRaw, interpolate(cRaw));
                body.appendChild(label);
                btn.appendChild(body);
                btn.addEventListener('click', () => dispatchPick(origIdx));
                choicesWrap.appendChild(btn);
            });
            card.appendChild(choicesWrap);
        }

        if (node.saveNote) {
            const sn = el('div', 'tt-meta-line', node.saveNote);
            sn.style.marginTop = '0.9rem';
            sn.style.marginBottom = '0';
            card.appendChild(sn);
        }

        stage.appendChild(card);
        if (state.mode === 'live') {
            if (liveSession.locksByNode && liveSession.locksByNode[nodeId]) {
                const buf = liveSession.locksByNode[nodeId];
                if (liveSession.role === 'host') liveSession.lockB = buf;
                else liveSession.lockA = buf;
                delete liveSession.locksByNode[nodeId];
            }
            renderLiveSceneState();
        }
        focusHeading(sceneTitle);
        scrollToTopCalm();
    }

    function finalizeNode(node) {
        if (node.keepsake && !state.keepsakes.includes(node.keepsake)) {
            state.keepsakes.push(node.keepsake);
        }
        if (node.badgeOnComplete && !state.badges.includes(node.badgeOnComplete)) {
            state.badges.push(node.badgeOnComplete);
            const bDef = Data.BADGES[node.badgeOnComplete];
            if (bDef) showBadgeRibbon(bDef.label);
        }
        track('scene_complete', {
            chapter: node.chapter,
            mode: state.mode,
            // The plain title from the question file: never a word that a player typed
            scene_name: node.title.replace(/\{country[AB]\}/g, 'Country').replace(/\{relative[AB]\}/g, 'Relative').replace(/\{\w+\}/g, '...'),
            scene_id: node.id
        });
    }

    let lastSyncStamp = 0;
    function buildSyncPayload(nodeId) {
        // Always growing, so the guest can throw away an update that arrives too late
        lastSyncStamp = Math.max(Date.now(), lastSyncStamp + 1);
        return {
            at: lastSyncStamp,
            nodeId,
            sequence: getSequence(),
            sequenceIndex: state.sequenceIndex,
            choiceOrder: (state.choiceOrderNodeId === nodeId && Array.isArray(state.choiceOrder)) ? state.choiceOrder : [],
            meters: state.meters,
            flags: state.flags,
            badges: state.badges,
            keepsakes: state.keepsakes,
            syncMatches: state.couch.syncMatches,
            syncTotal: state.couch.syncTotal,
            streak: state.couch.streak || 0,
            lead: state.couch.lead === 'b' ? 'b' : 'a',
            mindReader: state.couch.mindReader || 0,
            mindReaderA: state.couch.mindReaderA || 0,
            mindReaderB: state.couch.mindReaderB || 0,
            boldPicks: state.boldPicks || 0,
            lockA: liveSession.lockA || null,
            lockB: liveSession.lockB || null,
            revealed: Boolean(liveSession.revealed),
            readyA: Boolean(liveSession.readyA),
            readyB: Boolean(liveSession.readyB),
            roomStarted: Boolean(liveSession.roomStarted),
            resolvedNode: state.resolvedNode || null
        };
    }

    function resetLiveSession() {
        liveSession = {
            active: false,
            role: 'host',
            roomCode: '',
            partnerStatus: 'waiting',
            roomStarted: false,
            guestProfileReady: false,
            guestProfile: null,
            guestSentProfile: null,
            lastGuestProfileSentAt: 0,
            lockA: null,
            lockB: null,
            revealed: false,
            readyA: false,
            readyB: false,
            locksByNode: {},
            pendingCard: null,
            pendingChoices: null,
            pendingNode: null
        };
    }

    function leaveLiveRoom(notifyPartner) {
        if (!liveSession.active && state.mode !== 'live') return;
        const myName = liveSession.role === 'host' ? state.cast.a.name : state.cast.b.name;
        if (notifyPartner && Live) {
            try { Live.send('room_left', { role: liveSession.role, name: myName }); } catch (e) {}
        }
        if (Live) Live.leaveRoom();
        resetLiveSession();
        if (state.mode === 'live') state.mode = 'solo';
        state.liveRoomCode = '';
        updateHUD();
    }

    function showPartnerLeftPanel(leftName) {
        setAboutVisible(false);
        const keepNodeId = state.currentNodeId || (liveSession.pendingNode && liveSession.pendingNode.id);
        const keepSeq = getSequence();
        const keepIdx = state.sequenceIndex;
        leaveLiveRoom(false);
        state.sequence = keepSeq;
        state.sequenceIndex = keepIdx;
        state.currentNodeId = keepNodeId;
        stage.innerHTML = '';
        const card = el('article', 'tt-card tt-handoff');
        card.appendChild(el('span', 'tt-eyebrow', 'Live Room Ended'));
        card.appendChild(el('h1', 'tt-title', `${leftName} left the room`));
        card.appendChild(el('p', 'tt-subtitle', 'You can play on alone, or go back to the start.'));
        const actions = el('div', 'tt-actions');
        actions.style.justifyContent = 'center';
        const contSoloBtn = el('button', 'tt-btn tt-btn-primary', 'Continue solo');
        contSoloBtn.type = 'button';
        contSoloBtn.addEventListener('click', () => {
            state.mode = 'live';
            continueAsSolo();
            persist();
            if (keepNodeId && Data.NODES[keepNodeId]) {
                renderNode(keepNodeId, true);
            } else {
                renderSetup();
            }
        });
        const homeBtn = el('button', 'tt-btn tt-btn-outline', 'Back to start');
        homeBtn.type = 'button';
        homeBtn.addEventListener('click', () => {
            state.currentNodeId = null;
            state.resolvedNode = null;
            persist();
            renderSetup();
        });
        actions.appendChild(contSoloBtn);
        actions.appendChild(homeBtn);
        card.appendChild(actions);
        stage.appendChild(card);
    }

    function advanceSequence() {
        state.resolvedNode = null;
        state.undoAllowed = false;
        state.couch.nodeId = null;
        state.couch.awaitingB = false;
        const seq = getSequence();
        state.sequenceIndex++;
        if (state.sequenceIndex >= seq.length) {
            if (liveSession.active && liveSession.role === 'host') {
                liveSession.lockA = null;
                liveSession.lockB = null;
                liveSession.revealed = false;
                liveSession.readyA = false;
                liveSession.readyB = false;
                Live.send('sync_state', buildSyncPayload('ending'));
            }
            renderEnding();
            return;
        }
        const nextId = seq[state.sequenceIndex];
        if (liveSession.active && liveSession.role === 'host') {
            liveSession.lockA = null;
            liveSession.lockB = null;
            liveSession.revealed = false;
            liveSession.readyA = false;
            liveSession.readyB = false;
            // Move to the next scene now, so late messages for the old scene are ignored during the splash
            liveSession.pendingNode = null;
            liveSession.pendingCard = null;
            liveSession.pendingChoices = null;
            state.currentNodeId = nextId;
            state.choiceOrder = [];
            state.choiceOrderNodeId = null;
            if (Data.NODES[nextId]) getOrCreateChoiceOrder(Data.NODES[nextId]);
            Live.send('sync_state', buildSyncPayload(nextId));
        }
        renderNode(nextId);
    }

    function cleanLiveProfile(p) {
        const src = p || {};
        return {
            name: String(src.name || '').trim().slice(0, 40),
            age: clamp(src.age || 28, 18, 99),
            country: String(src.country || '').trim().slice(0, 40),
            comfortFood: String(src.comfortFood || '').trim().slice(0, 60),
            holiday: String(src.holiday || '').trim().slice(0, 60),
            relativeTitle: String(src.relativeTitle || '').trim().slice(0, 60),
            look: cleanLook(src.look, 'b'),
            sex: cleanSex(src.sex)
        };
    }

    function liveProfilesEqual(p1, p2) {
        const a = cleanLiveProfile(p1);
        const b = cleanLiveProfile(p2);
        return a.name === b.name && a.age === b.age && a.country === b.country &&
            a.comfortFood === b.comfortFood && a.holiday === b.holiday && a.relativeTitle === b.relativeTitle && a.look === b.look && a.sex === b.sex;
    }

    let guestProfileTimer = null;
    function sendGuestProfile() {
        if (!liveSession.active || liveSession.role !== 'guest' || !liveSession.guestSentProfile || !Live) return;
        const now = Date.now();
        const wait = 1000 - (now - (liveSession.lastGuestProfileSentAt || 0));
        if (wait > 0) {
            // Too soon: send it a moment later. Without this the host could wait for the details forever
            if (!guestProfileTimer) {
                guestProfileTimer = setTimeout(() => {
                    guestProfileTimer = null;
                    if (!liveSession.roomStarted) sendGuestProfile();
                }, wait + 20);
            }
            return;
        }
        liveSession.lastGuestProfileSentAt = now;
        Live.send('guest_profile', liveSession.guestSentProfile);
    }

    function sendLiveMeta() {
        if (!liveSession.active || liveSession.role !== 'host') return;
        const hideLobbyB = !liveSession.roomStarted && !liveSession.guestProfileReady;
        const bSrc = hideLobbyB
            ? { name: '', age: 28, country: '', comfortFood: '', holiday: '', relativeTitle: '' }
            : state.cast.b;
        Live.send('room_meta', {
            pacing: state.pacing,
            sequence: getSequence(),
            cast: {
                a: {
                    name: state.cast.a.name,
                    age: state.cast.a.age,
                    country: state.cast.a.country,
                    comfortFood: String(state.cast.a.comfortFood || '').trim().slice(0, 60),
                    holiday: String(state.cast.a.holiday || '').trim().slice(0, 60),
                    relativeTitle: String(state.cast.a.relativeTitle || '').trim().slice(0, 60),
                    look: cleanLook(state.cast.a.look, 'a'),
                    sex: cleanSex(state.cast.a.sex)
                },
                b: {
                    name: bSrc.name,
                    age: bSrc.age,
                    country: bSrc.country,
                    comfortFood: String(bSrc.comfortFood || '').trim().slice(0, 60),
                    holiday: String(bSrc.holiday || '').trim().slice(0, 60),
                    relativeTitle: String(bSrc.relativeTitle || '').trim().slice(0, 60),
                    look: cleanLook(bSrc.look, 'b'),
                    sex: cleanSex(bSrc.sex)
                }
            }
        });
    }

    function sendMyLiveLock(nodeId) {
        const myLock = liveSession.role === 'host' ? liveSession.lockA : liveSession.lockB;
        if (!myLock || !nodeId) return;
        Live.send('choice_lock', {
            role: liveSession.role,
            nodeId,
            choiceIndex: myLock.choiceIndex,
            sliderVal: myLock.sliderVal,
            prediction: myLock.prediction
        });
    }

    function sendMyLiveReady(nodeId) {
        const myReady = liveSession.role === 'host' ? liveSession.readyA : liveSession.readyB;
        if (!myReady || !nodeId) return;
        Live.send('scene_next_ready', { role: liveSession.role, nodeId });
    }

    function resendLiveStateAfterReconnect() {
        if (!liveSession.active || !Live) return;
        const curNodeId = (liveSession.pendingNode && liveSession.pendingNode.id) || state.currentNodeId;
        if (liveSession.role === 'host') {
            sendLiveMeta();
            if (curNodeId) {
                Live.send('sync_state', buildSyncPayload(liveSession.roomStarted ? curNodeId : 'lobby'));
            }
            if (curNodeId && liveSession.lockA) sendMyLiveLock(curNodeId);
            if (curNodeId && liveSession.readyA) sendMyLiveReady(curNodeId);
        } else {
            Live.send('sync_request', { role: 'guest' });
            if (!liveSession.roomStarted && liveSession.guestSentProfile) {
                sendGuestProfile();
            }
            if (curNodeId && liveSession.lockB) sendMyLiveLock(curNodeId);
            if (curNodeId && liveSession.readyB) sendMyLiveReady(curNodeId);
        }
    }

    function hostScoreAndBroadcast(node) {
        if (liveSession.role !== 'host' || liveSession.revealed) return;
        if (!liveSession.lockA || !liveSession.lockB || !node) return;
        const pickA = liveSession.lockA.choiceIndex;
        const pickB = liveSession.lockB.choiceIndex;
        if (!Number.isInteger(pickA) || !Number.isInteger(pickB) ||
            pickA < 0 || pickA >= node.choices.length ||
            pickB < 0 || pickB >= node.choices.length) {
            return;
        }
        liveSession.revealed = true;
        state.couch.syncTotal++;
        const aligned = isSameMove(node, pickA, pickB);
        if (aligned) {
            state.couch.syncMatches++;
            state.couch.streak = (state.couch.streak || 0) + 1;
        } else {
            state.couch.streak = 0;
        }
        const mindHitA = liveSession.lockA.prediction !== null && liveSession.lockA.prediction === pickB;
        const mindHitB = liveSession.lockB.prediction !== null && liveSession.lockB.prediction === pickA;
        if (mindHitA) {
            state.couch.mindReader = (state.couch.mindReader || 0) + 1;
            state.couch.mindReaderA = (state.couch.mindReaderA || 0) + 1;
        }
        if (mindHitB) {
            state.couch.mindReader = (state.couch.mindReader || 0) + 1;
            state.couch.mindReaderB = (state.couch.mindReaderB || 0) + 1;
        }
        const choiceA = node.choices[pickA];
        const choiceB = node.choices[pickB];
        applyScoreForNode(node, [choiceA.delta || {}, choiceB.delta || {}]);
        recordFlagsBy(node, pickA, pickB);
        if (choiceA.flag) Object.assign(state.flags, choiceA.flag);
        if (choiceB.flag) Object.assign(state.flags, choiceB.flag);
        if (choiceA.tone === 'Bold' || choiceA.risk === true || choiceB.tone === 'Bold' || choiceB.risk === true) {
            state.boldPicks = (state.boldPicks || 0) + 1;
        }
        [choiceA, choiceB].forEach((c) => {
            if (c.badge && !state.badges.includes(c.badge)) {
                state.badges.push(c.badge);
                const bDef = Data.BADGES[c.badge];
                if (bDef) showBadgeRibbon(bDef.label);
            }
        });
        const chosenIdx = pickA;
        finalizeNode(node);
        state.resolvedNode = {
            nodeId: node.id,
            mode: 'live',
            pickA, pickB,
            sliderA: liveSession.lockA.sliderVal,
            sliderB: liveSession.lockB.sliderVal,
            aligned,
            mindHitA,
            mindHitB,
            chosenIdx,
            timedOut: false
        };
        persist();
        updateHUD();
        renderLiveSceneState();
        Live.send('sync_state', buildSyncPayload(node.id));
    }

    let lastWhereWeAreAt = 0;
    function sendWhereWeAre() {
        const now = Date.now();
        if (now - lastWhereWeAreAt < 400) return;
        lastWhereWeAreAt = now;
        sendLiveMeta();
        if (state.currentNodeId && liveSession.roomStarted) {
            Live.send('sync_state', buildSyncPayload(state.currentNodeId));
        } else if (!state.currentNodeId && state.lastEnding && liveSession.roomStarted) {
            Live.send('sync_state', buildSyncPayload('ending'));
            return;
        }
        if (liveSession.pendingNode && liveSession.pendingNode.id === state.currentNodeId) {
            if (liveSession.lockA) sendMyLiveLock(liveSession.pendingNode.id);
            if (liveSession.readyA) sendMyLiveReady(liveSession.pendingNode.id);
        }
    }

    // Messages can get lost (weak signal, a locked phone, a refresh). While the guest waits, it asks again.
    // The host only answers, so there is always one truth.
    let liveCheckCount = 0;
    function checkLiveConnection() {
        if (!Live || !liveSession.active || liveSession.role !== 'guest' || document.hidden) return;
        liveCheckCount++;
        const nodeId = liveSession.pendingNode && liveSession.pendingNode.id;
        if (!liveSession.roomStarted) {
            if (liveSession.guestSentProfile) Live.send('sync_request', { role: 'guest' });
        } else if (!state.currentNodeId) {
            // On the ending: the host may have started a new story
            if (liveCheckCount % 2 === 0) Live.send('sync_request', { role: 'guest' });
        } else if (nodeId === state.currentNodeId && liveSession.lockB && !liveSession.revealed) {
            sendMyLiveLock(nodeId);
        } else if (nodeId === state.currentNodeId && liveSession.revealed && liveSession.readyB) {
            sendMyLiveReady(nodeId);
        }
    }
    setInterval(checkLiveConnection, 3000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(checkLiveConnection, 600); });

    function handleLiveEvent(evt, payload) {
        if (evt === 'room_left') {
            if (!liveSession.roomStarted && liveSession.role === 'host') {
                liveSession.guestProfileReady = false;
                liveSession.guestProfile = null;
                const stEl = document.getElementById('tt-live-host-status');
                const startBtnEl = document.getElementById('tt-live-host-start');
                if (stEl) stEl.textContent = 'Waiting for your partner to join...';
                if (startBtnEl) startBtnEl.disabled = true;
                return;
            }
            const leftName = payload.name || (payload.role === 'host' ? state.cast.a.name : (liveSession.guestProfileReady ? state.cast.b.name : 'Your partner'));
            showPartnerLeftPanel(leftName);
            return;
        }
        if (evt === 'guest_profile' && liveSession.role === 'host') {
            if (liveSession.roomStarted) {
                sendLiveMeta();
                return;
            }
            const gp = cleanLiveProfile(payload);
            if (gp.name && gp.country) {
                liveSession.guestProfile = gp;
                liveSession.guestProfileReady = true;
                // Not saved yet: the lobby must not overwrite a saved game. Starting the story saves it
                state.cast.b = Object.assign({}, gp, { bracket: Data.getAgeBracket(gp.age) });
                const stEl = document.getElementById('tt-live-host-status');
                const startBtnEl = document.getElementById('tt-live-host-start');
                if (stEl) stEl.textContent = `${state.cast.b.name} (${state.cast.b.country}) is ready! Tap Start Live Story.`;
                if (startBtnEl) startBtnEl.disabled = liveSession.partnerStatus !== 'connected';
                sendLiveMeta();
            }
            return;
        }
        // My partner still talks about another scene (a message got lost): send where we are now
        if ((evt === 'choice_lock' || evt === 'scene_next_ready') && liveSession.role === 'host' && payload.role === 'guest' &&
            liveSession.roomStarted && payload.nodeId !== state.currentNodeId) {
            sendWhereWeAre();
            return;
        }
        if (evt === 'sync_request' && liveSession.role === 'host') {
            sendWhereWeAre();
        } else if (evt === 'room_meta' && liveSession.role === 'guest') {
            state.pacing = ['quick', 'short', 'standard', 'full', 'spicy', 'life'].includes(payload.pacing) ? payload.pacing : 'standard';
            if (Array.isArray(payload.sequence) && payload.sequence.length > 0) {
                takeLiveSequence(payload.sequence.filter(id => Boolean(Data.NODES[id])));
            }
            const nextA = Object.assign({}, payload.cast.a, { bracket: Data.getAgeBracket(payload.cast.a.age) });
            const hasHostB = Boolean(payload.cast.b && payload.cast.b.name && payload.cast.b.country);
            if (liveSession.roomStarted || hasHostB) {
                state.cast = {
                    a: nextA,
                    b: Object.assign({}, payload.cast.b, { bracket: Data.getAgeBracket(payload.cast.b.age) })
                };
            } else {
                state.cast.a = nextA;
            }
            persist();
            if (!liveSession.roomStarted && liveSession.guestSentProfile) {
                const hostB = cleanLiveProfile(payload.cast.b);
                if (!liveProfilesEqual(hostB, liveSession.guestSentProfile)) {
                    sendGuestProfile();
                }
            }
            const waitSub = document.getElementById('tt-live-guest-sub');
            liveSession.hostName = state.cast.a.name || '';
            if (waitSub && liveSession.guestSentProfile) {
                const hostName = liveSession.hostName || 'your partner';
                waitSub.textContent = `Waiting for ${hostName} to start...`;
            }
        } else if (evt === 'sync_state' && liveSession.role === 'guest') {
            if (payload.nodeId === 'lobby') return;
            if (payload.at && payload.at < (liveSession.newestSync || 0)) return;
            liveSession.newestSync = payload.at || 0;
            if (Array.isArray(payload.sequence) && payload.sequence.length > 0) {
                takeLiveSequence(payload.sequence.filter(id => Boolean(Data.NODES[id])));
            }
            if (typeof payload.sequenceIndex === 'number') state.sequenceIndex = payload.sequenceIndex;
            if (Array.isArray(payload.choiceOrder) && payload.choiceOrder.length > 0 && payload.nodeId) {
                state.choiceOrder = payload.choiceOrder.slice();
                state.choiceOrderNodeId = payload.nodeId;
            }
            const metersBefore = state.meters || {};
            state.meters = Object.assign({}, payload.meters);
            // The host does not send the change, so the guest works it out for "Trust grew"
            if (!payload.resolvedNode) {
                state.lastDelta = null;
            } else {
                const change = {};
                ['trust', 'respect', 'boundaries', 'adaptability'].forEach((k) => {
                    change[k] = Math.round(Number(state.meters[k] ?? 50) - Number(metersBefore[k] ?? 50));
                });
                if (Object.values(change).some(Boolean)) state.lastDelta = change;
            }
            if (payload.flags) state.flags = Object.assign({}, payload.flags);
            if (Array.isArray(payload.badges)) state.badges = payload.badges.slice();
            if (Array.isArray(payload.keepsakes)) state.keepsakes = payload.keepsakes.slice();
            state.couch.syncMatches = payload.syncMatches;
            state.couch.syncTotal = payload.syncTotal;
            state.couch.streak = payload.streak || 0;
            state.couch.lead = payload.lead === 'b' ? 'b' : 'a';
            state.couch.mindReader = payload.mindReader || 0;
            state.couch.mindReaderA = payload.mindReaderA || 0;
            state.couch.mindReaderB = payload.mindReaderB || 0;
            state.boldPicks = payload.boldPicks || 0;
            state.resolvedNode = payload.resolvedNode || null;
            if (state.resolvedNode) {
                recordFlagsBy(Data.NODES[state.resolvedNode.nodeId], state.resolvedNode.pickA, state.resolvedNode.pickB);
            }
            liveSession.roomStarted = Boolean(payload.roomStarted);
            // If the host lost my answer or my Ready (refresh / offline), keep it and send it again
            const sameScene = Boolean(liveSession.pendingNode && liveSession.pendingNode.id === payload.nodeId);
            const keepLock = sameScene && !payload.revealed && !payload.lockB ? liveSession.lockB : null;
            const keepReady = sameScene && Boolean(payload.revealed) && !payload.readyB && liveSession.readyB;
            liveSession.lockA = payload.lockA || null;
            liveSession.lockB = payload.lockB || keepLock || null;
            liveSession.revealed = Boolean(payload.revealed);
            liveSession.readyA = Boolean(payload.readyA);
            liveSession.readyB = Boolean(payload.readyB) || keepReady;
            if (keepLock) sendMyLiveLock(payload.nodeId);
            if (keepReady) sendMyLiveReady(payload.nodeId);
            persist();
            if (payload.nodeId === 'ending') {
                // Already on this ending: do not draw it again
                if (!state.currentNodeId && stage.querySelector('.tt-ending-card, .tt-collector-card')) return;
                renderEnding();
                return;
            }
            if (Data.NODES[payload.nodeId]) {
                const seq = getSequence();
                const i = seq.indexOf(payload.nodeId);
                if (i >= 0) state.sequenceIndex = i;
                const onScreenNodeId = liveSession.pendingNode && liveSession.pendingNode.id;
                const isSceneRendered = Boolean(document.getElementById('tt-live-scene-marker') && onScreenNodeId === payload.nodeId);
                if (!isSceneRendered) {
                    renderNode(payload.nodeId, Boolean(liveSession.revealed));
                } else {
                    updateHUD();
                    renderLiveSceneState();
                }
            }
        } else if (evt === 'choice_lock') {
            const expectedPartnerRole = liveSession.role === 'host' ? 'guest' : 'host';
            if (payload.role !== expectedPartnerRole) return;
            const incomingLock = {
                choiceIndex: payload.choiceIndex,
                sliderVal: payload.sliderVal !== undefined ? payload.sliderVal : null,
                prediction: (typeof payload.prediction === 'number' && payload.prediction >= 0) ? payload.prediction : null
            };
            if (liveSession.pendingNode && payload.nodeId === liveSession.pendingNode.id) {
                if (liveSession.role === 'host') {
                    if (liveSession.lockB && liveSession.revealed) {
                        // The guest did not get the result yet
                        sendWhereWeAre();
                        return;
                    }
                    const wasThere = Boolean(liveSession.lockB);
                    liveSession.lockB = incomingLock;
                    if (liveSession.lockA && liveSession.lockB && !liveSession.revealed) {
                        hostScoreAndBroadcast(liveSession.pendingNode);
                    } else {
                        if (!wasThere) announce(`${state.cast.b.name} has answered`);
                        Live.send('sync_state', buildSyncPayload(liveSession.pendingNode.id));
                    }
                } else {
                    liveSession.lockA = incomingLock;
                    announce(`${state.cast.a.name} has answered`);
                    renderLiveSceneState();
                }
            } else if (payload.nodeId && Data.NODES[payload.nodeId]) {
                if (!liveSession.locksByNode) liveSession.locksByNode = {};
                liveSession.locksByNode[payload.nodeId] = incomingLock;
            }
        } else if (evt === 'scene_next_ready') {
            const expectedPartnerRole = liveSession.role === 'host' ? 'guest' : 'host';
            if (payload.role !== expectedPartnerRole) return;
            if (liveSession.pendingNode && payload.nodeId === liveSession.pendingNode.id) {
                if (liveSession.role === 'host') {
                    liveSession.readyB = true;
                    maybeAdvanceLiveTogether();
                } else {
                    liveSession.readyA = true;
                    renderLiveSceneState();
                }
            }
        }
    }

    async function rejoinLiveAsHost(roomCode) {
        liveSession.active = true;
        liveSession.role = 'host';
        liveSession.roomCode = roomCode;
        liveSession.roomStarted = true;
        liveSession.partnerStatus = 'waiting';
        state.mode = 'live';
        state.liveRoomCode = roomCode;
        state.liveRole = 'host';
        updateHUD();
        if (state.currentNodeId && Data.NODES[state.currentNodeId]) {
            renderNode(state.currentNodeId, true);
        }
        await Live.joinRoom(roomCode, 'host', {
            onStatus: (st) => {
                if (st === 'reconnecting') {
                    liveSession.partnerStatus = 'reconnecting';
                    updateHUD();
                }
            },
            onReconnected: () => resendLiveStateAfterReconnect(),
            onPresence: (st) => {
                if (st === 'connected' && liveSession.partnerStatus !== 'connected') sound('join');
                liveSession.partnerStatus = st === 'connected' ? 'connected' : 'waiting';
                if (st === 'connected') resendLiveStateAfterReconnect();
                updateHUD();
            },
            onEvent: handleLiveEvent
        });
    }

    async function startLiveHostLobby() {
        setAboutVisible(false);
        lobbyOpen = true;
        const code = Live.generateRoomCode();
        liveSession.active = true;
        liveSession.role = 'host';
        liveSession.roomCode = code;
        liveSession.partnerStatus = 'waiting';
        liveSession.roomStarted = false;
        liveSession.guestProfileReady = false;
        liveSession.guestProfile = null;
        state.mode = 'live';
        updateHUD();

        const roomUrl = `${location.origin}${location.pathname}?room=${code}`;
        stage.innerHTML = '';
        const card = el('article', 'tt-card tt-handoff');
        const roomLine = el('div', 'tt-room-line');
        roomLine.appendChild(el('span', 'tt-eyebrow', 'Live Room • Host'));
        const closeRoom = el('button', 'tt-room-change', 'Close room');
        closeRoom.type = 'button';
        closeRoom.addEventListener('click', useAnotherCode);
        roomLine.appendChild(closeRoom);
        card.appendChild(roomLine);
        const codeTitle = el('h1', 'tt-title', 'Room Code: ');
        codeTitle.appendChild(el('span', 'notranslate', code));
        card.appendChild(codeTitle);
        card.appendChild(el('p', 'tt-subtitle', 'Share this link with your partner so they can join on their own device.'));

        const urlBox = el('div', 'tt-room-box notranslate');
        urlBox.textContent = roomUrl;
        card.appendChild(urlBox);

        const statusLine = el('div', 'tt-meta-line', 'Opening your private room...');
        statusLine.id = 'tt-live-host-status';
        statusLine.style.marginTop = '0.9rem';
        card.appendChild(statusLine);

        const actions = el('div', 'tt-actions');
        actions.style.justifyContent = 'center';
        const copyBtn = el('button', 'tt-btn tt-btn-outline', 'Copy Room Link');
        copyBtn.type = 'button';
        copyBtn.addEventListener('click', () => {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(roomUrl).then(() => showToast('Room link copied!')).catch(() => showToast('Copy failed — share the link above.'));
            }
        });
        const startBtn = el('button', 'tt-btn tt-btn-primary', 'Start Live Story');
        startBtn.type = 'button';
        startBtn.id = 'tt-live-host-start';
        startBtn.disabled = true;
        startBtn.addEventListener('click', () => {
            if (liveSession.partnerStatus !== 'connected' || !liveSession.guestProfileReady) {
                showToast('Waiting for your partner to join first.');
                return;
            }
            liveSession.roomStarted = true;
            startNewRun();
            sendLiveMeta();
            Live.send('sync_state', buildSyncPayload(state.sequence[0]));
        });
        const retryBtn = el('button', 'tt-btn tt-btn-outline', 'Retry');
        retryBtn.type = 'button';
        retryBtn.hidden = true;
        actions.appendChild(copyBtn);
        actions.appendChild(startBtn);
        actions.appendChild(retryBtn);
        card.appendChild(actions);
        stage.appendChild(card);

        track('live_room_created');
        const connectHost = async () => {
            retryBtn.hidden = true;
            statusLine.textContent = 'Opening your private room...';
            const res = await Live.joinRoom(code, 'host', {
                onStatus: (st) => {
                    if (st === 'connected') statusLine.textContent = 'Waiting for your partner to join...';
                    if (st === 'reconnecting') {
                        liveSession.partnerStatus = 'reconnecting';
                        statusLine.textContent = 'Connection hiccup — reconnecting...';
                        updateHUD();
                    }
                    if (st === 'room_full') {
                        statusLine.textContent = 'This room already has two players.';
                        startBtn.disabled = true;
                    }
                },
                onReconnected: () => resendLiveStateAfterReconnect(),
                onPresence: (st) => {
                    if (st === 'connected' && liveSession.partnerStatus !== 'connected') sound('join');
                    liveSession.partnerStatus = st === 'connected' ? 'connected' : 'waiting';
                    if (st !== 'connected') {
                        liveSession.guestProfileReady = false;
                        liveSession.guestProfile = null;
                        startBtn.disabled = true;
                        statusLine.textContent = 'Waiting for your partner to join...';
                    } else {
                        startBtn.disabled = !liveSession.guestProfileReady;
                        statusLine.textContent = liveSession.guestProfileReady
                            ? `${state.cast.b.name} (${state.cast.b.country}) is ready! Tap Start Live Story.`
                            : 'Waiting for your partner to join...';
                        sendLiveMeta();
                    }
                    updateHUD();
                },
                onEvent: handleLiveEvent
            });
            if (!res.ok) {
                statusLine.textContent = res.reason === 'room_full'
                    ? 'This room already has two players.'
                    : 'Could not open the room right now. Please try again.';
                retryBtn.hidden = false;
            }
        };
        retryBtn.addEventListener('click', connectHost);
        connectHost();
    }

    function clearRoomUrlParam() {
        try {
            const url = new URL(location.href);
            if (!url.searchParams.has('room')) return;
            url.searchParams.delete('room');
            history.replaceState(null, '', url.pathname + url.search + url.hash);
        } catch (e) {}
    }

    function useAnotherCode() {
        leaveLiveRoom(true);
        clearRoomUrlParam();
        state.mode = 'live';
        renderSetup(1);
        const input = document.getElementById('tt-room-code-input');
        if (input) input.focus();
    }

    function renderLiveGuestJoin(roomCode) {
        setAboutVisible(false);
        lobbyOpen = true;
        stage.innerHTML = '';
        updateHUD();

        const loadGuestSession = () => {
            try {
                const raw = sessionStorage.getItem(GUEST_PROFILE_KEY);
                if (!raw) return null;
                const parsed = JSON.parse(raw);
                if (parsed && parsed.roomCode === roomCode && parsed.profile) {
                    return Object.assign(cleanLiveProfile(parsed.profile), { sex: cleanSex(parsed.sex) });
                }
            } catch (e) {}
            return null;
        };
        const saveGuestSession = (profile) => {
            try {
                sessionStorage.setItem(GUEST_PROFILE_KEY, JSON.stringify({
                    roomCode,
                    sex: cleanSex(initialProfile && initialProfile.sex),
                    profile: cleanLiveProfile(profile)
                }));
            } catch (e) {}
        };

        let initialProfile = loadGuestSession();
        if (!initialProfile) {
            const saved = loadSave();
            const src = saved && saved.cast
                ? (saved.liveRole === 'guest' ? saved.cast.b : saved.cast.a)
                : null;
            const isExample = !src || src.name === 'Sofia' || src.name === 'Aarav';
            initialProfile = isExample
                ? { name: '', age: clamp((src && src.age) || 28, 18, 99), country: '', comfortFood: '', holiday: '', relativeTitle: '' }
                : Object.assign(cleanLiveProfile(src), { sex: cleanSex(src.sex) });
        }

        let personalOpen = false;
        const card = el('article', 'tt-card tt-handoff');
        const roomLine = el('div', 'tt-room-line');
        const roomName = el('span', 'tt-eyebrow', 'Room ');
        roomName.appendChild(el('span', 'notranslate', roomCode));
        roomLine.appendChild(roomName);
        const changeLink = el('button', 'tt-room-change', 'Change code');
        changeLink.type = 'button';
        changeLink.addEventListener('click', useAnotherCode);
        roomLine.appendChild(changeLink);
        card.appendChild(roomLine);
        const title = el('h1', 'tt-title', 'Join Live Couple Story');
        card.appendChild(title);
        const sub = el('p', 'tt-subtitle', 'Add your details below, then tap Join Room.');
        sub.id = 'tt-live-guest-sub';
        card.appendChild(sub);

        const formWrap = el('div', 'tt-guest-form-wrap');
        formWrap.appendChild(buildCountryDatalist());
        const castBox = buildCastBox({
            key: 'guest',
            heading: 'About you',
            person: initialProfile,
            personalOpen,
            selectOnFocus: false,
            onFieldInput: () => saveGuestSession(initialProfile)
        });
        formWrap.appendChild(castBox.box);

        const personalBtn = el('button', 'tt-btn tt-btn-outline tt-personal-toggle');
        personalBtn.type = 'button';
        personalBtn.setAttribute('aria-expanded', String(personalOpen));
        const renderPersonalLabel = () => {
            personalBtn.innerHTML = '';
            personalBtn.appendChild(el('i', `fas ${personalOpen ? 'fa-chevron-up' : 'fa-sliders'}`));
            personalBtn.appendChild(document.createTextNode(personalOpen ? ' Close' : ' Make it more personal (optional)'));
        };
        renderPersonalLabel();
        personalBtn.addEventListener('click', () => {
            personalOpen = !personalOpen;
            castBox.optWrap.hidden = !personalOpen;
            personalBtn.setAttribute('aria-expanded', String(personalOpen));
            renderPersonalLabel();
        });
        formWrap.appendChild(personalBtn);
        card.appendChild(formWrap);

        const joinBtn = el('button', 'tt-btn tt-btn-primary', 'Join Room');
        joinBtn.type = 'button';
        const anotherBtn = el('button', 'tt-btn tt-btn-outline', 'Use another code');
        anotherBtn.type = 'button';
        anotherBtn.hidden = true;
        anotherBtn.addEventListener('click', useAnotherCode);
        // Waiting screen: no form, and always a way back to the code
        const showWaiting = (on) => {
            formWrap.hidden = on;
            joinBtn.hidden = on;
            changeLink.hidden = on;
            anotherBtn.hidden = !on;
            if (on) window.scrollTo({ top: 0, behavior: 'auto' });
        };
        const showRoomFull = () => {
            showWaiting(true);
            title.textContent = 'This room is full';
            sub.textContent = `Room ${roomCode} already has two players.`;
        };
        joinBtn.addEventListener('click', async () => {
            const cleaned = cleanLiveProfile(initialProfile);
            let missing = false;
            if (!cleaned.name) {
                castBox.nameErr.textContent = 'Please enter your name.';
                castBox.nameErr.hidden = false;
                castBox.iName.focus();
                missing = true;
            }
            if (!cleaned.country) {
                castBox.countryErr.textContent = 'Please enter your country.';
                castBox.countryErr.hidden = false;
                if (!missing) castBox.iCountry.focus();
                missing = true;
            }
            if (missing) return;

            saveGuestSession(cleaned);
            liveSession.guestSentProfile = cleaned;
            liveSession.lastGuestProfileSentAt = 0;
            liveSession.hostName = '';
            liveSession.roomStarted = false;
            state.cast.b = Object.assign({}, cleaned, { bracket: Data.getAgeBracket(cleaned.age) });

            showWaiting(true);
            title.textContent = 'Looking for your partner';
            sub.textContent = 'One moment...';
            let hostHere = false;
            const showHost = () => {
                if (!sub.isConnected) return;
                if (hostHere) {
                    // Only a name that came from the host: this phone may still hold an older couple
                    title.textContent = `You're in, ${cleaned.name}!`;
                    sub.textContent = `Waiting for ${liveSession.hostName || 'your partner'} to start...`;
                } else {
                    title.textContent = "Your partner isn't here yet";
                    sub.textContent = `Nobody is in room ${roomCode}. Ask your partner to open the game, or check the code.`;
                }
            };

            liveSession.active = true;
            liveSession.role = 'guest';
            liveSession.roomCode = roomCode;
            liveSession.partnerStatus = 'waiting';
            state.mode = 'live';
            state.liveRoomCode = roomCode;
            state.liveRole = 'guest';
            track('live_room_joined');
            const res = await Live.joinRoom(roomCode, 'guest', {
                onStatus: (st) => {
                    if (st === 'connected') {
                        sendGuestProfile();
                        setTimeout(() => { if (!hostHere) showHost(); }, 2500);
                    }
                    if (st === 'reconnecting') {
                        liveSession.partnerStatus = 'reconnecting';
                        sub.textContent = 'Connection hiccup — reconnecting...';
                        updateHUD();
                    }
                    if (st === 'room_full') {
                        showRoomFull();
                    }
                },
                onReconnected: () => resendLiveStateAfterReconnect(),
                onPresence: (st) => {
                    if (st === 'connected' && liveSession.partnerStatus !== 'connected') sound('join');
                    liveSession.partnerStatus = st === 'connected' ? 'connected' : 'waiting';
                    if (st === 'connected' || hostHere) {
                        hostHere = st === 'connected';
                        showHost();
                    }
                    updateHUD();
                },
                onEvent: handleLiveEvent
            });
            if (!res.ok && res.reason !== 'cancelled') {
                if (res.reason === 'room_full') {
                    showRoomFull();
                } else {
                    showWaiting(false);
                    title.textContent = 'Join Live Couple Story';
                    joinBtn.textContent = 'Retry';
                    sub.textContent = 'Could not join right now. Check your connection and try again.';
                }
            }
        });
        card.appendChild(joinBtn);
        card.appendChild(anotherBtn);
        stage.appendChild(card);
    }

    // Two players: show one reaction when they match, both reactions when they differ
    function appendReactions(box, node, pickA, pickB) {
        const a = node.choices[pickA];
        const b = node.choices[pickB];
        if (!a) return;
        const textA = interpolate(choiceReactionFor(node, pickA), 'a');
        const textB = b ? interpolate(choiceReactionFor(node, pickB), 'b') : textA;
        // Matching picks: on two devices each player reads their own version
        if (!b || (isSameMove(node, pickA, pickB) && (state.mode === 'live' || textA === textB))) {
            box.appendChild(richEl('span', '', interpolate(choiceReactionFor(node, pickA))));
            return;
        }
        box.appendChild(richEl('div', '', `${state.cast.a.name}: ${textA}`));
        const second = richEl('div', '', `${state.cast.b.name}: ${textB}`);
        second.style.marginTop = '0.45rem';
        box.appendChild(second);
    }

    function renderPredictStep(node, parentEl, partner, onDone) {
        const partnerName = state.cast[partner].name;
        const box = el('div', 'tt-predict-box');
        const title = el('div', 'tt-predict-title');
        title.appendChild(el('i', 'fas fa-brain'));
        title.appendChild(document.createTextNode(` Guess: what will ${partnerName} pick?`));
        box.appendChild(title);
        const btns = el('div', 'tt-predict-btns');
        // Same order and numbers as the answer buttons; i stays the original index
        getOrCreateChoiceOrder(node).forEach((i, shownIdx) => {
            const c = node.choices[i];
            // Show the answers the way the partner sees them
            const label = interpolate(c.replyPreview || choiceTextFor(node, i), partner);
            const short = label.length > 62 ? label.slice(0, 60) + '...' : label;
            const b = richEl('button', 'tt-predict-btn', `${shownIdx + 1}. ${short}`);
            b.type = 'button';
            b.addEventListener('click', () => {
                box.remove();
                onDone(i);
            });
            btns.appendChild(b);
        });
        box.appendChild(btns);
        parentEl.appendChild(box);
    }

    function maybeAdvanceLiveTogether() {
        if (liveSession.role !== 'host') return;
        if (!liveSession.readyA || !liveSession.readyB) {
            if (liveSession.pendingNode) {
                Live.send('sync_state', buildSyncPayload(liveSession.pendingNode.id));
            }
            renderLiveSceneState();
            return;
        }
        advanceSequence();
    }

    function handleLivePick(node, idx, card, choicesWrap, _turnPrompt, extra) {
        const existingMyLock = liveSession.role === 'host' ? liveSession.lockA : liveSession.lockB;
        if (existingMyLock) return;
        flushChatTyping(node);
        choicesWrap.querySelectorAll('button').forEach((b) => {
            b.disabled = true;
            if (Number(b.dataset.origIdx) === idx && !node.slider) {
                b.classList.add('selected');
                const key = b.querySelector('.tt-choice-key');
                if (key) key.innerHTML = '<i class="fas fa-check"></i>';
            }
        });

        const finalizeMyLock = (predIdx) => {
            const myLock = {
                choiceIndex: idx,
                sliderVal: (extra && typeof extra.sliderVal === 'number') ? extra.sliderVal : null,
                prediction: (typeof predIdx === 'number' && predIdx >= 0) ? predIdx : null
            };
            if (liveSession.role === 'host') liveSession.lockA = myLock;
            else liveSession.lockB = myLock;
            sendMyLiveLock(node.id);
            if (liveSession.role === 'host' && liveSession.lockA && liveSession.lockB && !liveSession.revealed) {
                hostScoreAndBroadcast(node);
            } else {
                announce('Your answer is locked');
                renderLiveSceneState();
            }
        };

        if (node.predict && !node.slider) {
            renderPredictStep(node, card, liveSession.role === 'host' ? 'b' : 'a', (predIdx) => finalizeMyLock(predIdx));
        } else {
            finalizeMyLock(-1);
        }
    }

    function renderLiveSceneState() {
        const node = liveSession.pendingNode;
        const card = liveSession.pendingCard;
        const choicesWrap = liveSession.pendingChoices;
        if (!node || !card || !choicesWrap) return;

        if (!card.querySelector('#tt-live-scene-marker')) {
            const marker = el('span', '');
            marker.id = 'tt-live-scene-marker';
            marker.hidden = true;
            card.appendChild(marker);
        }

        const myLock = liveSession.role === 'host' ? liveSession.lockA : liveSession.lockB;
        const myReady = liveSession.role === 'host' ? liveSession.readyA : liveSession.readyB;
        const partnerName = liveSession.role === 'host' ? state.cast.b.name : state.cast.a.name;

        const oldWait = card.querySelector('#tt-live-wait');
        if (oldWait) oldWait.remove();

        if (!liveSession.revealed) {
            if (myLock) {
                choicesWrap.querySelectorAll('button').forEach((b) => {
                    b.disabled = true;
                    if (Number(b.dataset.origIdx) === myLock.choiceIndex && !node.slider) {
                        b.classList.add('selected');
                        const key = b.querySelector('.tt-choice-key');
                        if (key) key.innerHTML = '<i class="fas fa-check"></i>';
                    }
                });
                const waitNote = el('div', 'tt-meta-line', `Locked in! Waiting for ${partnerName} to choose...`);
                waitNote.id = 'tt-live-wait';
                waitNote.style.marginTop = '0.9rem';
                card.appendChild(waitNote);
            }
            return;
        }

        // Revealed state (idempotent: only draw once)
        if (card.querySelector('.tt-reveal-grid')) {
            const readyBtn = card.querySelector('#tt-live-next-ready-btn');
            if (readyBtn && myReady) {
                readyBtn.disabled = true;
                readyBtn.textContent = `Waiting for ${partnerName}...`;
            }
            return;
        }

        const rn = state.resolvedNode;
        const pickA = (rn && typeof rn.pickA === 'number') ? rn.pickA : (liveSession.lockA && liveSession.lockA.choiceIndex);
        const pickB = (rn && typeof rn.pickB === 'number') ? rn.pickB : (liveSession.lockB && liveSession.lockB.choiceIndex);
        if (!Number.isInteger(pickA) || !Number.isInteger(pickB)) return;

        const aligned = rn ? Boolean(rn.aligned) : isSameMove(node, pickA, pickB);
        const chosenIdx = (rn && typeof rn.chosenIdx === 'number') ? rn.chosenIdx : pickA;
        const chosen = node.choices[chosenIdx] || node.choices[pickA];
        const sA = rn ? rn.sliderA : (liveSession.lockA && liveSession.lockA.sliderVal);
        const sB = rn ? rn.sliderB : (liveSession.lockB && liveSession.lockB.sliderVal);
        const mindHitA = rn ? Boolean(rn.mindHitA) : false;
        const mindHitB = rn ? Boolean(rn.mindHitB) : false;

        choicesWrap.innerHTML = '';
        if (node.slider && sA !== null && sA !== undefined && sB !== null && sB !== undefined) {
            appendSliderReveal(card, node.slider, sA, sB);
        }
        card.appendChild(buildVerdict(aligned, true));
        const rev = el('div', 'tt-reveal-grid');
        const cA = el('div', `tt-reveal-card ${aligned ? 'match' : ''}`);
        cA.appendChild(faceEl('a', aligned ? 'happy' : 'wow'));
        cA.appendChild(el('small', 'notranslate', state.cast.a.name));
        cA.appendChild(richEl('div', '', interpolate(choiceTextFor(node, pickA), 'a')));
        const cB = el('div', `tt-reveal-card ${aligned ? 'match' : ''}`);
        cB.appendChild(faceEl('b', aligned ? 'happy' : 'wow'));
        cB.appendChild(el('small', 'notranslate', state.cast.b.name));
        cB.appendChild(richEl('div', '', interpolate(choiceTextFor(node, pickB), 'b')));
        rev.appendChild(cA);
        rev.appendChild(cB);
        card.appendChild(rev);

        const rx = el('div', 'tt-reaction-box');
        const rxTitle = el('strong', '');
        rxTitle.appendChild(el('i', aligned ? 'fas fa-star' : 'fas fa-comments'));
        rxTitle.appendChild(document.createTextNode(aligned ? ' You think alike' : ' Both answers shape your story'));
        if (aligned && state.couch.streak >= 2) {
            const stPill = el('span', 'tt-streak-pill');
            stPill.appendChild(el('i', 'fas fa-fire'));
            stPill.appendChild(document.createTextNode(` ${state.couch.streak} in a row`));
            rxTitle.appendChild(stPill);
        }
        if (mindHitA) {
            const mrA = el('span', 'tt-mind-reader-pill');
            mrA.appendChild(el('i', 'fas fa-brain'));
            mrA.appendChild(document.createTextNode(` ${state.cast.a.name}: Mind Reader!`));
            rxTitle.appendChild(mrA);
        }
        if (mindHitA || mindHitB) sound('guess');
        if (mindHitB) {
            const mrB = el('span', 'tt-mind-reader-pill');
            mrB.appendChild(el('i', 'fas fa-brain'));
            mrB.appendChild(document.createTextNode(` ${state.cast.b.name}: Mind Reader!`));
            rxTitle.appendChild(mrB);
        }
        rx.appendChild(rxTitle);
        const mw = buildMeterWords(state.lastDelta);
        if (mw) rx.appendChild(mw);
        appendReactions(rx, node, pickA, pickB);
        card.appendChild(rx);
        if (!aligned) appendTalkBox(card, node);

        const readyFooter = el('div', 'tt-thumb-footer');
        const readyBtn = el('button', 'tt-btn tt-btn-primary', myReady ? `Waiting for ${partnerName}...` : nextButtonText('Next question'));
        readyBtn.type = 'button';
        readyBtn.id = 'tt-live-next-ready-btn';
        readyBtn.disabled = Boolean(myReady);
        readyBtn.addEventListener('click', () => {
            if (liveSession.role === 'host') {
                if (liveSession.readyA) return;
                liveSession.readyA = true;
            } else {
                if (liveSession.readyB) return;
                liveSession.readyB = true;
            }
            readyBtn.disabled = true;
            readyBtn.textContent = `Waiting for ${partnerName}...`;
            sendMyLiveReady(node.id);
            if (liveSession.role === 'host') maybeAdvanceLiveTogether();
        });
        readyFooter.appendChild(readyBtn);
        card.appendChild(readyFooter);
        foldAndFocusReaction(card, rx);
        announce('Both answers are open');
    }

    function handleSoloChoice(node, idx, card, choicesWrap, extra) {
        flushChatTyping(node);
        clearTimers();
        choiceLocked = true;
        state.undoSnapshot = JSON.parse(JSON.stringify({
            sequenceIndex: state.sequenceIndex,
            currentNodeId: state.currentNodeId,
            meters: state.meters,
            flags: state.flags,
            keepsakes: state.keepsakes,
            badges: state.badges,
            boldPicks: state.boldPicks || 0
        }));
        state.undoAllowed = true;

        const choice = node.choices[idx];
        applyScoreForNode(node, [choice.delta || {}]);
        applyChoiceEffects(choice);
        if (state.mode === 'solo' && !state.isPracticeRun) {
            if (!state.soloPicks || typeof state.soloPicks !== 'object') state.soloPicks = {};
            state.soloPicks[node.id] = idx;
        }
        finalizeNode(node);
        state.resolvedNode = {
            nodeId: node.id,
            mode: 'solo',
            choiceIdx: idx,
            timedOut: false
        };
        persist();
        updateHUD();

        choicesWrap.querySelectorAll('button').forEach((b) => {
            b.disabled = true;
            if (Number(b.dataset.origIdx) === idx && !node.slider) {
                b.classList.add('selected');
                const key = b.querySelector('.tt-choice-key');
                if (key) key.innerHTML = '<i class="fas fa-check"></i>';
            } else {
                b.classList.add('faded');
            }
        });

        const showReaction = () => {
            sound('answer', 0.15);
            const rx = el('div', 'tt-reaction-box');
            const mw = buildMeterWords(state.lastDelta);
            if (mw) rx.appendChild(mw);
            const rxHead = el('strong', '', 'Moment after');
            const postTags = buildChoiceTagRow(choice);
            rx.appendChild(rxHead);
            if (postTags) rx.appendChild(postTags);
            rx.appendChild(richEl('span', '', interpolate(choiceReactionFor(node, idx))));
            card.appendChild(rx);

            const nextFooter = el('div', 'tt-thumb-footer');
            const nextBtn = el('button', 'tt-btn tt-btn-primary', nextButtonText('Continue'));
            nextBtn.type = 'button';
            nextBtn.addEventListener('click', advanceSequence);
            nextFooter.appendChild(nextBtn);
            card.appendChild(nextFooter);
            foldAndFocusReaction(card, rx);
            announce('Both answers are open');
        };

        if (node.chatDraft && extra && extra.chatCardEl) {
            choicesWrap.innerHTML = '';
            const sentWrap = el('div', 'tt-chat-sent-wrap');
            sentWrap.appendChild(el('div', 'tt-chat-sent-bubble', extra.draftPreview || interpolate(choice.text)));
            const receipt = el('div', 'tt-chat-receipt');
            receipt.appendChild(el('i', 'fas fa-check'));
            receipt.appendChild(document.createTextNode(' Sending...'));
            sentWrap.appendChild(receipt);
            extra.chatCardEl.appendChild(sentWrap);
            setTimeout(() => {
                receipt.innerHTML = '';
                receipt.appendChild(el('i', 'fas fa-check-double'));
                receipt.appendChild(document.createTextNode(' Read'));
                sound('message');
            }, 520);
            showReaction();
        } else {
            showReaction();
        }
    }

    function handleCouchPick(node, idx, card, choicesWrap, turnPrompt, extra) {
        if (state.couch.pickA === null) {
            state.couch.nodeId = node.id;
            state.couch.pickA = idx;
            if (extra && typeof extra.sliderVal === 'number') state.couch.sliderA = extra.sliderVal;
            const flipToPartnerB = () => {
                if (document.activeElement && typeof document.activeElement.blur === 'function') {
                    document.activeElement.blur();
                }
                state.couch.handedOver = true;
                handedOverAt = Date.now();
                persist();
                sound('pass');
                renderNode(node.id, true);
                window.scrollTo({ top: 0, behavior: 'auto' });
                announce(`Your answer is locked. Pass the phone to ${state.cast.b.name}`);
            };
            if (node.predict && !node.slider) {
                choicesWrap.querySelectorAll('button').forEach(b => b.disabled = true);
                renderPredictStep(node, card, 'b', (predIdx) => {
                    state.couch.predictA = predIdx;
                    flipToPartnerB();
                });
            } else {
                flipToPartnerB();
            }
            return;
        }

        // Reveal both choices
        const finishCouchReveal = () => {
            state.couch.syncTotal++;
            const aligned = isSameMove(node, state.couch.pickA, state.couch.pickB);
            if (aligned) {
                state.couch.syncMatches++;
                state.couch.streak = (state.couch.streak || 0) + 1;
            } else {
                state.couch.streak = 0;
            }
            const mindHitA = state.couch.predictA !== null && state.couch.predictA === state.couch.pickB;
            const mindHitB = state.couch.predictB !== null && state.couch.predictB === state.couch.pickA;
            if (mindHitA) {
                state.couch.mindReader = (state.couch.mindReader || 0) + 1;
                state.couch.mindReaderA = (state.couch.mindReaderA || 0) + 1;
            }
            if (mindHitB) {
                state.couch.mindReader = (state.couch.mindReader || 0) + 1;
                state.couch.mindReaderB = (state.couch.mindReaderB || 0) + 1;
            }
            const choiceA = node.choices[state.couch.pickA];
            const choiceB = node.choices[state.couch.pickB];
            applyScoreForNode(node, [choiceA.delta || {}, choiceB.delta || {}]);
            recordFlagsBy(node, state.couch.pickA, state.couch.pickB);
            if (choiceA.flag) Object.assign(state.flags, choiceA.flag);
            if (choiceB.flag) Object.assign(state.flags, choiceB.flag);
            if (choiceA.tone === 'Bold' || choiceA.risk === true || choiceB.tone === 'Bold' || choiceB.risk === true) {
                state.boldPicks = (state.boldPicks || 0) + 1;
            }
            [choiceA, choiceB].forEach((c) => {
                if (c.badge && !state.badges.includes(c.badge)) {
                    state.badges.push(c.badge);
                    const bDef = Data.BADGES[c.badge];
                    if (bDef) showBadgeRibbon(bDef.label);
                }
            });
            const chosenIdx = state.couch.pickA;
            const chosen = node.choices[chosenIdx];
            finalizeNode(node);
            state.resolvedNode = {
                nodeId: node.id,
                mode: 'couch',
                pickA: state.couch.pickA,
                pickB: state.couch.pickB,
                sliderA: state.couch.sliderA,
                sliderB: state.couch.sliderB,
                aligned,
                mindHitA,
                mindHitB,
                chosenIdx,
                timedOut: false
            };
            persist();
            updateHUD();

            choicesWrap.innerHTML = '';
            if (node.slider && state.couch.sliderA !== null && state.couch.sliderB !== null) {
                appendSliderReveal(card, node.slider, state.couch.sliderA, state.couch.sliderB);
            }
            card.appendChild(buildVerdict(aligned, true));
            const rev = el('div', 'tt-reveal-grid');
            const cA = el('div', `tt-reveal-card ${aligned ? 'match' : ''}`);
            cA.appendChild(faceEl('a', aligned ? 'happy' : 'wow'));
        cA.appendChild(el('small', 'notranslate', state.cast.a.name));
            cA.appendChild(richEl('div', '', interpolate(choiceTextFor(node, state.couch.pickA), 'a')));
            const cB = el('div', `tt-reveal-card ${aligned ? 'match' : ''}`);
            cB.appendChild(faceEl('b', aligned ? 'happy' : 'wow'));
        cB.appendChild(el('small', 'notranslate', state.cast.b.name));
            cB.appendChild(richEl('div', '', interpolate(choiceTextFor(node, state.couch.pickB), 'b')));
            rev.appendChild(cA);
            rev.appendChild(cB);
            card.appendChild(rev);

            const rx = el('div', 'tt-reaction-box');
            const rxTitle = el('strong', '');
            rxTitle.appendChild(el('i', aligned ? 'fas fa-star' : 'fas fa-comments'));
            rxTitle.appendChild(document.createTextNode(aligned ? ' You think alike' : ' Both answers shape your story'));
            if (aligned && state.couch.streak >= 2) {
                const stPill = el('span', 'tt-streak-pill');
                stPill.appendChild(el('i', 'fas fa-fire'));
                stPill.appendChild(document.createTextNode(` ${state.couch.streak} in a row`));
                rxTitle.appendChild(stPill);
            }
            if (mindHitA) {
                const mrA = el('span', 'tt-mind-reader-pill');
                mrA.appendChild(el('i', 'fas fa-brain'));
                mrA.appendChild(document.createTextNode(` ${state.cast.a.name}: Mind Reader!`));
                rxTitle.appendChild(mrA);
            }
            if (mindHitA || mindHitB) sound('guess');
            if (mindHitB) {
                const mrB = el('span', 'tt-mind-reader-pill');
                mrB.appendChild(el('i', 'fas fa-brain'));
                mrB.appendChild(document.createTextNode(` ${state.cast.b.name}: Mind Reader!`));
                rxTitle.appendChild(mrB);
            }
            rx.appendChild(rxTitle);
            const mw = buildMeterWords(state.lastDelta);
            if (mw) rx.appendChild(mw);
            appendReactions(rx, node, state.couch.pickA, state.couch.pickB);
            card.appendChild(rx);
            if (!aligned) appendTalkBox(card, node);

            const nextFooter = el('div', 'tt-thumb-footer');
            const nextBtn = el('button', 'tt-btn tt-btn-primary', nextButtonText('Continue'));
            nextBtn.type = 'button';
            nextBtn.addEventListener('click', advanceSequence);
            nextFooter.appendChild(nextBtn);
            card.appendChild(nextFooter);
            foldAndFocusReaction(card, rx);
            announce('Both answers are open');
        };

        state.couch.pickB = idx;
        if (extra && typeof extra.sliderVal === 'number') state.couch.sliderB = extra.sliderVal;
        if (node.predict && !node.slider) {
            choicesWrap.querySelectorAll('button').forEach(b => b.disabled = true);
            renderPredictStep(node, card, 'a', (predIdx) => {
                state.couch.predictB = predIdx;
                finishCouchReveal();
            });
        } else {
            finishCouchReveal();
        }
    }

    function computeEndingId() {
        if (Data.SCORING && Data.SCORING.pickEnding) {
            return Data.SCORING.pickEnding(
                state.meters,
                state.boldPicks || 0,
                state.flags.relocation_choice === 'bridge_plan'
            );
        }
        return 'bridge_builders';
    }

    function fitWrappedText(ctx, text, maxWidth, startSize, minSize, lineHeightRatio, weight, family, maxLines) {
        const str = String(text || '').replace(/\s+/g, ' ').trim();
        const wrapAtSize = (size) => {
            ctx.font = `${weight} ${size}px ${family}`;
            if (!str) return [''];
            const words = str.split(' ');
            const lines = [];
            let cur = '';
            const pushWord = (word) => {
                if (ctx.measureText(word).width <= maxWidth) {
                    if (!cur) { cur = word; return; }
                    const test = `${cur} ${word}`;
                    if (ctx.measureText(test).width <= maxWidth) {
                        cur = test;
                    } else {
                        lines.push(cur);
                        cur = word;
                    }
                    return;
                }
                if (cur) { lines.push(cur); cur = ''; }
                let chunk = '';
                for (const ch of Array.from(word)) {
                    if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
                        lines.push(chunk);
                        chunk = ch;
                    } else {
                        chunk += ch;
                    }
                }
                cur = chunk;
            };
            words.forEach(pushWord);
            if (cur) lines.push(cur);
            return lines;
        };

        for (let size = startSize; size >= minSize; size -= 2) {
            const lines = wrapAtSize(size);
            if (lines.length <= maxLines) {
                return { size, lineHeight: Math.round(size * lineHeightRatio), lines };
            }
        }
        const finalLines = wrapAtSize(minSize).slice(0, maxLines);
        if (finalLines.length === maxLines) {
            let last = finalLines[maxLines - 1];
            ctx.font = `${weight} ${minSize}px ${family}`;
            while (last.length > 1 && ctx.measureText(last + '...').width > maxWidth) {
                last = last.slice(0, -1);
            }
            if (wrapAtSize(minSize).length > maxLines) {
                finalLines[maxLines - 1] = last.trimEnd() + '...';
            }
        }
        return { size: minSize, lineHeight: Math.round(minSize * lineHeightRatio), lines: finalLines };
    }

    // Turns one of our own drawings into a picture for the canvas
    async function svgToImage(svg, width, height, attrs) {
        const clone = svg.cloneNode(true);
        Object.entries(Object.assign({ width: String(width), height: String(height), xmlns: 'http://www.w3.org/2000/svg' }, attrs)).forEach(([k, v]) => clone.setAttribute(k, v));
        const styleEl = document.createElementNS('http://www.w3.org/2000/svg', 'style');
        const ttaStyle = document.getElementById('tta-style');
        styleEl.textContent = `${ttaStyle ? ttaStyle.textContent : ''}\n*, *::before, *::after { animation: none !important; transition: none !important; }`;
        clone.insertBefore(styleEl, clone.firstChild);
        const img = new Image();
        await new Promise((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error('SVG took too long')), 4000);
            img.onload = () => { clearTimeout(timer); resolve(); };
            img.onerror = () => { clearTimeout(timer); reject(new Error('SVG image load failed')); };
            // A data address works in every browser; older iPhones block a canvas that used a blob picture
            img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(clone))}`;
        });
        return img;
    }

    async function faceImage(look, side) {
        try {
            const host = document.createElement('div');
            host.innerHTML = window.TwoTablesArt.face(cleanLook(look, side), 'happy', side);
            return await svgToImage(host.querySelector('svg'), 240, 240, { class: 'tta-face', 'data-mood': 'happy' });
        } catch (e) {
            return null;
        }
    }

    async function renderArtImageForCard(endingId, run) {
        if (!window.TwoTablesArt || typeof window.TwoTablesArt.create !== 'function') return null;
        const tempHost = document.createElement('div');
        try {
            const tempArt = window.TwoTablesArt.create(tempHost);
            const tableState = artStateForEnding(endingId);
            tempArt.update({
                countryA: cultureKeyFor(run.cast.a.country),
                countryB: cultureKeyFor(run.cast.b.country),
                lookA: cleanLook(run.cast.a.look, 'a'),
                lookB: shownLookB(run.cast),
                moodA: 'happy',
                moodB: 'happy',
                state: tableState,
                light: 'party',
                keepsakes: Array.isArray(run.keepsakes) ? run.keepsakes : []
            });
            const origSvg = tempArt.el && tempArt.el.querySelector('svg');
            if (!origSvg) return null;
            return await svgToImage(origSvg, 1080, 476, { class: 'tta', 'data-state': tableState, 'data-light': 'party' });
        } catch (e) {
            return null;
        } finally {
            tempHost.remove();
        }
    }

    function canSharePngFiles() {
        try {
            if (typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function' || typeof File !== 'function') {
                return false;
            }
            const probe = new File([new Uint8Array([137, 80, 78, 71])], 'probe.png', { type: 'image/png' });
            return navigator.canShare({ files: [probe] });
        } catch (e) {
            return false;
        }
    }

    // Every answered question as text for the picture. "hidden" has no names in it
    function answersForCard(seq, picks, isPair, cast) {
        const read = (names) => {
            const keep = state.cast;
            state.cast = { a: Object.assign({}, cast.a, names && { name: names }), b: Object.assign({}, cast.b, names && { name: names }) };
            try {
                return seq.map((id) => {
                    const n = Data.NODES[id];
                    const raw = picks[id];
                    const pick = isPair ? raw : { a: raw };
                    if (!n || !pick || !n.choices[pick.a] || (isPair && !n.choices[pick.b])) return null;
                    const story = resolveNodeVariant(n).paragraphs.join(' ') + (n.chat && !n.chatDraft ? ` "${n.chat.text}"` : '');
                    return {
                        id,
                        topic: n.category,
                        serious: Boolean(n.life),
                        story: interpolate(story, 'a'),
                        chat: n.chat && n.chatDraft ? interpolate(n.chat.text, 'a') : '',
                        ask: interpolate(n.question, 'a'),
                        a: interpolate(choiceTextFor(n, pick.a), 'a'),
                        b: isPair ? interpolate(choiceTextFor(n, pick.b), 'b') : '',
                        same: isPair && isSameMove(n, pick.a, pick.b)
                    };
                }).filter(Boolean);
            } finally {
                state.cast = keep;
            }
        };
        return { named: read(''), hidden: read('my partner') };
    }

    // A funny, harmless question for the picture: never exes, religion or family problems
    function bestAnswerForCard(list) {
        const fun = ['lifestyle', 'love', 'money', 'work', 'opener', 'finale', 'family', 'social', 'future'];
        const score = (x) => (fun.includes(x.topic) ? 10 - fun.indexOf(x.topic) : -20) - (x.serious ? 30 : 0) + (x.same ? 0 : 12) - x.story.length / 60;
        const best = list.slice().sort((x, y) => score(y) - score(x))[0];
        return best && score(best) > -5 ? best : null;
    }

    // The picture to save or share. format: 'story' 1080 x 1920, 'post' 1080 x 1350, 'all' = every answer, as long as needed
    async function drawResultPicture(ending, run, answers, opts) {
        const format = opts.format;
        const hide = Boolean(opts.hideNames);
        const HEAD = '"Baloo 2", Outfit, sans-serif';
        const SANS = 'Outfit, sans-serif';
        const C = { night: '#1D2247', panel: '#2B3163', yellow: '#FFC83D', ink: '#1D2140', white: '#FFFFFF', soft: '#C5CBEA', blue: '#2B60D6', pink: '#C72C63', green: '#1C7D4C' };
        // Ask for every font by name: a font that only the picture uses is not loaded by the page
        if (document.fonts && document.fonts.load) {
            try {
                await Promise.race([
                    Promise.all([`800 60px ${HEAD}`, `500 40px ${SANS}`, `600 40px ${SANS}`].map(f => document.fonts.load(f))),
                    new Promise(resolve => setTimeout(resolve, 3000))
                ]);
            } catch (e) {}
        }
        const isPair = (run.mode === 'couch' || run.mode === 'live') && answers.named.some(x => x.b);
        const list = hide ? answers.hidden : answers.named;
        const [art, faceA, faceB] = await Promise.all([renderArtImageForCard(ending.id, run), faceImage(run.cast.a.look, 'a'), faceImage(shownLookB(run.cast), 'b')]);
        const sameCountry = run.cast.a.country.trim().toLowerCase() === run.cast.b.country.trim().toLowerCase();
        const whoA = !hide ? run.cast.a.name : (sameCountry ? 'One' : run.cast.a.country);
        const whoB = !hide ? run.cast.b.name : (sameCountry ? 'The other' : run.cast.b.country);
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const W = 1080;
        const box = (x, y, w, h, radius, color) => {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.moveTo(x + radius, y);
            ctx.arcTo(x + w, y, x + w, y + h, radius);
            ctx.arcTo(x + w, y + h, x, y + h, radius);
            ctx.arcTo(x, y + h, x, y, radius);
            ctx.arcTo(x, y, x + w, y, radius);
            ctx.closePath();
            ctx.fill();
        };
        const fit = (text, width, size, min, weight, family, lines) => Object.assign(fitWrappedText(ctx, text, width, size, min, 1.2, weight, family, lines), { weight, family });
        const tall = (t) => t.lines.length * t.lineHeight;
        const write = (t, x, y, color, align) => {
            ctx.fillStyle = color;
            ctx.textAlign = align || 'center';
            ctx.font = `${t.weight} ${t.size}px ${t.family}`;
            t.lines.forEach((line, i) => ctx.fillText(line, x, y + (i + 0.8) * t.lineHeight));
            return y + tall(t);
        };
        const face = (img, x, y, size, color) => {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
            ctx.fill();
            if (!img) return;
            ctx.save();
            ctx.clip();
            ctx.drawImage(img, x, y, size, size);
            ctx.restore();
        };
        const agreed = list.filter(x => x.same).length;
        const title = fit(ending.title, 900, 86, 56, 800, HEAD, 1);
        const names = fit(hide ? (sameCountry ? run.cast.a.country : `${run.cast.a.country} + ${run.cast.b.country}`) : `${run.cast.a.name} + ${run.cast.b.name}`, 940, 60, 34, 800, HEAD, 1);
        const lands = hide || sameCountry ? null : fit(`${run.cast.a.country} + ${run.cast.b.country}`, 940, 36, 30, 600, SANS, 1);
        const tagline = fit(ending.tagline, 900, 42, 34, 500, SANS, 2);

        // The picture of the room with the result on a yellow stamp
        const header = (artTop, artH) => {
            ctx.fillStyle = C.night;
            ctx.fillRect(0, 0, W, canvas.height);
            if (art) {
                ctx.fillStyle = '#E9B4AC';
                ctx.fillRect(0, 0, W, artTop + 2);
                // The room keeps its shape: when there is less space, only the empty wall on top is cut off
                ctx.drawImage(art, 0, 0, art.width, art.height, 0, artTop + artH - 476, W, 476);
            }
            const h = tall(title) + 36;
            const y = artTop + artH - 34;
            ctx.font = `800 ${title.size}px ${HEAD}`;
            const w = Math.max(...title.lines.map(l => ctx.measureText(l).width)) + 90;
            ctx.save();
            ctx.translate(W / 2, y + h / 2);
            ctx.rotate(-0.035);
            box(-w / 2, -h / 2, w, h, 34, C.yellow);
            write(title, 0, -h / 2 + 20, C.ink);
            ctx.restore();
            return y + h + 26;
        };
        const footer = (y) => {
            write(fit(isPair ? 'And you two?' : 'And you?', 900, 62, 62, 800, HEAD, 1), W / 2, y, C.yellow);
            write(fit('Play free: yatramore.com/intercultural-couple-game', 980, 38, 30, 600, SANS, 1), W / 2, y + 78, C.white);
        };
        const heading = (y) => {
            y = write(names, W / 2, y, C.white);
            return lands ? write(lands, W / 2, y, C.soft) : y;
        };
        const score = (y) => {
            y = write(fit(agreed === list.length ? `Same answer ${agreed} of ${list.length} times!` : `Same answer: ${agreed} of ${list.length}`, 900, 46, 46, 800, HEAD, 1), W / 2, y, C.yellow);
            const step = Math.min(56, 900 / list.length);
            list.forEach((x, i) => {
                ctx.beginPath();
                ctx.arc(W / 2 + (i - (list.length - 1) / 2) * step, y + 24, 15, 0, Math.PI * 2);
                ctx.fillStyle = x.same ? C.yellow : '#535C9C';
                ctx.fill();
            });
            return y + 50;
        };

        if (format === 'all') {
            const rows = list.map((x) => {
                const width = isPair && !x.same ? 440 : 900;
                return {
                    x,
                    story: fit(x.chat ? `${x.story} "${x.chat}"` : x.story, 920, 32, 30, 500, SANS, 5),
                    ask: fit(x.ask, 920, 38, 36, 800, HEAD, 2),
                    a: fit(x.same ? `Same answer: ${x.a}` : (isPair ? `${whoA}: ${x.a}` : x.a), width - 40, 32, 28, 600, SANS, 5),
                    b: isPair && !x.same ? fit(`${whoB}: ${x.b}`, width - 40, 32, 28, 600, SANS, 5) : null
                };
            });
            const rowH = (q) => tall(q.story) + tall(q.ask) + Math.max(tall(q.a), q.b ? tall(q.b) : 0) + 98;
            const top = 476 + tall(title) + 28 + tall(names) + (lands ? tall(lands) : 0) + (isPair ? 125 : 20) + 20;
            canvas.width = W;
            canvas.height = Math.ceil(top + rows.reduce((n, q) => n + rowH(q) + 22, 0) + 190);
            let y = heading(header(0, 476));
            if (isPair) y = score(y + 14);
            y = top;
            rows.forEach((q) => {
                const h = rowH(q);
                box(50, y, W - 100, h, 28, C.panel);
                let at = write(q.story, 80, y + 20, C.white, 'left');
                at = write(q.ask, 80, at + 4, C.yellow, 'left') + 12;
                const tileH = Math.max(tall(q.a), q.b ? tall(q.b) : 0) + 32;
                box(80, at, q.b ? 445 : 920, tileH, 20, q.x.same ? C.green : C.blue);
                write(q.a, 100, at + 16, C.white, 'left');
                if (q.b) {
                    box(555, at, 445, tileH, 20, C.pink);
                    write(q.b, 575, at + 16, C.white, 'left');
                }
                y += h + 22;
            });
            footer(y + 14);
        } else {
            const isStory = format === 'story';
            canvas.width = W;
            canvas.height = isStory ? 1920 : 1350;
            const best = bestAnswerForCard(list);
            // Apps cover the top and the bottom of a story, so nothing important is there
            const artTop = isStory ? 140 : 0;
            const artH = isStory ? 476 : 400;
            const end = isStory ? 1530 : 1190;
            let y = heading(header(artTop, artH));
            if (isStory || !best) y = write(tagline, W / 2, y + 10, C.white);
            if (isPair) y = score(y + 14);
            if (best) {
                const story = best.chat ? `${best.story} "${best.chat}"` : best.story;
                let room = end - y - 24;
                let q;
                for (let size = isStory ? 50 : 42; size >= 20; size -= 2) {
                    const half = isPair && !best.same;
                    q = {
                        story: fit(story, 880, size, size, 500, SANS, 9),
                        ask: fit(best.ask, 880, size + 8, size + 8, 800, HEAD, 3),
                        a: fit(best.a, half ? 380 : 760, size, size, 600, SANS, 7),
                        b: half ? fit(best.b, 380, size, size, 600, SANS, 7) : null
                    };
                    q.tile = Math.max(tall(q.a), q.b ? tall(q.b) : 0) + (isPair ? 152 : 44);
                    q.h = tall(q.story) + tall(q.ask) + q.tile + 78;
                    if (q.h <= room) break;
                }
                const py = y + 24 + Math.max(0, (room - q.h) / 2);
                box(60, py, W - 120, q.h, 36, C.panel);
                let at = write(q.story, W / 2, py + 26, C.white);
                at = write(q.ask, W / 2, at + 6, C.yellow) + 18;
                const tile = (x, w, color, text, faces, who) => {
                    box(x, at, w, q.tile, 28, color);
                    let ty = at + 18;
                    if (isPair) {
                        const size = 72;
                        faces.forEach((f, i) => face(f[0], x + w / 2 - (faces.length * size) / 2 + i * size, ty, size, f[1]));
                        ty += size + 2;
                        ty = write(fit(who, w - 40, 34, 24, 800, HEAD, 1), x + w / 2, ty, C.white) + 2;
                    } else ty = at + 22;
                    write(text, x + w / 2, ty, C.white);
                };
                if (q.b) {
                    tile(90, 440, C.blue, q.a, [[faceA, '#FFE08A']], whoA);
                    tile(550, 440, C.pink, q.b, [[faceB, '#A8E6CF']], whoB);
                } else if (isPair) tile(90, 900, C.green, q.a, [[faceA, '#FFE08A'], [faceB, '#A8E6CF']], 'Both of us');
                else tile(90, 900, C.blue, q.a);
            }
            footer(end + (isStory ? 20 : 14));
        }
        return new Promise((resolve, reject) => {
            canvas.toBlob(b => (b ? resolve(b) : reject(new Error('no picture'))), 'image/png');
        });
    }

    // Save or share: the players see the picture first, then choose
    function openResultSheet(ending, run, answers) {
        const old = document.getElementById('tt-result-sheet');
        if (old) old.remove();
        const before = document.activeElement;
        const isPair = run.mode === 'couch' || run.mode === 'live';
        const isApple = /iPhone|iPad|iPod/i.test(navigator.userAgent || '') || (/Mac/i.test(navigator.platform || '') && navigator.maxTouchPoints > 1);
        const isPhone = isApple || /Android/i.test(navigator.userAgent || '');
        // Only phones: the share window of a computer often has no useful app in it
        const canShare = isPhone && canSharePngFiles();
        const canCopy = !isPhone && Boolean(window.ClipboardItem && navigator.clipboard && navigator.clipboard.write);
        // Always the public address, also when the game is tested on a computer
        const canonical = document.querySelector('link[rel="canonical"]');
        const link = canonical ? canonical.href : `${location.origin}${location.pathname}`;
        const agreed = answers.named.filter(x => x.same).length;
        const text = isPair
            ? `We are "${ending.title}"! Same answer: ${agreed} of ${answers.named.length}. And you two?`
            : `I got "${ending.title}" in this couple game. And you?`;
        const back = el('div', 'tt-modal-backdrop tt-sheet-back');
        back.id = 'tt-result-sheet';
        const box = el('div', 'tt-modal tt-sheet');
        box.setAttribute('role', 'dialog');
        box.setAttribute('aria-modal', 'true');
        box.setAttribute('aria-labelledby', 'tt-sheet-title');
        const head = el('div', 'tt-modal-head');
        const h = el('h2', '', 'Your picture');
        h.id = 'tt-sheet-title';
        const x = el('button', 'tt-modal-close', '\u00D7');
        x.type = 'button';
        x.setAttribute('aria-label', 'Close');
        head.appendChild(h);
        head.appendChild(x);
        box.appendChild(head);

        const view = el('div', 'tt-sheet-view');
        const img = document.createElement('img');
        img.alt = `Your result: ${ending.title}`;
        img.hidden = true;
        const wait = el('span', 'tt-sheet-wait', 'One moment...');
        view.appendChild(img);
        view.appendChild(wait);
        box.appendChild(view);

        const side = el('div', 'tt-sheet-side');
        const opts = { format: 'story', hideNames: false };
        const tabs = el('div', 'tt-sheet-tabs');
        tabs.setAttribute('role', 'group');
        tabs.setAttribute('aria-label', 'Picture size');
        [['story', 'Story'], ['post', 'Post'], ['all', 'All answers']].forEach(([id, label]) => {
            const b = el('button', 'tt-sheet-tab', label);
            b.type = 'button';
            b.dataset.format = id;
            b.setAttribute('aria-pressed', String(id === opts.format));
            b.addEventListener('click', () => {
                opts.format = id;
                Array.from(tabs.children).forEach((t) => t.setAttribute('aria-pressed', String(t === b)));
                make();
            });
            tabs.appendChild(b);
        });
        side.appendChild(tabs);
        const hideRow = el('label', 'tt-hide-names-row');
        const chk = document.createElement('input');
        chk.type = 'checkbox';
        chk.id = 'tt-hide-names-toggle';
        chk.addEventListener('change', () => { opts.hideNames = chk.checked; make(); });
        hideRow.appendChild(chk);
        hideRow.appendChild(el('span', '', 'Hide our names'));
        side.appendChild(hideRow);

        const main = el('div', 'tt-sheet-main');
        const bigButton = (label, icon, cls, onClick) => {
            const b = el('button', `tt-btn ${cls}`);
            b.type = 'button';
            b.appendChild(el('i', `fas ${icon}`));
            b.appendChild(document.createTextNode(` ${label}`));
            b.addEventListener('click', onClick);
            main.appendChild(b);
            return b;
        };
        const fileName = () => `YatrAmore-${ending.id}-${opts.format}.png`;
        const buttons = [];
        const save = () => {
            if (!blob) return;
            const a = document.createElement('a');
            a.download = fileName();
            a.href = address;
            document.body.appendChild(a);
            a.click();
            a.remove();
            track('story_card_downloaded', { ending: ending.id, format: opts.format });
            showToast('Picture saved!');
            sound('save');
        };
        const share = async () => {
            if (!blob) return;
            try {
                const file = new File([blob], fileName(), { type: 'image/png' });
                await navigator.share({ files: [file], title: 'Two Tables, One Home', text: `${text} ${link}` });
                track('story_card_shared', { ending: ending.id, format: opts.format });
            } catch (err) {
                if (!err || err.name !== 'AbortError') save();
            }
        };
        // On an iPhone only the share window can put a picture into Photos
        if (canShare) buttons.push(bigButton(isApple ? 'Save or share' : 'Share', isApple ? 'fa-arrow-up-from-bracket' : 'fa-share-nodes', 'tt-btn-primary', share));
        if (!canShare || !isApple) buttons.push(bigButton('Save picture', 'fa-download', canShare ? 'tt-btn-outline' : 'tt-btn-primary', save));
        if (canCopy) {
            buttons.push(bigButton('Copy picture', 'fa-copy', 'tt-btn-outline', async () => {
                if (!blob) return;
                try {
                    await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]);
                    track('story_card_copied', { ending: ending.id, format: opts.format });
                    showToast('Picture copied! Now paste it in any chat.');
                    sound('save');
                } catch (e) {
                    save();
                }
            }));
        }
        side.appendChild(main);

        const row = el('div', 'tt-sheet-links');
        const withName = (button, name) => {
            const item = el('span', 'tt-sheet-item');
            item.appendChild(button);
            const small = el('small', '', name);
            small.setAttribute('aria-hidden', 'true');
            item.appendChild(small);
            return item;
        };
        const linkTo = (label, icon, url) => {
            const a = el('a', 'tt-sheet-link');
            a.href = url;
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            a.setAttribute('aria-label', label);
            if (icon) a.appendChild(el('i', icon)); else a.appendChild(el('b', '', 'X'));
            a.addEventListener('click', () => track('result_link_shared', { to: label }));
            row.appendChild(withName(a, label));
        };
        // Instagram does not accept a picture from a website. Phone: save it, then open the Instagram app.
        // Computer: the picture is saved and Instagram opens in a new tab
        const insta = el('button', 'tt-sheet-link');
        insta.type = 'button';
        insta.id = 'tt-share-instagram';
        insta.setAttribute('aria-label', 'Instagram');
        insta.appendChild(el('i', 'fab fa-instagram'));

        const steps = el('div', 'tt-insta-steps');
        const step1 = el('button', 'tt-btn tt-btn-primary', '1. Save the picture');
        step1.type = 'button';
        const step2 = el('a', 'tt-btn tt-btn-outline', '2. Open Instagram');
        const stepBack = el('button', 'tt-insta-back', 'Back');
        stepBack.type = 'button';
        [step1, step2, stepBack].forEach((e) => steps.appendChild(e));
        const instaMode = (on) => {
            box.classList.toggle('is-insta', on);
            step1.className = 'tt-btn tt-btn-primary';
            step2.className = 'tt-btn tt-btn-outline';
            (on ? step1 : insta).focus({ preventScroll: true });
        };
        step1.addEventListener('click', async () => {
            if (!blob) return;
            if (isApple && canShare) {
                try {
                    await navigator.share({ files: [new File([blob], fileName(), { type: 'image/png' })] });
                } catch (err) {
                    if (err && err.name === 'AbortError') return;
                    save();
                }
            } else save();
            step1.className = 'tt-btn tt-btn-outline';
            step2.className = 'tt-btn tt-btn-primary';
        });
        step2.addEventListener('click', () => {
            track('result_link_shared', { to: 'Instagram' });
            // Still here after two seconds: the app is not installed or the browser did not allow it
            setTimeout(() => {
                if (!document.hidden && back.isConnected) showToast('Not open? Open the Instagram app yourself.');
            }, 2000);
        });
        stepBack.addEventListener('click', () => instaMode(false));
        insta.addEventListener('click', () => {
            if (opts.format === 'all') tabs.querySelector('[data-format="story"]').click();
            if (isPhone) { instaMode(true); return; }
            if (!blob) {
                showToast('This picture fits Instagram. Tap Instagram again.');
                return;
            }
            track('result_link_shared', { to: 'Instagram' });
            save();
            window.open('https://www.instagram.com/', '_blank', 'noopener');
            showToast('Picture saved! Add it in Instagram.');
        });
        buttons.push(step1);
        row.appendChild(withName(insta, 'Instagram'));
        linkTo('WhatsApp', 'fab fa-whatsapp', `https://wa.me/?text=${encodeURIComponent(`${text} ${link}`)}`);
        linkTo('Facebook', 'fab fa-facebook-f', `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}`);
        linkTo('X', '', `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(link)}`);
        const copy = el('button', 'tt-sheet-link');
        copy.type = 'button';
        copy.setAttribute('aria-label', 'Copy game link');
        copy.appendChild(el('i', 'fas fa-link'));
        copy.addEventListener('click', async () => {
            try {
                // Only the address: with a text in front, a browser would search for it instead of opening the game
                await navigator.clipboard.writeText(link);
                showToast('Game link copied!');
            } catch (e) {
                window.prompt('Copy this:', link);
            }
        });
        row.appendChild(withName(copy, 'Copy link'));
        side.appendChild(row);
        side.appendChild(steps);
        // Only for apps on an iPhone that cannot save a picture in another way
        const tip = el('p', 'tt-sheet-tip', 'Hold your finger on the picture to save it.');
        tip.hidden = !isApple || canShare;
        side.appendChild(tip);
        box.appendChild(side);
        back.appendChild(box);
        document.body.appendChild(back);

        let blob = null;
        let address = '';
        let turn = 0;
        const make = async () => {
            const mine = ++turn;
            if (opts.format === 'all') box.classList.remove('is-insta');
            // Story opens the story camera, Post opens the normal camera. Both show the photo gallery
            const place = opts.format === 'post' ? 'camera' : 'story-camera';
            step2.href = isApple ? `instagram://${place}`
                : `intent://${place}#Intent;package=com.instagram.android;scheme=instagram;S.browser_fallback_url=${encodeURIComponent('https://www.instagram.com/')};end`;
            view.dataset.format = opts.format;
            blob = null;
            buttons.forEach((b) => { b.disabled = true; });
            wait.textContent = 'One moment...';
            wait.hidden = false;
            img.hidden = true;
            try {
                const made = await drawResultPicture(ending, run, answers, Object.assign({}, opts));
                const url = await new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = () => resolve(reader.result);
                    reader.onerror = reject;
                    reader.readAsDataURL(made);
                });
                if (mine !== turn) return;
                blob = made;
                address = url;
                img.src = url;
                img.hidden = false;
                wait.hidden = true;
                view.dataset.format = opts.format;
                view.scrollTop = 0;
                buttons.forEach((b) => { b.disabled = false; });
            } catch (e) {
                if (mine === turn) wait.textContent = 'The picture did not work. Please close and try again.';
            }
        };
        const close = () => {
            turn++;
            document.removeEventListener('keydown', onKey, true);
            back.remove();
            if (before && before.isConnected) before.focus({ preventScroll: true });
        };
        const onKey = (e) => {
            if (e.key === 'Escape') { e.stopPropagation(); close(); return; }
            if (e.key !== 'Tab') return;
            const list = Array.from(box.querySelectorAll('button:not(:disabled), a[href], input')).filter((e) => e.getClientRects().length);
            const first = list[0];
            const last = list[list.length - 1];
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        };
        document.addEventListener('keydown', onKey, true);
        x.addEventListener('click', close);
        back.addEventListener('click', (e) => { if (e.target === back) close(); });
        h.tabIndex = -1;
        h.focus({ preventScroll: true });
        make();
    }

    // An old result is drawn from its own saved numbers, never from the run in progress
    function renderEnding(fromLastResult) {
        if (!fromLastResult && !state.isPracticeRun) sound('end', 0.15);
        const saved = state.lastEnding;
        if (!fromLastResult || !saved || !hasKey(Data.ENDINGS, saved.id)) {
            drawEnding(fromLastResult);
            return;
        }
        const current = state;
        const view = { flagsBy: { a: {}, b: {} }, compareBaseline: null };
        ['meters', 'flags', 'flagsBy', 'keepsakes', 'badges', 'couch', 'cast', 'mode', 'compareBaseline', 'sequence', 'soloPicks', 'runPicks', 'talks'].forEach((k) => {
            if (saved[k]) view[k] = saved[k];
        });
        state = Object.assign({}, current, view);
        try {
            drawEnding(true);
        } finally {
            state = current;
        }
    }

    function drawEnding(fromLastResult) {
        setAboutVisible(false);
        clearTimers();
        lobbyOpen = false;
        // Practice chapter runs do NOT unlock real endings or replace lastEnding
        if (!fromLastResult && state.isPracticeRun) {
            state.currentNodeId = null;
            state.resolvedNode = null;
            state.isPracticeRun = false;
            persist();
            updateHUD();
            updateArt();
            stage.innerHTML = '';
            const pCard = el('article', 'tt-card tt-handoff tt-card-enter');
            pCard.appendChild(el('span', 'tt-eyebrow', 'Practice Run'));
            pCard.appendChild(el('h1', 'tt-title', 'Practice finished'));
            pCard.appendChild(el('p', 'tt-subtitle', 'Practice does not change your last result.'));
            const pActions = el('div', 'tt-actions');
            pActions.style.justifyContent = 'center';
            const fullBtn = el('button', 'tt-btn tt-btn-primary', 'Play a full story');
            fullBtn.type = 'button';
            fullBtn.addEventListener('click', () => startNewRun('standard'));
            const backBtn = el('button', 'tt-btn tt-btn-outline', 'Back to start');
            backBtn.type = 'button';
            backBtn.addEventListener('click', renderSetup);
            pActions.appendChild(fullBtn);
            pActions.appendChild(backBtn);
            pCard.appendChild(pActions);
            stage.appendChild(pCard);
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }

        // Viewing an old result must NOT modify or save the active run
        const le = (fromLastResult && state.lastEnding && Data.ENDINGS[state.lastEnding.id]) ? state.lastEnding : null;
        if (!fromLastResult) {
            state.currentNodeId = null;
            state.resolvedNode = null;
        }
        const endingId = le ? le.id : computeEndingId();
        const ending = Data.ENDINGS[endingId] || Data.ENDINGS.bridge_builders;
        if (!fromLastResult) {
            if (!state.endingsUnlocked.includes(endingId)) {
                state.endingsUnlocked.push(endingId);
            }
            state.lastEnding = {
                id: endingId,
                mode: state.mode,
                pacing: state.pacing,
                sequence: getSequence().slice(),
                soloPicks: Object.assign({}, state.soloPicks || {}),
                runPicks: JSON.parse(JSON.stringify(state.runPicks || {})),
                talks: JSON.parse(JSON.stringify(state.talks || {})),
                meters: Object.assign({}, state.meters),
                flags: Object.assign({}, state.flags),
                keepsakes: Array.isArray(state.keepsakes) ? state.keepsakes.slice() : [],
                badges: Array.isArray(state.badges) ? state.badges.slice() : [],
                couch: Object.assign({}, state.couch),
                flagsBy: JSON.parse(JSON.stringify(state.flagsBy || {})),
                cast: JSON.parse(JSON.stringify(state.cast)),
                compareBaseline: state.compareBaseline || null
            };
            persist();
            track('game_complete', { ending: endingId, mode: state.mode, pacing: state.pacing });
        }
        hud.hidden = true;
        if (miniMetersEl) miniMetersEl.hidden = true;
        progressWrap.hidden = true;
        pulseDrawer.hidden = true;

        const activeCompare = le ? le.compareBaseline : state.compareBaseline;
        const activeCast = (le && le.cast) ? le.cast : state.cast;
        const activePicks = (le && le.soloPicks) ? le.soloPicks : (state.soloPicks || {});
        const activeMode = (le && le.mode) ? le.mode : state.mode;
        const activeKeepsakes = (le && Array.isArray(le.keepsakes)) ? le.keepsakes : (Array.isArray(state.keepsakes) ? state.keepsakes : []);

        updateArt({
            forceShow: true,
            state: artStateForEnding(endingId),
            light: 'party',
            keepsakes: activeKeepsakes,
            countryA: cultureKeyFor(activeCast.a.country),
            countryB: cultureKeyFor(activeCast.b.country)
        });

        stage.innerHTML = '';
        const card = el('article', 'tt-card tt-collector-card tt-ending-card tt-card-enter');
        const totalEndings = Object.keys(Data.ENDINGS).length;
        card.appendChild(el('span', 'tt-eyebrow', fromLastResult ? 'Your last result' : ((activeMode === 'couch' || activeMode === 'live') ? 'You two are...' : 'Your result')));
        const endTitle = el('h1', 'tt-title', ending.title);
        card.appendChild(endTitle);
        card.appendChild(el('p', 'tt-subtitle', ending.tagline));
        const resultCta = el('div', 'tt-actions tt-result-cta');
        card.appendChild(resultCta);
        card.appendChild(richEl('p', 'tt-ending-summary', ending.summary));

        const activeRunPicks = (le && le.runPicks) ? le.runPicks : (state.runPicks || {});
        const activeTalks = (le && le.talks) ? le.talks : (state.talks || {});
        const activeSeq = (le && Array.isArray(le.sequence) && le.sequence.length) ? le.sequence : getSequence();

        if (activeMode === 'couch' || activeMode === 'live') {
            const both = activeSeq.filter((id) => Data.NODES[id] && activeRunPicks[id] && typeof activeRunPicks[id].a === 'number' && typeof activeRunPicks[id].b === 'number');
            const equal = both.filter((id) => isSameMove(Data.NODES[id], activeRunPicks[id].a, activeRunPicks[id].b)).length;
            if (both.length) card.appendChild(el('p', 'tt-end-score', `Same answer: ${equal} of ${both.length}`));
        }

        // Two players only (after summary): alike, differently, saved for later, guess step
        if (activeMode === 'couch' || activeMode === 'live') {
            const alikeTitles = [];
            const diffItems = [];
            const savedLaterItems = [];
            const savedCastTmp = state.cast;
            state.cast = activeCast;
            try {
                activeSeq.forEach((nId) => {
                    const n = Data.NODES[nId];
                    const rp = activeRunPicks[nId];
                    if (!n || !rp || typeof rp.a !== 'number' || typeof rp.b !== 'number') return;
                    const sceneTitle = interpolate(resolveNodeVariant(n).title, 'a');
                    if (isSameMove(n, rp.a, rp.b)) {
                        alikeTitles.push(sceneTitle);
                    } else {
                        diffItems.push({
                            id: nId,
                            title: sceneTitle,
                            ansA: interpolate(choiceTextFor(n, rp.a), 'a'),
                            ansB: interpolate(choiceTextFor(n, rp.b), 'b'),
                            prompt: n.talkPrompt || ''
                        });
                    }
                    if (activeTalks[nId] === 'later' && n.talkPrompt) {
                        savedLaterItems.push({ title: sceneTitle, prompt: n.talkPrompt });
                    }
                });
            } finally {
                state.cast = savedCastTmp;
            }

            if (alikeTitles.length || diffItems.length || savedLaterItems.length) {
                let twoSec = null;
                const newSection = () => {
                    twoSec = el('div', 'tt-compare-section');
                    card.appendChild(twoSec);
                };
                if (alikeTitles.length || diffItems.length) newSection();
                if (alikeTitles.length) {
                    twoSec.appendChild(el('div', 'tt-setup-label', 'You think the same'));
                    twoSec.appendChild(el('div', 'tt-compare-matches', alikeTitles.join(' · ')));
                }
                if (diffItems.length) {
                    twoSec.appendChild(el('div', 'tt-setup-label', 'You think differently'));
                    const diffList = el('div', 'tt-compare-diff-list');
                    const renderDiffBtn = (d) => {
                        const wrap = el('div', 'tt-diff-item');
                        const btn = el('button', 'tt-diff-toggle', d.title);
                        btn.type = 'button';
                        btn.setAttribute('aria-expanded', 'false');
                        const detail = el('div', 'tt-diff-detail');
                        detail.hidden = true;
                        const lA = el('div', 'tt-compare-answer');
                        lA.appendChild(el('b', '', `${activeCast.a.name}: `));
                        lA.appendChild(richEl('span', '', d.ansA));
                        const lB = el('div', 'tt-compare-answer');
                        lB.appendChild(el('b', '', `${activeCast.b.name}: `));
                        lB.appendChild(richEl('span', '', d.ansB));
                        detail.appendChild(lA);
                        detail.appendChild(lB);
                        if (d.prompt) detail.appendChild(el('div', 'tt-diff-prompt', d.prompt));
                        btn.addEventListener('click', () => {
                            const open = detail.hidden;
                            detail.hidden = !open;
                            btn.setAttribute('aria-expanded', String(open));
                        });
                        wrap.appendChild(btn);
                        wrap.appendChild(detail);
                        return wrap;
                    };
                    diffItems.slice(0, 3).forEach(d => diffList.appendChild(renderDiffBtn(d)));
                    twoSec.appendChild(diffList);
                    if (diffItems.length > 3) {
                        const showAllBtn = el('button', 'tt-btn tt-btn-outline tt-btn-sm', `Show all (${diffItems.length})`);
                        showAllBtn.type = 'button';
                        showAllBtn.style.marginTop = '0.5rem';
                        showAllBtn.addEventListener('click', () => {
                            diffItems.slice(3).forEach(d => diffList.appendChild(renderDiffBtn(d)));
                            showAllBtn.remove();
                        });
                        twoSec.appendChild(showAllBtn);
                    }
                }
                if (savedLaterItems.length) {
                    newSection();
                    twoSec.appendChild(el('div', 'tt-setup-label', 'Saved for later'));
                    const latList = el('div', 'tt-compare-diff-list');
                    savedLaterItems.forEach((item) => {
                        const box = el('div', 'tt-compare-diff-item');
                        box.appendChild(el('strong', '', item.title));
                        box.appendChild(el('div', 'tt-compare-answer', item.prompt));
                        latList.appendChild(box);
                    });
                    twoSec.appendChild(latList);
                }
                const usedPredict = activeSeq.some(id => Boolean(Data.NODES[id] && Data.NODES[id].predict && activeRunPicks[id]));
                if (usedPredict || (state.couch && (state.couch.mindReaderA > 0 || state.couch.mindReaderB > 0))) {
                    const gA = (state.couch && state.couch.mindReaderA) || 0;
                    const gB = (state.couch && state.couch.mindReaderB) || 0;
                    newSection();
                    twoSec.appendChild(el('div', 'tt-setup-label', 'Who knows who?'));
                    [[activeCast.a.name, activeCast.b.name, gA], [activeCast.b.name, activeCast.a.name, gB]].forEach(([who, other, n]) => {
                        twoSec.appendChild(el('div', 'tt-meta-line', n > 0
                            ? `${who} guessed ${other}'s answer ${n} ${n === 1 ? 'time' : 'times'}.`
                            : `${other} can still surprise ${who}.`));
                    });
                }
            }
        }

        // "How you two compare" if opened via #compare=
        if (activeCompare) {
            const cmp = activeCompare;
            const cGrid = el('div', 'tt-compare-grid');
            const left = el('div', 'tt-reveal-card');
            left.appendChild(el('small', '', `${cmp.nameA}'s Result`));
            left.appendChild(el('strong', '', Data.ENDINGS[cmp.endingId].title));
            const right = el('div', 'tt-reveal-card');
            right.appendChild(el('small', '', `Your Result (${activeCast.a.name})`));
            right.appendChild(el('strong', '', ending.title));
            cGrid.appendChild(left);
            cGrid.appendChild(right);
            card.appendChild(cGrid);

            if (cmp.v === 2 && Array.isArray(cmp.seq) && Array.isArray(cmp.picks)) {
                const matchedTitles = [];
                const diffs = [];
                let comparableTotal = 0;
                const savedCast = state.cast;
                state.cast = activeCast;
                try {
                    cmp.seq.forEach((nId, i) => {
                        const node = Data.NODES[nId];
                        if (!node) return;
                        const pickA = cmp.picks[i];
                        const pickB = activePicks[nId];
                        if (pickA === null || pickA === undefined || pickB === null || pickB === undefined) return;
                        if (!node.choices[pickA] || !node.choices[pickB]) return;
                        comparableTotal++;
                        const shownTitle = interpolate(resolveNodeVariant(node).title, 'a');
                        if (isSameMove(node, pickA, pickB)) {
                            matchedTitles.push(shownTitle);
                        } else {
                            diffs.push({
                                title: shownTitle,
                                ansA: interpolate(choiceTextFor(node, pickA), 'b'),
                                ansB: interpolate(choiceTextFor(node, pickB), 'a')
                            });
                        }
                    });
                } finally {
                    state.cast = savedCast;
                }

                const cmpSec = el('div', 'tt-compare-section');
                cmpSec.appendChild(el('h2', '', 'How you two compare'));
                cmpSec.appendChild(el('p', 'tt-subtitle', comparableTotal
                    ? `You matched on ${matchedTitles.length} of ${comparableTotal} scenes.`
                    : 'There are no scenes that you both answered this time.'));
                if (matchedTitles.length) {
                    cmpSec.appendChild(el('div', 'tt-compare-matches', `Matched: ${matchedTitles.join(' · ')}`));
                }
                if (diffs.length) {
                    cmpSec.appendChild(el('div', 'tt-setup-label', 'Talk about this one'));
                    const diffList = el('div', 'tt-compare-diff-list');
                    const renderDiffItem = (d) => {
                        const item = el('div', 'tt-compare-diff-item');
                        item.appendChild(el('strong', '', d.title));
                        [[cmp.nameA, d.ansA], [activeCast.a.name, d.ansB]].forEach(([who, answer]) => {
                            const line = el('div', 'tt-compare-answer');
                            line.appendChild(el('b', '', `${who}: `));
                            line.appendChild(richEl('span', '', answer));
                            item.appendChild(line);
                        });
                        return item;
                    };
                    diffs.slice(0, 3).forEach(d => diffList.appendChild(renderDiffItem(d)));
                    cmpSec.appendChild(diffList);
                    if (diffs.length > 3) {
                        const showAllBtn = el('button', 'tt-btn tt-btn-outline', `Show all (${diffs.length})`);
                        showAllBtn.type = 'button';
                        showAllBtn.style.marginTop = '0.6rem';
                        showAllBtn.addEventListener('click', () => {
                            diffs.slice(3).forEach(d => diffList.appendChild(renderDiffItem(d)));
                            showAllBtn.remove();
                        });
                        cmpSec.appendChild(showAllBtn);
                    }
                }
                card.appendChild(cmpSec);
            }
        }
        // Strengths and blind spots (words, linked to real played scenes)
        const meterVals = [state.meters.trust, state.meters.respect, state.meters.boundaries, state.meters.adaptability];
        const isBalanced = (Math.max(...meterVals) - Math.min(...meterVals)) <= 8;
        const sortedMeters = [
            { k: 'trust', label: 'Trust', v: state.meters.trust },
            { k: 'respect', label: 'Respect', v: state.meters.respect },
            { k: 'boundaries', label: 'Clear limits', v: state.meters.boundaries },
            { k: 'adaptability', label: 'Flexibility', v: state.meters.adaptability }
        ].sort((x, y) => y.v - x.v);

        const playedScenesForStats = [];
        const savedCastStats = state.cast;
        state.cast = activeCast;
        try {
            activeSeq.forEach((nId) => {
                const n = Data.NODES[nId];
                if (!n) return;
                const hasPick = (activeMode === 'couch' || activeMode === 'live')
                    ? Boolean(activeRunPicks[nId])
                    : (typeof activePicks[nId] === 'number');
                if (hasPick) {
                    playedScenesForStats.push({ id: nId, node: n, title: interpolate(resolveNodeVariant(n).title, 'a') });
                }
            });
        } finally {
            state.cast = savedCastStats;
        }

        // The scene that really moved this value most: an answer counts against the average of its own scene
        const isPairRun = activeMode === 'couch' || activeMode === 'live';
        const usedScenes = new Set();
        const sceneForMeter = (meterKey, wantHigh) => {
            let best = null;
            let bestScore = 0;
            playedScenesForStats.forEach((entry) => {
                if (usedScenes.has(entry.id)) return;
                const valueOf = (c) => Number((c && c.delta && c.delta[meterKey]) || 0);
                const all = entry.node.choices;
                const average = all.reduce((sum, c) => sum + valueOf(c), 0) / all.length;
                const rp = activeRunPicks[entry.id];
                const picked = isPairRun ? [rp.a, rp.b] : [activePicks[entry.id]];
                const effect = picked.reduce((sum, i) => sum + valueOf(all[i]), 0) / picked.length - average;
                if (wantHigh ? effect > bestScore : effect < bestScore) {
                    bestScore = effect;
                    best = entry;
                }
            });
            if (!best) return '';
            usedScenes.add(best.id);
            return `\u201C${best.title.replace(/^["\u201C]|["\u201D]$/g, '')}\u201D`;
        };

        const METER_LINES = {
            trust: {
                up: ['you were very open in {scene}.', '{scene} brought you closer.', '{scene} was a great moment.'],
                down: ['talk again about {scene}.', 'what did you not say in {scene}?', 'say it a bit earlier than in {scene}.'],
                plainUp: 'you were open in the whole game.',
                plainDown: 'ask each other: what is hard to say?'
            },
            respect: {
                up: ['both families would like your answer in {scene}.', 'you cared for both cultures in {scene}.', '{scene} was very kind.'],
                down: ['who felt less heard in {scene}?', 'what would the family say about {scene}?', 'which tradition needs more space?'],
                plainUp: 'you cared for both cultures in the whole game.',
                plainDown: 'ask each other: which tradition do you miss?'
            },
            boundaries: {
                up: ['you said clearly what you want in {scene}.', '{scene}: friendly and clear.', 'you protected your time in {scene}.'],
                down: ['a kind "no" is okay in {scene}.', 'was {scene} too much for one of you?', 'what do you really want in {scene}?'],
                plainUp: 'you always said what you want.',
                plainDown: 'ask each other: where do we need a kind "no"?'
            },
            adaptability: {
                up: ['you tried something new in {scene}.', 'you found a good way in {scene}.', '{scene} showed how flexible you are.'],
                down: ['is there a middle way in {scene}?', 'try the other answer in {scene}, just once.', 'what makes it hard to change in {scene}?'],
                plainUp: 'you were flexible in the whole game.',
                plainDown: 'ask each other: which habit can we change?'
            }
        };
        const meterLine = (m, wantHigh, idx) => {
            const lines = METER_LINES[m.k];
            const scene = sceneForMeter(m.k, wantHigh);
            if (!scene) return wantHigh ? lines.plainUp : lines.plainDown;
            const options = wantHigh ? lines.up : lines.down;
            return options[(playedScenesForStats.length + idx) % options.length].replace('{scene}', scene);
        };
        // Do not call a low value a strength, or a high value a blind spot
        const strongMeters = sortedMeters.slice(0, 2).filter((m, i) => i === 0 || m.v >= 48);
        const weakMeters = sortedMeters.slice(-2).filter((m, i, arr) => i === arr.length - 1 || m.v <= 52);

        if (isBalanced) {
            const balBox = el('div', 'tt-playbook-box');
            balBox.style.margin = '1rem 0';
            balBox.appendChild(el('h2', '', 'In balance'));
            balBox.appendChild(el('p', 'tt-subtitle', 'Trust, respect, clear limits and flexibility: you have a bit of everything.'));
            card.appendChild(balBox);
        } else {
            const pb = el('div', 'tt-playbook-grid');
            const sBox = el('div', 'tt-playbook-box');
            sBox.appendChild(el('h2', '', 'What you do well'));
            const sUl = el('ul');
            strongMeters.forEach((m, idx) => sUl.appendChild(el('li', '', `${m.label}: ${meterLine(m, true, idx)}`)));
            sBox.appendChild(sUl);

            const bBox = el('div', 'tt-playbook-box');
            bBox.appendChild(el('h2', '', 'What you can try'));
            const bUl = el('ul');
            weakMeters.forEach((m, idx) => bUl.appendChild(el('li', '', `${m.label}: ${meterLine(m, false, idx)}`)));
            bBox.appendChild(bUl);
            pb.appendChild(sBox);
            pb.appendChild(bBox);
            card.appendChild(pb);
        }

        // Your moments: 3 real scenes from this run that changed the couple most (fallback to callbacks only if < 3)
        const momentEntries = [];
        const savedCastM = state.cast;
        state.cast = activeCast;
        try {
            playedScenesForStats.forEach(({ id, node: n, title }) => {
                const pair = isPairRun ? activeRunPicks[id] : null;
                const picks = pair ? [pair.a, pair.b] : [activePicks[id]];
                if (!picks.every(i => n.choices[i])) return;
                const mag = ['trust', 'respect', 'boundaries', 'adaptability'].reduce((sum, k) => {
                    const valueOf = (c) => Number((c.delta && c.delta[k]) || 0);
                    const average = n.choices.reduce((s, c) => s + valueOf(c), 0) / n.choices.length;
                    return sum + Math.abs(picks.reduce((s, i) => s + valueOf(n.choices[i]), 0) / picks.length - average);
                }, 0);
                const answers = !pair
                    ? [['', interpolate(choiceTextFor(n, picks[0]), 'a')]]
                    : (isSameMove(n, pair.a, pair.b)
                        ? [['You both', interpolate(choiceTextFor(n, pair.a), activeMode === 'live' ? activeViewer() : 'a')]]
                        : [[activeCast.a.name, interpolate(choiceTextFor(n, pair.a), 'a')], [activeCast.b.name, interpolate(choiceTextFor(n, pair.b), 'b')]]);
                momentEntries.push({ mag, title, answers });
            });
        } finally {
            state.cast = savedCastM;
        }

        // Two players already see all their answers above
        if (!isPairRun && momentEntries.length) {
            const topMoments = momentEntries.sort((a, b) => b.mag - a.mag).slice(0, 3);
            card.appendChild(el('div', 'tt-setup-label', 'Your moments'));
            const cbBox = el('div', 'tt-callback-list');
            topMoments.forEach((m) => {
                const item = el('div', 'tt-moment');
                item.appendChild(el('b', '', m.title));
                m.answers.forEach(([who, answer]) => {
                    const line = el('div', '');
                    if (who) line.appendChild(el('b', 'tt-moment-who', `${who}: `));
                    line.appendChild(richEl('span', '', answer));
                    item.appendChild(line);
                });
                cbBox.appendChild(item);
            });
            card.appendChild(cbBox);
        }

        // 3 Questions
        const pBox = el('div', 'tt-playbook-box');
        pBox.appendChild(el('h2', '', '3 questions for tonight'));
        const pUl = el('ul');
        ending.prompts.forEach(q => pUl.appendChild(richEl('li', '', q)));
        pBox.appendChild(pUl);
        card.appendChild(pBox);

        // Badges
        if (state.badges.length) {
            card.appendChild(el('div', 'tt-setup-label', 'Your badges'));
            const bGrid = el('div', 'tt-badge-grid');
            state.badges.forEach((bId) => {
                const def = Data.BADGES[bId];
                if (!def) return;
                const chip = el('span', 'tt-badge-chip');
                chip.appendChild(el('i', `fas ${def.icon}`));
                chip.appendChild(document.createTextNode(def.label));
                bGrid.appendChild(chip);
            });
            card.appendChild(bGrid);
        }

        // Endings found (locked endings show "???" and a short hint when tapped)
        card.appendChild(el('div', 'tt-setup-label', `Endings found: ${state.endingsUnlocked.length} / ${totalEndings}`));
        const trophyRow = el('div', 'tt-trophy-row');
        const endingHintBox = el('div', 'tt-ending-hint');
        endingHintBox.hidden = true;
        Object.keys(Data.ENDINGS).forEach((eId) => {
            const eDef = Data.ENDINGS[eId];
            const unlocked = state.endingsUnlocked.includes(eId);
            if (unlocked) {
                const slot = el('div', 'tt-trophy-slot unlocked');
                slot.title = eDef.title;
                slot.appendChild(el('i', 'fas fa-award'));
                slot.appendChild(el('span', '', eDef.title.replace(/^The /, '')));
                trophyRow.appendChild(slot);
            } else {
                const slot = el('button', 'tt-trophy-slot tt-trophy-locked-btn');
                slot.type = 'button';
                slot.title = 'Tap for a hint';
                slot.appendChild(el('i', 'fas fa-lock'));
                slot.appendChild(el('span', '', '???'));
                slot.addEventListener('click', () => {
                    const hint = ENDING_HINTS[eId] || 'Try a different mix of honesty, boundaries, and flexibility.';
                    if (!endingHintBox.hidden && endingHintBox.dataset.ending === eId) {
                        endingHintBox.hidden = true;
                    } else {
                        endingHintBox.dataset.ending = eId;
                        endingHintBox.textContent = `Hint: ${hint}`;
                        endingHintBox.hidden = false;
                    }
                });
                trophyRow.appendChild(slot);
            }
        });
        card.appendChild(trophyRow);
        card.appendChild(endingHintBox);

        // See the details (collapsible 4 bars with numbers)
        const detailsBtn = el('button', 'tt-btn tt-btn-outline tt-details-toggle');
        detailsBtn.type = 'button';
        detailsBtn.setAttribute('aria-expanded', 'false');
        detailsBtn.appendChild(el('i', 'fas fa-chart-simple'));
        detailsBtn.appendChild(document.createTextNode(' See the details'));

        const detailsPanel = el('div', 'tt-details-panel');
        detailsPanel.hidden = true;
        const finalBars = el('div', 'tt-final-bars');
        [
            ['Trust', state.meters.trust],
            ['Respect', state.meters.respect],
            ['Clear limits', state.meters.boundaries],
            ['Flexibility', state.meters.adaptability]
        ].forEach(([lbl, targetVal]) => {
            const row = el('div', 'tt-final-bar-row');
            row.appendChild(el('span', '', lbl));
            const track = el('div', 'tt-final-bar-track');
            const fill = el('div', 'tt-final-bar-fill');
            const dTarget = displayMeter(targetVal);
            fill.dataset.target = String(dTarget);
            track.appendChild(fill);
            row.appendChild(track);
            row.appendChild(el('span', '', `${dTarget}%`));
            finalBars.appendChild(row);
        });
        const totalDilemmas = Data.NODES ? Object.keys(Data.NODES).length : 66;
        const exploredDilemmas = Array.isArray(state.nodesSeen) ? state.nodesSeen.length : 0;
        detailsPanel.appendChild(finalBars);
        detailsPanel.appendChild(el('div', 'tt-meta-line', `Dilemmas Explored: ${exploredDilemmas} / ${totalDilemmas}`));

        detailsBtn.addEventListener('click', () => {
            const open = detailsPanel.hidden;
            detailsPanel.hidden = !open;
            detailsBtn.setAttribute('aria-expanded', String(open));
            if (open) {
                requestAnimationFrame(() => {
                    finalBars.querySelectorAll('.tt-final-bar-fill').forEach((f) => {
                        f.style.width = `${f.dataset.target}%`;
                    });
                });
            }
        });
        card.appendChild(detailsBtn);
        card.appendChild(detailsPanel);

        // Actions: 1 main button + smaller buttons below it
        const canShowCompareLink = activeMode === 'solo' && Object.keys(activePicks).length > 0;
        const shownRun = {
            mode: activeMode,
            cast: JSON.parse(JSON.stringify(activeCast)),
            meters: Object.assign({}, state.meters),
            keepsakes: activeKeepsakes.slice(),
            badges: state.badges.slice(),
            couch: Object.assign({}, state.couch)
        };

        const shareBtn = el('button', canShowCompareLink ? 'tt-btn tt-btn-outline' : 'tt-btn tt-btn-primary', 'Save or share');
        shareBtn.type = 'button';
        shareBtn.id = 'tt-share-card-btn';
        shareBtn.prepend(el('i', 'fas fa-share-nodes'));
        const shownAnswers = answersForCard(activeSeq, isPairRun ? activeRunPicks : activePicks, isPairRun, activeCast);
        shareBtn.addEventListener('click', () => openResultSheet(ending, shownRun, shownAnswers));

        const copyBtn = el('button', 'tt-btn tt-btn-primary', 'Send to your partner');
        copyBtn.type = 'button';
        const showFallbackLink = (url) => {
            const existingBox = card.querySelector('.tt-compare-link-fallback');
            if (existingBox) existingBox.remove();
            const wrap = el('div', 'tt-compare-link-fallback');
            wrap.appendChild(el('div', 'tt-meta-line', 'Copy this full link to share with your partner:'));
            const inp = el('input', 'tt-compare-link-input');
            inp.type = 'text';
            inp.readOnly = true;
            inp.value = url;
            inp.addEventListener('focus', () => inp.select());
            inp.addEventListener('click', () => inp.select());
            wrap.appendChild(inp);
            resultCta.after(wrap);
        };
        copyBtn.addEventListener('click', async () => {
            const url = buildCompareUrl(endingId, le || state);
            const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '') || (navigator.maxTouchPoints > 1 && window.innerWidth <= 900);
            if (isMobile && typeof navigator.share === 'function') {
                try {
                    await navigator.share({
                        title: 'Two Tables, One Home',
                        text: 'I answered questions about us. Now you! Do we think the same?',
                        url
                    });
                    track('compare_link_created', { ending: endingId });
                    return;
                } catch (err) {
                    if (err && err.name === 'AbortError') return;
                }
            }
            if (navigator.clipboard && navigator.clipboard.writeText) {
                try {
                    await navigator.clipboard.writeText(url);
                    showToast('Link copied! Send it to your partner.');
                    track('compare_link_created', { ending: endingId });
                    return;
                } catch (e) {}
            }
            showFallbackLink(url);
            track('compare_link_created', { ending: endingId });
        });

        const isLiveGuest = liveSession.active && liveSession.role === 'guest';
        const unseenBtn = el('button', 'tt-btn tt-btn-primary', 'New questions');
        unseenBtn.type = 'button';
        unseenBtn.id = 'tt-play-unseen-btn';
        if (!isLiveGuest) {
            unseenBtn.addEventListener('click', () => {
                // The same length as the game they just played
                startNewRun((le && le.pacing) || state.pacing);
                if (liveSession.active && liveSession.role === 'host') {
                    sendLiveMeta();
                    Live.send('sync_state', buildSyncPayload(state.sequence[0]));
                }
            });
        }

        const replayBtn = el('button', 'tt-btn tt-btn-outline', 'Change players');
        replayBtn.type = 'button';
        replayBtn.addEventListener('click', () => {
            if (liveSession.active) leaveLiveRoom(true);
            renderSetup();
        });

        if (canShowCompareLink) resultCta.appendChild(copyBtn);
        resultCta.appendChild(shareBtn);

        const secondaryWrap = el('div', 'tt-actions tt-actions-secondary');
        if (!isLiveGuest) secondaryWrap.appendChild(unseenBtn);
        secondaryWrap.appendChild(replayBtn);
        card.appendChild(secondaryWrap);

        card.appendChild(el('p', 'tt-meta-line tt-care-note', 'This is a game, not relationship advice. If you ever feel afraid of or controlled by a partner, please talk to someone you trust.'));

        stage.appendChild(card);
        focusHeading(endTitle);
        scrollToTopCalm();
    }

    // Event bindings
    pulseToggle.addEventListener('click', () => {
        const open = pulseDrawer.hidden;
        pulseDrawer.hidden = !open;
        if (miniMetersEl) miniMetersEl.hidden = open;
        pulseToggle.setAttribute('aria-expanded', String(open));
        pulseToggle.classList.toggle('active', open);
        const pulseState = pulseToggle.querySelector('.tt-menu-row-state');
        if (pulseState) pulseState.textContent = open ? 'Hide' : 'Show';
    });

    undoBtn.addEventListener('click', () => {
        if (!state.undoSnapshot) return;
        const snap = state.undoSnapshot;
        state.sequenceIndex = snap.sequenceIndex;
        state.currentNodeId = snap.currentNodeId;
        state.meters = snap.meters;
        state.flags = snap.flags;
        state.keepsakes = snap.keepsakes;
        state.badges = snap.badges;
        state.boldPicks = snap.boldPicks || 0;
        if (state.soloPicks) delete state.soloPicks[snap.currentNodeId];
        if (state.runPicks) delete state.runPicks[snap.currentNodeId];
        if (state.talks) delete state.talks[snap.currentNodeId];
        state.resolvedNode = null;
        state.undoAllowed = false;
        state.undoSnapshot = null;
        state.lastDelta = null;
        persist();
        closeMenu();
        renderNode(state.currentNodeId, true);
    });

    const soundButtons = Array.from(document.querySelectorAll('.tt-sound-btn'));
    function showSoundState() {
        const isOn = soundIsOn();
        soundButtons.forEach((b) => {
            const icon = b.querySelector('i');
            if (icon) icon.className = isOn ? 'fas fa-volume-high' : 'fas fa-volume-xmark';
        });
        soundButtons.forEach((b) => {
            b.setAttribute('aria-label', isOn ? 'Sound is on. Turn it off' : 'Sound is off. Turn it on');
            b.title = isOn ? 'Sound off' : 'Sound on';
        });
    }
    soundButtons.forEach((b) => b.addEventListener('click', () => {
        if (!window.TwoTablesSound) return;
        window.TwoTablesSound.setOn(!soundIsOn());
        showSoundState();
        sound('unlock');
    }));
    showSoundState();

    // One soft sound for every button of the game. Answers always sound the same, so nobody can hear the choice
    document.addEventListener('click', (e) => {
        const b = e.target.closest && e.target.closest('button, summary, a.tt-btn, a.tt-sheet-link, .tt-hide-names-row input');
        if (!b || b.disabled || !b.closest('.tt-page, .tt-modal') || b.matches('.tt-sound-btn, #tt-start-btn')) return;
        if (b.matches('.tt-choice-btn, .tt-chat-draft-btn, .tt-predict-btn')) {
            if (!justHandedOver()) sound('choose');
        } else if (b.matches('.tt-look-arrow, .tt-look-thumb, .tt-look-dot')) sound('face');
        else if (b.matches('.tt-step-back, .tt-modal-close, .tt-insta-back, .tt-fit-back') || b.textContent.trim() === 'Back') sound('back');
        else sound('tap');
    }, true);
    // The line between two answers: a small tick for every new area
    let lastArea = -1;
    document.addEventListener('input', (e) => {
        if (!e.target.matches || !e.target.matches('.tt-slider-input')) return;
        const area = Math.floor(Number(e.target.value) / 10);
        if (area !== lastArea) sound('slider');
        lastArea = area;
    });

    function closeMenu() {
        if (menuModal.hidden) return;
        menuModal.hidden = true;
        resumeActiveTimers();
        if (menuBtn && typeof menuBtn.focus === 'function') {
            menuBtn.focus();
            lastFocusedBeforeMenu = null;
        } else if (lastFocusedBeforeMenu && typeof lastFocusedBeforeMenu.focus === 'function') {
            lastFocusedBeforeMenu.focus();
            lastFocusedBeforeMenu = null;
        }
    }

    function openMenu() {
        lastFocusedBeforeMenu = document.activeElement;
        pauseActiveTimers();
        const totalEndings = Object.keys(Data.ENDINGS).length;
        menuEndings.textContent = `Endings: ${state.endingsUnlocked.length} / ${totalEndings}`;
        const isLiveGuest = liveSession.active && liveSession.role === 'guest';
        if (menuChapters && Data.CHAPTER_META) {
            menuChapters.innerHTML = '';
            if (!isLiveGuest) {
                const surpriseBtn = el('button', 'tt-btn tt-btn-outline tt-menu-wide');
                surpriseBtn.type = 'button';
                surpriseBtn.id = 'tt-surprise-deck-btn';
                surpriseBtn.appendChild(el('i', 'fas fa-shuffle'));
                surpriseBtn.appendChild(document.createTextNode(' Surprise Me'));
                surpriseBtn.addEventListener('click', () => {
                    closeMenu();
                    startNewRun('standard');
                    if (liveSession.active && liveSession.role === 'host') {
                        sendLiveMeta();
                        Live.send('sync_state', buildSyncPayload(state.sequence[0]));
                    }
                });
                menuChapters.appendChild(surpriseBtn);
                // Closed by default, so the menu fits on a phone without scrolling
                const chapterBox = el('details', 'tt-menu-details');
                chapterBox.appendChild(el('summary', '', 'Practice one chapter'));
                const grid = el('div', 'tt-chapter-jump-grid');
                Object.keys(Data.CHAPTER_META).forEach((chNum) => {
                    const meta = Data.CHAPTER_META[chNum];
                    const b = el('button', 'tt-chapter-jump-btn', `${chNum}. ${meta.title}`);
                    b.type = 'button';
                    b.addEventListener('click', () => {
                        if (state.currentNodeId && !window.confirm(`Start a separate practice run for Ch ${chNum}: ${meta.title}? Your current run progress will be replaced.`)) {
                            return;
                        }
                        if (liveSession.active) leaveLiveRoom(true);
                        closeMenu();
                        const n = Number(chNum);
                        state.pacing = 'standard';
                        state.sequence = [`ch${n}_s1`, `ch${n}_s2`, `ch${n}_s3`].filter(id => Boolean(Data.NODES[id]));
                        state.sequenceIndex = 0;
                        state.meters = { trust: 50, respect: 50, boundaries: 50, adaptability: 50 };
                        state.lastDelta = null;
                        state.flags = {};
                        state.flagsBy = { a: {}, b: {} };
                        state.keepsakes = [];
                        state.badges = [];
                        state.boldPicks = 0;
                        state.isPracticeRun = true;
                        state.soloPicks = {};
                        state.runPicks = {};
                        state.talks = {};
                        state.resolvedNode = null;
                        state.undoSnapshot = null;
                        state.undoAllowed = false;
                        lastRenderedChapter = null;
                        persist();
                        renderNode(state.sequence[0], false);
                    });
                    grid.appendChild(b);
                });
                chapterBox.appendChild(grid);
                menuChapters.appendChild(chapterBox);
            } else {
                menuChapters.appendChild(el('p', 'tt-meta-line', `Playing live with ${state.cast.a.name}. Only the host can start a new story.`));
            }
        }
        menuModal.hidden = false;
        if (menuClose && typeof menuClose.focus === 'function') menuClose.focus();
    }

    menuBtn.addEventListener('click', openMenu);
    menuClose.addEventListener('click', closeMenu);
    resumeBtn.addEventListener('click', closeMenu);
    restartBtn.addEventListener('click', () => {
        if (liveSession.active) leaveLiveRoom(true);
        closeMenu();
        renderSetup();
    });
    menuModal.addEventListener('click', (e) => {
        if (e.target === menuModal) closeMenu();
    });
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) pauseActiveTimers();
        else resumeActiveTimers();
    });

    // Keyboard shortcuts (Escape + Tab trap in menu; 1-4 choices & Enter during play)
    document.addEventListener('keydown', (e) => {
        if (!menuModal.hidden) {
            if (e.key === 'Escape') {
                e.preventDefault();
                closeMenu();
                return;
            }
            if (e.key === 'Tab') {
                const focusables = Array.from(menuModal.querySelectorAll('button:not(:disabled), a[href], input:not(:disabled), summary, [tabindex="0"]'))
                    .filter(node => node.offsetParent !== null);
                if (!focusables.length) return;
                const first = focusables[0];
                const last = focusables[focusables.length - 1];
                if (e.shiftKey && document.activeElement === first) {
                    e.preventDefault();
                    last.focus();
                } else if (!e.shiftKey && document.activeElement === last) {
                    e.preventDefault();
                    first.focus();
                }
            }
            return;
        }
        if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
        if (['1', '2', '3', '4'].includes(e.key)) {
            const btns = stage.querySelectorAll('.tt-choice-btn:not(:disabled), .tt-chat-draft-btn:not(:disabled)');
            const idx = Number(e.key) - 1;
            if (btns[idx]) btns[idx].click();
        } else if (e.key === 'Enter') {
            const cont = Array.from(stage.querySelectorAll('button.tt-btn-primary:not(:disabled)'))
                .find(b => /Continue/i.test(b.textContent || '') || b.closest('.tt-thumb-footer'));
            if (cont) {
                e.preventDefault();
                cont.click();
            }
        }
    });

    // Init YatrAmore site shell
    if (typeof YatrAmore !== 'undefined') {
        YatrAmore.renderNav('blog');
        YatrAmore.renderFooter();
        YatrAmore.renderAccessibility();
        YatrAmore.renderGoogleTranslate();
        YatrAmore.loadCore();
    }

    // Opening a partner link while the game is already open only changes the hash
    window.addEventListener('hashchange', () => {
        if (location.hash.startsWith('#compare=')) location.reload();
    });

    function getDailyInfo(dateOverride) {
        const d = dateOverride || new Date();
        const year = d.getFullYear();
        const month = d.getMonth();
        const day = d.getDate();
        const dayNumber = Math.floor(Date.UTC(year, month, day) / 86400000);
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const idx = ((dayNumber % DAILY_LIST.length) + DAILY_LIST.length) % DAILY_LIST.length;
        return { date: dateStr, nodeId: DAILY_LIST[idx] };
    }

    function loadDailySave(today) {
        try {
            const raw = localStorage.getItem(DAILY_KEY);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (!parsed || parsed.date !== today.date || parsed.nodeId !== today.nodeId) return null;
            const node = Data.NODES[today.nodeId];
            const maxC = node && Array.isArray(node.choices) ? node.choices.length : 0;
            const validIdx = (v) => (Number.isInteger(v) && v >= 0 && v < maxC ? v : null);
            return {
                date: today.date,
                nodeId: today.nodeId,
                nameA: String(parsed.nameA || '').trim().slice(0, 40) || 'Partner A',
                nameB: String(parsed.nameB || '').trim().slice(0, 40) || 'Partner B',
                a: validIdx(parsed.a),
                b: validIdx(parsed.b)
            };
        } catch (e) {
            return null;
        }
    }

    function saveDaily(obj) {
        try {
            localStorage.setItem(DAILY_KEY, JSON.stringify(obj));
        } catch (e) {}
    }

    function clearDailyUrlParam() {
        try {
            const url = new URL(location.href);
            if (url.searchParams.has('daily')) {
                url.searchParams.delete('daily');
                const clean = url.pathname + (url.searchParams.toString() ? `?${url.searchParams.toString()}` : '') + url.hash;
                history.replaceState(null, '', clean);
            }
        } catch (e) {}
    }

    function withDailyState(nameA, nameB, fn) {
        const realState = state;
        const saved = loadSave();
        const castSrc = (saved && saved.cast) ? saved.cast : realState.cast;
        const temp = defaultState();
        temp.mode = 'couch';
        temp.cast = {
            a: Object.assign({}, castSrc && castSrc.a ? castSrc.a : {}, { name: nameA || 'Partner A' }),
            b: Object.assign({}, castSrc && castSrc.b ? castSrc.b : {}, { name: nameB || 'Partner B' })
        };
        state = temp;
        try {
            return fn();
        } finally {
            state = realState;
        }
    }

    function renderDailyQuestion(dateOverride) {
        setAboutVisible(false);
        clearTimers();
        lobbyOpen = false;
        hud.hidden = true;
        if (miniMetersEl) miniMetersEl.hidden = true;
        progressWrap.hidden = true;
        pulseDrawer.hidden = true;

        const today = getDailyInfo(dateOverride);
        const node = Data.NODES[today.nodeId];
        if (!node) {
            clearDailyUrlParam();
            renderSetup();
            return;
        }

        const savedFull = loadSave();
        const preName = (raw) => {
            const s = String(raw || '').trim();
            if (!s || /^sofia$/i.test(s) || /^aarav$/i.test(s)) return '';
            return s.slice(0, 40);
        };
        const savedA = savedFull && savedFull.cast && savedFull.cast.a ? preName(savedFull.cast.a.name) : '';
        const savedB = savedFull && savedFull.cast && savedFull.cast.b ? preName(savedFull.cast.b.name) : '';
        const artCountryA = savedFull && savedFull.cast && savedFull.cast.a ? cultureKeyFor(savedFull.cast.a.country) : 'default';
        const artCountryB = savedFull && savedFull.cast && savedFull.cast.b ? cultureKeyFor(savedFull.cast.b.country) : 'default';

        updateArt({
            forceShow: true,
            state: 'closer',
            light: artLightForNode(node),
            keepsakes: [],
            countryA: artCountryA,
            countryB: artCountryB
        });
        track('daily_open');

        let daily = loadDailySave(today) || {
            date: today.date,
            nodeId: today.nodeId,
            nameA: savedA || 'Partner A',
            nameB: savedB || 'Partner B',
            a: null,
            b: null
        };
        let started = daily.a !== null || daily.b !== null;

        const backRow = () => {
            const wrap = el('div', 'tt-actions tt-actions-secondary');
            const btn = el('button', 'tt-btn tt-btn-outline tt-btn-sm', 'Back to start');
            btn.type = 'button';
            btn.addEventListener('click', () => {
                clearDailyUrlParam();
                renderSetup();
            });
            wrap.appendChild(btn);
            return wrap;
        };

        const drawView = () => {
            stage.innerHTML = '';
            const card = el('article', 'tt-card tt-daily-stage-card tt-card-enter');
            const titleText = withDailyState(daily.nameA, daily.nameB, () => interpolate(resolveNodeVariant(node).title, 'a'));
            let viewHeading = null;

            if (daily.a !== null && daily.b !== null) {
                card.appendChild(el('span', 'tt-eyebrow', 'Question of the day'));
                viewHeading = el('h1', 'tt-title', titleText);
                card.appendChild(viewHeading);

                const same = isSameMove(node, daily.a, daily.b);
                card.appendChild(buildVerdict(same, true));
                const rev = el('div', 'tt-reveal-grid');
                const cA = el('div', `tt-reveal-card ${same ? 'match' : ''}`);
                cA.appendChild(faceEl('a', same ? 'happy' : 'wow'));
                cA.appendChild(el('small', 'notranslate', daily.nameA));
                withDailyState(daily.nameA, daily.nameB, () => {
                    cA.appendChild(richEl('div', '', interpolate(choiceTextFor(node, daily.a), 'a')));
                });
                const cB = el('div', `tt-reveal-card ${same ? 'match' : ''}`);
                cB.appendChild(faceEl('b', same ? 'happy' : 'wow'));
                cB.appendChild(el('small', 'notranslate', daily.nameB));
                withDailyState(daily.nameA, daily.nameB, () => {
                    cB.appendChild(richEl('div', '', interpolate(choiceTextFor(node, daily.b), 'b')));
                });
                rev.appendChild(cA);
                rev.appendChild(cB);
                card.appendChild(rev);

                const rx = el('div', 'tt-reaction-box');
                rx.appendChild(el('strong', '', same ? 'You think alike' : 'Both sides'));
                withDailyState(daily.nameA, daily.nameB, () => {
                    appendReactions(rx, node, daily.a, daily.b);
                });
                card.appendChild(rx);

                if (node.talkPrompt) {
                    const tpBox = el('div', 'tt-talk-box');
                    tpBox.appendChild(el('strong', 'tt-talk-title', 'Talk about it'));
                    tpBox.appendChild(el('p', 'tt-talk-prompt', node.talkPrompt));
                    card.appendChild(tpBox);
                }

                const primaryWrap = el('div', 'tt-actions tt-ending-primary');
                const fullBtn = el('button', 'tt-btn tt-btn-primary', 'Play a full story');
                fullBtn.type = 'button';
                fullBtn.addEventListener('click', () => {
                    clearDailyUrlParam();
                    // Never start directly: a saved game would be overwritten without asking
                    const running = loadSave();
                    if (running && running.currentNodeId && Data.NODES[running.currentNodeId]) {
                        renderSetup();
                        window.scrollTo({ top: 0, behavior: 'auto' });
                        return;
                    }
                    // Carry the names into the start screen, only where the example names still stand
                    const nameA = preName(daily.nameA);
                    const nameB = preName(daily.nameB);
                    if (nameA && nameA !== 'Partner A' && !preName(state.cast.a.name)) state.cast.a.name = nameA;
                    if (nameB && nameB !== 'Partner B' && !preName(state.cast.b.name)) state.cast.b.name = nameB;
                    state.mode = 'couch';
                    renderSetup(2);
                    window.scrollTo({ top: 0, behavior: 'auto' });
                });
                primaryWrap.appendChild(fullBtn);
                card.appendChild(primaryWrap);

                const secWrap = el('div', 'tt-actions tt-actions-secondary');
                const sendBtn = el('button', 'tt-btn tt-btn-outline tt-btn-sm', "Send today's question");
                sendBtn.type = 'button';
                sendBtn.addEventListener('click', async () => {
                    track('daily_share');
                    const shareUrl = `${location.origin}${location.pathname}?daily=1`;
                    const shareText = `Today's question for couples: ${titleText}`;
                    if (typeof navigator.share === 'function') {
                        try {
                            await navigator.share({ title: 'Two Tables, One Home', text: shareText, url: shareUrl });
                            return;
                        } catch (err) {
                            if (err && err.name === 'AbortError') return;
                        }
                    }
                    if (navigator.clipboard && navigator.clipboard.writeText) {
                        try {
                            await navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
                            showToast("Today's question link copied!");
                            return;
                        } catch (e) {}
                    }
                    const old = card.querySelector('.tt-compare-link-fallback');
                    if (old) old.remove();
                    const wrap = el('div', 'tt-compare-link-fallback');
                    const inp = el('input', 'tt-compare-link-input');
                    inp.type = 'text';
                    inp.readOnly = true;
                    inp.value = shareUrl;
                    inp.setAttribute('aria-label', "Today's question link");
                    inp.addEventListener('focus', () => inp.select());
                    inp.addEventListener('click', () => inp.select());
                    wrap.appendChild(inp);
                    card.appendChild(wrap);
                });
                const backBtn = el('button', 'tt-btn tt-btn-outline tt-btn-sm', 'Back to start');
                backBtn.type = 'button';
                backBtn.addEventListener('click', () => {
                    clearDailyUrlParam();
                    renderSetup();
                });
                secWrap.appendChild(sendBtn);
                secWrap.appendChild(backBtn);
                card.appendChild(secWrap);
            } else if (!started) {
                card.appendChild(el('span', 'tt-eyebrow', 'Question of the day'));
                viewHeading = el('h1', 'tt-title', titleText);
                card.appendChild(viewHeading);
                card.appendChild(el('p', 'tt-subtitle', 'One quick question for two people on one phone.'));

                const namesGrid = el('div', 'tt-daily-names');
                const fA = el('div', 'tt-field');
                const lA = el('label', '', 'First person (optional)');
                lA.htmlFor = 'tt-daily-name-a';
                const iA = el('input');
                iA.type = 'text';
                iA.id = 'tt-daily-name-a';
                iA.maxLength = 40;
                iA.placeholder = 'Partner A';
                iA.value = savedA;
                fA.appendChild(lA);
                fA.appendChild(iA);

                const fB = el('div', 'tt-field');
                const lB = el('label', '', 'Second person (optional)');
                lB.htmlFor = 'tt-daily-name-b';
                const iB = el('input');
                iB.type = 'text';
                iB.id = 'tt-daily-name-b';
                iB.maxLength = 40;
                iB.placeholder = 'Partner B';
                iB.value = savedB;
                fB.appendChild(lB);
                fB.appendChild(iB);

                namesGrid.appendChild(fA);
                namesGrid.appendChild(fB);
                card.appendChild(namesGrid);

                const footer = el('div', 'tt-thumb-footer');
                const startDailyBtn = el('button', 'tt-btn tt-btn-primary', 'Start');
                startDailyBtn.type = 'button';
                startDailyBtn.id = 'tt-daily-start-btn';
                startDailyBtn.addEventListener('click', () => {
                    daily.nameA = (iA.value || '').trim().slice(0, 40) || 'Partner A';
                    daily.nameB = (iB.value || '').trim().slice(0, 40) || 'Partner B';
                    started = true;
                    drawView();
                });
                footer.appendChild(startDailyBtn);
                card.appendChild(footer);

                card.appendChild(backRow());
            } else {
                const viewer = daily.a === null ? 'a' : 'b';
                const turn = el('div', 'tt-turn-banner');
                fillTurnBanner(turn, viewer, daily.nameA, daily.nameB);
                card.appendChild(turn);

                viewHeading = el('h1', 'tt-title', titleText);
                viewHeading.id = 'tt-daily-scene-title';
                card.appendChild(viewHeading);
                const resolved = withDailyState(daily.nameA, daily.nameB, () => resolveNodeVariant(node));
                const textWrap = el('div', 'tt-scene-text');
                withDailyState(daily.nameA, daily.nameB, () => {
                    resolved.paragraphs.forEach((p) => {
                        const pEl = el('p', '');
                        appendRichText(pEl, interpolate(p, viewer));
                        textWrap.appendChild(pEl);
                    });
                });
                card.appendChild(textWrap);

                if (resolved.chat) {
                    const chatCard = el('div', 'tt-chat-card');
                    const head = el('div', 'tt-chat-head');
                    withDailyState(daily.nameA, daily.nameB, () => {
                        head.appendChild(el('span', '', interpolate(resolved.chat.sender, viewer)));
                        head.appendChild(el('span', '', resolved.chat.time));
                        chatCard.appendChild(head);
                        chatCard.appendChild(el('div', 'tt-chat-bubble', interpolate(resolved.chat.text, viewer)));
                    });
                    card.appendChild(chatCard);
                }

                if (resolved.thinkLine) {
                    const think = el('div', 'tt-think-box');
                    think.appendChild(el('small', '', 'What you think before speaking'));
                    withDailyState(daily.nameA, daily.nameB, () => {
                        think.appendChild(document.createTextNode(interpolate(resolved.thinkLine, viewer)));
                    });
                    card.appendChild(think);
                }

                const choicesWrap = el('div', 'tt-choices');
                choicesWrap.setAttribute('role', 'group');
                choicesWrap.setAttribute('aria-labelledby', 'tt-daily-scene-title');
                node.choices.forEach((choice, idx) => {
                    const btn = el('button', 'tt-choice-btn');
                    btn.type = 'button';
                    btn.appendChild(el('span', 'tt-choice-key', String(idx + 1)));
                    const body = el('span', 'tt-choice-body');
                    withDailyState(daily.nameA, daily.nameB, () => {
                        const sp = el('span', '');
                        appendRichText(sp, interpolate(choiceTextFor(node, idx), viewer));
                        body.appendChild(sp);
                    });
                    btn.appendChild(body);
                    btn.addEventListener('click', () => {
                        if (justHandedOver()) return;
                        if (viewer === 'a') {
                            daily.a = idx;
                            saveDaily(daily);
                            handedOverAt = Date.now();
                            sound('pass');
                            announce(`Your answer is locked. Pass the phone to ${daily.nameB}`);
                        } else {
                            daily.b = idx;
                            saveDaily(daily);
                            track('daily_complete');
                            announce('Both answers are open');
                        }
                        drawView();
                    });
                    choicesWrap.appendChild(btn);
                });
                card.appendChild(choicesWrap);
                card.appendChild(backRow());
            }

            stage.appendChild(card);
            if (viewHeading) focusHeading(viewHeading);
            window.scrollTo({ top: 0, behavior: 'auto' });
        };

        drawView();
    }

    // Boot
    const searchParams = new URLSearchParams(location.search);
    const roomParam = searchParams.get('room');
    const dailyParam = searchParams.get('daily');
    const cmp = parseCompareHash();
    // A room or partner link wins; without this a refresh would open the daily question instead
    if (dailyParam && (roomParam || cmp)) clearDailyUrlParam();
    if (roomParam && Live && Live.isConfigured()) {
        renderLiveGuestJoin(Live.sanitizeRoomCode(roomParam));
    } else if (cmp && cmp.error) {
        try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
        renderSetup();
        showToast('That compare link looks damaged or incomplete—starting fresh instead.');
    } else if (cmp) {
        renderCompareWelcome(cmp);
    } else if (dailyParam === '1') {
        renderDailyQuestion();
    } else {
        renderSetup();
    }
})();
