/* Two Tables, One Home — Optional Live 2-Phone Mode (Supabase Realtime Broadcast + Presence)
 * Zero database tables/writes. Activate by pasting your Supabase Project URL + Anon Key below.
 */
(function (global) {
    'use strict';

    const SUPABASE_CONFIG = {
        url: 'https://ibcglpxjbprktgtimyvl.supabase.co',
        anonKey: 'sb_publishable_-9UC-JalEU8kkqqedVhO4Q_BT93MTrZ'
    };

    const SUPABASE_JS_VERSION = '2.121.0';
    const SUPABASE_JS_URL = `https://cdn.jsdelivr.net/npm/@supabase/supabase-js@${SUPABASE_JS_VERSION}/dist/umd/supabase.js`;
    const SUPABASE_JS_SRI = 'sha384-8iyj9fdzaHyaEbnrpV+/XO7DfQDpyCLUCXjvf8ZUSCdo2V6Tl2aFEkgp+PKsaN+p';
    const ROOM_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const PLAYER_ID_KEY = 'ym_two_tables_pid';

    function getPlayerId() {
        try {
            let pid = sessionStorage.getItem(PLAYER_ID_KEY);
            if (pid && /^[a-zA-Z0-9_-]{8,40}$/.test(pid)) return pid;
            const buf = new Uint32Array(3);
            if (global.crypto && typeof global.crypto.getRandomValues === 'function') {
                global.crypto.getRandomValues(buf);
                pid = 'p_' + Array.from(buf).map(n => n.toString(36)).join('');
            } else {
                pid = 'p_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
            }
            sessionStorage.setItem(PLAYER_ID_KEY, pid);
            return pid;
        } catch (e) {
            return 'p_' + Math.random().toString(36).slice(2, 12);
        }
    }

    function isConfigured() {
        return Boolean(
            SUPABASE_CONFIG.url &&
            SUPABASE_CONFIG.anonKey &&
            SUPABASE_CONFIG.url.startsWith('https://')
        );
    }

    function generateRoomCode() {
        let code = '';
        const buf = new Uint32Array(6);
        if (global.crypto && typeof global.crypto.getRandomValues === 'function') {
            global.crypto.getRandomValues(buf);
            for (let i = 0; i < 6; i++) {
                code += ROOM_CHARS[buf[i] % ROOM_CHARS.length];
            }
        } else {
            for (let i = 0; i < 6; i++) {
                code += ROOM_CHARS[Math.floor(Math.random() * ROOM_CHARS.length)];
            }
        }
        return code;
    }

    function sanitizeRoomCode(raw) {
        return String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    }

    function clampNum(val, min, max, fallback) {
        const n = Number(val);
        if (!Number.isFinite(n)) return fallback;
        return Math.min(max, Math.max(min, Math.round(n)));
    }

    function sanitizePayload(type, payload) {
        if (!payload || typeof payload !== 'object') return null;
        if (type === 'choice_lock') {
            const out = {
                role: payload.role === 'host' ? 'host' : 'guest',
                nodeId: String(payload.nodeId || '').slice(0, 64),
                choiceIndex: clampNum(payload.choiceIndex, -1, 10, -1)
            };
            if (payload.sliderVal !== undefined && payload.sliderVal !== null) {
                out.sliderVal = clampNum(payload.sliderVal, 0, 100, 50);
            }
            if (payload.prediction !== undefined && payload.prediction !== null) {
                out.prediction = clampNum(payload.prediction, 0, 10, -1);
            }
            return out;
        }
        if (type === 'scene_ready' || type === 'scene_next_ready') {
            return {
                role: payload.role === 'host' ? 'host' : 'guest',
                nodeId: String(payload.nodeId || '').slice(0, 64)
            };
        }
        if (type === 'sync_request') {
            return { role: payload.role === 'host' ? 'host' : 'guest' };
        }
        if (type === 'room_left') {
            return {
                role: payload.role === 'host' ? 'host' : 'guest',
                name: String(payload.name || '').slice(0, 40)
            };
        }
        if (type === 'guest_profile') {
            return {
                role: 'guest',
                name: String(payload.name || '').trim().slice(0, 40),
                age: clampNum(payload.age, 18, 99, 28),
                country: String(payload.country || '').trim().slice(0, 40),
                comfortFood: String(payload.comfortFood || '').trim().slice(0, 60),
                holiday: String(payload.holiday || '').trim().slice(0, 60),
                relativeTitle: String(payload.relativeTitle || '').trim().slice(0, 60),
                look: clampNum(payload.look, 0, 2999999, 1),
                sex: ['m', 'w'].includes(payload.sex) ? payload.sex : ''
            };
        }
        if (type === 'sync_state') {
            const m = payload.meters || {};
            const cleanFlags = {};
            if (payload.flags && typeof payload.flags === 'object' && !Array.isArray(payload.flags)) {
                Object.keys(payload.flags).slice(0, 20).forEach((k) => {
                    const key = String(k).replace(/[^a-zA-Z0-9_]/g, '').slice(0, 40);
                    const val = String(payload.flags[k] || '').replace(/[^a-zA-Z0-9_]/g, '').slice(0, 40);
                    if (key && val) cleanFlags[key] = val;
                });
            }
            const cleanList = (arr) => Array.isArray(arr)
                ? arr.slice(0, 20).map(v => String(v || '').replace(/[^a-zA-Z0-9_]/g, '').slice(0, 40)).filter(Boolean)
                : [];
            const cleanSeq = Array.isArray(payload.sequence)
                ? payload.sequence.slice(0, 48).map(v => String(v || '').replace(/[^a-zA-Z0-9_]/g, '').slice(0, 48)).filter(Boolean)
                : [];
            const cleanOrder = Array.isArray(payload.choiceOrder)
                ? payload.choiceOrder.slice(0, 10).map(v => clampNum(v, 0, 9, 0))
                : [];
            const optNum = (v, min, max) => (v === null || v === undefined || !Number.isFinite(Number(v)))
                ? null
                : Math.min(max, Math.max(min, Math.round(Number(v))));
            let cleanResolved = null;
            if (payload.resolvedNode && typeof payload.resolvedNode === 'object') {
                const rn = payload.resolvedNode;
                cleanResolved = {
                    nodeId: String(rn.nodeId || '').replace(/[^a-zA-Z0-9_]/g, '').slice(0, 48),
                    mode: String(rn.mode || 'live').replace(/[^a-z]/g, '').slice(0, 12),
                    pickA: optNum(rn.pickA, 0, 10),
                    pickB: optNum(rn.pickB, 0, 10),
                    sliderA: optNum(rn.sliderA, 0, 100),
                    sliderB: optNum(rn.sliderB, 0, 100),
                    aligned: Boolean(rn.aligned),
                    mindHitA: Boolean(rn.mindHitA),
                    mindHitB: Boolean(rn.mindHitB),
                    chosenIdx: optNum(rn.chosenIdx, 0, 10),
                    timedOut: Boolean(rn.timedOut)
                };
            }
            const cleanLock = (lk) => {
                if (!lk || typeof lk !== 'object') return null;
                const idx = optNum(lk.choiceIndex, 0, 10);
                if (idx === null) return null;
                return {
                    choiceIndex: idx,
                    sliderVal: optNum(lk.sliderVal, 0, 100),
                    prediction: optNum(lk.prediction, 0, 10)
                };
            };
            return {
                nodeId: String(payload.nodeId || '').slice(0, 64),
                sequence: cleanSeq,
                sequenceIndex: clampNum(payload.sequenceIndex, 0, 48, 0),
                choiceOrder: cleanOrder,
                meters: {
                    trust: clampNum(m.trust, 0, 100, 50),
                    respect: clampNum(m.respect, 0, 100, 50),
                    boundaries: clampNum(m.boundaries, 0, 100, 50),
                    adaptability: clampNum(m.adaptability, 0, 100, 50)
                },
                flags: cleanFlags,
                badges: cleanList(payload.badges),
                keepsakes: cleanList(payload.keepsakes),
                syncMatches: clampNum(payload.syncMatches, 0, 500, 0),
                syncTotal: clampNum(payload.syncTotal, 0, 500, 0),
                streak: clampNum(payload.streak, 0, 500, 0),
                lead: payload.lead === 'b' ? 'b' : 'a',
                mindReader: clampNum(payload.mindReader, 0, 500, 0),
                mindReaderA: clampNum(payload.mindReaderA, 0, 500, 0),
                mindReaderB: clampNum(payload.mindReaderB, 0, 500, 0),
                boldPicks: clampNum(payload.boldPicks, 0, 500, 0),
                lockA: cleanLock(payload.lockA),
                lockB: cleanLock(payload.lockB),
                revealed: Boolean(payload.revealed),
                readyA: Boolean(payload.readyA),
                readyB: Boolean(payload.readyB),
                roomStarted: Boolean(payload.roomStarted),
                resolvedNode: cleanResolved,
                at: clampNum(payload.at, 0, 9e15, 0)
            };
        }
        if (type === 'room_meta') {
            const cast = payload.cast || {};
            const a = cast.a || {};
            const b = cast.b || {};
            const cleanSeq = Array.isArray(payload.sequence)
                ? payload.sequence.slice(0, 48).map(v => String(v || '').replace(/[^a-zA-Z0-9_]/g, '').slice(0, 48)).filter(Boolean)
                : [];
            return {
                pacing: ['quick', 'short', 'standard', 'full', 'spicy', 'life'].includes(payload.pacing) ? payload.pacing : 'standard',
                sequence: cleanSeq,
                cast: {
                    a: {
                        name: String(a.name || '').slice(0, 40),
                        age: clampNum(a.age, 18, 99, 28),
                        country: String(a.country || '').slice(0, 40),
                        comfortFood: String(a.comfortFood || '').trim().slice(0, 60),
                        holiday: String(a.holiday || '').trim().slice(0, 60),
                        relativeTitle: String(a.relativeTitle || '').trim().slice(0, 60),
                        look: clampNum(a.look, 0, 2999999, 0),
                        sex: ['m', 'w'].includes(a.sex) ? a.sex : ''
                    },
                    b: {
                        name: String(b.name || '').slice(0, 40),
                        age: clampNum(b.age, 18, 99, 28),
                        country: String(b.country || '').slice(0, 40),
                        comfortFood: String(b.comfortFood || '').trim().slice(0, 60),
                        holiday: String(b.holiday || '').trim().slice(0, 60),
                        relativeTitle: String(b.relativeTitle || '').trim().slice(0, 60),
                        look: clampNum(b.look, 0, 2999999, 1),
                        sex: ['m', 'w'].includes(b.sex) ? b.sex : ''
                    }
                }
            };
        }
        return null;
    }

    let client = null;
    let channel = null;
    let currentRoom = '';
    let currentRole = 'host';
    let handlers = {};
    let joinSeq = 0;
    let leaving = null;

    async function ensureClient() {
        if (!isConfigured()) return null;
        if (client) return client;
        if (!global.supabase || !global.supabase.createClient) {
            await new Promise((resolve, reject) => {
                const s = document.createElement('script');
                s.src = SUPABASE_JS_URL;
                s.integrity = SUPABASE_JS_SRI;
                s.crossOrigin = 'anonymous';
                s.onload = resolve;
                s.onerror = () => {
                    // Remove failed script element so a second Retry actually tries again
                    if (s.parentNode) s.parentNode.removeChild(s);
                    reject(new Error('supabase_load_failed'));
                };
                document.head.appendChild(s);
            });
        }
        client = global.supabase.createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey, {
            realtime: { params: { eventsPerSecond: 10 } }
        });
        return client;
    }

    async function joinRoom(roomCode, role, callbacks) {
        const cleanCode = sanitizeRoomCode(roomCode);
        if (!cleanCode || !isConfigured()) {
            return { ok: false, reason: isConfigured() ? 'invalid_code' : 'not_configured' };
        }
        handlers = callbacks || {};
        currentRoom = cleanCode;
        currentRole = role === 'guest' ? 'guest' : 'host';
        const seq = ++joinSeq;

        try {
            const sb = await ensureClient();
            if (!sb) return { ok: false, reason: 'client_unavailable' };
            if (leaving) await leaving;
            if (channel) {
                try { await channel.unsubscribe(); } catch (e) {}
            }
            // The player left or typed another code while we were connecting
            if (seq !== joinSeq) return { ok: false, reason: 'cancelled' };

            channel = sb.channel('ym-room-' + cleanCode, {
                config: {
                    broadcast: { self: false },
                    presence: { key: currentRole }
                }
            });

            const ch = channel;
            let rejectedFull = false;
            ['choice_lock', 'scene_ready', 'scene_next_ready', 'sync_request', 'sync_state', 'room_meta', 'room_left', 'guest_profile'].forEach((evt) => {
                channel.on('broadcast', { event: evt }, (msg) => {
                    if (channel !== ch || rejectedFull) return;
                    const clean = sanitizePayload(evt, msg && msg.payload);
                    if (clean && typeof handlers.onEvent === 'function') {
                        handlers.onEvent(evt, clean);
                    }
                });
            });

            const myPid = getPlayerId();
            let presenceChecked = false;
            let admitted = false;

            const checkPresenceAdmission = () => {
                if (channel !== ch) return false;
                const pState = channel.presenceState() || {};
                const partnerKey = currentRole === 'host' ? 'guest' : 'host';
                const ownArr = Array.isArray(pState[currentRole]) ? pState[currentRole] : [];
                const otherSameRole = ownArr.some(e => e && e.pid && e.pid !== myPid);
                const partnerArr = Array.isArray(pState[partnerKey]) ? pState[partnerKey] : [];
                const distinctRoles = Object.keys(pState).filter(k => Array.isArray(pState[k]) && pState[k].length > 0);
                if (!admitted && (otherSameRole || (distinctRoles.length >= 2 && !ownArr.some(e => e && e.pid === myPid)))) {
                    rejectedFull = true;
                    if (typeof handlers.onStatus === 'function') handlers.onStatus('room_full');
                    leaveRoom();
                    return false;
                }
                if (!admitted) {
                    admitted = true;
                    channel.track({ role: currentRole, pid: myPid, ts: Date.now() }).then(() => {
                        if (typeof handlers.onStatus === 'function') handlers.onStatus('connected');
                        if (typeof handlers.onReconnected === 'function') handlers.onReconnected();
                    }).catch(() => {});
                }
                const hasPartner = partnerArr.length > 0;
                if (typeof handlers.onPresence === 'function') {
                    handlers.onPresence(hasPartner ? 'connected' : 'left');
                }
                return true;
            };

            channel.on('presence', { event: 'sync' }, () => {
                if (rejectedFull) return;
                presenceChecked = true;
                checkPresenceAdmission();
            });

            await channel.subscribe(async (status) => {
                if (channel !== ch || rejectedFull) return;
                if (status === 'SUBSCRIBED') {
                    if (admitted) {
                        // Reconnect: re-track and notify engine to re-send lock/ready/snapshot
                        await channel.track({ role: currentRole, pid: myPid, ts: Date.now() });
                        if (typeof handlers.onStatus === 'function') handlers.onStatus('connected');
                        if (typeof handlers.onReconnected === 'function') handlers.onReconnected();
                    } else {
                        // Wait briefly for first presence sync before admitting a new member
                        setTimeout(() => {
                            if (!presenceChecked && !admitted && !rejectedFull) {
                                presenceChecked = true;
                                checkPresenceAdmission();
                            }
                        }, 900);
                    }
                } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
                    if (typeof handlers.onStatus === 'function') handlers.onStatus('reconnecting');
                }
            });

            return { ok: true, roomCode: cleanCode };
        } catch (err) {
            return { ok: false, reason: 'connect_failed' };
        }
    }

    function send(eventType, payload) {
        if (!channel) return;
        const clean = sanitizePayload(eventType, payload);
        if (!clean) return;
        channel.send({ type: 'broadcast', event: eventType, payload: clean }).catch(() => {});
    }

    async function leaveRoom() {
        joinSeq++;
        currentRoom = '';
        const old = channel;
        channel = null;
        if (!old) return;
        leaving = Promise.resolve(old.unsubscribe()).catch(() => {});
        await leaving;
    }

    // Look into a room without entering it: 'open', 'full', 'missing' (no host there) or 'offline'
    async function findRoom(roomCode) {
        const cleanCode = sanitizeRoomCode(roomCode);
        if (cleanCode.length !== 6) return 'missing';
        let probe = null;
        const answer = await new Promise((resolve) => {
            let done = false;
            const finish = (v) => { if (!done) { done = true; resolve(v); } };
            setTimeout(() => finish('offline'), 10000);
            (async () => {
                const sb = await ensureClient();
                if (!sb || done) return finish('offline');
                if (leaving) await leaving;
                probe = sb.channel('ym-room-' + cleanCode, {
                    config: { broadcast: { self: false }, presence: { key: 'look' } }
                });
                probe.on('presence', { event: 'sync' }, () => {
                    const st = probe.presenceState() || {};
                    if (!Array.isArray(st.host) || !st.host.length) return;
                    const guests = Array.isArray(st.guest) ? st.guest : [];
                    finish(guests.some(g => g && g.pid && g.pid !== getPlayerId()) ? 'full' : 'open');
                });
                await probe.subscribe((status) => {
                    // The list of players arrives just after connecting; a slow phone gets a little longer
                    if (status === 'SUBSCRIBED') setTimeout(() => finish('missing'), 3000);
                    if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') finish('offline');
                });
            })().catch(() => finish('offline'));
        });
        if (probe) {
            leaving = Promise.resolve(probe.unsubscribe()).catch(() => {});
            await leaving;
        }
        return answer;
    }

    global.TwoTablesLive = {
        config: SUPABASE_CONFIG,
        isConfigured,
        generateRoomCode,
        sanitizeRoomCode,
        joinRoom,
        findRoom,
        send,
        leaveRoom,
        getRoomCode: () => currentRoom,
        getRole: () => currentRole
    };
})(window);
