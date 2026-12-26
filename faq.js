/**
 * YatrAmore FAQ Hub Logic
 * Handles accordions, search filtering with debouncing, and hit highlighting.
 */

document.addEventListener('DOMContentLoaded', () => {
    const faqItems = document.querySelectorAll('.faq-item');
    const searchInput = document.getElementById('faq-search');
    const categories = document.querySelectorAll('.faq-category');

    // Logic update: Store original HTML before any search manipulation (preserves <a> links)
    faqItems.forEach((item, i) => {
        const h3 = item.querySelector('h3');
        const answerContent = item.querySelector('.answer-content');
        item._origQuestionHTML = h3.innerHTML;
        item._origAnswerHTML = answerContent.innerHTML;

        // Logic update: ARIA disclosure pattern for screen readers
        const question = item.querySelector('.faq-question');
        const answer = item.querySelector('.faq-answer');
        question.setAttribute('aria-expanded', 'false');
        question.setAttribute('aria-controls', `faq-answer-${i}`);
        answer.setAttribute('id', `faq-answer-${i}`);
        answer.setAttribute('role', 'region');
    });
    
    // Create "No Results" element if it doesn't exist
    let noResults = document.getElementById('faq-no-results');
    if (!noResults) {
        noResults = document.createElement('div');
        noResults.id = 'faq-no-results';
        noResults.className = 'faq-no-results glass';
        noResults.innerHTML = `
            <i class="fas fa-search"></i>
            <h3>No matching questions found</h3>
            <p>Try using different keywords or check out our other categories.</p>
        `;
        noResults.style.display = 'none';
        document.querySelector('.faq-container').appendChild(noResults);
    }

    // --- 1-a ---
    faqItems.forEach(item => {
        const question = item.querySelector('.faq-question');
        question.addEventListener('click', () => {
            const isActive = item.classList.contains('active');
            
            // Close all other items
            faqItems.forEach(otherItem => {
                if (otherItem !== item) {
                    otherItem.classList.remove('active');
                    otherItem.querySelector('.faq-question').setAttribute('aria-expanded', 'false');
                }
            });

            // Toggle current item
            item.classList.toggle('active');
            question.setAttribute('aria-expanded', String(!isActive));
        });
    });

    // --- 2-s ---
    let searchTimeout;

    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            clearTimeout(searchTimeout);
            
            // Delay execution by 200ms to improve performance (Debounce)
            searchTimeout = setTimeout(() => {
                const term = e.target.value.toLowerCase().trim();
                
                // Escape HTML
                const safeTerm = term.replace(/[&<>'"]/g, tag => ({
                    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
                }[tag] || tag));
                
                let totalVisible = 0;

                categories.forEach(category => {
                    let categoryHasVisibleItems = false;
                    const items = category.querySelectorAll('.faq-item');

                    items.forEach(item => {
                        const h3 = item.querySelector('h3');
                        const answerContent = item.querySelector('.answer-content');
                        
                        // Use textContent for matching, stored originals for restoration
                        const questionText = h3.textContent;
                        const answerText = answerContent.textContent;

                        if (term === "") {
                            // Logic update: Restore original HTML (preserves <a> links)
                            item.style.display = 'block';
                            h3.innerHTML = item._origQuestionHTML;
                            answerContent.innerHTML = item._origAnswerHTML;
                            categoryHasVisibleItems = true;
                            totalVisible++;
                        } else if (questionText.toLowerCase().includes(term) || answerText.toLowerCase().includes(term)) {
                            item.style.display = 'block';
                            categoryHasVisibleItems = true;
                            totalVisible++;
                            
                            // Highlight matches safely using original HTML to preserve <a> links
                            h3.innerHTML = highlightMatch(item._origQuestionHTML, safeTerm);
                            answerContent.innerHTML = highlightMatch(item._origAnswerHTML, safeTerm);
                        } else {
                            item.style.display = 'none';
                        }
                    });

                    // Hide the whole category if no questions match
                    category.style.display = categoryHasVisibleItems ? 'block' : 'none';
                });

                // Toggle "No Results" message
                noResults.style.display = totalVisible === 0 ? 'block' : 'none';

            }, 200);
        });
    }

    /**
     * Helper: Wraps matching text in <mark> tags, ignoring text inside HTML tags
     */
    function highlightMatch(htmlString, term) {
        if (!term) return htmlString;
        // Escape regex special characters
        const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        // Negative lookahead (?![^<]*>) ensures we do NOT match text inside HTML attributes
        const regex = new RegExp(`(${escaped})(?![^<]*>)`, 'gi');
        return htmlString.replace(regex, '<mark class="faq-highlight">$1</mark>');
    }

    // --- 3. Quick-Preview Popup for Internal FAQ Links ---
    const FAQ_LINK_PREVIEWS = {
        '/#about': {
            badge: 'Our Story',
            title: 'About Laura & Yazavinder',
            body: 'Yazavinder (Yaza), originally from Jammu & Kashmir, India, and Laura, from Veneto, Italy, are the Indo-Italian couple behind YatrAmore. Together we share our journey across cultures, travel, van life, and everyday moments.',
            cta: 'Visit About Section'
        },
        '/our-journey': {
            badge: 'Travel Journal',
            title: 'Our Journey Around the World',
            body: 'Explore our living travel record across Italy, India, Europe, Asia, and Oceania—complete with itineraries, local food highlights, and unforgettable stays.',
            cta: 'Explore Our Journey'
        },
        '/collaborator': {
            badge: 'Partnerships',
            title: 'Collaborate With YatrAmore',
            body: 'We partner with brands, tourism boards, stays, and creators on authentic storytelling across couple content, travel, food, wellness, and lifestyle. Reach us anytime at collab@yatramore.com.',
            cta: 'Open Collaborator Page'
        },
        '/family-tree': {
            badge: 'Community',
            title: 'The YatrAmore Family Tree',
            body: 'Our living YA-Family Tree celebrates the people who genuinely support our journey. Every member becomes a leaf on a growing tree that reflects our community.',
            cta: 'View YA-Family Tree'
        },
        '/#contact': {
            badge: 'Get in Touch',
            title: 'Contact YatrAmore',
            body: 'Have a question or want to say hello? Use our contact form on the homepage or email us directly at contact@yatramore.com (general) or collab@yatramore.com (collaborations).',
            cta: 'Go to Contact Form'
        },
        '/privacy-policy': {
            badge: 'Privacy & Trust',
            title: 'Privacy Policy Summary',
            body: 'We treat your personal data with strict care and use it solely to respond to your messages, registrations, or inquiries. We never sell your information or use it for unrelated purposes.',
            cta: 'Read Full Privacy Policy'
        }
    };

    const modalBackdrop = document.createElement('div');
    modalBackdrop.className = 'faq-preview-backdrop';
    modalBackdrop.setAttribute('role', 'dialog');
    modalBackdrop.setAttribute('aria-modal', 'true');
    modalBackdrop.setAttribute('aria-hidden', 'true');
    modalBackdrop.innerHTML = `
        <div class="faq-preview-modal">
            <button type="button" class="faq-preview-close" aria-label="Close preview">&times;</button>
            <span class="faq-preview-badge"></span>
            <h3 class="faq-preview-title"></h3>
            <p class="faq-preview-body"></p>
            <div class="faq-preview-actions">
                <a class="faq-preview-open" target="_blank" rel="noopener noreferrer"></a>
                <button type="button" class="faq-preview-dismiss">Close</button>
            </div>
        </div>
    `;
    document.body.appendChild(modalBackdrop);

    const badgeEl = modalBackdrop.querySelector('.faq-preview-badge');
    const titleEl = modalBackdrop.querySelector('.faq-preview-title');
    const bodyEl = modalBackdrop.querySelector('.faq-preview-body');
    const openEl = modalBackdrop.querySelector('.faq-preview-open');

    function closeFaqModal() {
        modalBackdrop.classList.remove('open');
        modalBackdrop.setAttribute('aria-hidden', 'true');
    }

    function openFaqModal(href, linkText) {
        const key = href.replace(/\.html$/i, '');
        const info = FAQ_LINK_PREVIEWS[key] || {
            badge: 'YatrAmore',
            title: linkText || 'Page Preview',
            body: 'Open this page in a new tab to explore full details while keeping your place here in the FAQ.',
            cta: 'Open Page'
        };
        badgeEl.textContent = info.badge;
        titleEl.textContent = info.title;
        bodyEl.textContent = info.body;
        openEl.href = href;
        openEl.innerHTML = `${info.cta} <svg class="faq-preview-arrow" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="7" y1="17" x2="17" y2="7"></line><polyline points="8 7 17 7 17 16"></polyline></svg>`;
        modalBackdrop.classList.add('open');
        modalBackdrop.setAttribute('aria-hidden', 'false');
    }

    const faqContainer = document.querySelector('.faq-container');
    if (faqContainer) {
        faqContainer.addEventListener('click', (e) => {
            const link = e.target.closest('.answer-content a[href^="/"]');
            if (!link) return;
            e.preventDefault();
            openFaqModal(link.getAttribute('href'), link.textContent.trim());
        });
    }

    modalBackdrop.querySelector('.faq-preview-close').addEventListener('click', closeFaqModal);
    modalBackdrop.querySelector('.faq-preview-dismiss').addEventListener('click', closeFaqModal);
    modalBackdrop.addEventListener('click', (e) => {
        if (e.target === modalBackdrop) closeFaqModal();
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modalBackdrop.classList.contains('open')) closeFaqModal();
    });
});
