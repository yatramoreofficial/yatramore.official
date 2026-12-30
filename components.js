window.DEBUG_MODE = false;

window.debugLog = function (...args) {
    if (window.DEBUG_MODE) {
        console.log(...args);
    }
};

window.showToast = function (message, isSuccess = true) {
    let toastContainer = document.getElementById("toast-container");
    if (!toastContainer) {
        toastContainer = document.createElement("div");
        toastContainer.id = "toast-container";
        toastContainer.style.cssText = "position: fixed; top: 100px; left: 50%; transform: translateX(-50%); z-index: 10000; display: flex; flex-direction: column; gap: 12px; pointer-events: none; align-items: center;";
        document.body.appendChild(toastContainer);
    }

    const toast = document.createElement("div");

    const iconClass = isSuccess ? "fa-solid fa-circle-check" : "fa-solid fa-circle-exclamation";
    const bgColor = isSuccess ? "rgba(20, 20, 20, 0.65)" : "rgba(30, 10, 10, 0.65)";
    const borderColor = isSuccess ? "rgba(74, 222, 128, 0.3)" : "rgba(248, 113, 113, 0.3)";
    const shadowColor = isSuccess ? "rgba(74, 222, 128, 0.15)" : "rgba(248, 113, 113, 0.15)";
    const iconColor = isSuccess ? "#4ade80" : "#f87171";

    toast.style.cssText = `
        display: flex;
        align-items: center;
        gap: 14px;
        background: ${bgColor};
        color: #f8fafc;
        padding: 14px 28px 14px 20px;
        border-radius: 50px;
        font-family: "Inter", system-ui, -apple-system, sans-serif;
        font-size: 15px;
        font-weight: 500;
        letter-spacing: 0.2px;
        border: 1px solid ${borderColor};
        box-shadow: 0 10px 40px -10px ${shadowColor}, inset 0 1px 0 rgba(255, 255, 255, 0.1);
        backdrop-filter: blur(16px) saturate(180%);
        -webkit-backdrop-filter: blur(16px) saturate(180%);
        opacity: 0;
        transform: translateY(-30px) scale(0.9);
        transition: all 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
    `;

    toast.innerHTML = `
        <i class="${iconClass}" style="color: ${iconColor}; font-size: 20px; filter: drop-shadow(0 0 8px ${iconColor});"></i>
        <span>${message}</span>
    `;

    toastContainer.appendChild(toast);

    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            toast.style.opacity = "1";
            toast.style.transform = "translateY(0) scale(1)";
        });
    });

    setTimeout(() => {
        toast.style.opacity = "0";
        toast.style.transform = "translateY(-20px) scale(0.95)";
        toast.style.transition = "all 0.4s cubic-bezier(0.4, 0, 0.2, 1)";
        setTimeout(() => toast.remove(), 400);
    }, 4000);
};

const YatrAmore = {
    sanitize(str) {
        if (!str) return '';
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    },

    renderNav(activePage) {
        const nav = document.getElementById('navbar');
        if (!nav) return;

        const links = [
            { href: '/', label: 'Home', anchor: false },
            { href: '/#connect', label: 'Community', anchor: false },
            { href: '/#about', label: 'About', anchor: false },
            { href: '/our-journey', label: 'Journey', anchor: false },
            { href: '/van-life', label: 'VanLife', anchor: false },
            { href: '/collaborator', label: 'Collaborator', anchor: false },
            { href: '/blog', label: 'Story', anchor: false },
            { href: '/vlog', label: 'Vlog', anchor: false },
            { href: '/faq', label: 'FAQ', anchor: false },
            { href: '/#contact', label: 'Contact', anchor: false }
        ];

        const isCupidPage = activePage === 'cupid';
        const cupidIconContent = `
        <div style="position: relative; display: flex; align-items: center; justify-content: center; width: 2.6rem; height: 2.6rem;">
            <svg viewBox="0 0 100 100" style="width: 100%; height: 100%; overflow: visible;" aria-hidden="true">
                <style>
                    .cupid-wing-left { transform-origin: 40px 50px; animation: flapLeft 0.8s ease-in-out infinite alternate; }
                    .cupid-wing-right { transform-origin: 60px 50px; animation: flapRight 0.8s ease-in-out infinite alternate; }
                    @keyframes flapLeft { 0% { transform: rotate(0deg); } 100% { transform: rotate(15deg) skewY(-15deg); } }
                    @keyframes flapRight { 0% { transform: rotate(0deg); } 100% { transform: rotate(-15deg) skewY(15deg); } }
                    .cupid-heart { transform-origin: 50px 50px; transition: transform 0.3s ease, fill 0.3s ease, stroke 0.3s ease; }
                    .nav-icon-link:hover .cupid-heart { transform: scale(1.15); fill: #f44336; stroke: #f44336; }
                    @keyframes floatCupid { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
                    .cupid-group { animation: floatCupid 2s ease-in-out infinite; }
                </style>
                <g class="cupid-group">
                    <!-- lef-win -->
                    <path class="cupid-wing-left" d="M35 45 C 15 25, 5 35, 10 45 C 5 50, 10 60, 20 55 C 15 65, 25 70, 35 60 Z" fill="transparent" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/>
                    <!-- rig-win -->
                    <path class="cupid-wing-right" d="M65 45 C 85 25, 95 35, 90 45 C 95 50, 90 60, 80 55 C 85 65, 75 70, 65 60 Z" fill="transparent" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/>
                    <!-- hea -->
                    <path class="cupid-heart" d="M50 80 C 50 80, 25 55, 25 35 C 25 20, 40 15, 50 25 C 60 15, 75 20, 75 35 C 75 55, 50 80, 50 80 Z" fill="currentColor" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/>
                </g>
            </svg>
            <span id="nav-cupid-notification" style="display: none; position: absolute; top: -2px; right: -2px; font-size: 0.65rem; font-family: sans-serif; background-color: #f44336; color: white; border-radius: 50%; width: 16px; height: 16px; align-items: center; justify-content: center; font-weight: bold; box-shadow: 0 0 0 2px var(--bg-nav); font-style: normal; z-index: 10;">0</span>
        </div>`;

        const isCollaboratorPage = activePage === 'collaborator';
        const luckyDrawHref = isCollaboratorPage ? '#lucky-draw' : '/collaborator#lucky-draw';

        const gameIconContent = '<style>@keyframes gameWiggle { 0%, 100% { transform: rotate(0deg) scale(1); } 30% { transform: rotate(-10deg) scale(1.08); } 65% { transform: rotate(8deg) scale(1.08); } } .nav-icon-link:hover .game-wiggle { animation: gameWiggle 0.6s ease-in-out; }</style><i class="fa-solid fa-gamepad game-wiggle" style="font-size: 1.65rem;"></i>';

        const iconLinks = [
            { href: '/family-tree', label: 'Family Tree', id: 'family-tree', icon: '<style>@keyframes leafWavy { 0%, 100% { transform: rotate(0deg); } 25% { transform: rotate(-15deg); } 75% { transform: rotate(15deg); } } .nav-icon-link:hover .leaf-wavy { animation: leafWavy 1.5s ease-in-out infinite; transform-origin: bottom center; }</style><i class="fa-solid fa-seedling leaf-wavy" style="font-size: 1.6rem;"></i>' },
            { href: '/intercultural-couple-game/', label: 'Couple Game', id: 'intercultural-couple-game', icon: gameIconContent },
            { href: luckyDrawHref, label: 'Lucky Draw', id: 'lucky-draw', icon: '<svg viewBox="0 0 100 100" style="width: 2.2rem; height: 2.2rem; overflow: visible;" aria-hidden="true"><style>.lucky-wheel-group { transform-origin: 50px 50px; transition: transform 1.5s cubic-bezier(0.175, 0.885, 0.32, 1.15); } .nav-icon-link:hover .lucky-wheel-group { transform: rotate(720deg); }</style><g class="lucky-wheel-group"><circle cx="50" cy="50" r="46" stroke="currentColor" stroke-width="3" fill="none"/><circle cx="50" cy="50" r="43" stroke="currentColor" stroke-width="1" fill="none"/><circle cx="50" cy="50" r="36" stroke="currentColor" stroke-width="14" stroke-dasharray="18.85 18.85" fill="none"/><circle cx="50" cy="50" r="28" stroke="currentColor" stroke-width="2" fill="none"/><circle cx="50" cy="4" r="2.5" fill="currentColor"/><circle cx="50" cy="96" r="2.5" fill="currentColor"/><circle cx="4" cy="50" r="2.5" fill="currentColor"/><circle cx="96" cy="50" r="2.5" fill="currentColor"/><circle cx="17.5" cy="17.5" r="2.5" fill="currentColor"/><circle cx="82.5" cy="82.5" r="2.5" fill="currentColor"/><circle cx="17.5" cy="82.5" r="2.5" fill="currentColor"/><circle cx="82.5" cy="17.5" r="2.5" fill="currentColor"/></g><path d="M 50 1 L 56 12 L 44 12 Z" fill="currentColor" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/><text x="50" y="55" font-family="\'Brush Script MT\', \'Pacifico\', cursive" font-weight="normal" font-size="18" text-anchor="middle" fill="currentColor">Lucky</text></svg>' }
        ];

        if (!isCupidPage) {
            iconLinks.push({ href: '/cupid', label: 'Matches', id: 'nav-cupid-icon', icon: cupidIconContent });
        }

        const isIndex = activePage === 'index';
        const navLinksHTML = links.map(link => {
            let href = link.href;
            if (isIndex) {
                if (link.href === '/') href = '#home';
                else if (link.href === '/#connect') href = '#connect';
                else if (link.href === '/#about') href = '#about';
                else if (link.href === '/#contact') href = '#contact';
            }

            const linkKey = link.label.toLowerCase().replace(/\s+/g, '-');
            const isSponsorLegacy = (activePage === 'sponsor' && linkKey === 'collaborator');
            const isStory = (activePage === 'blog' && linkKey === 'story');
            const isActive = (activePage === linkKey) || isSponsorLegacy || isStory;
            let activeAttrs = isActive ? ' class="active" aria-current="page"' : '';

            return `<a href="${href}"${activeAttrs}>${link.label}</a>`;
        }).join('\n                ');

        const iconLinksHTML = iconLinks.map(link => {
            const isActive = activePage === link.id;
            const iconClass = isActive ? 'nav-icon-link active' : 'nav-icon-link';
            return `<a href="${link.href}" class="${iconClass}" title="${link.label}" aria-label="${link.label}" ${isActive ? 'aria-current="page"' : ''}>${link.icon}</a>`;
        }).join('\n                ');

        const brandTag = isIndex ? 'div' : 'a';
        const brandAttrs = isIndex
            ? 'class="brand brand-text"'
            : 'href="/" class="brand brand-text" style="text-decoration: none; color: inherit;"';

        const isMatchmaking = window.location.pathname.includes('matchmaking') || window.location.pathname.includes('cupid');
        const chatInboxIconHTML = isMatchmaking ? `
                <!-- cha-inb-ico -->
                <button id="nav-inbox-btn" class="nav-icon-link" title="Inbox" aria-label="Inbox" style="background:none; border:none; padding:0; cursor:pointer; position:relative; color:var(--brand-brown); margin-right: 10px; display:inline-flex; align-items:center; justify-content:center;">
                    ${cupidIconContent}
                </button>` : '';

        nav.innerHTML = `
        <a href="#main-content" class="skip-link">Skip to content</a>
        <div class="container nav-content">
            <${brandTag} ${brandAttrs}>
                <img src="/Images/logo.svg" alt="YatrAmore Nav Logo" class="nav-logo" width="38" height="38">
                YatrAmore
            </${brandTag}>

            <div class="nav-links" id="nav-links">
                ${navLinksHTML}
            </div>

            <div class="nav-right-controls">
                ${iconLinksHTML}
                ${chatInboxIconHTML}
                <div class="nav-lang-wrapper" id="nav-lang-wrapper">
                    <button class="nav-lang-btn" id="nav-lang-btn" title="Translate this page" aria-label="Open language selector" aria-expanded="false">
                        <i class="fas fa-globe"></i>
                        <span class="nav-lang-label">Translate</span>
                    </button>
                    <div class="nav-lang-dropdown" id="nav-lang-dropdown" role="dialog" aria-label="Language selector">
                        <div class="nav-lang-dropdown-header">
                            <i class="fas fa-globe"></i>
                            <div>
                                <strong>Translate Page</strong>
                                <p>Select your language</p>
                            </div>
                        </div>
                        <div class="nav-lang-search-wrap">
                            <i class="fas fa-search nav-lang-search-icon"></i>
                            <input type="text" id="nav-language-search" placeholder="Search language..." autocomplete="off" aria-label="Search languages">
                        </div>
                        <div id="nav-language-results" class="nav-language-results"></div>
                        <div id="google_translate_element" style="display:none !important;"></div>
                    </div>
                </div>
                <div class="hamburger" id="hamburger" role="button" tabindex="0" aria-label="Toggle navigation menu" aria-expanded="false">
                    <i class="fas fa-bars"></i>
                </div>
            </div>
        </div>`;

        if (!document.getElementById('main-content')) {
            const mainTarget = document.querySelector('main') ||
                document.querySelector('.hero, .travel-hero, .faq-hero, .policy-hero, .page-content');
            if (mainTarget) mainTarget.id = 'main-content';
        }

    },

    checkGlobalUnreadMessages: async function () {
    },

    startNotificationPolling: function () {
    },


    renderFooter() {
        const footer = document.querySelector('footer:not(.post-footer)');
        if (!footer) return;

        footer.innerHTML = `
        <div class="container footer-content">
            <div class="footer-header">
                <div class="footer-brand">
                    <span class="brand-text">YatrAmore</span>
                </div>
                <div class="footer-tagline">
                    <p>Laura & Yazavinder sharing love, culture, travel, and life between two worlds</p>
                </div>
            </div>
            <div class="footer-row footer-links">
                <a href="/privacy-policy">Privacy Policy</a>
                <span class="footer-divider">·</span>
                <a href="/terms-of-service">Terms & Conditions</a>
                <span class="footer-divider">·</span>
                <a href="/faq">FAQ</a>
                <span class="footer-divider">·</span>
                <a href="/#contact">Contact Us</a>
            </div>
            <div class="footer-row footer-copyright">
                <p>&copy; ${Math.max(2026, new Date().getFullYear())} YatrAmore - All rights reserved.</p>
            </div>

            <div class="footer-row footer-visitor">
                <div class="footer-stats">
                    <i class="fas fa-eye"></i> <span id="visitor-count">0</span> visitors
                </div>
            </div>
        </div>`;
    },

    renderAccessibility() {
        const container = document.querySelector('.accessibility-container');
        if (!container) return;

        container.innerHTML = `
        <div class="fab-group">
            <button class="accessibility-fab theme-toggle-fab" id="theme-toggle" title="Toggle Dark/Light Mode" aria-label="Toggle Dark/Light Mode">
                <i class="fas fa-moon"></i>
            </button>
            <button class="accessibility-fab" id="accessibility-fab" title="Accessibility Menu" aria-label="Open Accessibility Menu">
                <i class="fas fa-universal-access"></i>
            </button>
            <button class="accessibility-fab share-fab" id="share-toggle" title="Share YatrAmore" aria-label="Share YatrAmore">
                <i class="fas fa-share-alt"></i>
            </button>
        </div>

        <!-- sha-men -->
        <div class="share-menu glass-card">
            <div class="share-header">
                <h3>Share YatrAmore</h3>
                <p>Choose your platform</p>
            </div>
            <div class="share-options-grid">
                <button class="share-option-btn copy-link-btn" id="share-copy-link" title="Copy Link">
                    <div class="icon-circle"><i class="fas fa-link"></i></div>
                    <span>Copy Link</span>
                </button>
                <button class="share-option-btn whatsapp-btn" id="share-whatsapp" title="Share on WhatsApp">
                    <div class="icon-circle"><i class="fa-brands fa-whatsapp"></i></div>
                    <span>WhatsApp</span>
                </button>
                <button class="share-option-btn facebook-btn" id="share-facebook" title="Share on Facebook">
                    <div class="icon-circle"><i class="fa-brands fa-facebook"></i></div>
                    <span>Facebook</span>
                </button>
                <button class="share-option-btn instagram-btn" id="share-instagram" title="Visit Instagram">
                    <div class="icon-circle"><i class="fa-brands fa-instagram"></i></div>
                    <span>Instagram</span>
                </button>
                <button class="share-option-btn tiktok-btn" id="share-tiktok" title="Visit TikTok">
                    <div class="icon-circle"><i class="fa-brands fa-tiktok"></i></div>
                    <span>TikTok</span>
                </button>
            </div>
        </div>

        <!-- cop-toa -->
        <div id="share-toast" class="share-toast glass">
            <i class="fas fa-check-circle"></i> Link copied to clipboard!
        </div>

        <div class="accessibility-menu">
            <div class="menu-section">
                <h4>Text Size</h4>
                <div class="zoom-controls">
                    <button class="zoom-btn" id="zoom-out" title="Zoom Out">
                        <i class="fas fa-minus"></i>
                    </button>
                    <button class="zoom-btn" id="zoom-reset" title="Reset Zoom">
                        Reset
                    </button>
                    <button class="zoom-btn" id="zoom-in" title="Zoom In">
                        <i class="fas fa-plus"></i>
                    </button>
                </div>
            </div>
        </div>`;
    },

    renderGoogleTranslate() {
        if (window._ytGoogleTranslateLoaded) return;
        window._ytGoogleTranslateLoaded = true;

        window.googleTranslateElementInit = function () {
            new google.translate.TranslateElement({
                pageLanguage: 'en',
                layout: google.translate.TranslateElement.InlineLayout.NONE,
                autoDisplay: false
            }, 'google_translate_element');
        };

        const script = document.createElement('script');
        script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
        document.body.appendChild(script);
    },

    loadCore() {
        if (window._ytCoreLoaded) return;
        window._ytCoreLoaded = true;

        const CORE_VERSION = 'v20';
        const script = document.createElement('script');
        script.src = `/script.js?v=SECURITY_${CORE_VERSION}`;
        document.body.appendChild(script);

        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => {
                this.initLineBookmarks();
                this.initReaderTools();
                this.initUpNextStory();
                this.initQuoteCardTool();
                this.initSubmitStoryCopy();
                this.initMediaKitPrefetch();
            });
        } else {
            this.initLineBookmarks();
            this.initReaderTools();
            this.initUpNextStory();
            this.initQuoteCardTool();
            this.initSubmitStoryCopy();
            this.initMediaKitPrefetch();
        }
    },

    // Paste your deployed Google Apps Script Web App URL here to auto-sync Media Kit numbers
    MEDIA_KIT_GAS_URL: 'https://script.google.com/macros/s/AKfycbzyfMLdnxeMtCOvZ0RftZmclsKiO9de1XHOPK4uhK1kbL8UALFWsnWz-3s7VYl0tAMp/exec',

    initMediaKitPrefetch() {
        const url = this.MEDIA_KIT_GAS_URL;
        if (!url) return;
        const CACHE_KEY = 'ym_media_kit_stats_v1';
        const isMediaKitPage = location.pathname.includes('media-kit');
        try {
            const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
            if (cached && cached.ts && (Date.now() - cached.ts) < 15 * 60 * 1000 && !isMediaKitPage) {
                return;
            }
        } catch (e) {}

        fetch(url + (url.includes('?') ? '&' : '?') + 'action=getMediaKitStats')
            .then(r => r.ok ? r.json() : null)
            .then(data => {
                if (!data || data.success === false) return;
                const payload = data.stats || data;
                try {
                    localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data: payload }));
                } catch (e) {}
                window.dispatchEvent(new CustomEvent('ym:mediakit-updated', { detail: payload }));
            })
            .catch(() => {});
    },

    initSubmitStoryCopy() {
        document.addEventListener('click', (e) => {
            const btn = e.target.closest('.ym-submit-copy-btn');
            if (!btn) return;
            const email = btn.getAttribute('data-copy-email') || 'contact@yatramore.com';
            const label = btn.querySelector('span');
            const done = () => {
                btn.classList.add('copied');
                if (label) label.textContent = 'Copied!';
                if (typeof window.showToast === 'function') {
                    window.showToast('Email copied: contact@yatramore.com', true);
                }
                setTimeout(() => {
                    btn.classList.remove('copied');
                    if (label) label.textContent = 'Copy Email';
                }, 2200);
            };
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(email).then(done).catch(() => {
                    const ta = document.createElement('textarea');
                    ta.value = email;
                    document.body.appendChild(ta);
                    ta.select();
                    document.execCommand('copy');
                    document.body.removeChild(ta);
                    done();
                });
            } else {
                done();
            }
        });
    },

    initQuoteCardTool() {
        const postContainer = document.querySelector('.post-container');
        const postBody = postContainer ? postContainer.querySelector('.post-body') : null;
        if (!postContainer || !postBody) return;

        const storyTitle = (postContainer.querySelector('h1')?.textContent || document.title).trim();
        const modal = document.createElement('div');
        modal.className = 'qm-backdrop';
        modal.id = 'qm-backdrop';
        modal.innerHTML = `
            <div class="qm-modal" role="dialog" aria-modal="true" aria-label="Share Story Quote">
                <div class="qm-header">
                    <h3><i class="fas fa-quote-right"></i> Quote Card</h3>
                    <div class="qm-style-pills">
                        <button type="button" class="qm-style-btn active" data-qtheme="cream">Cream</button>
                        <button type="button" class="qm-style-btn" data-qtheme="espresso">Espresso</button>
                    </div>
                    <button type="button" class="qm-close" aria-label="Close">&times;</button>
                </div>
                <canvas class="qm-canvas" id="qm-canvas" width="1080" height="1350"></canvas>
                <textarea class="qm-edit" id="qm-edit" placeholder="Trim or edit your quote..."></textarea>
                <div class="qm-actions">
                    <button type="button" class="qm-dl-btn" id="qm-dl-btn"><i class="fas fa-download"></i> Download Card</button>
                    <button type="button" class="qm-copy-btn" id="qm-copy-btn"><i class="fas fa-copy"></i> <span>Copy Quote</span></button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);

        const canvas = modal.querySelector('#qm-canvas');
        const ctx = canvas.getContext('2d');
        const editEl = modal.querySelector('#qm-edit');
        const copyBtn = modal.querySelector('#qm-copy-btn');
        let cardTheme = 'cream';
        const brandLogo = new Image();
        brandLogo.crossOrigin = 'anonymous';
        brandLogo.src = '/Images/logo.png';
        brandLogo.onload = () => {
            if (modal.classList.contains('open')) drawQuoteCard(editEl.value);
        };

        function drawCircularLogo(cx, cy, size, alpha) {
            if (!brandLogo.complete || !brandLogo.naturalWidth) return;
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.beginPath();
            ctx.arc(cx, cy, size / 2, 0, Math.PI * 2);
            ctx.clip();
            ctx.drawImage(brandLogo, cx - size / 2, cy - size / 2, size, size);
            ctx.restore();
        }

        function drawQuoteCard(quoteText) {
            const W = 1080, H = 1350;
            const isDark = cardTheme === 'espresso';
            const bgBase = isDark ? '#15120F' : '#FDFBF7';
            const inkColor = isDark ? '#F5EFE6' : '#2D1A10';
            const brandColor = isDark ? '#E4D3B8' : '#6B4226';
            const mutedColor = isDark ? '#A69582' : '#8B6B4D';
            const goldColor = '#C5B358';

            ctx.fillStyle = bgBase;
            ctx.fillRect(0, 0, W, H);

            // Warm ambient radial glow
            const grad = ctx.createRadialGradient(W / 2, H * 0.45, 60, W / 2, H * 0.45, 720);
            grad.addColorStop(0, isDark ? 'rgba(197, 179, 88, 0.11)' : 'rgba(197, 179, 88, 0.08)');
            grad.addColorStop(1, isDark ? 'rgba(0, 0, 0, 0.35)' : 'rgba(107, 66, 38, 0.05)');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, W, H);

            // Faint centered official logo watermark
            drawCircularLogo(W / 2, H * 0.52, 420, isDark ? 0.05 : 0.055);

            // Outer & inner stationery frame
            ctx.strokeStyle = isDark ? 'rgba(197, 179, 88, 0.55)' : 'rgba(197, 179, 88, 0.78)';
            ctx.lineWidth = 3;
            ctx.strokeRect(48, 48, W - 96, H - 96);
            ctx.strokeStyle = isDark ? 'rgba(197, 179, 88, 0.25)' : 'rgba(197, 179, 88, 0.35)';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(66, 66, W - 132, H - 132);

            // Corner diamond accents
            [[66, 66], [W - 66, 66], [66, H - 66], [W - 66, H - 66]].forEach(([cx, cy]) => {
                ctx.fillStyle = goldColor;
                ctx.save();
                ctx.translate(cx, cy);
                ctx.rotate(Math.PI / 4);
                ctx.fillRect(-5, -5, 10, 10);
                ctx.restore();
            });

            // Top Official Circular Logo + Brand Header
            drawCircularLogo(W / 2, 134, 86, 1);
            ctx.textAlign = 'center';
            ctx.fillStyle = brandColor;
            ctx.font = 'bold 40px Georgia, serif';
            ctx.fillText('YatrAmore', W / 2, 214);

            ctx.fillStyle = mutedColor;
            ctx.font = '600 17px Outfit, Arial, sans-serif';
            ctx.fillText('O F F I C I A L   J O U R N A L', W / 2, 244);

            // Gold rule
            ctx.fillStyle = goldColor;
            ctx.fillRect(W / 2 - 75, 260, 150, 2);

            // Decorative quote mark
            ctx.fillStyle = isDark ? 'rgba(197, 179, 88, 0.55)' : 'rgba(197, 179, 88, 0.65)';
            ctx.font = 'bold 110px Georgia, serif';
            ctx.fillText('“', W / 2, 375);

            // Wrapped quote text
            const clean = (quoteText || '').trim();
            const fontSize = clean.length > 220 ? 35 : (clean.length > 140 ? 41 : 47);
            const lineH = Math.round(fontSize * 1.52);
            ctx.fillStyle = inkColor;
            ctx.font = `${fontSize}px Georgia, serif`;

            const maxW = W - 220;
            const words = clean.split(/\s+/);
            const lines = [];
            let line = '';
            for (const w of words) {
                const test = line ? `${line} ${w}` : w;
                if (ctx.measureText(test).width > maxW && line) {
                    lines.push(line);
                    line = w;
                } else {
                    line = test;
                }
            }
            if (line) lines.push(line);

            const maxLines = 10;
            const shown = lines.slice(0, maxLines);
            if (lines.length > maxLines) shown[maxLines - 1] += '...';

            const blockH = shown.length * lineH;
            let startY = Math.max(430, Math.round((H - blockH) / 2) + 28);
            shown.forEach((l) => {
                ctx.fillText(l, W / 2, startY);
                startY += lineH;
            });

            // Ornamental divider above attribution
            const divY = H - 255;
            ctx.fillStyle = goldColor;
            ctx.fillRect(W / 2 - 80, divY, 55, 1.5);
            ctx.fillRect(W / 2 + 25, divY, 55, 1.5);
            ctx.font = '18px Georgia, serif';
            ctx.fillText('✦', W / 2, divY + 6);

            // Attribution & URL footer
            ctx.fillStyle = brandColor;
            ctx.font = 'italic 30px Georgia, serif';
            const attr = storyTitle.length > 50 ? storyTitle.slice(0, 47) + '...' : storyTitle;
            ctx.fillText(`— ${attr}`, W / 2, H - 190);

            ctx.fillStyle = mutedColor;
            ctx.font = '600 20px Outfit, Arial, sans-serif';
            ctx.fillText('Y A T R A M O R E . C O M', W / 2, H - 118);
        }

        function openQuoteModal(text) {
            const trimmed = text.length > 280 ? text.slice(0, 277) + '...' : text;
            editEl.value = trimmed;
            drawQuoteCard(trimmed);
            modal.classList.add('open');
        }

        function closeQuoteModal() {
            modal.classList.remove('open');
        }

        postBody.querySelectorAll('.bm-line').forEach((lineEl) => {
            const qBtn = document.createElement('button');
            qBtn.type = 'button';
            qBtn.className = 'qm-btn';
            qBtn.setAttribute('aria-label', 'Create quote card');
            qBtn.title = 'Share quote card';
            qBtn.innerHTML = '<i class="fas fa-quote-right"></i>';
            qBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                // Extract clean line text without button icons
                const clone = lineEl.cloneNode(true);
                clone.querySelectorAll('.bm-btn, .qm-btn').forEach(b => b.remove());
                openQuoteModal(clone.textContent.trim());
            });
            lineEl.appendChild(qBtn);
        });

        editEl.addEventListener('input', () => drawQuoteCard(editEl.value));
        modal.querySelectorAll('.qm-style-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                modal.querySelectorAll('.qm-style-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                cardTheme = btn.dataset.qtheme || 'cream';
                drawQuoteCard(editEl.value);
            });
        });
        modal.querySelector('.qm-close').addEventListener('click', closeQuoteModal);
        modal.addEventListener('click', (e) => { if (e.target === modal) closeQuoteModal(); });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && modal.classList.contains('open')) closeQuoteModal();
        });

        modal.querySelector('#qm-dl-btn').addEventListener('click', () => {
            const a = document.createElement('a');
            a.download = 'YatrAmore_Quote_Card.png';
            a.href = canvas.toDataURL('image/png');
            a.click();
        });

        copyBtn.addEventListener('click', async () => {
            const label = copyBtn.querySelector('span');
            const payload = `"${editEl.value.trim()}"\n— ${storyTitle} (${location.href})`;
            try {
                await navigator.clipboard.writeText(payload);
                if (label) {
                    label.textContent = 'Copied!';
                    setTimeout(() => { label.textContent = 'Copy Quote'; }, 1600);
                }
            } catch (e) {}
        });
    },

    initUpNextStory() {
        const postContainer = document.querySelector('.post-container');
        const postFooter = postContainer ? postContainer.querySelector('.post-footer') : null;
        if (!postContainer || !postFooter) return;

        const currentSlug = postContainer.id || location.pathname.split('/').pop().replace(/\.html$/i, '');
        const ext = location.pathname.endsWith('.html') ? '.html' : '';

        const regularStories = [
            { slug: 'gate-b12-delayed-until-further-notice', title: 'The Note in Seat 18C', category: 'Relationships', readTime: '3 min read' },
            { slug: 'to-the-person-on-the-740-am-train', title: 'The 7:40 AM Stranger', category: 'Relationships', readTime: '2 min read' },
            { slug: 'the-house-built-on-stubborn-ground', title: 'The House Built on Stubborn Ground', category: 'Relationships', readTime: '6 min read' },
            { slug: 'kashmiri-rajma-chawal', title: 'Mountain Gold and Crimson Beans: Kashmiri Rajma Chawal', category: 'Food', readTime: '5 min read' },
            { slug: 'liquid-gold-chai', title: 'Liquid Gold: The Soul of Indian Chai', category: 'Food', readTime: '3 min read' },
            { slug: 'the-equalizing-floor', title: 'The Equalizing Floor: The Living Legacy of Langar', category: 'Culture', readTime: '4 min read' },
            { slug: 'the-geometry-of-us', title: 'The Geometry of Us: Love on the Open Highway', category: 'Relationships', readTime: '4 min read' },
            { slug: 'the-armor-of-the-soul', title: 'The Armor of the Soul: Exploring the Five Articles of Sikhi', category: 'Culture', readTime: '5 min read' },
            { slug: 'the-ten-reflections-of-light', title: 'The Ten Reflections of Light: The Ten Gurus of Sikhi', category: 'Culture', readTime: '6 min read' },
            { slug: 'why-i-love-her', title: 'Why I Love Her: The Magnetism of 2019', category: 'Relationships', readTime: '3 min read' },
            { slug: 'promises-in-the-mountains', title: 'Promises in the Mountains', category: 'Relationships', readTime: '4 min read' },
            { slug: 'the-silver-thread', title: 'The Silver Thread', category: 'Relationships', readTime: '4 min read' },
            { slug: 'the-shadow-of-monte-grappa', title: 'The Shadow of Monte Grappa', category: 'Relationships', readTime: '4 min read' }
        ];

        const zodiacStories = [
            { slug: 'the-boundless-ocean-cancer-pisces', title: 'The Boundless Ocean: Cancer & Pisces', category: 'Zodiac Bonds', readTime: '4 min read' },
            { slug: 'the-nurturing-haven-cancer-taurus', title: 'The Nurturing Haven: Cancer & Taurus', category: 'Zodiac Bonds', readTime: '4 min read' },
            { slug: 'the-cosmic-meeting-of-the-oceans', title: 'The Cosmic Meeting of the Oceans: Scorpio & Pisces', category: 'Zodiac Bonds', readTime: '4 min read' },
            { slug: 'the-magnetic-axis-taurus-scorpio', title: 'The Magnetic Axis: Taurus & Scorpio', category: 'Zodiac Bonds', readTime: '4 min read' },
            { slug: 'the-fortress-of-power-scorpio-capricorn', title: 'The Fortress of Power: Scorpio & Capricorn', category: 'Zodiac Bonds', readTime: '4 min read' },
            { slug: 'the-architect-and-the-master-builder-capricorn-virgo', title: 'The Architect and the Master Builder: Capricorn & Virgo', category: 'Zodiac Bonds', readTime: '4 min read' },
            { slug: 'the-unbreakable-sanctuary-taurus-virgo', title: 'The Unbreakable Sanctuary: Taurus & Virgo', category: 'Zodiac Bonds', readTime: '4 min read' },
            { slug: 'the-visionary-rule-breakers-sagittarius-aquarius', title: 'The Visionary Rule-Breakers: Sagittarius & Aquarius', category: 'Zodiac Bonds', readTime: '4 min read' },
            { slug: 'the-wildfire-sagittarius-aries', title: 'The Wildfire: Sagittarius & Aries', category: 'Zodiac Bonds', readTime: '4 min read' },
            { slug: 'the-royal-bonfire-aries-leo', title: 'The Royal Bonfire: Aries & Leo', category: 'Zodiac Bonds', readTime: '4 min read' },
            { slug: 'the-fast-paced-partners-in-crime-aries-gemini', title: 'The Fast-Paced Partners in Crime: Aries & Gemini', category: 'Zodiac Bonds', readTime: '4 min read' },
            { slug: 'the-glamorous-showstoppers-leo-libra', title: 'The Glamorous Showstoppers: Leo & Libra', category: 'Zodiac Bonds', readTime: '4 min read' },
            { slug: 'the-electric-brainstorm-aquarius-gemini', title: 'The Electric Brainstorm: Aquarius & Gemini', category: 'Zodiac Bonds', readTime: '4 min read' },
            { slug: 'the-symphony-of-the-mind-gemini-libra', title: 'The Symphony of the Mind: Gemini & Libra', category: 'Zodiac Bonds', readTime: '4 min read' }
        ];

        const isZodiac = zodiacStories.some(s => s.slug === currentSlug);
        const primaryPool = (isZodiac ? zodiacStories : regularStories).filter(s => s.slug !== currentSlug);
        const fallbackPool = (isZodiac ? regularStories : zodiacStories).filter(s => s.slug !== currentSlug);

        let readPosts = [];
        try { readPosts = JSON.parse(localStorage.getItem('yatramore_read_posts') || '[]'); } catch (e) {}

        function pickNext(excludeSlug) {
            const unreadPrimary = primaryPool.filter(s => !readPosts.includes(s.slug) && s.slug !== excludeSlug);
            let candidates = unreadPrimary;
            if (!candidates.length) {
                candidates = primaryPool.filter(s => s.slug !== excludeSlug);
            }
            if (!candidates.length) {
                candidates = fallbackPool.filter(s => s.slug !== excludeSlug);
            }
            if (!candidates.length) candidates = primaryPool;
            return candidates[Math.floor(Math.random() * candidates.length)];
        }

        const card = document.createElement('section');
        card.className = 'ym-up-next-card';
        card.innerHTML = `
            <div class="ym-up-next-top">
                <span class="ym-up-next-label"><i class="fas fa-compass"></i> Up Next</span>
                <button type="button" class="ym-up-next-shuffle" title="Pick another story"><i class="fas fa-random"></i> Shuffle</button>
            </div>
            <a class="ym-up-next-title"></a>
            <span class="ym-up-next-meta"></span>
            <a class="ym-up-next-cta">Read Next Story <i class="fas fa-arrow-right"></i></a>
        `;

        let currentPick = null;
        function renderPick(excludeSlug) {
            currentPick = pickNext(excludeSlug);
            if (!currentPick) return;
            const href = `/stories/${currentPick.slug}${ext}`;
            const titleEl = card.querySelector('.ym-up-next-title');
            const metaEl = card.querySelector('.ym-up-next-meta');
            const ctaEl = card.querySelector('.ym-up-next-cta');
            titleEl.textContent = currentPick.title;
            titleEl.href = href;
            metaEl.textContent = `${currentPick.category} • ${currentPick.readTime}`;
            ctaEl.href = href;
        }

        card.querySelector('.ym-up-next-shuffle').addEventListener('click', () => {
            renderPick(currentPick ? currentPick.slug : null);
        });

        renderPick(null);
        postContainer.insertBefore(card, postFooter);

        const submitCard = document.createElement('section');
        submitCard.className = 'ym-submit-story-card ym-submit-story-card--in-post';
        submitCard.setAttribute('aria-label', 'Submit Your Story');
        submitCard.innerHTML = `
            <div class="ym-submit-story-head">
                <span class="ym-submit-story-badge"><i class="fas fa-feather-alt"></i> Community Journal</span>
                <h3>Have a Story to Tell?</h3>
                <p>Share your travel, culture, or relationship story at <a href="mailto:contact@yatramore.com?subject=Story%20Submission%20-%20YatrAmore" style="color: inherit; font-weight: 700; text-decoration: underline;">contact@yatramore.com</a> — our team reviews every submission before publishing (credited or anonymous, your choice).</p>
            </div>
            <div class="ym-submit-story-actions">
                <a class="ym-submit-btn-primary" href="mailto:contact@yatramore.com?subject=Story%20Submission%20-%20YatrAmore">
                    <i class="fas fa-paper-plane"></i> Email Your Story
                </a>
                <button type="button" class="ym-submit-btn-secondary ym-submit-copy-btn" data-copy-email="contact@yatramore.com">
                    <i class="fas fa-copy"></i> <span>Copy Email</span>
                </button>
                <a class="ym-submit-btn-link" href="/#contact">
                    Use Contact Form <i class="fas fa-arrow-right"></i>
                </a>
            </div>
        `;
        postContainer.insertBefore(submitCard, postFooter);
    },

    initReaderTools() {
        const postContainer = document.querySelector('.post-container');
        const postBody = postContainer ? postContainer.querySelector('.post-body') : null;
        const wrapper = document.querySelector('.post-layout-wrapper');
        if (!postContainer || !postBody) return;

        const PREF_KEY = 'yatramore_reader_prefs';
        const loadPrefs = () => {
            try { return JSON.parse(localStorage.getItem(PREF_KEY) || '{}'); }
            catch (e) { return {}; }
        };
        const savePrefs = (p) => {
            try { localStorage.setItem(PREF_KEY, JSON.stringify(p)); }
            catch (e) {}
        };

        const prefs = loadPrefs();
        let fontSize = Number(prefs.fontSize) || 19;
        let isWide = Boolean(prefs.isWide);
        let isSepia = Boolean(prefs.isSepia);
        let isFocus = Boolean(prefs.isFocus);

        // 1. Top Reading Progress Bar
        const progressBar = document.createElement('div');
        progressBar.className = 'ym-read-progress';
        progressBar.id = 'ym-read-progress';
        document.body.appendChild(progressBar);

        // Total reading time estimate (~200 wpm)
        const words = (postBody.textContent || '').trim().split(/\s+/).filter(Boolean).length;
        const totalMins = Math.max(1, Math.round(words / 200));

        // 2. Reader Toolbar above .post-body
        const bar = document.createElement('div');
        bar.className = 'ym-reader-bar';
        bar.innerHTML = `
            <div class="ym-reader-controls">
                <button type="button" class="ym-reader-btn" id="ym-font-dec" title="Decrease text size">A&minus;</button>
                <button type="button" class="ym-reader-btn" id="ym-font-inc" title="Increase text size">A+</button>
                <button type="button" class="ym-reader-btn" id="ym-width-btn" title="Toggle reading width"><i class="fas fa-arrows-alt-h"></i> <span>Wide</span></button>
                <button type="button" class="ym-reader-btn" id="ym-sepia-btn" title="Warm paper mode"><i class="fas fa-book-open"></i> Sepia</button>
                <button type="button" class="ym-reader-btn" id="ym-focus-btn" title="Distraction-free reading"><i class="fas fa-eye"></i> Focus</button>
                <button type="button" class="ym-reader-btn" id="ym-share-story" title="Share this story"><i class="fas fa-share-alt"></i> <span>Share</span></button>
                <button type="button" class="ym-reader-btn" id="ym-print-story" title="Print or Save as PDF"><i class="fas fa-print"></i> Print</button>
            </div>
            <span class="ym-reader-meta" id="ym-time-left">${totalMins} min read</span>
        `;
        postContainer.insertBefore(bar, postBody);

        const widthBtn = bar.querySelector('#ym-width-btn');
        const sepiaBtn = bar.querySelector('#ym-sepia-btn');
        const focusBtn = bar.querySelector('#ym-focus-btn');
        const shareBtn = bar.querySelector('#ym-share-story');
        const timeLeftEl = bar.querySelector('#ym-time-left');

        function applyReaderState() {
            postBody.style.fontSize = fontSize + 'px';
            if (window.innerWidth < 768) {
                postContainer.style.maxWidth = '100%';
                postContainer.style.paddingLeft = isWide ? '0.6rem' : '';
                postContainer.style.paddingRight = isWide ? '0.6rem' : '';
            } else {
                postContainer.style.maxWidth = isWide ? '900px' : '760px';
                postContainer.style.paddingLeft = '';
                postContainer.style.paddingRight = '';
            }
            widthBtn.classList.toggle('active', isWide);
            if (wrapper) wrapper.classList.toggle('ym-sepia-mode', isSepia);
            sepiaBtn.classList.toggle('active', isSepia);
            document.body.classList.toggle('ym-focus-mode', isFocus);
            focusBtn.classList.toggle('active', isFocus);
            savePrefs({ fontSize, isWide, isSepia, isFocus });
        }

        bar.querySelector('#ym-font-dec').addEventListener('click', () => {
            fontSize = Math.max(15, fontSize - 1);
            applyReaderState();
        });
        bar.querySelector('#ym-font-inc').addEventListener('click', () => {
            fontSize = Math.min(24, fontSize + 1);
            applyReaderState();
        });
        widthBtn.addEventListener('click', () => {
            isWide = !isWide;
            applyReaderState();
        });
        sepiaBtn.addEventListener('click', () => {
            isSepia = !isSepia;
            applyReaderState();
        });
        focusBtn.addEventListener('click', () => {
            isFocus = !isFocus;
            applyReaderState();
        });
        bar.querySelector('#ym-print-story').addEventListener('click', () => {
            window.print();
        });
        shareBtn.addEventListener('click', async () => {
            const label = shareBtn.querySelector('span');
            const title = (postContainer.querySelector('h1')?.textContent || document.title).trim();
            if (navigator.share) {
                try {
                    await navigator.share({ title, url: location.href });
                    return;
                } catch (e) {}
            }
            try {
                await navigator.clipboard.writeText(location.href);
                if (label) {
                    label.textContent = 'Copied!';
                    setTimeout(() => { label.textContent = 'Share'; }, 1600);
                }
            } catch (e) {}
        });

        function updateScrollProgress() {
            const rect = postBody.getBoundingClientRect();
            const total = Math.max(1, postBody.offsetHeight - window.innerHeight * 0.5);
            const scrolled = Math.min(total, Math.max(0, -rect.top + window.innerHeight * 0.25));
            const pct = Math.min(100, Math.max(0, (scrolled / total) * 100));
            progressBar.style.width = pct.toFixed(1) + '%';
            const rem = Math.max(0, Math.ceil(totalMins * (1 - pct / 100)));
            timeLeftEl.textContent = pct >= 96 ? 'Finished' : `${rem} min left`;
        }

        document.addEventListener('scroll', updateScrollProgress, { passive: true, capture: true });
        applyReaderState();
        updateScrollProgress();
    },

    initLineBookmarks() {
        const BM_KEY = 'yatramore_line_bookmarks';
        const readAll = () => {
            try { return JSON.parse(localStorage.getItem(BM_KEY) || '{}'); }
            catch (e) { return {}; }
        };
        const writeAll = (data) => {
            try { localStorage.setItem(BM_KEY, JSON.stringify(data)); }
            catch (e) {}
        };

        // 1. Inside a Story Page (.post-container .post-body)
        const postContainer = document.querySelector('.post-container');
        const postBody = postContainer ? postContainer.querySelector('.post-body') : null;
        if (postBody) {
            const slug = postContainer.id || location.pathname.split('/').pop().replace(/\.html$/i, '');
            const storyTitle = (postContainer.querySelector('h1')?.textContent || document.title).trim();
            const lines = Array.from(postBody.querySelectorAll('p, blockquote'));
            const bookmarks = readAll();
            const saved = bookmarks[slug];

            function jumpToLine(el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                el.classList.remove('bm-pulse');
                void el.offsetWidth;
                el.classList.add('bm-pulse');
            }

            lines.forEach((lineEl, idx) => {
                const rawText = lineEl.textContent.trim();
                if (!rawText) return;
                lineEl.classList.add('bm-line');
                lineEl.id = `bm-${idx}`;

                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'bm-btn';
                btn.setAttribute('aria-label', 'Bookmark this line');
                btn.title = 'Bookmark this line to continue later';
                const isBookmarked = saved && saved.index === idx;
                if (isBookmarked) lineEl.classList.add('bm-bookmarked');
                btn.innerHTML = `<i class="${isBookmarked ? 'fas' : 'far'} fa-bookmark"></i>`;

                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const all = readAll();
                    const already = all[slug] && all[slug].index === idx;
                    lines.forEach((l) => {
                        l.classList.remove('bm-bookmarked');
                        const icon = l.querySelector('.bm-btn i');
                        if (icon) icon.className = 'far fa-bookmark';
                    });
                    if (already) {
                        delete all[slug];
                    } else {
                        lineEl.classList.add('bm-bookmarked');
                        btn.querySelector('i').className = 'fas fa-bookmark';
                        all[slug] = {
                            slug,
                            title: storyTitle,
                            url: location.pathname,
                            index: idx,
                            snippet: rawText.slice(0, 95) + (rawText.length > 95 ? '...' : ''),
                            savedAt: Date.now()
                        };
                    }
                    writeAll(all);
                });

                lineEl.appendChild(btn);
            });

            const hashMatch = location.hash.match(/^#bm-(\d+)$/);
            const targetIdx = hashMatch ? Number(hashMatch[1]) : (saved ? saved.index : null);
            if (targetIdx !== null && lines[targetIdx]) {
                if (hashMatch) {
                    setTimeout(() => jumpToLine(lines[targetIdx]), 180);
                } else {
                    const pill = document.createElement('div');
                    pill.className = 'bm-resume-pill';
                    pill.innerHTML = `<button type="button" class="bm-resume-go"><i class="fas fa-bookmark"></i> Resume from Saved Line &darr;</button><button type="button" class="bm-resume-close" aria-label="Dismiss">&times;</button>`;
                    document.body.appendChild(pill);
                    pill.querySelector('.bm-resume-go').addEventListener('click', () => {
                        jumpToLine(lines[targetIdx]);
                        pill.remove();
                    });
                    pill.querySelector('.bm-resume-close').addEventListener('click', () => pill.remove());
                }
            }
            return;
        }

        // 2. On Stories Index Page (blog.html) — skip Zodiac Bonds index page
        const blogFeed = document.querySelector('.blog-feed');
        if (blogFeed && !location.pathname.toLowerCase().includes('zodiac')) {
            const renderStrip = () => {
                const existing = document.getElementById('bm-continue-strip');
                if (existing) existing.remove();
                const all = readAll();
                const entries = Object.values(all).sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
                if (!entries.length) return;

                const strip = document.createElement('section');
                strip.id = 'bm-continue-strip';
                strip.className = 'bm-continue-strip';
                strip.innerHTML = `<div class="bm-continue-header"><i class="fas fa-bookmark"></i> Continue Reading</div><div class="bm-continue-list"></div>`;
                const list = strip.querySelector('.bm-continue-list');

                entries.forEach((item) => {
                    const row = document.createElement('div');
                    row.className = 'bm-continue-item';
                    row.innerHTML = `
                        <div class="bm-continue-info">
                            <span class="bm-continue-title"></span>
                            <span class="bm-continue-snippet"></span>
                        </div>
                        <div class="bm-continue-actions">
                            <a class="bm-continue-link">Resume &rarr;</a>
                            <button type="button" class="bm-continue-remove" aria-label="Remove bookmark" title="Remove bookmark">&times;</button>
                        </div>
                    `;
                    row.querySelector('.bm-continue-title').textContent = item.title;
                    row.querySelector('.bm-continue-snippet').textContent = `"${item.snippet}"`;
                    row.querySelector('.bm-continue-link').href = `${item.url}#bm-${item.index}`;
                    row.querySelector('.bm-continue-remove').addEventListener('click', () => {
                        const updated = readAll();
                        delete updated[item.slug];
                        writeAll(updated);
                        renderStrip();
                    });
                    list.appendChild(row);
                });

                blogFeed.prepend(strip);
            };
            renderStrip();
        }
    },

    renderAuthModal() {
        if (document.getElementById('auth-modal')) return;

        const container = document.createElement('div');
        container.innerHTML = `
        <div id="auth-overlay" class="auth-overlay"></div>
        <div id="auth-modal" class="auth-modal glass-card">
            <button id="auth-close-btn" class="auth-close-btn" title="Close" aria-label="Close modal">
                <i class="fas fa-times"></i>
            </button>
            <div class="auth-header">
                <h2 style="margin: 0; color: var(--brand-brown); font-family: 'Playfair Display', serif;">Welcome to YatrAmore</h2>
                <p style="color: var(--text-muted); margin-top: 5px;">Join the community today.</p>
            </div>
            
            <div class="auth-tabs">
                <button id="auth-tab-login" class="auth-tab active">Login</button>
                <button id="auth-tab-signup" class="auth-tab">Sign Up</button>
            </div>

            <form id="auth-form" data-mode="login">
                <div id="auth-error" class="auth-error" style="display: none; background: rgba(244, 67, 54, 0.1); color: #F44336; padding: 10px; border-radius: 8px; margin-bottom: 15px; font-size: 0.9rem;"></div>
                
                <div style="position: absolute; opacity: 0; left: -9999px; pointer-events: none;" aria-hidden="true">
                    <input type="text" id="auth-hp-website" name="website" tabindex="-1" autocomplete="off">
                    <input type="text" id="auth-hp-phone" name="phone-ext" tabindex="-1" autocomplete="off">
                </div>

                <div class="auth-input-group">
                    <label for="auth-email">Email Address</label>
                    <input type="email" id="auth-email" required placeholder="you@example.com">
                </div>
                
                <div class="auth-input-group">
                    <label for="auth-password">Password</label>
                    <div style="position: relative; display: flex; align-items: center;">
                        <input type="password" id="auth-password" required placeholder="••••••••" style="width: 100%; padding-right: 40px;">
                        <button type="button" aria-label="Toggle password visibility" tabindex="-1" onclick="const p=document.getElementById('auth-password'); const i=this.querySelector('i'); if(p.type==='password'){p.type='text';i.className='fa-solid fa-eye-slash';}else{p.type='password';i.className='fa-solid fa-eye';}" style="position: absolute; right: 10px; background: none; border: none; cursor: pointer; color: #777; padding: 5px; display: flex; align-items: center; justify-content: center;">
                            <i class="fa-solid fa-eye"></i>
                        </button>
                    </div>
                </div>

                <div id="auth-forgot-password-container" style="text-align: right; margin-top: -10px; margin-bottom: 15px; font-size: 0.85rem;">
                    <a href="#" id="auth-forgot-password-link" style="color: var(--brand-brown); text-decoration: none;">Forgot Password?</a>
                </div>

                <div class="auth-input-group" id="auth-confirm-password-group" style="display: none;">
                    <label for="auth-confirm-password">Confirm Password</label>
                    <div style="position: relative; display: flex; align-items: center;">
                        <input type="password" id="auth-confirm-password" placeholder="••••••••" style="width: 100%; padding-right: 40px;">
                        <button type="button" aria-label="Toggle password visibility" tabindex="-1" onclick="const p=document.getElementById('auth-confirm-password'); const i=this.querySelector('i'); if(p.type==='password'){p.type='text';i.className='fa-solid fa-eye-slash';}else{p.type='password';i.className='fa-solid fa-eye';}" style="position: absolute; right: 10px; background: none; border: none; cursor: pointer; color: #777; padding: 5px; display: flex; align-items: center; justify-content: center;">
                            <i class="fa-solid fa-eye"></i>
                        </button>
                    </div>
                </div>

                <div class="cf-turnstile" data-sitekey="0x4AAAAAAC75vfDlt1Ng8f6d" data-theme="auto" style="margin-top: 20px; margin-bottom: 1.5rem; display: flex; justify-content: center;"></div>

                <button type="submit" id="auth-submit-btn" class="auth-submit-btn">
                    Login
                </button>
            </form>
        </div>`;
        document.body.appendChild(container);
    }
};
