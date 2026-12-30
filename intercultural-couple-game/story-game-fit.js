/* Two Tables, One Home — one screen, no scrolling.
 * Measures the screen after every change and arranges the game:
 * 1. the room takes the free space, 2. text and spaces get smaller step by step, 3. what still does not fit gets a second page.
 * This file only arranges. Without it the game works the same, but you scroll.
 */
(function () {
    'use strict';
    const page = document.querySelector('.tt-page');
    const shell = document.querySelector('.tt-shell');
    const stage = document.getElementById('tt-stage');
    const hud = document.getElementById('tt-hud');
    const live = document.getElementById('tt-live-status-row');
    const artWrap = document.getElementById('tt-art-wrap');
    if (!page || !shell || !stage || !artWrap || !window.MutationObserver) return;

    const STORY = '.tt-scene-text, .tt-think-box, .tt-whisper-card, .tt-wildcard-card, .tt-chat-card, .tt-reread-btn, .tt-lead-line, .tt-callback';
    const ANSWERS = '.tt-choice-btn, .tt-chat-draft-btn, .tt-slider-wrap, .tt-slider-input';
    const OVERLAP = 10;
    const LAST = 5;
    const MIN_ART = [150, 124, 100, 82, 62, 0];
    let current = null; // { card, kind, at, count }
    let queued = 0;
    let lastFit = '';

    const shown = (e) => Boolean(e && !e.hidden && e.getClientRects().length);
    const outer = (e) => {
        if (!shown(e)) return 0;
        const s = getComputedStyle(e);
        // offsetHeight, because a moving or growing element must not change the plan
        return e.offsetHeight + parseFloat(s.marginTop) + parseFloat(s.marginBottom);
    };
    const make = (tag, cls, text) => {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text) e.textContent = text;
        return e;
    };

    function kindOf(card) {
        if (card.querySelector('.tt-cast-box')) return 'form';
        if (card.classList.contains('tt-setup-card')) return 'setup';
        if (card.querySelector('.tt-trophy-row') || card.classList.contains('tt-ending-card')) return 'ending';
        if (card.querySelector('.tt-predict-box')) return 'guess';
        if (card.querySelector('.tt-reaction-box, .tt-talk-box, .tt-reveal-grid')) return 'result';
        if (card.querySelector(ANSWERS)) return 'play';
        return 'other';
    }

    // Our own buttons are written once and then only shown or hidden. Writing them again after every change
    // would start an endless race with Google Translate (English, Italian, English, ...)
    function clean(card) {
        card.querySelectorAll('.tt-off, .tt-page-first').forEach((e) => {
            if (!e.closest('.tt-fit-bar')) e.classList.remove('tt-off', 'tt-page-first');
        });
        card.querySelectorAll('.tt-fit-bar, .tt-fit-alt').forEach((e) => e.classList.add('tt-off'));
        card.style.minHeight = '';
        delete card.dataset.pages;
    }

    // Groups of elements that must stay together, one group per possible page part
    function partsOf(card, kind) {
        const all = Array.from(card.children).filter((e) => !e.hidden && !e.classList.contains('tt-fit-bar'));
        if (kind === 'form') {
            const boxes = Array.from(card.querySelectorAll('.tt-cast-box'));
            return boxes.length > 1 ? boxes.map((b) => [b]) : null;
        }
        if (kind === 'play') {
            const answers = all.filter((e) => e.matches(ANSWERS) || e.querySelector(ANSWERS));
            const story = all.filter((e) => e.matches(STORY) && !answers.includes(e));
            return answers.length && story.length ? [story, answers] : null;
        }
        if (kind !== 'result' && kind !== 'ending') return null;
        const groups = [];
        // The endings, the details and the last buttons always stand on one page
        let glue = false;
        all.forEach((e) => {
            if (kind === 'result' && e.matches('.tt-turn-banner, .tt-mood-banner')) return;
            const label = e.matches('.tt-setup-label, .tt-eyebrow, h1, .tt-verdict, .tt-ending-primary, .tt-hide-names-wrap, .tt-actions-secondary, .tt-trophy-row, .tt-ending-hint, .tt-details-toggle, .tt-details-panel');
            if (glue) groups[groups.length - 1].push(e); else groups.push([e]);
            glue = label;
        });
        return groups.length > 1 ? groups : null;
    }

    function pack(groups, room, firstLess) {
        const pages = [];
        let used = 0;
        groups.forEach((g) => {
            const h = g.reduce((n, e) => n + outer(e), 0);
            // used > 0: hidden parts have no height and must never make an empty page
            if (!pages.length || (used > 0 && used + h > room - (pages.length === 1 ? firstLess || 0 : 0))) { pages.push([]); used = 0; }
            pages[pages.length - 1].push(...g);
            used += h;
        });
        return pages;
    }

    function showPage(card, pages, at) {
        pages.forEach((p, i) => p.forEach((e) => e.classList.toggle('tt-off', i !== at)));
        // The first part of a later page: no line above it, and room for the sound button
        const first = at > 0 && pages[at].find((e) => e.getClientRects().length);
        if (first) first.classList.add('tt-page-first');
        card.dataset.pages = String(pages.length);
    }

    function goTo(at) {
        if (!current) return;
        // The next person starts with name and country, not with the optional box
        const open = current.kind === 'form' && current.card.querySelector('#tt-personal-toggle[aria-expanded="true"]');
        if (open) open.click();
        current.at = at;
        fit();
        window.scrollTo({ top: 0, behavior: 'instant' });
        const target = current.card.querySelector('.tt-title, .tt-step-label');
        if (target) { target.tabIndex = -1; target.focus({ preventScroll: true }); }
    }

    function makeBar(card) {
        const bar = make('div', 'tt-fit-bar tt-off');
        const button = (name, text, cls, onClick) => {
            const b = make('button', `tt-btn ${cls} tt-off`, text);
            b.type = 'button';
            b.dataset.bar = name;
            b.addEventListener('click', onClick);
            bar.appendChild(b);
        };
        const go = (step) => () => goTo(current.at + step);
        button('back', 'Back', 'tt-btn-outline tt-fit-back', go(-1));
        const dots = make('span', 'tt-fit-dots tt-off');
        dots.dataset.bar = 'dots';
        dots.setAttribute('role', 'img');
        bar.appendChild(dots);
        button('next', 'Next', 'tt-btn-primary', go(1));
        button('choose', 'Choose your answer', 'tt-btn-primary', go(1));
        button('again', 'Read the story again', 'tt-btn-outline tt-fit-small', () => goTo(0));
        const details = () => {
            const toggle = card.querySelector('.tt-details-toggle');
            if (toggle) toggle.click();
            requestAnimationFrame(() => {
                const again = card.querySelector('.tt-fit-details:not(.tt-off)');
                if (again) again.focus({ preventScroll: true });
            });
        };
        button('open', 'See the details', 'tt-btn-outline tt-fit-details', details);
        button('close', 'Close the details', 'tt-btn-outline tt-fit-details', details);
        card.appendChild(bar);
        return bar;
    }

    function addBar(card, kind, at, count) {
        if (kind === 'form') {
            const next = card.querySelector('#tt-step-next-btn');
            if (!next) return;
            let alt = next.querySelector('.tt-fit-alt');
            if (!alt) {
                const main = make('span', 'tt-fit-main');
                main.append(...next.childNodes);
                alt = make('span', 'tt-fit-alt', 'Next: Your partner');
                next.append(main, alt);
            }
            alt.classList.toggle('tt-off', at >= count - 1);
            next.querySelector('.tt-fit-main').classList.toggle('tt-off', at < count - 1);
            return;
        }
        const bar = card.querySelector(':scope > .tt-fit-bar') || makeBar(card);
        if (card.lastElementChild !== bar) card.appendChild(bar);
        const show = [];
        if (kind === 'play') {
            show.push(at < count - 2 ? 'next' : (at === count - 2 ? 'choose' : 'again'));
        } else {
            if (at > 0) show.push('back');
            show.push('dots');
            if (at < count - 1) show.push('next');
            const details = kind === 'ending' && at === count - 1 && card.querySelector('.tt-details-toggle');
            if (details) show.push(details.getAttribute('aria-expanded') === 'true' ? 'close' : 'open');
            const dots = bar.querySelector('.tt-fit-dots');
            dots.setAttribute('aria-label', `Page ${at + 1} of ${count}`);
            while (dots.children.length > count) dots.lastElementChild.remove();
            while (dots.children.length < count) dots.appendChild(make('i'));
            Array.from(dots.children).forEach((d, i) => d.classList.toggle('on', i === at));
        }
        bar.classList.toggle('tt-fit-after', kind !== 'play' && Boolean(card.querySelector('.tt-thumb-footer:not(.tt-off)')));
        Array.from(bar.children).forEach((e) => e.classList.toggle('tt-off', !show.includes(e.dataset.bar)));
        bar.classList.remove('tt-off');
    }

    function fit() {
        queued = 0;
        const card = stage.querySelector('.tt-card');
        if (!card) return;
        watch.disconnect();
        const moving = movements(card);
        try { arrange(card); } catch (e) { clean(card); page.removeAttribute('data-fit'); page.style.removeProperty('--tt-art-h'); }
        // Measuring hides parts for a moment, which would start their animation again: go on where it was
        movements(card).forEach((now) => {
            const was = moving.find((m) => m.target === now.target && m.name === now.name);
            if (was && was.time !== null) now.animation.currentTime = was.time;
        });
        lastFit = `${window.innerWidth}x${window.innerHeight}`;
        observe();
    }

    function movements(card) {
        if (!card.getAnimations) return [];
        return card.getAnimations({ subtree: true }).filter((a) => a.animationName && a.effect).map((a) => (
            { animation: a, target: a.effect.target, name: `${a.animationName}${a.effect.pseudoElement || ''}`, time: a.currentTime }));
    }

    function arrange(card) {
        const kind = kindOf(card);
        const isNew = !current || current.card !== card || current.kind !== kind;
        if (isNew) current = { card, kind, at: 0, seen: new WeakSet() };
        clean(card);
        const nav = document.getElementById('navbar');
        const top = nav ? Math.round(nav.getBoundingClientRect().height) : 71;
        const height = window.innerHeight - top;
        const width = document.documentElement.clientWidth;
        const hasArt = !artWrap.hidden;
        page.dataset.kind = kind;
        page.toggleAttribute('data-wide', width >= 1000 && height >= 430);
        page.toggleAttribute('data-narrow', width < 700);
        const low = width >= 700 && height <= 540;
        page.toggleAttribute('data-low', low);
        page.toggleAttribute('data-side', low && height <= 350);
        const setArt = (h) => { page.style.setProperty('--tt-art-h', `${Math.round(h)}px`); page.toggleAttribute('data-no-art', h < 1); };
        const above = () => outer(hud) + outer(live);
        const free = () => height - above() - (!hasArt ? 14 : (page.hasAttribute('data-no-art') ? 6 : -OVERLAP)) - 14;
        const tall = () => card.offsetHeight;

        let level = 0;
        let art = 0;
        const tryLevels = (from, measure) => {
            for (level = from; level <= LAST; level++) {
                page.dataset.fit = String(level);
                const least = hasArt ? MIN_ART[level] : 0;
                setArt(least);
                if (measure() + least <= free()) return true;
            }
            level = LAST;
            return false;
        };

        let pages = null;
        const parts = partsOf(card, kind);
        const onePerson = kind === 'form' && parts && (low || page.hasAttribute('data-narrow'));
        if (!onePerson && !tryLevels(0, tall) && parts) {
            pages = [];
        }
        if (onePerson || pages) {
            if (kind === 'form' || kind === 'play') {
                pages = parts;
                current.at = Math.min(current.at, pages.length - 1);
                // The same size on every page, so nothing jumps
                const fits = () => tryLevels(onePerson ? 0 : 1, () => Math.max(...pages.map((p, i) => {
                    clean(card); showPage(card, pages, i); addBar(card, kind, i, pages.length);
                    return tall();
                })));
                if (!fits() && kind === 'play' && parts[0].length > 1) {
                    // A long story: read it in two parts, then the answers
                    clean(card);
                    parts[1].forEach((e) => e.classList.add('tt-off'));
                    const pad = getComputedStyle(card);
                    const always = Array.from(card.children).filter((e) => !parts[0].includes(e)).reduce((n, e) => n + outer(e), 0);
                    const room = free() - parseFloat(pad.paddingTop) - parseFloat(pad.paddingBottom) - always - 74;
                    pages = pack(parts[0].map((e) => [e]), room).concat([parts[1]]);
                }
                current.at = Math.min(current.at, pages.length - 1);
            } else {
                // The picture only on the first page of the ending; the smallest number of pages wins
                const least = hasArt && kind === 'ending' && !low ? 84 : 0;
                // On the last result page "See the details" stands in the free place next to "Back"
                const extras = Array.from(card.querySelectorAll(kind === 'result' ? '.tt-title, .tt-reread-btn' : '.tt-details-toggle'));
                const groups = parts.map((g) => g.filter((e) => !extras.includes(e))).filter((g) => g.length);
                let best = null;
                [1, 2, 3, 4, 5].forEach((l) => {
                    page.dataset.fit = String(l);
                    clean(card);
                    setArt(0);
                    const pad = getComputedStyle(card);
                    const room = free() - parseFloat(pad.paddingTop) - parseFloat(pad.paddingBottom) - 76;
                    let made = pack(groups, room, least);
                    if (kind === 'ending' && made.length < 2) made = pack(groups, room * 0.6, least);
                    // A page that is too tall counts as three extra pages
                    const cost = made.length + (made.some((p) => p.reduce((n, e) => n + outer(e), 0) > room) ? 3 : 0);
                    if (!best || cost < best.cost) best = { l, made, cost };
                });
                page.dataset.fit = String(best.l);
                pages = best.made;
                // The same number of pages, but evenly filled: never a last page with almost nothing on it
                if (kind === 'ending' && pages.length > 1) {
                    clean(card);
                    setArt(0);
                    const pad = getComputedStyle(card);
                    const full = free() - parseFloat(pad.paddingTop) - parseFloat(pad.paddingBottom) - 76;
                    for (let room = full - 20; room > full * 0.4; room -= 20) {
                        const even = pack(groups, room, least);
                        if (even.length > pages.length) break;
                        pages = even;
                    }
                }
                current.at = Math.min(current.at, pages.length - 1);
                // Something opened after a tap: stay with the button that was tapped
                if (current.touched) {
                    const there = pages.findIndex((p) => p.includes(current.touched));
                    if (there >= 0) current.at = there;
                    current.touched = null;
                }
                // Never jump over something the player has not seen yet
                const missed = pages.findIndex((p) => p.some((e) => !current.seen.has(e)));
                if (missed >= 0 && missed < current.at) current.at = missed;
                pages[current.at].forEach((e) => current.seen.add(e));
                setArt(current.at === 0 ? least : 0);
                pages.extras = extras;
            }
            clean(card);
            showPage(card, pages, current.at);
            (pages.extras || []).forEach((e) => e.classList.add('tt-off'));
            if (pages.length > 1) addBar(card, kind, current.at, pages.length);
        }
        current.count = pages ? pages.length : 1;

        // The room gets what is left, the card ends at the bottom of the screen
        const least = hasArt ? parseFloat(page.style.getPropertyValue('--tt-art-h')) || 0 : 0;
        if (hasArt && pages && (kind === 'result' || (kind === 'ending' && current.at > 0))) {
            // A page with little text: the room comes back and fills it
            setArt(1);
            const space = Math.min(height * 0.46, width * 0.56, 430, free() - tall());
            art = space >= 84 ? space : 0;
            setArt(art);
        } else if (hasArt) {
            const most = Math.min(height * 0.46, width * 0.56, 430);
            art = least < 1 && free() - tall() < 48 ? 0 : Math.max(least, Math.min(most, free() - tall()));
            setArt(art);
        }
        const rest = free() - art;
        if (isNew && window.scrollY > 0) window.scrollTo({ top: 0, behavior: 'instant' });
        if (kind !== 'other' || hasArt) card.style.minHeight = `${Math.max(0, Math.floor(rest))}px`;
    }

    stage.addEventListener('click', (e) => {
        if (!current || e.target.closest('.tt-fit-bar') || !e.target.closest('button, summary, label')) return;
        let part = e.target;
        while (part && part.parentElement !== current.card) part = part.parentElement;
        current.touched = part;
    }, true);

    // "Next" and "Back" of the form first change the person, then the step
    stage.addEventListener('click', (e) => {
        if (!current || current.kind !== 'form' || current.count < 2) return;
        const next = e.target.closest('#tt-step-next-btn');
        const back = e.target.closest('#tt-step-back-btn');
        const to = next ? current.at + 1 : (back ? current.at - 1 : -1);
        if ((next || back) && to >= 0 && to < current.count) {
            e.preventDefault();
            e.stopPropagation();
            goTo(to);
        }
    }, true);

    const ask = () => { if (!queued) queued = requestAnimationFrame(fit); };
    const watch = new MutationObserver(ask);
    function observe() {
        watch.observe(stage, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class', 'open'] });
        watch.observe(hud, { attributes: true, attributeFilter: ['hidden'] });
        watch.observe(artWrap, { attributes: true, attributeFilter: ['hidden'] });
    }
    let lastW = window.innerWidth;
    let timer = 0;
    window.addEventListener('resize', () => {
        // The keyboard of a phone also changes the height: do not move the fields while somebody types
        const typing = document.activeElement && /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName) && document.activeElement.type !== 'range';
        if (typing && window.innerWidth === lastW) return;
        lastW = window.innerWidth;
        clearTimeout(timer);
        timer = setTimeout(ask, 120);
    });
    // The keyboard closed: only measure again when the screen really has another size
    document.addEventListener('focusout', () => {
        clearTimeout(timer);
        timer = setTimeout(() => { if (lastFit !== `${window.innerWidth}x${window.innerHeight}`) ask(); }, 350);
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(ask);
    window.addEventListener('load', ask);
    page.classList.add('tt-fit');
    observe();
    fit();
})();
