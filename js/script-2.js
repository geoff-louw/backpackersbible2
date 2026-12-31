/* ============================================================
   BACKPACKERS BIBLE — script-2.js
   Clean rebuild — all functions organised by section

   CONTENTS:
   1.  Utilities
   2.  Header — scroll hide/show (also hides jump menus)
   3.  Header — mega menu (mouse + full keyboard)
   4.  Header — hamburger & mobile menu
   5.  Header — accordion (mobile menu panels)
   6.  Header — search (desktop + mobile)
   6b. Header — language selector
   7.  Back to top button
   8.  Smooth scroll for anchor links
   9.  Gallery scrollers
   10. Lightbox
   11. Jump menu — active card centring and hover photos
   12. Map visibility (online/offline)
   13. Cookie consent banner
   14. Read More / Read Less toggle
   15. Mama Africa popup
   16. Preview box (hover blurbs)
   17. Contact email obfuscation
   18.  Map facade (lazy load on mobile)
   19. Things to do map
   20. WTF button
   21. Vibe Meter
   22. Footer logo animation
   23. Youtube embed
   ============================================================ */

(function () {
    'use strict';


    /* ============================================================
       1. UTILITIES
       ============================================================ */

    function onReady(fn) {
        if (document.readyState !== 'loading') {
            fn();
        } else {
            document.addEventListener('DOMContentLoaded', fn);
        }
    }

    function el(id) {
        return document.getElementById(id);
    }


    /* ============================================================
       2. HEADER — SCROLL HIDE / SHOW
       Adds .is-hidden to #site-header when scrolling down,
       removes it when scrolling up.
       Also hides/shows the jump menu and quick jump menu
       on mobile in sync with the header.
       ============================================================ */

    (function initScrollHeader() {
        var header    = el('site-header');
        var jumpMenu  = document.querySelector('.jump-menu-section');
        var quickMenu = el('quick-jump-menu');
        var mobileMenu = el('mobile-menu');
        if (!header) return;

        var lastScrollY = 0;
        var ticking     = false;
        var THRESHOLD   = 80;

        window.addEventListener('scroll', function () {
            if (!ticking) {
                window.requestAnimationFrame(function () {
                    var scrollY = window.pageYOffset ||
                                  document.documentElement.scrollTop;

                    if (scrollY > lastScrollY && scrollY > THRESHOLD) {
                        /* Scrolling DOWN — hide header and both menus */
                        header.classList.add('is-hidden');
                        if (jumpMenu)  jumpMenu.classList.add('is-hidden');
                        if (quickMenu) quickMenu.classList.add('is-hidden');
                        /* Close mobile menu if open */
                        if (mobileMenu && mobileMenu.classList.contains('is-open')) {
                            closeMobileMenu();
                        }
                    } else {
                        /* Scrolling UP — show everything */
                        header.classList.remove('is-hidden');
                        if (jumpMenu)  jumpMenu.classList.remove('is-hidden');
                        if (quickMenu) quickMenu.classList.remove('is-hidden');
                    }

                    lastScrollY = scrollY;
                    ticking = false;
                });
                ticking = true;
            }
        }, { passive: true });
    }());


    /* ============================================================
       3. HEADER — MEGA MENU
       Opens on hover (mouse) or Enter/Space/ArrowDown (keyboard).
       Closes on Escape, click outside, or focus leaving the menu.
       ============================================================ */

    (function initMegaMenu() {
        var navItems = document.querySelectorAll('.site-nav__item');
        if (!navItems.length) return;

        navItems.forEach(function (item) {
            var trigger = item.querySelector('.site-nav__mega-trigger');
            var menu    = item.querySelector('.site-nav__mega-menu');
            if (!trigger || !menu) return;

            item.addEventListener('mouseenter', function () {
                trigger.setAttribute('aria-expanded', 'true');
            });
            item.addEventListener('mouseleave', function () {
                trigger.setAttribute('aria-expanded', 'false');
            });

            trigger.addEventListener('keydown', function (e) {
                if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
                    e.preventDefault();
                    var isOpen = trigger.getAttribute('aria-expanded') === 'true';
                    closeAllMenus();
                    if (!isOpen) {
                        openMenu(trigger, menu);
                        var firstItem = menu.querySelector('[role="menuitem"]');
                        if (firstItem) firstItem.focus();
                    }
                }
            });

            menu.addEventListener('keydown', function (e) {
                if (e.key === 'Escape') {
                    closeAllMenus();
                    trigger.focus();
                }
            });

            menu.addEventListener('focusout', function (e) {
                if (!menu.contains(e.relatedTarget) &&
                    !trigger.contains(e.relatedTarget)) {
                    closeAllMenus();
                }
            });
        });

        document.addEventListener('click', function (e) {
            if (!e.target.closest('.site-nav__item')) {
                closeAllMenus();
            }
        });

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') closeAllMenus();
        });

        function openMenu(trigger, menu) {
            trigger.setAttribute('aria-expanded', 'true');
            menu.setAttribute('data-open', 'true');
        }

        function closeAllMenus() {
            navItems.forEach(function (item) {
                var trigger = item.querySelector('.site-nav__mega-trigger');
                var menu    = item.querySelector('.site-nav__mega-menu');
                if (trigger) trigger.setAttribute('aria-expanded', 'false');
                if (menu)    menu.removeAttribute('data-open');
            });
        }
    }());


    /* ============================================================
       3b. HEADER — "HOME" DROPDOWN POSITIONING
       The small dropdown is position:fixed (like the mega menus),
       so line it up under its trigger whenever it is about to show.
       ============================================================ */

    (function initHeaderDropdown() {
        var items = document.querySelectorAll('.site-nav__item--dropdown');
        if (!items.length) return;

        items.forEach(function (item) {
            var trigger = item.querySelector('.site-nav__mega-trigger');
            var menu    = item.querySelector('.site-nav__mega-menu--dropdown');
            if (!trigger || !menu) return;

            function place() {
                var r    = trigger.getBoundingClientRect();
                var w    = menu.offsetWidth || 220;
                var left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8));
                menu.style.left = left + 'px';
            }

            item.addEventListener('mouseenter', place);
            trigger.addEventListener('focus', place);
            trigger.addEventListener('keydown', place);
        });
    }());


/* ============================================================
       4. HEADER — HAMBURGER & MOBILE MENU
       ============================================================ */

    function openMobileMenu() {
        var menu   = el('mobile-menu');
        var toggle = el('nav-toggle');
        if (!menu) return;

        menu.removeAttribute('hidden');
        requestAnimationFrame(function () {
            menu.classList.add('is-open');
        });
        document.body.style.overflow = 'hidden';

        if (toggle) {
            toggle.setAttribute('aria-expanded', 'true');
            toggle.setAttribute('aria-label', 'Close navigation menu');
        }

        var closeBtn = menu.querySelector('.mobile-menu__close');
        if (closeBtn) closeBtn.focus();
    }

    function closeMobileMenu() {
        var menu   = el('mobile-menu');
        var toggle = el('nav-toggle');
        if (!menu) return;

        menu.classList.remove('is-open');
        document.body.style.overflow = '';

        if (toggle) {
            toggle.setAttribute('aria-expanded', 'false');
            toggle.setAttribute('aria-label', 'Open navigation menu');
        }

        setTimeout(function () {
            if (!menu.classList.contains('is-open')) {
                menu.setAttribute('hidden', '');
            }
        }, 360);
    }

    window.openMobileMenu  = openMobileMenu;
    window.closeMobileMenu = closeMobileMenu;

    onReady(function () {
        var toggle   = el('nav-toggle');
        var menu     = el('mobile-menu');
        var closeBtn = menu ? menu.querySelector('.mobile-menu__close') : null;

        if (toggle) {
            toggle.addEventListener('click', function () {
                var isOpen = menu && menu.classList.contains('is-open');
                if (isOpen) {
                    closeMobileMenu();
                } else {
                    openMobileMenu();
                }
            });
        }

        if (closeBtn) {
            closeBtn.addEventListener('click', closeMobileMenu);
        }

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && menu && menu.classList.contains('is-open')) {
                closeMobileMenu();
                if (toggle) toggle.focus();
            }
        });

        if (menu) {
            menu.addEventListener('keydown', function (e) {
                if (e.key !== 'Tab') return;
                var focusable = menu.querySelectorAll(
                    'button, a[href], input, [tabindex]:not([tabindex="-1"])'
                );
                var first = focusable[0];
                var last  = focusable[focusable.length - 1];

                if (e.shiftKey && document.activeElement === first) {
                    e.preventDefault();
                    last.focus();
                } else if (!e.shiftKey && document.activeElement === last) {
                    e.preventDefault();
                    first.focus();
                }
            });
        }
    });


    /* ============================================================
       5. HEADER — ACCORDION (mobile menu panels)
       ============================================================ */

    onReady(function () {
        document.querySelectorAll('.accordion').forEach(function (btn) {
            btn.removeAttribute('onclick');

            btn.addEventListener('click', function () {
                var panelId = btn.getAttribute('aria-controls');
                var panel   = panelId ? el(panelId) : null;
                var isOpen  = btn.getAttribute('aria-expanded') === 'true';

                document.querySelectorAll('.accordion').forEach(function (other) {
                    if (other === btn) return;
                    other.setAttribute('aria-expanded', 'false');
                    var otherId    = other.getAttribute('aria-controls');
                    var otherPanel = otherId ? el(otherId) : null;
                    if (otherPanel) otherPanel.classList.remove('is-open');
                });

                btn.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
                if (panel) panel.classList.toggle('is-open', !isOpen);
            });
        });
    });


    /* ============================================================
       6. HEADER — SEARCH
       Fetches /search.json on init. Field names: title, desc, url.
       ============================================================ */

    var SEARCH_DATA = [];

    fetch('/search.json')
        .then(function (r) { return r.json(); })
        .then(function (data) { SEARCH_DATA = data; })
        .catch(function () { SEARCH_DATA = []; });

    /* Opens or closes a results list.
       The desktop list sits inside the header, and the tour guide (#ma) is
       stacked above the header, so while the guide is on screen it can swallow
       clicks on the results. While the desktop list is open the whole header
       is lifted above everything else, then put back when the list closes.
       The mobile list is already in its own top-level layer (z-index 999999),
       so it needs no lift. */
    function setResultsOpen(resultsEl, isOpen) {
        resultsEl.classList.toggle('is-open', isOpen);
        if (resultsEl.id === 'site-search-results') {
            var header = el('site-header');
            if (header) header.style.zIndex = isOpen ? '999999' : '';
        }
    }

    function runSearch(query, resultsId) {
        var resultsEl = el(resultsId);
        if (!resultsEl) return;

        query = query.trim().toLowerCase();

        if (!query) {
            resultsEl.innerHTML = '';
            setResultsOpen(resultsEl, false);
            return;
        }

        var matches = SEARCH_DATA.filter(function (item) {
            return (
                item.title.toLowerCase().includes(query) ||
                (item.desc && item.desc.toLowerCase().includes(query))
            );
        }).slice(0, 8);

        if (!matches.length) {
            resultsEl.innerHTML =
                '<p class="site-header__search-no-results">No results found for "' +
                escapeHtml(query) + '"</p>';
        } else {
            resultsEl.innerHTML = matches.map(function (item) {
                return (
                    '<a class="search-result-item" href="' + item.url + '" role="option">' +
                    '<strong>' + highlight(item.title, query) + '</strong>' +
                    (item.desc
                        ? '<span>' + highlight(item.desc, query) + '</span>'
                        : '') +
                    '</a>'
                );
            }).join('');
        }

        setResultsOpen(resultsEl, true);
    }

    function highlight(text, query) {
        var re = new RegExp(
            '(' + query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')',
            'gi'
        );
        return escapeHtml(text).replace(
            re,
            '<mark style="background:#fce8ed;color:#bc1d23;border-radius:2px;">$1</mark>'
        );
    }

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    window.runSearch = runSearch;

    onReady(function () {
        var desktopInput   = el('site-search-input');
        var desktopResults = el('site-search-results');

        if (desktopInput && desktopResults) {
            desktopInput.addEventListener('input', function () {
                runSearch(this.value, 'site-search-results');
                desktopInput.setAttribute('aria-expanded',
                    this.value ? 'true' : 'false');
            });

            /* Pressing a result must not take focus off the input: the blur
               below would close the list before the click has landed. */
            desktopResults.addEventListener('mousedown', function (e) {
                e.preventDefault();
            });

            desktopInput.addEventListener('blur', function () {
                setTimeout(function () {
                    setResultsOpen(desktopResults, false);
                    desktopInput.setAttribute('aria-expanded', 'false');
                }, 200);
            });

            desktopInput.addEventListener('focus', function () {
                if (this.value) {
                    setResultsOpen(desktopResults, true);
                    desktopInput.setAttribute('aria-expanded', 'true');
                }
            });
        }

        var mobileInput = el('mobile-menu-search-input');
        if (!mobileInput) return;

        var inMenuResults = el('mobile-menu-search-results');
        if (inMenuResults) inMenuResults.parentNode.removeChild(inMenuResults);

        var portal = document.createElement('div');
        portal.id        = 'mobile-menu-search-results';
        portal.className = 'site-header__search-results';
        portal.setAttribute('role', 'listbox');
        portal.setAttribute('aria-live', 'polite');
        portal.setAttribute('aria-label', 'Search results');
        portal.style.cssText = [
            'position:fixed',
            'z-index:999999',
            'width:90vw',
            'max-width:320px'
        ].join(';');
        document.body.appendChild(portal);

        function positionPortal() {
            var rect        = mobileInput.getBoundingClientRect();
            var portalWidth = Math.min(320, window.innerWidth * 0.9);
            var left        = rect.left + (rect.width / 2) - (portalWidth / 2);
            left = Math.max(8, Math.min(left, window.innerWidth - portalWidth - 8));
            portal.style.left  = left + 'px';
            portal.style.top   = (rect.bottom + 6) + 'px';
            portal.style.width = portalWidth + 'px';
        }

        mobileInput.addEventListener('input', function () {
            positionPortal();
            runSearch(this.value, 'mobile-menu-search-results');
        });

        mobileInput.addEventListener('blur', function () {
            setTimeout(function () {
                portal.classList.remove('is-open');
            }, 300);
        });

        mobileInput.addEventListener('focus', function () {
            if (this.value) {
                positionPortal();
                portal.classList.add('is-open');
            }
        });
    });


    /* ============================================================
       6b. HEADER — LANGUAGE SELECTOR
       Desktop: flag button toggles a one-item dropdown. The dropdown
       link is a plain <a href>, so switching language is ordinary
       navigation. Closes on Escape, click outside, or focus leaving.
       Mobile menu: builds a row of both flags at the top of the open
       menu (above "Free offline guides"), from the same header markup,
       so the pages need no extra HTML. The current language is shown
       but not linked; the other flag links to the translated page.
       ============================================================ */

    onReady(function () {
        var root = el('lang-switch');
        var btn  = el('lang-switch-btn');
        var menu = el('lang-switch-menu');
        if (!root || !btn || !menu) return;

        /* ---- flag row inside the mobile menu ---- */
        var mobile = el('mobile-menu');
        var other  = menu.querySelector('a');
        var curImg = btn.querySelector('img');
        var othImg = other ? other.querySelector('img') : null;
        var anchor = mobile ? mobile.querySelector('.accordion--downloads') : null;

        if (mobile && other && curImg && othImg && anchor && !mobile.querySelector('.mobile-menu__lang')) {
            var isEs   = (document.documentElement.lang || '').toLowerCase().indexOf('es') === 0;
            var curLbl = btn.getAttribute('title') || '';
            var othLbl = other.getAttribute('title') || '';

            var row = document.createElement('div');
            row.className = 'mobile-menu__lang';
            row.setAttribute('role', 'group');
            row.setAttribute('aria-label', isEs ? 'Idioma' : 'Language');

            var curEl = document.createElement('span');
            curEl.className = 'mobile-menu__lang-item';
            curEl.setAttribute('aria-current', 'true');
            curEl.innerHTML = '<img src="' + curImg.getAttribute('src') + '" alt="">' +
                              '<span class="sr-only">' + curLbl + (isEs ? ' (idioma actual)' : ' (current language)') + '</span>';

            var othEl = document.createElement('a');
            othEl.href = other.getAttribute('href');
            if (other.getAttribute('hreflang')) othEl.setAttribute('hreflang', other.getAttribute('hreflang'));
            if (other.getAttribute('lang'))     othEl.setAttribute('lang', other.getAttribute('lang'));
            othEl.innerHTML = '<img src="' + othImg.getAttribute('src') + '" alt="">' +
                              '<span class="sr-only">' + othLbl + '</span>';

            // English flag first, Spanish second, on both language versions
            if (isEs) { row.appendChild(othEl); row.appendChild(curEl); }
            else      { row.appendChild(curEl); row.appendChild(othEl); }

            mobile.insertBefore(row, anchor);
        }

        function openLang() {
            menu.removeAttribute('hidden');
            btn.setAttribute('aria-expanded', 'true');
        }

        function closeLang(returnFocus) {
            menu.setAttribute('hidden', '');
            btn.setAttribute('aria-expanded', 'false');
            if (returnFocus) btn.focus();
        }

        btn.addEventListener('click', function () {
            if (menu.hasAttribute('hidden')) {
                openLang();
            } else {
                closeLang();
            }
        });

        document.addEventListener('click', function (e) {
            if (!root.contains(e.target)) closeLang();
        });

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && !menu.hasAttribute('hidden')) {
                closeLang(true);
            }
        });

        root.addEventListener('focusout', function (e) {
            if (!menu.hasAttribute('hidden') && e.relatedTarget && !root.contains(e.relatedTarget)) {
                closeLang();
            }
        });
    });


    /* ============================================================
       7. BACK TO TOP BUTTON
       ============================================================ */

    onReady(function () {
        var bttButton = el('backToTop');
        if (!bttButton) return;

        bttButton.addEventListener('click', function () {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });

        window.addEventListener('scroll', function () {
            var scrollY = window.pageYOffset || document.documentElement.scrollTop;
            bttButton.classList.toggle('is-visible', scrollY > 400);
        }, { passive: true });
    });


    /* ============================================================
       8. SMOOTH SCROLL FOR ANCHOR LINKS
       ============================================================ */

    onReady(function () {
        document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
            anchor.addEventListener('click', function (e) {
                var targetId = this.getAttribute('href');
                if (!targetId || targetId === '#') return;

                var target = document.querySelector(targetId);
                if (!target) return;

                e.preventDefault();

                var header       = el('site-header');
                var headerHeight = header ? header.offsetHeight : 0;
                var targetTop    = target.getBoundingClientRect().top +
                                   window.pageYOffset - headerHeight - 16;

                window.scrollTo({ top: targetTop, behavior: 'smooth' });
            });
        });
    });


    /* ============================================================
       9. GALLERY SCROLLERS
       ============================================================ */

    function scrollGallery(id, direction) {
        var container = el(id);
        if (!container) return;
        var card = container.querySelector('.jump-card');
        if (card) {
            var amount = card.offsetWidth + 20;
            container.scrollBy({
                left: direction === 'left' ? -amount : amount,
                behavior: 'smooth'
            });
        }
    }

    function scrollAny(elementId, direction) {
        var container = el(elementId);
        if (!container) return;
        container.scrollBy({
            left: direction === 'left' ? -330 : 330,
            behavior: 'smooth'
        });
    }

    function scrollHostels(button, direction) {
        var container = button.parentElement.querySelector('.hostel-jump-container');
        if (!container) return;
        container.scrollBy({ left: direction * 250, behavior: 'smooth' });
    }

    window.scrollGallery = scrollGallery;
    window.scrollAny     = scrollAny;
    window.scrollHostels = scrollHostels;


    /* ============================================================
       10. LIGHTBOX
       ============================================================ */

    function openLightbox(imageSrc) {
        var lightbox = el('gallery-lightbox');
        var fullImg  = el('full-img');
        if (!lightbox || !fullImg) return;
        fullImg.src = imageSrc;
        lightbox.style.display = 'flex';
        document.body.style.overflow = 'hidden';
        lightbox.setAttribute('tabindex', '-1');
        lightbox.focus();
    }

    function closeLightbox() {
        var lightbox = el('gallery-lightbox');
        if (!lightbox) return;
        lightbox.style.display = 'none';
        document.body.style.overflow = '';
    }

    onReady(function () {
        var lightbox = el('gallery-lightbox');
        if (lightbox) {
            lightbox.addEventListener('click', function (e) {
                if (e.target === lightbox) closeLightbox();
            });
            lightbox.addEventListener('keydown', function (e) {
                if (e.key === 'Escape') closeLightbox();
            });
        }
    });

    window.openLightbox  = openLightbox;
    window.closeLightbox = closeLightbox;


    /* ============================================================
       11. JUMP MENU — ACTIVE CARD CENTRING AND HOVER PHOTOS
       Deferred until after first paint so it never competes with
       LCP. Initial positioning is instant (no visible scroll-jank
       on load); smooth scrolling is kept for the in-page scroll-spy
       behaviour as the user scrolls between sections.
       ============================================================ */

    function deferToIdle(fn) {
        if ('requestIdleCallback' in window) {
            requestIdleCallback(fn, { timeout: 2000 });
        } else {
            /* Safari fallback: wait a frame so paint has happened,
               then a short timeout to stay off the critical path. */
            requestAnimationFrame(function () {
                setTimeout(fn, 200);
            });
        }
    }

    onReady(function () {
        var container = el('top-jump');
        if (!container) return;

        var cards = Array.from(container.querySelectorAll('a.jump-card'));
        if (!cards.length) return;

        function centerActiveCard(link, instant) {
            cards.forEach(function (c) { c.classList.remove('jump-card--active'); });
            link.classList.add('jump-card--active');

            var linkOffset     = link.offsetLeft;
            var linkWidth      = link.offsetWidth;
            var containerWidth = container.offsetWidth;
            var scrollPos      = linkOffset - (containerWidth / 2) + (linkWidth / 2);

            container.scrollTo({ left: scrollPos, behavior: instant ? 'auto' : 'smooth' });
        }

        function checkUrlAndCenter(instant) {
            var filename = window.location.pathname.split('/').pop() || 'index.html';
            var activeLink = cards.find(function (link) {
                return (link.getAttribute('href') || '').endsWith(filename);
            });
            if (activeLink) {
                centerActiveCard(activeLink, instant);
            } else {
                container.scrollLeft = 0;
            }
        }

        function initScrollSpy() {
            var targets = cards.map(function (link) {
                var hash = link.href.indexOf('#');
                if (hash !== -1) {
                    return el(link.href.substring(hash + 1));
                }
                return null;
            }).filter(Boolean);

            if (!targets.length) return;

            var observer = new IntersectionObserver(function (entries) {
                entries.forEach(function (entry) {
                    if (entry.isIntersecting) {
                        var activeLink = cards.find(function (l) {
                            return l.href.includes('#' + entry.target.id);
                        });
                        if (activeLink && !activeLink.classList.contains('jump-card--active')) {
                            centerActiveCard(activeLink, false);
                        }
                    }
                });
            }, { rootMargin: '-25% 0px -70% 0px', threshold: 0 });

            targets.forEach(function (t) { observer.observe(t); });
        }

        /* Everything below touches layout (offsetLeft/offsetWidth)
           or starts a scroll animation. None of it is needed for
           first paint, so it's pushed off the critical path. */
        deferToIdle(function () {
            checkUrlAndCenter(true);
            initScrollSpy();
        });
    });


    /* ------------------------------------------------------------
       11b. Jump menu — hover photos (desktop only)
       Each .jump-card may carry data-photo="...". On hover or
       keyboard focus the photo is fetched and fades in over the
       map image. Touch devices, coarse pointers and Save-Data
       connections never download any of them. A missing file is
       ignored silently (no broken-image icon).
       ------------------------------------------------------------ */
    onReady(function () {
        if (!window.matchMedia ||
            !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
        if (navigator.connection && navigator.connection.saveData) return;

        var strip = el('top-jump');
        if (!strip) return;

        function loadPhoto(card) {
            if (card.getAttribute('data-photo-state')) return;
            var src = card.getAttribute('data-photo');
            if (!src) return;
            card.setAttribute('data-photo-state', 'loading');

            var photo = new Image();
            photo.className = 'jump-card-photo';
            photo.alt = '';
            photo.setAttribute('aria-hidden', 'true');
            photo.decoding = 'async';

            photo.onload = function () {
                var base = card.querySelector('.jump-card-img');
                if (base) { base.after(photo); } else { card.appendChild(photo); }
                void photo.offsetWidth; /* commit opacity:0 so the fade runs */
                photo.classList.add('jump-card-photo--ready');
                card.setAttribute('data-photo-state', 'loaded');
            };
            photo.onerror = function () {
                card.setAttribute('data-photo-state', 'missing');
            };
            photo.src = src;
        }

        function cardFromEvent(e) {
            return e.target && e.target.closest ? e.target.closest('a.jump-card') : null;
        }

        var restQueued = false;
        function preloadRest() {
            if (restQueued) return;
            restQueued = true;
            deferToIdle(function () {
                var pending = Array.from(strip.querySelectorAll('a.jump-card[data-photo]'));
                (function next() {
                    var card = pending.shift();
                    if (!card) return;
                    loadPhoto(card);
                    setTimeout(next, 150); /* trickle, don't burst */
                })();
            });
        }

        function onEnter(e) {
            var card = cardFromEvent(e);
            if (card) loadPhoto(card);
            preloadRest();
        }

        strip.addEventListener('mouseover', onEnter, { passive: true });
        strip.addEventListener('focusin',   onEnter);
    });


    /* ============================================================
       12. MAP VISIBILITY (ONLINE / OFFLINE)
       ============================================================ */

    function checkMapVisibility() {
        var map      = el('region-map');
        var fallback = el('map-fallback');
        if (!map || !fallback) return;
        var online = navigator.onLine;
        map.style.display      = online ? 'block' : 'none';
        fallback.style.display = online ? 'none'  : 'block';
    }

    window.addEventListener('offline', checkMapVisibility);
    window.addEventListener('online',  checkMapVisibility);
    checkMapVisibility();


    /* ============================================================
       13. COOKIE CONSENT BANNER
       ============================================================ */

    onReady(function () {
        var banner     = el('cookie-banner');
        var acceptBtn  = el('accept-cookies');
        var declineBtn = el('decline-cookies');
        if (!banner || !acceptBtn || !declineBtn) return;

        function loadTrackingScripts() {
            console.log('Tracking consent given — loading scripts.');
        }

        var consent = localStorage.getItem('cookieConsent');

        if (!consent) {
            banner.style.display = 'block';
        } else if (consent === 'accepted') {
            loadTrackingScripts();
        }

        acceptBtn.addEventListener('click', function () {
            localStorage.setItem('cookieConsent', 'accepted');
            banner.style.display = 'none';
            loadTrackingScripts();
        });

        declineBtn.addEventListener('click', function () {
            localStorage.setItem('cookieConsent', 'declined');
            banner.style.display = 'none';
        });
    });


    /* ============================================================
       14. READ MORE / READ LESS TOGGLE
       ============================================================ */

    onReady(function () {
        document.querySelectorAll('details').forEach(function (details) {
            var summary = details.querySelector('summary');
            if (!summary) return;

            /* .hostel-toggle buttons use "Hostels" / "Close".
               Set text immediately on load, then update on each toggle. */
            if (summary.classList.contains('hostel-toggle')) {
                summary.textContent = details.open ? 'Close' : 'Hostels';
                details.addEventListener('toggle', function () {
                    summary.textContent = details.open ? 'Close' : 'Hostels';
                });
                return;
            }

            /* Standard Read More / Read Less */
            summary.textContent = details.open ? 'Read Less' : 'Read More';
            details.addEventListener('toggle', function () {
                summary.textContent = details.open ? 'Read Less' : 'Read More';
            });
        });
    });


    /* ============================================================
       15. MAMA AFRICA POPUP
       z-index set to --z-popup (500) in CSS — below header (9999)
       ============================================================ */

    onReady(function () {
        var popup         = el('mama-africa-guide');
        var targetSection = el('mama-afrika');
        if (!popup || !targetSection) return;

        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    popup.classList.add('active');
                }
            });
        }, { threshold: 0.5 });

        observer.observe(targetSection);
    });


    /* ============================================================
       16. PREVIEW BOX (hover blurbs on region links)
       ============================================================ */

    onReady(function () {
        var previewLinks = document.querySelectorAll('.preview-link');
        if (!previewLinks.length) return;

        var box = document.createElement('div');
        box.id = 'preview-box';
        document.body.appendChild(box);

        previewLinks.forEach(function (link) {
            link.addEventListener('mouseenter', function () {
                var blurb = link.getAttribute('data-blurb');
                var name  = link.getAttribute('data-name');
                var url   = link.getAttribute('href');

                box.innerHTML =
                    '<h4>' + escapeHtml(name) + '</h4>' +
                    '<p>'  + escapeHtml(blurb) + '</p>' +
                    '<a href="' + url + '" class="btn">Read More →</a>';
                box.style.display = 'block';
            });

            link.addEventListener('mousemove', function (e) {
                box.style.left = (e.pageX + 15) + 'px';
                box.style.top  = (e.pageY + 15) + 'px';
            });

            link.addEventListener('mouseleave', function () {
                box.style.display = 'none';
            });
        });
    });


    /* ============================================================
       17. CONTACT EMAIL OBFUSCATION
       ============================================================ */

    onReady(function () {
        var user   = 'info';
        var domain = 'backpackersbible.com';
        var addr   = user + '@' + domain;

        document.querySelectorAll('.contact-link-multi').forEach(function (box) {
            box.innerHTML =
                '<a href="mailto:' + addr + '" class="blue-link">' + addr + '</a>';
        });
    });


}()); /* End of IIFE */


/* ============================================================
   ARIA OVERRIDES — mobile menu and accordion
   Wraps the functions defined in script.js/script-2.js to
   keep aria-expanded and hidden attributes in sync.
   Previously inline in national.html — now centralised here
   so all pages benefit automatically.
   ============================================================ */

document.addEventListener('DOMContentLoaded', function () {

    var origToggleMobileMenu = window.toggleMobileMenu;
    window.toggleMobileMenu = function () {
        if (origToggleMobileMenu) origToggleMobileMenu();
        var menu = document.getElementById('mobile-menu');
        var btn  = document.getElementById('hamburger-icon');
        if (!menu || !btn) return;
        var visible = getComputedStyle(menu).display !== 'none' && !menu.hasAttribute('hidden');
        btn.setAttribute('aria-expanded', visible ? 'true' : 'false');
        btn.setAttribute('aria-label', visible ? 'Close navigation menu' : 'Open navigation menu');
        if (visible) {
            menu.removeAttribute('hidden');
            var closeBtn = menu.querySelector('.close-btn');
            if (closeBtn) setTimeout(function () { closeBtn.focus(); }, 50);
        } else {
            btn.focus();
        }
    };

    var closeBtn = document.querySelector('#mobile-menu .close-btn');
    if (closeBtn) {
        closeBtn.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                window.toggleMobileMenu();
            }
        });
    }

    var origToggleAccordion = window.toggleAccordion;
    window.toggleAccordion = function (el) {
        if (origToggleAccordion) origToggleAccordion(el);
        var panelId = el.getAttribute('aria-controls');
        if (!panelId) return;
        var panel = document.getElementById(panelId);
        if (!panel) return;
        var isOpen = panel.style.display === 'block' || panel.classList.contains('open');
        el.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    };

});



/* ============================================================
   MAP IFRAME — MOBILE ZOOM
   On mobile (≤768px), reduce the zoom level in all map iframe
   src URLs by 1.5 stops so the region fits a small screen.
   Pitch and bearing are preserved — the 3D effect stays.
   ============================================================ */
(function () {
    if (window.innerWidth > 768) return;

    document.addEventListener('DOMContentLoaded', function () {
        document.querySelectorAll('iframe[src*="map.html"]').forEach(function (iframe) {
            var src = iframe.src;
            src = src.replace(/([?&]zoom=)([\d.]+)/, function (match, key, val) {
                var reduced = Math.max(parseFloat(val) - 1.5, 3);
                return key + reduced;
            });
            iframe.src = src;
        });
    });
}());



/* ============================================================
   18. MAP FACADE (LAZY LOAD ON MOBILE)
   ============================================================ */
document.addEventListener("DOMContentLoaded", function() {
  const mapFrames = document.querySelectorAll('.sa-hostel-map-iframe');

  mapFrames.forEach(mapFrame => {
    const container  = mapFrame.closest('.sa-hostel-map-shell');
    const poster     = container.querySelector('.sa-hostel-map-poster');
    const overlayCircle = container.querySelector('.map-overlay-circle');

    function wakeUpMap(hideBadge) {
      if (mapFrame.getAttribute('src') === 'about:blank') {
        mapFrame.src = mapFrame.getAttribute('data-src');
        // Always hide the poster — it's replaced by the live map
        if (poster) poster.style.display = 'none';
        // Only hide the yellow circle if the user triggered the load
        // (on desktop it stays visible as an informational badge over the map)
        if (hideBadge && overlayCircle) overlayCircle.style.display = 'none';
      }
    }

    // 1. Desktop: auto-load immediately; keep the yellow circle visible
    if (window.innerWidth > 768) {
      wakeUpMap(false);
    }
    // 2. Mobile: tap the poster OR the yellow circle to load the map
    else {
      if (poster) {
        poster.style.cursor = 'pointer';
        poster.addEventListener('click', function() { wakeUpMap(true); }, { once: true });
      }
      if (overlayCircle) {
        overlayCircle.addEventListener('click', function() { wakeUpMap(true); }, { once: true });
      }
      // Fallback: tap anywhere on the shell
      if (container) {
        container.addEventListener('click', function() { wakeUpMap(true); }, { once: true });
      }
    }
  });
});


/* ============================================================
   19. THINGS TO DO MAP
   ============================================================ */

/* ==========================================================================
   ATTRACTIONS MAP CONTROLLER (script-2.js)
   - MapLibre GL Direct DOM Rendering with Overlay Spinner
   - Pins come from a pre-built static file per region (see
     build-attractions.mjs) — no live Overpass query in the browser
   - MapLibre itself is loaded on demand, not on every page view
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initAttractionsMap();
  initGygLinks();
});

const MAPLIBRE_JS  = 'https://unpkg.com/maplibre-gl@3.6.2/dist/maplibre-gl.js';
const MAPLIBRE_CSS = 'https://unpkg.com/maplibre-gl@3.6.2/dist/maplibre-gl.css';

/* GetYourGuide affiliate tracking.
   Paste your GetYourGuide partner ID between the quotes once you have it.
   While it is empty the button still works, but bookings are not tracked
   to you. Applies to every link carrying the data-gyg-link attribute. */
const GYG_PARTNER_ID = '';

function initGygLinks() {
  if (!GYG_PARTNER_ID) return;
  document.querySelectorAll('a[data-gyg-link]').forEach(a => {
    try {
      const url = new URL(a.href);
      url.searchParams.set('partner_id', GYG_PARTNER_ID);
      url.searchParams.set('utm_medium', 'online_publisher');
      url.searchParams.set('cmp', 'bb-map'); // shows in your reports that the booking came from the map button
      a.href = url.toString();
    } catch (e) { /* leave the plain link alone */ }
  });
}

/* Where the pre-built pin files live. A region's file is named after its
   page URL (e.g. /spain/en/regions/andalusia -> andalusia.json).
   Override per page with data-src on #attractions-map if ever needed. */
const ATTRACTIONS_DATA_BASE = '/spain/assets/data/attractions/';

/**
 * Curated Fallback Datasets for Regions (Guarantees zero timeouts)
 */
const REGIONAL_FALLBACKS = {
  'Extremadura': {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [-6.3418, 38.9161] },
        properties: {
          name: 'Roman Theatre of Mérida',
          subtitle: 'UNESCO World Heritage Site',
          category: 'historic',
          description: 'Magnificent ancient Roman theatre built in 15 BC, still hosting classical theatre festivals today.',
          website: 'https://www.turismoextremadura.com/',
          wikipedia: 'Roman_Theatre_of_Mérida'
        }
      },
      {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [-5.8794, 39.4608] },
        properties: {
          name: 'Trujillo Castle',
          subtitle: 'Historic Castle & Fortress',
          category: 'historic',
          description: 'Impressive Moorish mountaintop fortress offering panoramic views over the conquistador town of Trujillo.',
          website: 'https://www.turismoextremadura.com/',
          wikipedia: 'Castle_of_Trujillo'
        }
      },
      {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [-6.3711, 39.4764] },
        properties: {
          name: 'Cáceres Old Town (Ciudad Monumental)',
          subtitle: 'UNESCO Medieval Old Town',
          category: 'historic',
          description: 'Stunning walled medieval and Renaissance city featuring ancient palaces, towers, and cobblestone streets.',
          website: 'https://www.turismoextremadura.com/',
          wikipedia: 'Cáceres'
        }
      },
      {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [-5.3267, 39.4528] },
        properties: {
          name: 'Royal Monastery of Santa María de Guadalupe',
          subtitle: 'UNESCO Monastery Sanctuary',
          category: 'historic',
          description: 'A masterpiece of Spanish architecture blending Gothic, Mudejar, Renaissance, and Baroque styles.',
          website: 'https://www.monasterioguadalupe.com/',
          wikipedia: 'Real_Monasterio_de_Santa_María_de_Guadalupe'
        }
      },
      {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [-6.0864, 40.0294] },
        properties: {
          name: 'Plasencia Cathedral Complex',
          subtitle: 'Historic Cathedrals',
          category: 'historic',
          description: 'Unique architectural complex combining an old Romanesque cathedral and a magnificent New Gothic cathedral.',
          website: 'https://www.turismoextremadura.com/',
          wikipedia: 'Plasencia_Cathedral'
        }
      },
      {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [-6.8833, 39.4833] },
        properties: {
          name: 'Alcántara Roman Bridge',
          subtitle: 'Ancient Roman Engineering',
          category: 'historic',
          description: 'Enormous triumphal Roman stone arch bridge built across the Tagus River in 104 AD.',
          website: 'https://www.turismoextremadura.com/',
          wikipedia: 'Alcántara_Bridge'
        }
      },
      {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [-6.0333, 39.8333] },
        properties: {
          name: 'Monfragüe National Park',
          subtitle: 'Nature Reserve & Viewpoint',
          category: 'leisure',
          description: 'Spectacular protected nature reserve famous for dramatic quartzite cliffs and soaring griffon vultures.',
          website: 'https://www.miteco.gob.es/',
          wikipedia: 'Monfragüe_National_Park'
        }
      }
    ]
  }
};

let globalMapInstance = null;

function initAttractionsMap() {
  const mapShell = document.getElementById('attractions-map');
  if (!mapShell) return;

  const loadBtn = mapShell.querySelector('.bb-load-attractions-btn');
  const posterWrap = mapShell.querySelector('.bb-map-poster-wrap');
  const mapContainer = document.getElementById('direct-map-container');

  if (!loadBtn || !mapContainer) return;

  // Warm-up: begin fetching the map library as soon as the visitor shows
  // intent (hover, touch or keyboard focus), so the click feels instant.
  ['pointerenter', 'touchstart', 'focus'].forEach(evt => {
    loadBtn.addEventListener(evt, () => { ensureMapLibre().catch(() => {}); }, { once: true, passive: true });
  });

  loadBtn.addEventListener('click', async () => {
    if (posterWrap) {
      posterWrap.style.display = 'none';
    }

    if (mapContainer.clientHeight === 0) {
      mapContainer.style.height = '450px';
      mapContainer.style.width = '100%';
    }

    let spinnerOverlay = mapShell.querySelector('.map-loading-overlay');
    if (!spinnerOverlay) {
      spinnerOverlay = document.createElement('div');
      spinnerOverlay.className = 'map-loading-overlay';
      spinnerOverlay.style.cssText = 'position:absolute; top:0; left:0; width:100%; height:100%; background:rgba(255,255,255,0.92); display:flex; flex-direction:column; align-items:center; justify-content:center; z-index:10; font-family:sans-serif;';
      spinnerOverlay.innerHTML = `
        <div style="width: 42px; height: 42px; border: 4px solid #e0e0e0; border-top: 4px solid #e74c3c; border-radius: 50%; animation: spin 1s linear infinite; margin-bottom: 12px;"></div>
        <p style="font-size: 14px; font-weight: 600; color: #222; margin: 0;">Loading attractions & tours...</p>
        <style>@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }</style>
      `;
      mapShell.style.position = 'relative';
      mapShell.appendChild(spinnerOverlay);
    } else {
      spinnerOverlay.style.display = 'flex';
    }

    const regionName = mapShell.getAttribute('data-region') || 'Extremadura';
    const centerAttr = mapShell.getAttribute('data-center') || '0,0';
    const zoomAttr = mapShell.getAttribute('data-zoom') || '10';

    const [lng, lat] = centerAttr.split(',').map(Number);
    const zoom = parseFloat(zoomAttr);

    // Start both downloads at once: the pin file and the map library.
    const dataPromise = fetchAttractionsData(mapShell, regionName);

    try {
      await ensureMapLibre();

      if (!globalMapInstance) {
        globalMapInstance = new maplibregl.Map({
          container: 'direct-map-container',
          style: {
            version: 8,
            sources: {
              'raster-tiles': {
                type: 'raster',
                tiles: [
                  'https://a.tile.openstreetmap.org/{z}/{x}/{y}.png',
                  'https://b.tile.openstreetmap.org/{z}/{x}/{y}.png',
                  'https://c.tile.openstreetmap.org/{z}/{x}/{y}.png'
                ],
                tileSize: 256,
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              }
            },
            layers: [
              {
                id: 'simple-tiles',
                type: 'raster',
                source: 'raster-tiles',
                minzoom: 0,
                maxzoom: 19
              }
            ]
          },
          center: [lng, lat],
          zoom: zoom,
          cooperativeGestures: true
        });

        globalMapInstance.addControl(new maplibregl.NavigationControl(), 'top-right');
        setupMapPopups(globalMapInstance);
      } else {
        globalMapInstance.setCenter([lng, lat]);
        globalMapInstance.setZoom(zoom);
      }

      setTimeout(() => {
        if (globalMapInstance) globalMapInstance.resize();
      }, 100);

      globalMapInstance.on('load', async () => {
        globalMapInstance.resize();
        await loadAttractionsData(globalMapInstance, dataPromise, spinnerOverlay);
      });

      if (globalMapInstance.loaded()) {
        await loadAttractionsData(globalMapInstance, dataPromise, spinnerOverlay);
      }

    } catch (err) {
      console.error('[Attractions Map] Initialization error:', err);
      if (spinnerOverlay) {
        spinnerOverlay.innerHTML = `<p style="color: #d9534f; font-weight: bold;">Error loading map: ${err.message}</p>`;
      }
    }
  });
}

/**
 * Loads MapLibre GL (JS + CSS) the first time it's needed.
 * If the page still has the old <script>/<link> tags in <head>, this
 * simply does nothing.
 */
let maplibrePromise = null;
function ensureMapLibre() {
  if (typeof maplibregl !== 'undefined') return Promise.resolve();
  if (maplibrePromise) return maplibrePromise;

  maplibrePromise = new Promise((resolve, reject) => {
    if (!document.querySelector('link[href*="maplibre-gl.css"]')) {
      const css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = MAPLIBRE_CSS;
      document.head.appendChild(css);
    }
    const js = document.createElement('script');
    js.src = MAPLIBRE_JS;
    js.onload = () => resolve();
    js.onerror = () => {
      maplibrePromise = null; // allow a retry on the next click
      reject(new Error('Map library failed to load. Please check your connection and try again.'));
    };
    document.head.appendChild(js);
  });
  return maplibrePromise;
}

/**
 * Fetches the region's pre-built pin file (a small static GeoJSON).
 * Never rejects: on any failure it falls back to the curated dataset
 * (if there is one) or an empty map.
 */
function fetchAttractionsData(mapShell, regionName) {
  const slug = window.location.pathname.split('/').filter(Boolean).pop().replace(/\.html$/, '');
  const url = mapShell.getAttribute('data-src') || (ATTRACTIONS_DATA_BASE + slug + '.json');

  return fetch(url)
    .then(res => {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    })
    .catch(err => {
      console.warn(`[Attractions Map] Could not load ${url}.`, err);
      return REGIONAL_FALLBACKS[regionName] || { type: 'FeatureCollection', features: [] };
    });
}

async function loadAttractionsData(map, dataPromise, spinnerOverlay) {
  const geojson = await dataPromise;

  console.log(`[Attractions Map] Plotted ${geojson.features.length} pins on map.`);

  if (map.getSource('attractions-source')) {
    map.getSource('attractions-source').setData(geojson);
  } else {
    map.addSource('attractions-source', {
      type: 'geojson',
      data: geojson
    });

    map.addLayer({
      id: 'attractions-pins',
      type: 'circle',
      source: 'attractions-source',
      paint: {
        'circle-radius': 9,
        'circle-color': [
          'match',
          ['get', 'category'],
          'museum', '#e67e22',
          'viewpoint', '#2ecc71',
          'historic', '#8e44ad',
          '#e74c3c'
        ],
        'circle-stroke-width': 2,
        'circle-stroke-color': '#ffffff'
      }
    });
  }

  if (spinnerOverlay) {
    spinnerOverlay.style.display = 'none';
  }
}

function escapeHtml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function setupMapPopups(map) {
  const popup = new maplibregl.Popup({
    closeButton: true,
    closeOnClick: false,
    maxWidth: '300px'
  });

  map.on('mouseenter', 'attractions-pins', () => {
    map.getCanvas().style.cursor = 'pointer';
  });

  map.on('mouseleave', 'attractions-pins', () => {
    map.getCanvas().style.cursor = '';
  });

  map.on('click', 'attractions-pins', (e) => {
    if (!e.features || !e.features.length) return;

    const feature = e.features[0];
    const coords = feature.geometry.coordinates.slice();
    const props = feature.properties;

    let popupHtml = `<div class="bb-map-popup" style="font-family:sans-serif; padding:4px;">
      <h3 style="margin:0 0 2px; font-size:15px; font-weight:bold; color:#111;">${escapeHtml(props.name)}</h3>
      <p style="margin:0 0 8px; font-size:11px; font-weight:700; color:#e67e22; text-transform:uppercase; letter-spacing:0.5px;">${escapeHtml(props.subtitle)}</p>`;

    if (props.description) {
      popupHtml += `<p style="margin:4px 0 8px; font-size:13px; color:#444; line-height:1.4;">${escapeHtml(props.description)}</p>`;
    }

    if (props.website) {
      popupHtml += `<p style="margin:6px 0 2px; font-size:13px;"><a href="${props.website}" target="_blank" rel="noopener" style="color:#0066cc; text-decoration:underline; font-weight:600;">Official Website &rarr;</a></p>`;
    }

    if (props.wikiUrl || props.wikipedia) {
      let wikiTitle = props.wikipedia ? (props.wikipedia.includes(':') ? props.wikipedia.split(':')[1] : props.wikipedia) : '';
      let wikiUrl = props.wikiUrl || `https://en.wikipedia.org/wiki/${encodeURIComponent(wikiTitle)}`;
      popupHtml += `<p style="margin:4px 0 2px; font-size:13px;"><a href="${wikiUrl}" target="_blank" rel="noopener" style="color:#0066cc; text-decoration:underline; font-weight:600;">Wikipedia Article &rarr;</a></p>`;
    } else if (props.wikidata) {
      let wikidataUrl = `https://www.wikidata.org/wiki/${encodeURIComponent(props.wikidata)}`;
      popupHtml += `<p style="margin:4px 0 2px; font-size:13px;"><a href="${wikidataUrl}" target="_blank" rel="noopener" style="color:#0066cc; text-decoration:underline; font-weight:600;">Wikidata Record &rarr;</a></p>`;
    }

    popupHtml += `</div>`;

    while (Math.abs(e.lngLat.lng - coords[0]) > 180) {
      coords[0] += e.lngLat.lng > coords[0] ? 360 : -360;
    }

    popup.setLngLat(coords).setHTML(popupHtml).addTo(map);
  });
}


/* ============================================================
   20. WTF BUTTON
   Toggles .is-open on .wtf-widget and keeps aria-expanded in
   sync. Does nothing on pages without a .wtf-widget. Styles are
   in style-2.css section 46.
   ============================================================ */

(function () {
  'use strict';

  function initWtfButtons() {
    var widgets = document.querySelectorAll('.wtf-widget');
    if (!widgets.length) return;

    widgets.forEach(function (widget) {
      var trigger = widget.querySelector('.wtf-trigger');
      if (!trigger) return;

      trigger.addEventListener('click', function () {
        var isOpen = widget.classList.toggle('is-open');
        trigger.setAttribute('aria-expanded', String(isOpen));
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initWtfButtons);
  } else {
    initWtfButtons();
  }
})();


/* ============================================================
   21. VIBE METER
   ============================================================ */




/* VIBEMETER ENGINE v9 — one copy in /js/script-2.js */
/* Includes the Camino dial face: data-meter="camino" on the card (see CAMINO VARIANT below). */
(function () {
  const VM_SVG_TEMPLATE = "<svg\n width=\"100%\"\n height=\"100%\"\n viewBox=\"37.722286 52.766296 167.72946 158.74797\"\n version=\"1.1\"\n xmlns:xlink=\"http://www.w3.org/1999/xlink\"\n xmlns=\"http://www.w3.org/2000/svg\">\n\n<defs>\n  <path id=\"pathQuietBase\" d=\"m 90.945802,167.19329 c 17.683908,12.4017 22.966118,10.56442 27.788998,11.94238\" fill=\"none\" />\n  <path id=\"pathWild\" d=\"m 157.63169,93.575242 c 9.01588,10.732498 14.57346,16.236728 14.68704,35.823658\" fill=\"none\" />\n</defs>\n\n<!-- BACKGROUND -->\n<rect style=\"fill:#ffd400;\" width=\"167.72946\" height=\"158.74797\" x=\"37.722286\" y=\"52.766296\" ry=\"0.43908408\"/>\n\n<!-- OUTER RIM -->\n<circle style=\"fill:#d6d6d6;stroke:#000000;stroke-width:0.4;\" cx=\"124.0995\" cy=\"127.88613\" r=\"60.077427\"/>\n<circle style=\"fill:#cbcbcb;stroke:#000000;stroke-width:1.5561;\" cx=\"124.0995\" cy=\"127.88613\" r=\"57.932709\"/>\n<circle style=\"fill:#ffffff;stroke:#000000;stroke-width:0.4;\" cx=\"124.0995\" cy=\"127.88613\" r=\"55.844093\"/>\n\n<!-- UPDATED FIVE-COLOUR SCALE -->\n<g transform=\"translate(37.722286,52.766296)\">\n <path style=\"fill:#14d700;fill-opacity:1;stroke:#000000;stroke-width:0.5;stroke-linejoin:round;\" d=\"m 86.35103,120.63396 c -19.597061,0 -32.280315,-11.96803 -36.762367,-18.64343 0,0.0477 -6.675395,4.76814 -6.675395,4.76814 8.725696,10.48991 20.884456,22.02881 43.485442,22.02881 0,-0.33377 -0.04768,-8.15352 -0.04768,-8.15352 z\"/>\n <path style=\"fill:#e1ff00;fill-opacity:1;stroke:#000000;stroke-width:0.5;stroke-linejoin:round;\" d=\"M 49.573961,101.69397 C 38.103125,85.80485 40.382764,68.516068 43.171625,60.974715 c -0.03868,0.02792 -7.773307,-2.6214 -7.773307,-2.6214 -3.397686,13.214831 -5.636394,29.827171 7.592744,48.151865 0.270617,-0.19536 6.582899,-4.81121 6.582899,-4.81121 z\"/>\n <path style=\"fill:#ffbc00;fill-opacity:1;stroke:#000000;stroke-width:0.5;stroke-linejoin:round;\" d=\"m 43.115348,60.892623 c 6.073946,-18.632 21.383697,-26.981269 29.119547,-29.173613 -0.04535,-0.01479 -2.464346,-7.824516 -2.464346,-7.824516 -12.677803,5.044733 -27.416991,13.028341 -34.421992,34.516349 0.317327,0.103455 7.766791,2.48178 7.766791,2.48178 z\"/>\n <path style=\"fill:#ff6a00;fill-opacity:1;stroke:#000000;stroke-width:0.5;stroke-linejoin:round;\" d=\"M 72.389708,31.887766 c 18.626858,-6.0897 34.401212,1.344576 40.735712,6.296718 -0.0148,-0.0453 4.86325,-6.606427 4.86325,-6.606427 -11.5534,-7.259122 -26.695881,-14.448495 -48.177963,-7.425343 0.103709,0.317243 2.579001,7.735052 2.579001,7.735052 z\"/>\n <path style=\"fill:#ff0000;fill-opacity:1;stroke:#000000;stroke-width:0.5;stroke-linejoin:round;\" d=\"m 113.15642,38.333652 c 15.89614,11.461107 19.18478,28.586627 18.91636,36.622643 0.0279,-0.03865 8.20334,0.03637 8.20334,0.03637 -0.94294,-13.612008 -4.05711,-30.082701 -22.3899,-43.300638 -0.1952,0.270729 -4.7298,6.641629 -4.7298,6.641629 z\"/>\n <path style=\"fill:none;stroke:#000000;stroke-width:0.5;stroke-linecap:round;stroke-linejoin:round;\" d=\"m 124.60136,37.323444 c 9.60242,9.710409 15.53134,23.061013 15.53134,37.796391 M 48.360073,37.115257 c 9.728324,-9.731521 23.169785,-15.750899 38.017147,-15.7509 m 38.22414,15.959087 C 114.85716,27.469656 101.33017,21.364356 86.37722,21.364357 M 32.621742,75.119835 c 0,-14.840969 6.014196,-28.277247 15.738331,-38.004578 m 0.15454,76.163123 C 38.699698,103.53911 32.621742,90.039262 32.621742,75.119835 m 15.892871,38.158545 c 9.715888,9.641 23.093707,15.59693 37.862607,15.59693 v -8.16506\"/>\n <path style=\"fill:none;stroke:#000000;stroke-width:0.5;stroke-linecap:round;stroke-linejoin:round;\" d=\"m 86.37722,120.68846 c -12.6427,0 -24.082879,-5.1486 -32.338201,-13.46348 m 0,0 C 45.861103,98.988071 40.808598,87.643991 40.808598,75.119835 m 0,0 c 0,-12.613769 5.125068,-24.030514 13.406446,-32.281478 m 0,0 C 62.456581,34.627088 73.824134,29.551212 86.37722,29.551212 m 32.17121,13.296147 c 8.27607,8.250265 13.39741,19.663294 13.39741,32.272476 h 8.01874 M 86.37722,29.551212 c 12.557672,0 23.92894,5.079585 32.17121,13.296147\"/>\n <path style=\"fill:#000000;stroke:#000000;stroke-width:0.5;stroke-linecap:round;\" d=\"m 61.99992,123.03082 1.902812,-3.69991\"/>\n <path style=\"fill:#000000;stroke:#000000;stroke-width:0.5;stroke-linecap:round;\" d=\"m 33.400811,83.505973 4.128896,-0.512099\"/>\n <path style=\"fill:#000000;stroke:#000000;stroke-width:0.5;stroke-linecap:round;\" d=\"m 48.521648,37.247822 2.922928,2.960832\"/>\n <path style=\"fill:#000000;stroke:#000000;stroke-width:0.5;stroke-linecap:round;\" d=\"m 94.746962,22.11448 -0.604104,4.116442\"/>\n <path style=\"fill:#000000;stroke:#000000;stroke-width:0.5;stroke-linecap:round;\" d=\"m 134.16965,50.765376 -3.68138,1.938413\"/>\n <path style=\"fill:none;stroke:#000000;stroke-width:0.5;stroke-linecap:round;\" d=\"m 49.486682,102.11951 -6.3304,4.62486\"/>\n <path style=\"fill:none;stroke:#000000;stroke-width:0.5;stroke-linecap:round;\" d=\"M 43.021419,61.093114 35.334207,58.598141\"/>\n <path style=\"fill:none;stroke:#000000;stroke-width:0.5;stroke-linecap:round;\" d=\"m 72.286775,31.760326 -2.494974,-7.61978\"/>\n <path style=\"fill:none;stroke:#000000;stroke-width:0.5;stroke-linecap:round;\" d=\"m 113.35268,38.23377 4.58535,-6.473444\"/>\n <path style=\"fill:#000000;stroke:#000000;stroke-width:0.2;\" d=\"m 86.664966,116.24391 v -1.31387\"/>\n</g>\n\n<!-- QUIET: black, shifted right/down, very slightly anti-clockwise -->\n<text style=\"font-weight:bold;font-size:8.46667px;line-height:1;font-family:'Century Gothic',sans-serif;text-anchor:middle;fill:#000000;\" transform=\"translate(-0.9630905,-0.9779667) rotate(-0.4 109 173)\">\n <textPath href=\"#pathQuietBase\" startOffset=\"50%\" text-anchor=\"middle\"><tspan style=\"font-weight:bold;font-size:5.1px;font-family:'Century Gothic',sans-serif;\">Quiet</tspan></textPath>\n</text>\n\n<!-- WILD: shifted slightly right/down, very slightly clockwise -->\n<text style=\"font-weight:bold;font-size:5.1px;line-height:1;font-family:'Century Gothic',sans-serif;text-anchor:middle;fill:#ffffff;\" transform=\"translate(-1.0779667,-0.41864448) rotate(0.4 165 112)\">\n <textPath href=\"#pathWild\" startOffset=\"50%\" text-anchor=\"middle\">Wild</textPath>\n</text>\n\n<!-- PARTY POTENTIAL: adjusted to prevent the final letter being clipped -->\n<path style=\"fill:none;stroke:none;\" d=\"m 103.82258,92.942156 c 12.96281,-5.332721 19.8943,-8.957327 38.59156,-3.120071\" id=\"partyPath\"/>\n<text style=\"font-weight:bold;font-size:4.4px;font-family:'Century Gothic';fill:#000000;\" transform=\"rotate(4,124,90)\">\n <textPath href=\"#partyPath\" startOffset=\"59%\" text-anchor=\"middle\">Party Potential</textPath>\n</text>\n\n<!-- MINI DIAL BACKGROUND TEMPLATE -->\n<!-- CLEANLINESS -->\n<g transform=\"matrix(0.71445729,0,0,0.71445729,22.15,-3.5)\">\n <svg class=\"vm-mini-dial-bg\" x=\"107.488884\" y=\"136.511704\" width=\"33.820832\" height=\"33.820832\" viewBox=\"142.08125 169.59791 23.905132 23.905132\" preserveAspectRatio=\"none\">\n<circle cx=\"154.03381\" cy=\"181.55048\" r=\"11.952566\" fill=\"#a1a1a1\"/>\n<circle cx=\"154.03381\" cy=\"181.55048\" r=\"1.0901042\" fill=\"#ffffff\" stroke=\"#000000\" stroke-width=\"0.093198\"/>\n<circle cx=\"154.03381\" cy=\"181.55048\" r=\"0.58233804\" fill=\"#ffffff\" stroke=\"#000000\" stroke-width=\"0.093198\"/>\n<g transform=\"matrix(0.7068168,0,0,0.7068168,92.769044,110.40525)\">\n<path d=\"m 86.677017,116.24006 c -8.606938,0 -15.584241,-6.9773 -15.584242,-15.58424 2e-6,-8.606938 6.977304,-15.584239 15.584242,-15.584239 8.606938,-10e-7 15.584243,6.977301 15.584243,15.584239 0,3.42155 -1.10265,6.58556 -2.971975,9.15608\" fill=\"none\" stroke=\"#ffffff\" stroke-width=\"0.3\" stroke-linecap=\"round\"/>\n<g fill=\"#ffffff\" font-family=\"Century Gothic,sans-serif\" font-size=\"2.11667\" font-weight=\"bold\" text-anchor=\"middle\">\n<text x=\"86.672638\" y=\"114.58619\">0</text><text x=\"79.608871\" y=\"112.64206\">1</text><text x=\"74.926537\" y=\"107.46309\">2</text><text x=\"73.271927\" y=\"100.43938\">3</text><text x=\"75.683601\" y=\"93.582016\">4</text><text x=\"80.728996\" y=\"89.738815\">5</text><text x=\"86.65049\" y=\"88.185745\">6</text><text x=\"93.54937\" y=\"90.283485\">7</text><text x=\"98.619057\" y=\"95.377243\">8</text><text x=\"100.05201\" y=\"102.54202\">9</text><text x=\"96.850693\" y=\"109.16269\">10</text>\n</g>\n<g fill=\"#000000\" stroke=\"#ffffff\" stroke-width=\"0.3\" stroke-linecap=\"round\">\n<path d=\"m 78.545917,113.93622 0.67378,-1.12859\"/><path d=\"m 72.76825,107.73744 1.212805,-0.6064\"/><path d=\"m 71.134334,99.416253 1.330717,0.13476\"/><path d=\"m 74.082123,91.499337 1.061204,0.774848\"/><path d=\"m 79.682382,86.746093 0.592448,1.166359\"/><path d=\"M 86.698655,85.064739 V 86.37861\"/><path d=\"m 94.817704,87.389278 -0.656934,1.07805\"/><path d=\"M 100.57852,93.588056 99.399409,94.16077\"/><path d=\"m 102.21244,101.87555 -1.29702,-0.11791\"/><path d=\"m 99.260568,109.843 -1.023429,-0.80854\"/><path d=\"M 86.687254,116.25001 V 114.916\"/>\n</g>\n</g>\n</svg>\n <text class=\"vm-mini-label\" style=\"font-weight:normal;font-size:4.6px;font-family:'Century Gothic';text-anchor:middle;fill:#000000;\" x=\"124.31605\" y=\"161.5\">Cleanliness</text>\n <g class=\"vm-sub-dial-needle\" data-vm-needle=\"cleanliness\" data-vm-base-angle=\"-47.214037\">\n  <path style=\"fill:#000000;stroke:#000000;stroke-width:0.508865;stroke-linecap:round;\" d=\"m 123.94226,153.8792 10.98547,-11.86906\"/>\n  <circle style=\"fill:#ffffff;stroke:#000000;stroke-width:0.131856;\" cx=\"123.89387\" cy=\"153.76831\" r=\"1.5422727\"/>\n  <circle style=\"fill:#ffffff;stroke:#000000;stroke-width:0.131856;\" cx=\"123.89387\" cy=\"153.76831\" r=\"0.82388818\"/>\n </g>\n</g>\n\n<!-- ACTIVITIES -->\n<g transform=\"matrix(0.71445729,0,0,0.71445729,51.33,-0.5)\">\n <svg class=\"vm-mini-dial-bg\" x=\"107.488884\" y=\"136.511704\" width=\"33.820832\" height=\"33.820832\" viewBox=\"142.08125 169.59791 23.905132 23.905132\" preserveAspectRatio=\"none\">\n<circle cx=\"154.03381\" cy=\"181.55048\" r=\"11.952566\" fill=\"#a1a1a1\"/>\n<circle cx=\"154.03381\" cy=\"181.55048\" r=\"1.0901042\" fill=\"#ffffff\" stroke=\"#000000\" stroke-width=\"0.093198\"/>\n<circle cx=\"154.03381\" cy=\"181.55048\" r=\"0.58233804\" fill=\"#ffffff\" stroke=\"#000000\" stroke-width=\"0.093198\"/>\n<g transform=\"matrix(0.7068168,0,0,0.7068168,92.769044,110.40525)\">\n<path d=\"m 86.677017,116.24006 c -8.606938,0 -15.584241,-6.9773 -15.584242,-15.58424 2e-6,-8.606938 6.977304,-15.584239 15.584242,-15.584239 8.606938,-10e-7 15.584243,6.977301 15.584243,15.584239 0,3.42155 -1.10265,6.58556 -2.971975,9.15608\" fill=\"none\" stroke=\"#ffffff\" stroke-width=\"0.3\" stroke-linecap=\"round\"/>\n<g fill=\"#ffffff\" font-family=\"Century Gothic,sans-serif\" font-size=\"2.11667\" font-weight=\"bold\" text-anchor=\"middle\">\n<text x=\"86.672638\" y=\"114.58619\">0</text><text x=\"79.608871\" y=\"112.64206\">1</text><text x=\"74.926537\" y=\"107.46309\">2</text><text x=\"73.271927\" y=\"100.43938\">3</text><text x=\"75.683601\" y=\"93.582016\">4</text><text x=\"80.728996\" y=\"89.738815\">5</text><text x=\"86.65049\" y=\"88.185745\">6</text><text x=\"93.54937\" y=\"90.283485\">7</text><text x=\"98.619057\" y=\"95.377243\">8</text><text x=\"100.05201\" y=\"102.54202\">9</text><text x=\"96.850693\" y=\"109.16269\">10</text>\n</g>\n<g fill=\"#000000\" stroke=\"#ffffff\" stroke-width=\"0.3\" stroke-linecap=\"round\">\n<path d=\"m 78.545917,113.93622 0.67378,-1.12859\"/><path d=\"m 72.76825,107.73744 1.212805,-0.6064\"/><path d=\"m 71.134334,99.416253 1.330717,0.13476\"/><path d=\"m 74.082123,91.499337 1.061204,0.774848\"/><path d=\"m 79.682382,86.746093 0.592448,1.166359\"/><path d=\"M 86.698655,85.064739 V 86.37861\"/><path d=\"m 94.817704,87.389278 -0.656934,1.07805\"/><path d=\"M 100.57852,93.588056 99.399409,94.16077\"/><path d=\"m 102.21244,101.87555 -1.29702,-0.11791\"/><path d=\"m 99.260568,109.843 -1.023429,-0.80854\"/><path d=\"M 86.687254,116.25001 V 114.916\"/>\n</g>\n</g>\n</svg>\n <text class=\"vm-mini-label\" style=\"font-weight:normal;font-size:5.6px;font-family:'Century Gothic';text-anchor:middle;fill:#000000;\" x=\"124.31605\" y=\"161.5\">Activities</text>\n <g class=\"vm-sub-dial-needle\" data-vm-needle=\"activities\" data-vm-base-angle=\"-57.061653\">\n  <path style=\"fill:#000000;stroke:#000000;stroke-width:0.508865;stroke-linecap:round;\" d=\"m 123.94226,153.8792 8.98547,-13.86906\"/>\n  <circle style=\"fill:#ffffff;stroke:#000000;stroke-width:0.131856;\" cx=\"123.89387\" cy=\"153.76831\" r=\"1.5422727\"/>\n  <circle style=\"fill:#ffffff;stroke:#000000;stroke-width:0.131856;\" cx=\"123.89387\" cy=\"153.76831\" r=\"0.82388818\"/>\n </g>\n</g>\n\n<!-- VALUE -->\n<g transform=\"matrix(0.71445729,0,0,0.71445729,9.4771098,22.438679)\">\n <svg class=\"vm-mini-dial-bg\" x=\"107.488884\" y=\"136.511704\" width=\"33.820832\" height=\"33.820832\" viewBox=\"142.08125 169.59791 23.905132 23.905132\" preserveAspectRatio=\"none\">\n<circle cx=\"154.03381\" cy=\"181.55048\" r=\"11.952566\" fill=\"#a1a1a1\"/>\n<circle cx=\"154.03381\" cy=\"181.55048\" r=\"1.0901042\" fill=\"#ffffff\" stroke=\"#000000\" stroke-width=\"0.093198\"/>\n<circle cx=\"154.03381\" cy=\"181.55048\" r=\"0.58233804\" fill=\"#ffffff\" stroke=\"#000000\" stroke-width=\"0.093198\"/>\n<g transform=\"matrix(0.7068168,0,0,0.7068168,92.769044,110.40525)\">\n<path d=\"m 86.677017,116.24006 c -8.606938,0 -15.584241,-6.9773 -15.584242,-15.58424 2e-6,-8.606938 6.977304,-15.584239 15.584242,-15.584239 8.606938,-10e-7 15.584243,6.977301 15.584243,15.584239 0,3.42155 -1.10265,6.58556 -2.971975,9.15608\" fill=\"none\" stroke=\"#ffffff\" stroke-width=\"0.3\" stroke-linecap=\"round\"/>\n<g fill=\"#ffffff\" font-family=\"Century Gothic,sans-serif\" font-size=\"2.11667\" font-weight=\"bold\" text-anchor=\"middle\">\n<text x=\"86.672638\" y=\"114.58619\">0</text><text x=\"79.608871\" y=\"112.64206\">1</text><text x=\"74.926537\" y=\"107.46309\">2</text><text x=\"73.271927\" y=\"100.43938\">3</text><text x=\"75.683601\" y=\"93.582016\">4</text><text x=\"80.728996\" y=\"89.738815\">5</text><text x=\"86.65049\" y=\"88.185745\">6</text><text x=\"93.54937\" y=\"90.283485\">7</text><text x=\"98.619057\" y=\"95.377243\">8</text><text x=\"100.05201\" y=\"102.54202\">9</text><text x=\"96.850693\" y=\"109.16269\">10</text>\n</g>\n<g fill=\"#000000\" stroke=\"#ffffff\" stroke-width=\"0.3\" stroke-linecap=\"round\">\n<path d=\"m 78.545917,113.93622 0.67378,-1.12859\"/><path d=\"m 72.76825,107.73744 1.212805,-0.6064\"/><path d=\"m 71.134334,99.416253 1.330717,0.13476\"/><path d=\"m 74.082123,91.499337 1.061204,0.774848\"/><path d=\"m 79.682382,86.746093 0.592448,1.166359\"/><path d=\"M 86.698655,85.064739 V 86.37861\"/><path d=\"m 94.817704,87.389278 -0.656934,1.07805\"/><path d=\"M 100.57852,93.588056 99.399409,94.16077\"/><path d=\"m 102.21244,101.87555 -1.29702,-0.11791\"/><path d=\"m 99.260568,109.843 -1.023429,-0.80854\"/><path d=\"M 86.687254,116.25001 V 114.916\"/>\n</g>\n</g>\n</svg>\n <text class=\"vm-mini-label\" style=\"font-weight:normal;font-size:5.5px;font-family:'Century Gothic';text-anchor:middle;fill:#000000;\" x=\"124.31605\" y=\"161.5\">Value</text>\n <g class=\"vm-sub-dial-needle\" data-vm-needle=\"value\" data-vm-base-angle=\"-37.235121\">\n  <path style=\"fill:#000000;stroke:#000000;stroke-width:0.508865;stroke-linecap:round;\" d=\"m 123.94226,153.8792 12.98547,-9.86906\"/>\n  <circle style=\"fill:#ffffff;stroke:#000000;stroke-width:0.131856;\" cx=\"123.89387\" cy=\"153.76831\" r=\"1.5422727\"/>\n  <circle style=\"fill:#ffffff;stroke:#000000;stroke-width:0.131856;\" cx=\"123.89387\" cy=\"153.76831\" r=\"0.82388818\"/>\n </g>\n</g>\n\n<!-- FRIENDLINESS: reduced slightly, controlled directly in the JS -->\n<g class=\"vm-g8\">\n <svg class=\"vm-mini-dial-bg\" x=\"107.488884\" y=\"136.511704\" width=\"33.820832\" height=\"33.820832\" viewBox=\"142.08125 169.59791 23.905132 23.905132\" preserveAspectRatio=\"none\">\n<circle cx=\"154.03381\" cy=\"181.55048\" r=\"11.952566\" fill=\"#a1a1a1\"/>\n<circle cx=\"154.03381\" cy=\"181.55048\" r=\"1.0901042\" fill=\"#ffffff\" stroke=\"#000000\" stroke-width=\"0.093198\"/>\n<circle cx=\"154.03381\" cy=\"181.55048\" r=\"0.58233804\" fill=\"#ffffff\" stroke=\"#000000\" stroke-width=\"0.093198\"/>\n<g transform=\"matrix(0.7068168,0,0,0.7068168,92.769044,110.40525)\">\n<path d=\"m 86.677017,116.24006 c -8.606938,0 -15.584241,-6.9773 -15.584242,-15.58424 2e-6,-8.606938 6.977304,-15.584239 15.584242,-15.584239 8.606938,-10e-7 15.584243,6.977301 15.584243,15.584239 0,3.42155 -1.10265,6.58556 -2.971975,9.15608\" fill=\"none\" stroke=\"#ffffff\" stroke-width=\"0.3\" stroke-linecap=\"round\"/>\n<g fill=\"#ffffff\" font-family=\"Century Gothic,sans-serif\" font-size=\"2.11667\" font-weight=\"bold\" text-anchor=\"middle\">\n<text x=\"86.672638\" y=\"114.58619\">0</text><text x=\"79.608871\" y=\"112.64206\">1</text><text x=\"74.926537\" y=\"107.46309\">2</text><text x=\"73.271927\" y=\"100.43938\">3</text><text x=\"75.683601\" y=\"93.582016\">4</text><text x=\"80.728996\" y=\"89.738815\">5</text><text x=\"86.65049\" y=\"88.185745\">6</text><text x=\"93.54937\" y=\"90.283485\">7</text><text x=\"98.619057\" y=\"95.377243\">8</text><text x=\"100.05201\" y=\"102.54202\">9</text><text x=\"96.850693\" y=\"109.16269\">10</text>\n</g>\n<g fill=\"#000000\" stroke=\"#ffffff\" stroke-width=\"0.3\" stroke-linecap=\"round\">\n<path d=\"m 78.545917,113.93622 0.67378,-1.12859\"/><path d=\"m 72.76825,107.73744 1.212805,-0.6064\"/><path d=\"m 71.134334,99.416253 1.330717,0.13476\"/><path d=\"m 74.082123,91.499337 1.061204,0.774848\"/><path d=\"m 79.682382,86.746093 0.592448,1.166359\"/><path d=\"M 86.698655,85.064739 V 86.37861\"/><path d=\"m 94.817704,87.389278 -0.656934,1.07805\"/><path d=\"M 100.57852,93.588056 99.399409,94.16077\"/><path d=\"m 102.21244,101.87555 -1.29702,-0.11791\"/><path d=\"m 99.260568,109.843 -1.023429,-0.80854\"/><path d=\"M 86.687254,116.25001 V 114.916\"/>\n</g>\n</g>\n</svg>\n <text class=\"vm-mini-label\" style=\"font-weight:normal;font-size:4.2px !important;line-height:1;font-family:'Century Gothic';text-anchor:middle;fill:#000000;\" x=\"124.31605\" y=\"161.5\">Friendliness</text>\n <g class=\"vm-sub-dial-needle-big\" data-vm-needle=\"friendliness\" data-vm-base-angle=\"-37.235121\">\n  <path style=\"fill:#000000;stroke:#000000;stroke-width:0.508865;stroke-linecap:round;\" d=\"m 123.94226,153.8792 12.98547,-9.86906\"/>\n  <circle style=\"fill:#ffffff;stroke:#000000;stroke-width:0.131856;\" cx=\"123.89387\" cy=\"153.76831\" r=\"1.5422727\"/>\n  <circle style=\"fill:#ffffff;stroke:#000000;stroke-width:0.131856;\" cx=\"123.89387\" cy=\"153.76831\" r=\"0.82388818\"/>\n </g>\n</g>\n\n<!-- LOCATION REEL -->\n<g transform=\"translate(0,3.5)\">\n <foreignObject x=\"137.8\" y=\"121.25021\" width=\"27.2\" height=\"12.798634\">\n  <div xmlns=\"http://www.w3.org/1999/xhtml\" class=\"vm-score-window-wrapper\">\n   <div class=\"vm-location-reel\">\n    <div class=\"vm-digit-window\"><div class=\"vm-digit-reel vm-tens-reel\"></div></div>\n    <div class=\"vm-digit-window\"><div class=\"vm-digit-reel vm-units-reel\"></div></div>\n    <span class=\"vm-location-static\">.</span>\n    <div class=\"vm-digit-window\"><div class=\"vm-digit-reel vm-tenths-reel\"></div></div>\n   </div>\n  </div>\n </foreignObject>\n <text style=\"font-weight:bold;font-size:4.6px;font-family:'Century Gothic';text-anchor:middle;fill:#000000;\" x=\"150.94593\" y=\"138\">Location</text>\n</g>\n\n<!-- MAIN NEEDLE -->\n<g class=\"vm-main-needle-group\" data-vm-needle=\"partyness\">\n <rect style=\"fill:#bebebe;stroke:#000000;stroke-width:0.512163;stroke-linecap:round;\" width=\"3.2357354\" height=\"57.638039\" x=\"175.6566\" y=\"-34.751022\" ry=\"1.7103276\" transform=\"rotate(40.332538)\"/>\n <circle style=\"fill:#ffffff;stroke:#000000;stroke-width:0.5;\" cx=\"123.77471\" cy=\"127.88613\" r=\"5.8483286\"/>\n <circle style=\"fill:#ffffff;stroke:#000000;stroke-width:0.5;\" cx=\"123.77471\" cy=\"127.88613\" r=\"3.1242003\"/>\n</g>\n\n</svg>";

  // How long the main needle takes to reach its score, in milliseconds. The four small dials and the location
  // counter finish a little earlier, so the meter settles in a short cascade. This is the one number to change
  // if the sweep should be faster or slower.
  const VM_SWEEP_MS = 2000;

  const VM_NEEDLE_SETTINGS = {
    cleanliness: { settle: Math.round(VM_SWEEP_MS * 0.65), idleDuration: 4500, delay: 3300, wiggle: 0.7 },
    value: { settle: Math.round(VM_SWEEP_MS * 0.70), idleDuration: 4800, delay: 3500, wiggle: 0.7 },
    activities: { settle: Math.round(VM_SWEEP_MS * 0.775), idleDuration: 5100, delay: 3800, wiggle: 0.7 },
    friendliness: { settle: Math.round(VM_SWEEP_MS * 0.85), idleDuration: 5300, delay: 4000, wiggle: 0.7 }
  };

  function scoreFrom(card, key, fallbackKey) {
    let raw = card.getAttribute('data-' + key);
    if (raw === null && fallbackKey) raw = card.getAttribute('data-' + fallbackKey);
    if (raw === null || raw.trim() === '') return 0;
    const n = Number(raw);
    return Number.isFinite(n) ? Math.max(0, Math.min(10, n)) : 0;
  }

  function addDigit(reel, digit) {
    const span = document.createElement('span');
    span.textContent = String(digit);
    reel.appendChild(span);
  }

  function uniqueSvgIds(svg, index) {
    const map = new Map();

    svg.querySelectorAll('[id]').forEach(el => {
      const oldId = el.id;
      const newId = 'vm-meter-' + index + '-' + oldId;
      map.set(oldId, newId);
      el.id = newId;
    });

    svg.querySelectorAll('*').forEach(el => {
      ['href', 'xlink:href'].forEach(attr => {
        const value = el.getAttribute(attr);
        if (value && value.charAt(0) === '#' && map.has(value.slice(1))) {
          el.setAttribute(attr, '#' + map.get(value.slice(1)));
        }
      });

      ['style', 'fill', 'stroke', 'clip-path', 'filter', 'mask'].forEach(attr => {
        const value = el.getAttribute(attr);
        if (!value) return;

        let updated = value;
        map.forEach((newId, oldId) => {
          updated = updated.replaceAll('url(#' + oldId + ')', 'url(#' + newId + ')');
        });

        if (updated !== value) el.setAttribute(attr, updated);
      });
    });
  }

  // Animate using SVG's own coordinate system and native rotate transform.
  function animateSvgNeedle(needle, startAngle, endAngle, duration, wiggle, idleDelay, idleDuration, cx, cy) {
    let animationFrame = null;
    let idleTimer = null;
    let stopped = false;

    function setAngle(angle) {
      needle.setAttribute('transform', 'rotate(' + angle + ' ' + cx + ' ' + cy + ')');
    }

    function ease(t) {
      return t < 0.5
        ? 4 * t * t * t
        : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    function move(from, to, time, callback) {
      const startTime = performance.now();

      function frame(now) {
        if (stopped) return;

        const progress = Math.min(1, (now - startTime) / time);
        const eased = ease(progress);

        setAngle(from + (to - from) * eased);

        if (progress < 1) {
          animationFrame = requestAnimationFrame(frame);
        } else {
          animationFrame = null;
          setAngle(to);
          if (callback) callback();
        }
      }

      animationFrame = requestAnimationFrame(frame);
    }

    setAngle(startAngle);

    move(startAngle, endAngle, duration, function () {
      if (!wiggle || stopped) return;

      function idle() {
        if (stopped) return;

        move(endAngle, endAngle + wiggle, idleDuration / 4, function () {
          move(endAngle + wiggle, endAngle - wiggle, idleDuration / 2, function () {
            move(endAngle - wiggle, endAngle, idleDuration / 4, function () {
              idleTimer = window.setTimeout(idle, idleDelay);
            });
          });
        });
      }

      idleTimer = window.setTimeout(idle, idleDelay);
    });

    return function stop() {
      stopped = true;
      if (animationFrame !== null) cancelAnimationFrame(animationFrame);
      if (idleTimer !== null) window.clearTimeout(idleTimer);
    };
  }

  function buildMeter(card, index) {
    if (card.dataset.vmBuilt === 'v9') return;
    if (card.dataset.meter === 'camino') { buildCaminoMeter(card, index); return; }

    card.dataset.vmBuilt = 'v9';

    const locationScore = scoreFrom(card, 'location', 'score');
    const partyScore = scoreFrom(card, 'partyness', 'score');

    const miniScores = {
      cleanliness: scoreFrom(card, 'cleanliness'),
      activities: scoreFrom(card, 'activities'),
      value: scoreFrom(card, 'value'),
      friendliness: scoreFrom(card, 'friendliness')
    };

    const name = card.dataset.name || 'Hostel';

    card.setAttribute('role', 'img');
    card.setAttribute(
      'aria-label',
      'Vibe meter for ' + name +
      '. Location ' + locationScore.toFixed(1) +
      ' out of 10. Party potential ' + partyScore.toFixed(1) +
      ' out of 10.'
    );

    card.innerHTML = VM_SVG_TEMPLATE;

    const svg = card.querySelector('svg');

    // No yellow panel: drop the background rectangle and crop the drawing tight around the round rim.
    const panel = svg.querySelector(':scope > rect[style*="ffd400"]');
    if (panel) panel.remove();
    svg.setAttribute('viewBox', '63.5 67.286 121.2 121.2');

    // VIBE-meter logo — tighter line spacing and raised trademark.
    svg.insertAdjacentHTML('beforeend', `
      <g class="vm-logo">
        <text class="vm-logo-top" x="147" y="154">VIBE-</text>
        <text class="vm-logo-bottom" x="147" y="159.2">meter<tspan class="vm-logo-tm" baseline-shift="super" dy="-0.6">TM</tspan></text>
      </g>
    `);

    uniqueSvgIds(svg, index);

    card.vmStartAnimations = function () {
      if (card.dataset.vmAnimationsStarted === 'true') return;
      card.dataset.vmAnimationsStarted = 'true';

      // Remember every needle's stop function so the map overlay can end the idle wiggle when it closes.
      const stops = [];
      card.vmStopAnimations = function () {
        stops.forEach(function (stop) { stop(); });
        stops.length = 0;
      };

      const miniScaleAngles = [
        90.02, 120.53, 149.92, 180.93, 212.76,
        241.42, 269.88, 303.53, 336.15, 368.03, 399.90
      ];

      Object.keys(miniScores).forEach(key => {
        const needle = card.querySelector('[data-vm-needle="' + key + '"]');
        if (!needle) return;

        const settings = VM_NEEDLE_SETTINGS[key];
        const baseAngle = Number(needle.getAttribute('data-vm-base-angle'));

        const score = miniScores[key];
        const wholeScore = Math.floor(score);
        const fraction = score - wholeScore;
        const nextMark = Math.min(10, wholeScore + 1);

        const targetPointerAngle =
          miniScaleAngles[wholeScore] +
          (miniScaleAngles[nextMark] - miniScaleAngles[wholeScore]) * fraction;

        const rotation = targetPointerAngle - baseAngle;

        stops.push(animateSvgNeedle(
          needle, 0, rotation,
          settings.settle, settings.wiggle,
          settings.delay, settings.idleDuration,
          123.89387, 153.76831
        ));
      });

      const mainNeedle = card.querySelector('[data-vm-needle="partyness"]');

      if (mainNeedle) {
        const startAngle = 141.280309;
        const targetAngle = startAngle + partyScore * 27;

        stops.push(animateSvgNeedle(
          mainNeedle, startAngle, targetAngle,
          VM_SWEEP_MS, 0, 0, 0,
          123.77471, 127.88613
        ));
      }
    };

    // Build the three location odometer reels.
    const reels = {
      tens: card.querySelector('.vm-tens-reel'),
      units: card.querySelector('.vm-units-reel'),
      tenths: card.querySelector('.vm-tenths-reel')
    };

    const rowHeight = 12.798634;
    const startValue = 70;
    const targetValue = Math.round(locationScore * 10);
    const direction = targetValue >= startValue ? 1 : -1;
    const steps = Math.abs(targetValue - startValue);

    for (let i = 0; i <= steps; i++) {
      const value = startValue + i * direction;

      addDigit(reels.tens, Math.floor(value / 100));
      addDigit(reels.units, Math.floor(value / 10) % 10);
      addDigit(reels.tenths, value % 10);
    }

    function setPosition(step) {
      const y = -(step * rowHeight);

      Object.values(reels).forEach(reel => {
        reel.style.transform = 'translateY(' + y + 'px)';
      });
    }

    setPosition(0);

    card.vmStartOdometer = function () {
      if (card.dataset.vmStarted === 'true') return;
      card.dataset.vmStarted = 'true';

      if (!steps) return;

      let step = 0;
      const interval = (VM_SWEEP_MS * 0.75) / steps;

      function advance() {
        step++;
        setPosition(step);

        if (step < steps) {
          window.setTimeout(advance, interval);
        }
      }

      window.setTimeout(advance, interval);
    };
  }

  /* ── CAMINO VARIANT ──────────────────────────────────────────────────────────────────────────────
     A second dial face for the Camino de Santiago hostels, drawn from camino-vibe-meter-2.svg.
     Switch it on with data-meter="camino" on the card. Same class, same one-copy engine, same sweep and
     cascade timings as the standard meter. Card attributes (all scores 0 to 10):

       data-location  data-sociability  data-snore  data-cleanliness  data-value  data-friendliness
       data-selfcatering="yes|no"   data-meals="yes|no"        (anything but yes counts as "no")

     data-partyness is accepted in place of data-sociability. Pointer angles below are degrees clockwise
     from 12 o'clock. To change where a needle starts or stops, change the numbers here and nothing else. */
  const VM_CAMINO_SVG_TEMPLATE = "<svg xmlns:xlink=\"http://www.w3.org/1999/xlink\" xmlns=\"http://www.w3.org/2000/svg\" width=\"100%\" height=\"100%\" viewBox=\"0 0 120.55485 120.55485\" version=\"1.1\" id=\"svg1\">\n  <defs id=\"defs1\"/>\n  <circle style=\"fill:#d6d6d6;fill-opacity:1;stroke:#000000;stroke-width:0.4;stroke-linecap:round;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" id=\"path1-5\" cx=\"60.277428\" cy=\"60.277428\" r=\"60.077427\"/>\n  <circle style=\"fill:#cbcbcb;fill-opacity:1;stroke:#000000;stroke-width:1.5561;stroke-linecap:round;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" id=\"path1-9\" cx=\"60.277428\" cy=\"60.277428\" r=\"57.932709\"/>\n  <circle style=\"fill:#ffffff;fill-opacity:1;stroke:#000000;stroke-width:0.4;stroke-linecap:round;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" id=\"path1-9-4\" cx=\"60.277428\" cy=\"60.277428\" r=\"55.844093\"/>\n  <rect style=\"font-variation-settings:normal;vector-effect:none;fill:#a1a1a1;fill-opacity:1;stroke-width:0.499999;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:1, 1;stroke-dashoffset:0;stroke-opacity:1;-inkscape-stroke:none;paint-order:markers fill stroke\" id=\"rect2\" width=\"24.025503\" height=\"12.798634\" x=\"75.111107\" y=\"53.64151\" ry=\"0.43908408\"/>\n  <text xml:space=\"preserve\" style=\"font-style:normal;font-variant:normal;font-weight:bold;font-stretch:normal;font-size:3.52778px;line-height:1;font-family:Arial;-inkscape-font-specification:'Arial, Bold';font-variant-ligatures:normal;font-variant-caps:normal;font-variant-numeric:normal;font-variant-east-asian:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;vector-effect:none;fill:#00a100;fill-opacity:1;stroke-width:0.499999;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:1, 1;stroke-dashoffset:0;stroke-opacity:1;-inkscape-stroke:none;paint-order:markers fill stroke\" x=\"87.761696\" y=\"70.92572\" id=\"text2-6-2\"><tspan id=\"tspan2-7-2\" style=\"font-style:normal;font-variant:normal;font-weight:bold;font-stretch:normal;font-size:3.52778px;font-family:Arial;-inkscape-font-specification:'Arial, Bold';font-variant-ligatures:normal;font-variant-caps:normal;font-variant-numeric:normal;font-variant-east-asian:normal;fill:#000000;fill-opacity:1;stroke-width:0.499999\" x=\"87.761696\" y=\"70.92572\">Location</tspan></text>\n  <g id=\"g29-1-2-2\" transform=\"matrix(0.7068168,0,0,0.7068168,11.734472,-34.074526)\">\n    <circle style=\"font-variation-settings:normal;vector-effect:none;fill:#a1a1a1;fill-opacity:1;stroke-width:0.508865;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:1.01773, 1.01773;stroke-dashoffset:0;stroke-opacity:1;-inkscape-stroke:none;paint-order:markers fill stroke;stop-color:#000000\" id=\"path2-1-98-3-9\" cx=\"86.677017\" cy=\"100.65582\" r=\"16.910416\"/>\n    <g data-vm-needle=\"friendliness\" data-vm-base-angle=\"-37.7298\"><path style=\"fill:#000000;fill-opacity:1;stroke:#000000;stroke-width:0.508865;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" d=\"M 86.219974,101.1129 98.72901,91.434418\" id=\"path7-7-2-3\"/>\n    </g><circle style=\"fill:#ffffff;fill-opacity:1;stroke:#000000;stroke-width:0.131856;stroke-linecap:round;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" id=\"path1-9-4-9-5-9-1-1\" cx=\"86.677017\" cy=\"100.65582\" r=\"1.5422727\"/>\n    <circle style=\"fill:#ffffff;fill-opacity:1;stroke:#000000;stroke-width:0.131856;stroke-linecap:round;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" id=\"path1-9-4-9-4-7-7-8-3\" cx=\"86.677017\" cy=\"100.65582\" r=\"0.82388818\"/>\n    <g id=\"g28-2-8-7\">\n      <path id=\"path2-1-8-9-5-0\" style=\"fill:none;stroke:#ffffff;stroke-width:0.3;stroke-linecap:round;stroke-dasharray:none;stroke-opacity:1;paint-order:markers fill stroke;stop-color:#000000\" d=\"m 86.677017,116.24006 c -8.606938,0 -15.584241,-6.9773 -15.584242,-15.58424 2e-6,-8.606938 6.977304,-15.584239 15.584242,-15.584239 8.606938,-10e-7 15.584243,6.977301 15.584243,15.584239 0,3.42155 -1.10265,6.58556 -2.971975,9.15608\"/>\n      <text xml:space=\"preserve\" style=\"font-weight:bold;font-size:2.11667px;line-height:1;font-family:'Century Gothic';-inkscape-font-specification:'Century Gothic, Bold';font-variation-settings:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;opacity:1;fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" x=\"86.672638\" y=\"114.58619\" id=\"text16-2-7-9\"><tspan id=\"tspan16-3-0-6\" style=\"fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2\" x=\"86.672638\" y=\"114.58619\">0</tspan></text>\n      <text xml:space=\"preserve\" style=\"font-weight:bold;font-size:2.11667px;line-height:1;font-family:'Century Gothic';-inkscape-font-specification:'Century Gothic, Bold';font-variation-settings:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" x=\"79.608871\" y=\"112.64206\" id=\"text16-1-0-8-3\"><tspan id=\"tspan16-7-3-1-1\" style=\"fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2\" x=\"79.608871\" y=\"112.64206\">1</tspan></text>\n      <text xml:space=\"preserve\" style=\"font-weight:bold;font-size:2.11667px;line-height:1;font-family:'Century Gothic';-inkscape-font-specification:'Century Gothic, Bold';font-variation-settings:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" x=\"74.926537\" y=\"107.46309\" id=\"text16-1-5-5-2-6\"><tspan id=\"tspan16-7-2-6-4-3\" style=\"fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2\" x=\"74.926537\" y=\"107.46309\">2</tspan></text>\n      <text xml:space=\"preserve\" style=\"font-weight:bold;font-size:2.11667px;line-height:1;font-family:'Century Gothic';-inkscape-font-specification:'Century Gothic, Bold';font-variation-settings:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" x=\"73.271927\" y=\"100.43938\" id=\"text16-1-5-6-43-8-8\"><tspan id=\"tspan16-7-2-1-0-2-9\" style=\"fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2\" x=\"73.271927\" y=\"100.43938\">3</tspan></text>\n      <text xml:space=\"preserve\" style=\"font-weight:bold;font-size:2.11667px;line-height:1;font-family:'Century Gothic';-inkscape-font-specification:'Century Gothic, Bold';font-variation-settings:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" x=\"75.683601\" y=\"93.582016\" id=\"text16-1-5-6-4-45-6-4\"><tspan id=\"tspan16-7-2-1-1-72-7-7\" style=\"fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2\" x=\"75.683601\" y=\"93.582016\">4</tspan></text>\n      <text xml:space=\"preserve\" style=\"font-weight:bold;font-size:2.11667px;line-height:1;font-family:'Century Gothic';-inkscape-font-specification:'Century Gothic, Bold';font-variation-settings:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" x=\"80.728996\" y=\"89.738815\" id=\"text16-1-5-6-4-4-7-9-6\"><tspan id=\"tspan16-7-2-1-1-7-0-2-9\" style=\"fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2\" x=\"80.728996\" y=\"89.738815\">5</tspan></text>\n      <text xml:space=\"preserve\" style=\"font-weight:bold;font-size:2.11667px;line-height:1;font-family:'Century Gothic';-inkscape-font-specification:'Century Gothic, Bold';font-variation-settings:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" x=\"86.65049\" y=\"88.185745\" id=\"text16-1-5-6-4-4-1-5-0-2\"><tspan id=\"tspan16-7-2-1-1-7-6-0-9-8\" style=\"fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2\" x=\"86.65049\" y=\"88.185745\">6</tspan></text>\n      <text xml:space=\"preserve\" style=\"font-weight:bold;font-size:2.11667px;line-height:1;font-family:'Century Gothic';-inkscape-font-specification:'Century Gothic, Bold';font-variation-settings:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" x=\"93.54937\" y=\"90.283485\" id=\"text16-1-5-6-4-4-1-2-8-9-7\"><tspan id=\"tspan16-7-2-1-1-7-6-6-1-2-7\" style=\"fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2\" x=\"93.54937\" y=\"90.283485\">7</tspan></text>\n      <text xml:space=\"preserve\" style=\"font-weight:bold;font-size:2.11667px;line-height:1;font-family:'Century Gothic';-inkscape-font-specification:'Century Gothic, Bold';font-variation-settings:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" x=\"98.619057\" y=\"95.377243\" id=\"text16-1-5-6-4-4-1-2-0-4-1-3\"><tspan id=\"tspan16-7-2-1-1-7-6-6-8-6-5-7\" style=\"fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2\" x=\"98.619057\" y=\"95.377243\">8</tspan></text>\n      <text xml:space=\"preserve\" style=\"font-weight:bold;font-size:2.11667px;line-height:1;font-family:'Century Gothic';-inkscape-font-specification:'Century Gothic, Bold';font-variation-settings:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" x=\"100.05201\" y=\"102.54202\" id=\"text16-1-5-6-4-4-1-2-1-3-8-6\"><tspan id=\"tspan16-7-2-1-1-7-6-6-0-5-7-9\" style=\"fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2\" x=\"100.05201\" y=\"102.54202\">9</tspan></text>\n      <text xml:space=\"preserve\" style=\"font-weight:bold;font-size:2.11667px;line-height:1;font-family:'Century Gothic';-inkscape-font-specification:'Century Gothic, Bold';font-variation-settings:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" x=\"96.850693\" y=\"109.16269\" id=\"text16-1-5-6-4-4-1-2-5-2-1-0\"><tspan id=\"tspan16-7-2-1-1-7-6-6-2-3-8-3\" style=\"fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2\" x=\"96.850693\" y=\"109.16269\">10</tspan></text>\n      <path style=\"font-variation-settings:normal;opacity:1;fill:#000000;fill-opacity:1;stroke:#ffffff;stroke-width:0.3;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 78.545917,113.93622 0.67378,-1.12859\" id=\"path17-8-7-1\"/>\n      <path style=\"font-variation-settings:normal;opacity:1;fill:#000000;fill-opacity:1;stroke:#ffffff;stroke-width:0.3;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 72.76825,107.73744 1.212805,-0.6064\" id=\"path18-4-9-5\"/>\n      <path style=\"font-variation-settings:normal;opacity:1;fill:#000000;fill-opacity:1;stroke:#ffffff;stroke-width:0.3;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 71.134334,99.416253 1.330717,0.13476\" id=\"path19-4-1-4\"/>\n      <path style=\"font-variation-settings:normal;opacity:1;fill:#000000;fill-opacity:1;stroke:#ffffff;stroke-width:0.3;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 74.082123,91.499337 1.061204,0.774848\" id=\"path20-0-7-9\"/>\n      <path style=\"font-variation-settings:normal;opacity:1;fill:#000000;fill-opacity:1;stroke:#ffffff;stroke-width:0.3;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 79.682382,86.746093 0.592448,1.166359\" id=\"path21-0-4-5\"/>\n      <path style=\"font-variation-settings:normal;opacity:1;fill:#000000;fill-opacity:1;stroke:#ffffff;stroke-width:0.3;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" d=\"M 86.698655,85.064739 V 86.37861\" id=\"path22-7-4-1\"/>\n      <path style=\"font-variation-settings:normal;opacity:1;fill:#000000;fill-opacity:1;stroke:#ffffff;stroke-width:0.3;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 94.817704,87.389278 -0.656934,1.07805\" id=\"path23-5-3-2\"/>\n      <path style=\"font-variation-settings:normal;opacity:1;fill:#000000;fill-opacity:1;stroke:#ffffff;stroke-width:0.3;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" d=\"M 100.57852,93.588056 99.399409,94.16077\" id=\"path24-2-8-4\"/>\n      <path style=\"font-variation-settings:normal;opacity:1;fill:#000000;fill-opacity:1;stroke:#ffffff;stroke-width:0.3;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 102.21244,101.87555 -1.29702,-0.11791\" id=\"path25-3-7-9\"/>\n      <path style=\"font-variation-settings:normal;opacity:1;fill:#000000;fill-opacity:1;stroke:#ffffff;stroke-width:0.3;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 99.260568,109.843 -1.023429,-0.80854\" id=\"path26-9-2-2\"/>\n      <path style=\"font-variation-settings:normal;opacity:1;fill:#000000;fill-opacity:1;stroke:#ffffff;stroke-width:0.3;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" d=\"M 86.687254,116.25001 V 114.916\" id=\"path27-8-3-5\"/>\n    </g>\n  </g>\n  <text xml:space=\"preserve\" style=\"font-style:normal;font-variant:normal;font-weight:bold;font-stretch:normal;font-size:3.52778px;line-height:1;font-family:Arial;-inkscape-font-specification:'Arial, Bold';font-variant-ligatures:normal;font-variant-caps:normal;font-variant-numeric:normal;font-variant-east-asian:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;vector-effect:none;fill:#00a100;fill-opacity:1;stroke-width:0.327017;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:0.654034, 0.654034;stroke-dashoffset:0;stroke-opacity:1;-inkscape-stroke:none;paint-order:markers fill stroke\" x=\"72.955757\" y=\"41.668724\" id=\"text2-6-0-6-7\"><tspan id=\"tspan2-7-4-9-0\" style=\"font-style:normal;font-variant:normal;font-weight:bold;font-stretch:normal;font-size:3.52778px;font-family:Arial;-inkscape-font-specification:'Arial, Bold';font-variant-ligatures:normal;font-variant-caps:normal;font-variant-numeric:normal;font-variant-east-asian:normal;fill:#000000;fill-opacity:1;stroke-width:0.327017\" x=\"72.955757\" y=\"41.668724\">Friendliness</tspan></text>\n  <text xml:space=\"preserve\" style=\"font-style:normal;font-variant:normal;font-weight:bold;font-stretch:normal;font-size:6.35px;line-height:1;font-family:Arial;-inkscape-font-specification:'Arial, Bold';font-variant-ligatures:normal;font-variant-caps:normal;font-variant-numeric:normal;font-variant-east-asian:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;vector-effect:none;fill:#000000;fill-opacity:1;stroke-width:0.508865;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:1.01773, 1.01773;stroke-dashoffset:0;stroke-opacity:1;-inkscape-stroke:none;paint-order:markers fill stroke\" id=\"text2-6-1\" transform=\"rotate(4.2827186,43.257765,34.851067)\"><textPath xlink:href=\"#path3\" startOffset=\"50%\" id=\"textPath3\" style=\"font-style:normal;font-variant:normal;font-weight:bold;font-stretch:normal;font-size:6.35px;font-family:Arial;-inkscape-font-specification:'Arial, Bold';font-variant-ligatures:normal;font-variant-caps:normal;font-variant-numeric:normal;font-variant-east-asian:normal;fill:#000000;fill-opacity:1\">Sociability</textPath></text>\n  <path style=\"fill:none;fill-opacity:1;stroke-width:0.499999;stroke-linecap:round;stroke-dasharray:1, 1;paint-order:markers fill stroke\" d=\"m 40.000501,25.333452 c 12.96281,-5.332721 19.8943,-8.957327 38.591556,-3.120071\" id=\"path3\"/>\n  <path style=\"fill:none;fill-opacity:1;stroke-width:0.499999;stroke-linecap:round;stroke-dasharray:1, 1;paint-order:markers fill stroke\" d=\"m 93.809607,25.966538 c 9.015883,10.732498 14.573463,16.236728 14.687043,35.823658\" id=\"path3-5\"/>\n  <path style=\"fill:none;fill-opacity:1;stroke-width:0.499999;stroke-linecap:round;stroke-dasharray:1, 1;paint-order:markers fill stroke\" d=\"M 27.123723,99.584582 C 44.807631,111.98628 50.089841,110.149 54.912721,111.52696\" id=\"path6\"/>\n  <circle style=\"font-variation-settings:normal;vector-effect:none;fill:#a1a1a1;fill-opacity:1;stroke-width:0.508865;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:1.01773, 1.01773;stroke-dashoffset:0;stroke-opacity:1;-inkscape-stroke:none;paint-order:markers fill stroke;stop-color:#000000\" id=\"path2-1\" cx=\"60.577225\" cy=\"85.813416\" r=\"16.910416\"/>\n  <g id=\"g2-4\" transform=\"matrix(0.29003174,0,0,0.29003174,35.618478,64.086971)\">\n    <path style=\"fill:#14d700;fill-opacity:1;stroke:none;stroke-width:0.499999;stroke-linecap:round;stroke-dasharray:none;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 86.35103,120.63396 c -19.597061,0 -32.280315,-11.96803 -36.762367,-18.64343 0,0.0477 -6.675395,4.76814 -6.675395,4.76814 8.725696,10.48991 20.884456,22.02881 43.485442,22.02881 0,-0.33377 -0.04768,-8.15352 -0.04768,-8.15352 z\" id=\"path11-1\"/>\n    <path style=\"fill:#e1ff00;fill-opacity:1;stroke:none;stroke-width:0.499999;stroke-linecap:round;stroke-dasharray:none;stroke-opacity:1;paint-order:markers fill stroke\" d=\"M 49.573961,101.69397 C 38.103125,85.80485 40.382764,68.516068 43.171625,60.974715 c -0.03868,0.02792 -7.773307,-2.6214 -7.773307,-2.6214 -3.397686,13.214831 -5.636394,29.827171 7.592744,48.151865 0.270617,-0.19536 6.582899,-4.81121 6.582899,-4.81121 z\" id=\"path11-9-6\"/>\n    <path style=\"fill:#ffbc00;fill-opacity:1;stroke:none;stroke-width:0.499999;stroke-linecap:round;stroke-dasharray:none;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 43.115348,60.892623 c 6.073946,-18.632 21.383697,-26.981269 29.119547,-29.173613 -0.04535,-0.01479 -2.464346,-7.824516 -2.464346,-7.824516 -12.677803,5.044733 -27.416991,13.028341 -34.421992,34.516349 0.317327,0.103455 7.766791,2.48178 7.766791,2.48178 z\" id=\"path11-9-2-0\"/>\n    <path style=\"fill:#ff6a00;fill-opacity:1;stroke:none;stroke-width:0.499999;stroke-linecap:round;stroke-dasharray:none;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 72.389708,31.887766 c 18.626858,-6.0897 34.401212,1.344576 40.735712,6.296718 -0.0148,-0.0453 4.86325,-6.606427 4.86325,-6.606427 -11.5534,-7.259122 -26.695881,-14.448495 -48.177963,-7.425343 0.103709,0.317243 2.579001,7.735052 2.579001,7.735052 z\" id=\"path11-9-2-7-3\"/>\n    <path style=\"fill:#ff0000;fill-opacity:1;stroke:none;stroke-width:0.499999;stroke-linecap:round;stroke-dasharray:none;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 113.15642,38.333652 c 15.89614,11.461107 19.18478,28.586627 18.91636,36.622643 0.0279,-0.03865 8.20334,0.03637 8.20334,0.03637 -0.94294,-13.612008 -4.05711,-30.082701 -22.3899,-43.300638 -0.1952,0.270729 -4.7298,6.641629 -4.7298,6.641629 z\" id=\"path11-9-2-7-5-4\"/>\n    <path id=\"path1-9-4-5-77-9\" style=\"fill:none;stroke:#000000;stroke-width:0.5;stroke-linecap:round;stroke-dasharray:none;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 124.60136,37.323444 c 9.60242,9.710409 15.53134,23.061013 15.53134,37.796391 M 48.360073,37.115257 c 9.728324,-9.731521 23.169785,-15.750899 38.017147,-15.7509 m 38.22414,15.959087 C 114.85716,27.469656 101.33017,21.364356 86.37722,21.364357 M 32.621742,75.119835 c 0,-14.840969 6.014196,-28.277247 15.738331,-38.004578 m 0.15454,76.163123 C 38.699698,103.53911 32.621742,90.039262 32.621742,75.119835 m 15.892871,38.158545 c 9.715888,9.641 23.093707,15.59693 37.862607,15.59693 v -8.16506\"/>\n    <path id=\"path1-9-4-5-7-9-8-5\" style=\"fill:none;stroke:#000000;stroke-width:0.5;stroke-linecap:round;stroke-dasharray:none;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 86.37722,120.68846 c -12.6427,0 -24.082879,-5.1486 -32.338201,-13.46348 m 0,0 C 45.861103,98.988073 40.808598,87.643991 40.808598,75.119835 m 0,0 c 0,-12.613769 5.125068,-24.030514 13.406446,-32.281478 m 0,0 C 62.456581,34.627088 73.824134,29.551212 86.37722,29.551212 m 32.17121,13.296147 c 8.27607,8.250265 13.39741,19.663294 13.39741,32.272476 h 8.01874 M 86.37722,29.551212 c 12.557672,0 23.92894,5.079585 32.17121,13.296147\"/>\n    <path style=\"fill:none;fill-opacity:1;stroke:#000000;stroke-width:0.5;stroke-linecap:round;stroke-dasharray:none;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 49.486682,102.11951 -6.3304,4.62486\" id=\"path5-3\"/>\n    <path style=\"fill:none;fill-opacity:1;stroke:#000000;stroke-width:0.499999;stroke-linecap:round;stroke-dasharray:none;stroke-opacity:1;paint-order:markers fill stroke\" d=\"M 43.021419,61.093114 35.334207,58.598141\" id=\"path8-9\"/>\n    <path style=\"fill:none;fill-opacity:1;stroke:#000000;stroke-width:0.499999;stroke-linecap:round;stroke-dasharray:none;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 72.286775,31.760326 -2.494974,-7.61978\" id=\"path9-2\"/>\n    <path style=\"fill:none;fill-opacity:1;stroke:#000000;stroke-width:0.499999;stroke-linecap:round;stroke-dasharray:none;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 113.35268,38.23377 4.58535,-6.473444\" id=\"path10-3\"/>\n    <path style=\"fill:#000000;fill-opacity:1;stroke:#000000;stroke-width:0.499999;stroke-linecap:round;stroke-dasharray:none;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 61.99992,123.03082 1.902812,-3.69991\" id=\"path12\"/>\n    <path style=\"fill:#000000;fill-opacity:1;stroke:#000000;stroke-width:0.499999;stroke-linecap:round;stroke-dasharray:none;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 33.400811,83.505973 4.128896,-0.512099\" id=\"path12-7-4\"/>\n    <path style=\"fill:#000000;fill-opacity:1;stroke:#000000;stroke-width:0.499999;stroke-linecap:round;stroke-dasharray:none;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 48.521648,37.247822 2.922928,2.960832\" id=\"path12-7-2-3\"/>\n    <path style=\"fill:#000000;fill-opacity:1;stroke:#000000;stroke-width:0.499999;stroke-linecap:round;stroke-dasharray:none;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 94.746962,22.11448 -0.604104,4.116442\" id=\"path12-7-2-6-36\"/>\n    <path style=\"fill:#000000;fill-opacity:1;stroke:#000000;stroke-width:0.499999;stroke-linecap:round;stroke-dasharray:none;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 134.16965,50.765376 -3.68138,1.938413\" id=\"path12-7-2-6-3-3\"/>\n  </g>\n  <g data-vm-needle=\"snore\" data-vm-base-angle=\"52.2702\"><path style=\"fill:#000000;fill-opacity:1;stroke:#000000;stroke-width:0.508865;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" d=\"M 60.120181,86.270492 72.629217,76.59201\" id=\"path7\"/>\n  </g><circle style=\"fill:#ffffff;fill-opacity:1;stroke:#000000;stroke-width:0.131856;stroke-linecap:round;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" id=\"path1-9-4-9-5\" cx=\"60.577225\" cy=\"85.813416\" r=\"1.5422727\"/>\n  <circle style=\"fill:#ffffff;fill-opacity:1;stroke:#000000;stroke-width:0.131856;stroke-linecap:round;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" id=\"path1-9-4-9-4-7\" cx=\"60.577225\" cy=\"85.813416\" r=\"0.82388818\"/>\n  <g data-vm-icon=\"selfcatering\"><g data-vm-state=\"off\"><circle style=\"fill:#ff4c4c;stroke-width:0.499999;stroke-linecap:round;stroke-dasharray:1, 1;paint-order:markers fill stroke;fill-opacity:1\" id=\"path11\" cx=\"37.502148\" cy=\"101.7507\" r=\"5.7181697\"/>\n  <circle style=\"fill:none;stroke:#ce0000;stroke-width:1;stroke-linecap:round;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" id=\"path11-3\" cx=\"37.502148\" cy=\"101.7507\" r=\"5.9716697\"/>\n  <path d=\"m 39.124903,99.58703 v -1.081837 h -3.24551 v 1.081837 h -1.622755 v 0.54092 h 6.49102 v -0.54092 z m -2.704591,0 v -0.540918 h 2.163673 v 0.540918 z m -2.163674,4.86826 h 0.540919 v 0.54092 h 5.409183 v -0.54092 h 0.540918 v -3.78643 h -6.49102 z\" id=\"path1\" style=\"fill:#ffffff;fill-opacity:1;stroke-width:0.54092\"/>\n  <path style=\"fill:#ff1818;fill-opacity:1;stroke:#ce0000;stroke-width:1;stroke-linecap:round;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 33.344675,105.95002 8.255497,-8.255496\" id=\"path13\"/>\n</g><g data-vm-state=\"on\" transform=\"translate(37.502148 101.7507) scale(1.1316758) translate(-37.502148 -101.7507)\"><circle style=\"fill:#4dc800;stroke-width:0.499999;stroke-linecap:round;stroke-dasharray:1, 1;paint-order:markers fill stroke;fill-opacity:1\" cx=\"37.502148\" cy=\"101.7507\" r=\"5.7181697\"/>\n  <path d=\"m 39.124903,99.58703 v -1.081837 h -3.24551 v 1.081837 h -1.622755 v 0.54092 h 6.49102 v -0.54092 z m -2.704591,0 v -0.540918 h 2.163673 v 0.540918 z m -2.163674,4.86826 h 0.540919 v 0.54092 h 5.409183 v -0.54092 h 0.540918 v -3.78643 h -6.49102 z\" style=\"fill:#ffffff;fill-opacity:1;stroke-width:0.54092\"/>\n  </g></g><g data-vm-icon=\"meals\"><g id=\"g12\" transform=\"matrix(1.1316758,0,0,1.1316758,8.9718078,-27.985902)\" data-vm-state=\"on\">\n    <circle style=\"fill:#4dc800;fill-opacity:1;stroke-width:0.499999;stroke-linecap:round;stroke-dasharray:1, 1;paint-order:markers fill stroke\" id=\"path11-0\" cx=\"64.517593\" cy=\"114.64114\" r=\"5.7181697\"/>\n    <g id=\"g4\" transform=\"matrix(0.01575686,0,0,0.01575686,60.798557,110.92212)\" style=\"fill:#ffffff;fill-opacity:1\">\n\t<g id=\"g3\" style=\"fill:#ffffff;fill-opacity:1\">\n\t\t<path style=\"fill:#ffffff;fill-opacity:1\" d=\"m 181.423,12.772 -1.805,85.74 c 0,3.381 -2.292,7.755 -6.6,7.755 v 0 h -2.309 v 0 0 c -4.308,0 -6.6,-4.804 -6.6,-8.275 l -6.893,-85.895 c -1.764,0.008 -3.568,0.008 -5.454,0.008 -3.292,0 -6.373,-0.016 -9.291,-0.016 l -6.893,87.081 c 0.024,3.146 -2.276,7.096 -6.584,7.096 v 0 h -2.309 v 0 0 c -4.308,0 -6.6,-4.804 -6.6,-8.275 l -1.788,-84.879 c -22.866,3.601 -22.858,19.647 -22.858,89.935 0,23.711 9.421,44.358 26.247,55.453 2.3,1.52 4.731,2.861 7.308,4.007 2.552,1.13 5.251,2.04 8.064,2.764 l -7.73,295.571 c 0,6.17 13.136,11.209 19.305,11.209 h 10.161 c 6.17,0 19.305,-5.023 19.305,-11.193 l -7.755,-296.677 c 2.837,-0.967 5.495,-2.211 8.039,-3.609 3.13,-1.715 6.023,-3.739 8.689,-6.04 13.526,-11.681 21.021,-30.36 21.021,-51.478 0,-72.903 -1.407,-87.445 -26.67,-90.282 z\" id=\"path1-92\"/>\n\n\t\t<path style=\"fill:#ffffff;fill-opacity:1\" d=\"m 314.642,193.194 v 45.764 c 0,4.845 1.39,9.332 3.682,13.176 3.869,-3.503 9.34,-3.552 12.063,-3.552 1.967,0 4.113,0.122 6.381,0.244 2.398,0.13 4.934,0.268 7.584,0.268 h 2.552 c 2.642,0 5.186,-0.146 7.584,-0.268 2.268,-0.13 4.414,-0.244 6.381,-0.244 2.731,0 8.194,0.049 12.063,3.552 2.292,-3.845 3.682,-8.324 3.682,-13.176 V 0.002 c -52.827,-0.715 -61.972,179.276 -61.972,193.192 z\" id=\"path2\"/>\n\n\t\t<path style=\"fill:#ffffff;fill-opacity:1\" d=\"m 360.869,256.711 c -1.837,0 -3.829,0.114 -5.934,0.228 -2.536,0.146 -5.235,0.285 -8.023,0.285 h -2.561 c -2.796,0 -5.495,-0.146 -8.023,-0.285 -2.113,-0.122 -4.105,-0.228 -5.934,-0.228 -3.471,0 -5.576,0.325 -6.804,1.609 -1.032,1.081 -1.447,2.829 -1.447,5.739 v 180.836 c 0,12.729 9.966,23.093 22.207,23.093 h 2.552 c 12.25,0 22.207,-10.356 22.207,-23.093 V 264.059 c 0,-2.91 -0.423,-4.658 -1.447,-5.739 -1.217,-1.284 -3.314,-1.609 -6.793,-1.609 z\" id=\"path3-1\"/>\n\n\t</g>\n\n</g>\n  </g>\n  <g data-vm-state=\"off\" transform=\"translate(81.98480647234942 101.75070182241198) translate(-64.517593 -114.64114)\"><circle style=\"fill:#ff4c4c;fill-opacity:1;stroke-width:0.499999;stroke-linecap:round;stroke-dasharray:1, 1;paint-order:markers fill stroke\" cx=\"64.517593\" cy=\"114.64114\" r=\"5.7181697\"/>\n    <circle style=\"fill:none;stroke:#ce0000;stroke-width:1;stroke-linecap:round;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" cx=\"64.517593\" cy=\"114.64114\" r=\"5.9716697\"/>\n  <g transform=\"matrix(0.01575686,0,0,0.01575686,60.798557,110.92212)\" style=\"fill:#ffffff;fill-opacity:1\">\n\t<g style=\"fill:#ffffff;fill-opacity:1\">\n\t\t<path style=\"fill:#ffffff;fill-opacity:1\" d=\"m 181.423,12.772 -1.805,85.74 c 0,3.381 -2.292,7.755 -6.6,7.755 v 0 h -2.309 v 0 0 c -4.308,0 -6.6,-4.804 -6.6,-8.275 l -6.893,-85.895 c -1.764,0.008 -3.568,0.008 -5.454,0.008 -3.292,0 -6.373,-0.016 -9.291,-0.016 l -6.893,87.081 c 0.024,3.146 -2.276,7.096 -6.584,7.096 v 0 h -2.309 v 0 0 c -4.308,0 -6.6,-4.804 -6.6,-8.275 l -1.788,-84.879 c -22.866,3.601 -22.858,19.647 -22.858,89.935 0,23.711 9.421,44.358 26.247,55.453 2.3,1.52 4.731,2.861 7.308,4.007 2.552,1.13 5.251,2.04 8.064,2.764 l -7.73,295.571 c 0,6.17 13.136,11.209 19.305,11.209 h 10.161 c 6.17,0 19.305,-5.023 19.305,-11.193 l -7.755,-296.677 c 2.837,-0.967 5.495,-2.211 8.039,-3.609 3.13,-1.715 6.023,-3.739 8.689,-6.04 13.526,-11.681 21.021,-30.36 21.021,-51.478 0,-72.903 -1.407,-87.445 -26.67,-90.282 z\"/>\n\n\t\t<path style=\"fill:#ffffff;fill-opacity:1\" d=\"m 314.642,193.194 v 45.764 c 0,4.845 1.39,9.332 3.682,13.176 3.869,-3.503 9.34,-3.552 12.063,-3.552 1.967,0 4.113,0.122 6.381,0.244 2.398,0.13 4.934,0.268 7.584,0.268 h 2.552 c 2.642,0 5.186,-0.146 7.584,-0.268 2.268,-0.13 4.414,-0.244 6.381,-0.244 2.731,0 8.194,0.049 12.063,3.552 2.292,-3.845 3.682,-8.324 3.682,-13.176 V 0.002 c -52.827,-0.715 -61.972,179.276 -61.972,193.192 z\"/>\n\n\t\t<path style=\"fill:#ffffff;fill-opacity:1\" d=\"m 360.869,256.711 c -1.837,0 -3.829,0.114 -5.934,0.228 -2.536,0.146 -5.235,0.285 -8.023,0.285 h -2.561 c -2.796,0 -5.495,-0.146 -8.023,-0.285 -2.113,-0.122 -4.105,-0.228 -5.934,-0.228 -3.471,0 -5.576,0.325 -6.804,1.609 -1.032,1.081 -1.447,2.829 -1.447,5.739 v 180.836 c 0,12.729 9.966,23.093 22.207,23.093 h 2.552 c 12.25,0 22.207,-10.356 22.207,-23.093 V 264.059 c 0,-2.91 -0.423,-4.658 -1.447,-5.739 -1.217,-1.284 -3.314,-1.609 -6.793,-1.609 z\"/>\n\n\t</g>\n\n</g>\n  <path style=\"fill:#ff1818;fill-opacity:1;stroke:#ce0000;stroke-width:1;stroke-linecap:round;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" d=\"M 60.360120,118.840460 68.615617,110.584964\"/>\n</g></g><g data-vm-reel=\"1\"><clipPath id=\"vmCaminoReelClip\"><rect x=\"75.111107\" y=\"53.64151\" width=\"24.025503\" height=\"12.798634\"/></clipPath><g clip-path=\"url(#vmCaminoReelClip)\"><g data-vm-reel-col=\"tens\" data-x=\"79.486458\" data-y=\"62.838806\" style=\"font-style:normal;font-variant:normal;font-weight:bold;font-stretch:normal;font-size:7.76111px;line-height:1;font-family:Arial;-inkscape-font-specification:'Arial, Bold';font-variant-ligatures:normal;font-variant-caps:normal;font-variant-numeric:normal;font-variant-east-asian:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;fill:#000000;fill-opacity:1;stroke-width:0.499999;stroke-linecap:round;stroke-dasharray:1, 1;paint-order:markers fill stroke\"/><g data-vm-reel-col=\"units\" data-x=\"86.605949\" data-y=\"62.838806\" style=\"font-style:normal;font-variant:normal;font-weight:bold;font-stretch:normal;font-size:7.76111px;line-height:1;font-family:Arial;-inkscape-font-specification:'Arial, Bold';font-variant-ligatures:normal;font-variant-caps:normal;font-variant-numeric:normal;font-variant-east-asian:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;fill:#000000;fill-opacity:1;stroke-width:0.499999;stroke-linecap:round;stroke-dasharray:1, 1;paint-order:markers fill stroke\"/><g data-vm-reel-col=\"tenths\" data-x=\"94.873756\" data-y=\"62.838806\" style=\"font-style:normal;font-variant:normal;font-weight:bold;font-stretch:normal;font-size:7.76111px;line-height:1;font-family:Arial;-inkscape-font-specification:'Arial, Bold';font-variant-ligatures:normal;font-variant-caps:normal;font-variant-numeric:normal;font-variant-east-asian:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;fill:#000000;fill-opacity:1;stroke-width:0.499999;stroke-linecap:round;stroke-dasharray:1, 1;paint-order:markers fill stroke\"/></g></g><text xml:space=\"preserve\" style=\"font-style:normal;font-variant:normal;font-weight:bold;font-stretch:normal;font-size:7.76111px;line-height:1;font-family:Arial;-inkscape-font-specification:'Arial, Bold';font-variant-ligatures:normal;font-variant-caps:normal;font-variant-numeric:normal;font-variant-east-asian:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;fill:#000000;fill-opacity:1;stroke-width:0.499999;stroke-linecap:round;stroke-dasharray:1, 1;paint-order:markers fill stroke\" x=\"90.714554\" y=\"62.838806\" id=\"text7-3-5\"><tspan id=\"tspan7-7-6\" style=\"font-style:normal;font-variant:normal;font-weight:bold;font-stretch:normal;font-size:7.76111px;font-family:Arial;-inkscape-font-specification:'Arial, Bold';font-variant-ligatures:normal;font-variant-caps:normal;font-variant-numeric:normal;font-variant-east-asian:normal;fill:#000000;fill-opacity:1;stroke-width:0.5\" x=\"90.714554\" y=\"62.838806\">.</tspan></text>\n  <path style=\"fill:#3fff00;fill-opacity:1;stroke:none;stroke-width:0.499999;stroke-linecap:round;stroke-dasharray:none;stroke-opacity:1;paint-order:markers fill stroke\" d=\"M 23.474168,86.851562 C 12.003332,70.962442 14.282971,53.67366 17.071832,46.132307 c -0.03868,0.02792 -7.7733072,-2.6214 -7.7733072,-2.6214 -3.397686,13.214831 -5.636394,29.827171 7.5927442,48.151865 0.270617,-0.19536 6.582899,-4.81121 6.582899,-4.81121 z\" id=\"path11-9\"/>\n  <path style=\"fill:#ffbc00;fill-opacity:1;stroke:none;stroke-width:0.499999;stroke-linecap:round;stroke-dasharray:none;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 17.015555,46.050215 c 6.073946,-18.632 21.383697,-26.981269 29.119547,-29.173613 -0.04535,-0.01479 -2.464346,-7.824516 -2.464346,-7.824516 -12.677803,5.044733 -27.416991,13.028341 -34.4219922,34.516349 0.317327,0.103455 7.7667912,2.48178 7.7667912,2.48178 z\" id=\"path11-9-2\"/>\n  <path style=\"fill:#ff6a00;fill-opacity:1;stroke:none;stroke-width:0.499999;stroke-linecap:round;stroke-dasharray:none;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 46.289915,17.045358 c 18.626858,-6.0897 34.401212,1.344576 40.735712,6.296718 -0.0148,-0.0453 4.86325,-6.606427 4.86325,-6.606427 C 80.335477,9.476527 65.192996,2.287154 43.710914,9.310306 c 0.103709,0.317243 2.579001,7.735052 2.579001,7.735052 z\" id=\"path11-9-2-7\"/>\n  <path style=\"fill:#ff0000;fill-opacity:1;stroke:none;stroke-width:0.499999;stroke-linecap:round;stroke-dasharray:none;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 87.056627,23.491244 c 15.896143,11.461107 19.184783,28.586627 18.916363,36.622643 0.0279,-0.03865 8.20334,0.03637 8.20334,0.03637 -0.94294,-13.612008 -4.05711,-30.082701 -22.389903,-43.300638 -0.1952,0.270729 -4.7298,6.641629 -4.7298,6.641629 z\" id=\"path11-9-2-7-5\"/>\n  <text xml:space=\"preserve\" style=\"font-style:normal;font-variant:normal;font-weight:bold;font-stretch:normal;font-size:5.0px;line-height:1;font-family:Arial;-inkscape-font-specification:'Arial, Bold';font-variant-ligatures:normal;font-variant-caps:normal;font-variant-numeric:normal;font-variant-east-asian:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;vector-effect:none;fill:#00a100;fill-opacity:1;stroke-width:0.457714;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:0.915428, 0.915428;stroke-dashoffset:0;stroke-opacity:1;-inkscape-stroke:none;paint-order:markers fill stroke\" x=\"60.577225\" y=\"91.9\" id=\"text2-6\"><tspan id=\"tspan2-7\" style=\"font-style:normal;font-variant:normal;font-weight:bold;font-stretch:normal;font-size:5.0px;font-family:Arial;-inkscape-font-specification:'Arial, Bold';font-variant-ligatures:normal;font-variant-caps:normal;font-variant-numeric:normal;font-variant-east-asian:normal;fill:#000000;fill-opacity:1;stroke-width:0.457714\" x=\"60.577225\" y=\"91.9\">Snore</tspan><tspan style=\"font-style:normal;font-variant:normal;font-weight:bold;font-stretch:normal;font-size:5.0px;font-family:Arial;-inkscape-font-specification:'Arial, Bold';font-variant-ligatures:normal;font-variant-caps:normal;font-variant-numeric:normal;font-variant-east-asian:normal;fill:#000000;fill-opacity:1;stroke-width:0.457714\" x=\"60.577225\" y=\"96.30000000000001\">Score</tspan></text>\n  <g id=\"g29-1\" transform=\"matrix(0.7068168,0,0,0.7068168,-28.631616,-5.8100133)\">\n    <circle style=\"font-variation-settings:normal;vector-effect:none;fill:#a1a1a1;fill-opacity:1;stroke-width:0.508865;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:1.01773, 1.01773;stroke-dashoffset:0;stroke-opacity:1;-inkscape-stroke:none;paint-order:markers fill stroke;stop-color:#000000\" id=\"path2-1-98\" cx=\"86.677017\" cy=\"100.65582\" r=\"16.910416\"/>\n    <g data-vm-needle=\"value\" data-vm-base-angle=\"-37.7298\"><path style=\"fill:#000000;fill-opacity:1;stroke:#000000;stroke-width:0.508865;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" d=\"M 86.219974,101.1129 98.72901,91.434418\" id=\"path7-7\"/>\n    </g><circle style=\"fill:#ffffff;fill-opacity:1;stroke:#000000;stroke-width:0.131856;stroke-linecap:round;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" id=\"path1-9-4-9-5-9\" cx=\"86.677017\" cy=\"100.65582\" r=\"1.5422727\"/>\n    <circle style=\"fill:#ffffff;fill-opacity:1;stroke:#000000;stroke-width:0.131856;stroke-linecap:round;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" id=\"path1-9-4-9-4-7-7\" cx=\"86.677017\" cy=\"100.65582\" r=\"0.82388818\"/>\n    <g id=\"g28-2\">\n      <path id=\"path2-1-8-9\" style=\"fill:none;stroke:#ffffff;stroke-width:0.3;stroke-linecap:round;stroke-dasharray:none;stroke-opacity:1;paint-order:markers fill stroke;stop-color:#000000\" d=\"m 86.677017,116.24006 c -8.606938,0 -15.584241,-6.9773 -15.584242,-15.58424 2e-6,-8.606938 6.977304,-15.584239 15.584242,-15.584239 8.606938,-10e-7 15.584243,6.977301 15.584243,15.584239 0,3.42155 -1.10265,6.58556 -2.971975,9.15608\"/>\n      <text xml:space=\"preserve\" style=\"font-weight:bold;font-size:2.11667px;line-height:1;font-family:'Century Gothic';-inkscape-font-specification:'Century Gothic, Bold';font-variation-settings:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;opacity:1;fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" x=\"86.672638\" y=\"114.58619\" id=\"text16-2\"><tspan id=\"tspan16-3\" style=\"fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2\" x=\"86.672638\" y=\"114.58619\">0</tspan></text>\n      <text xml:space=\"preserve\" style=\"font-weight:bold;font-size:2.11667px;line-height:1;font-family:'Century Gothic';-inkscape-font-specification:'Century Gothic, Bold';font-variation-settings:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" x=\"79.608871\" y=\"112.64206\" id=\"text16-1-0\"><tspan id=\"tspan16-7-3\" style=\"fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2\" x=\"79.608871\" y=\"112.64206\">1</tspan></text>\n      <text xml:space=\"preserve\" style=\"font-weight:bold;font-size:2.11667px;line-height:1;font-family:'Century Gothic';-inkscape-font-specification:'Century Gothic, Bold';font-variation-settings:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" x=\"74.926537\" y=\"107.46309\" id=\"text16-1-5-5\"><tspan id=\"tspan16-7-2-6\" style=\"fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2\" x=\"74.926537\" y=\"107.46309\">2</tspan></text>\n      <text xml:space=\"preserve\" style=\"font-weight:bold;font-size:2.11667px;line-height:1;font-family:'Century Gothic';-inkscape-font-specification:'Century Gothic, Bold';font-variation-settings:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" x=\"73.271927\" y=\"100.43938\" id=\"text16-1-5-6-43\"><tspan id=\"tspan16-7-2-1-0\" style=\"fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2\" x=\"73.271927\" y=\"100.43938\">3</tspan></text>\n      <text xml:space=\"preserve\" style=\"font-weight:bold;font-size:2.11667px;line-height:1;font-family:'Century Gothic';-inkscape-font-specification:'Century Gothic, Bold';font-variation-settings:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" x=\"75.683601\" y=\"93.582016\" id=\"text16-1-5-6-4-45\"><tspan id=\"tspan16-7-2-1-1-72\" style=\"fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2\" x=\"75.683601\" y=\"93.582016\">4</tspan></text>\n      <text xml:space=\"preserve\" style=\"font-weight:bold;font-size:2.11667px;line-height:1;font-family:'Century Gothic';-inkscape-font-specification:'Century Gothic, Bold';font-variation-settings:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" x=\"80.728996\" y=\"89.738815\" id=\"text16-1-5-6-4-4-7\"><tspan id=\"tspan16-7-2-1-1-7-0\" style=\"fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2\" x=\"80.728996\" y=\"89.738815\">5</tspan></text>\n      <text xml:space=\"preserve\" style=\"font-weight:bold;font-size:2.11667px;line-height:1;font-family:'Century Gothic';-inkscape-font-specification:'Century Gothic, Bold';font-variation-settings:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" x=\"86.65049\" y=\"88.185745\" id=\"text16-1-5-6-4-4-1-5\"><tspan id=\"tspan16-7-2-1-1-7-6-0\" style=\"fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2\" x=\"86.65049\" y=\"88.185745\">6</tspan></text>\n      <text xml:space=\"preserve\" style=\"font-weight:bold;font-size:2.11667px;line-height:1;font-family:'Century Gothic';-inkscape-font-specification:'Century Gothic, Bold';font-variation-settings:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" x=\"93.54937\" y=\"90.283485\" id=\"text16-1-5-6-4-4-1-2-8\"><tspan id=\"tspan16-7-2-1-1-7-6-6-1\" style=\"fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2\" x=\"93.54937\" y=\"90.283485\">7</tspan></text>\n      <text xml:space=\"preserve\" style=\"font-weight:bold;font-size:2.11667px;line-height:1;font-family:'Century Gothic';-inkscape-font-specification:'Century Gothic, Bold';font-variation-settings:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" x=\"98.619057\" y=\"95.377243\" id=\"text16-1-5-6-4-4-1-2-0-4\"><tspan id=\"tspan16-7-2-1-1-7-6-6-8-6\" style=\"fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2\" x=\"98.619057\" y=\"95.377243\">8</tspan></text>\n      <text xml:space=\"preserve\" style=\"font-weight:bold;font-size:2.11667px;line-height:1;font-family:'Century Gothic';-inkscape-font-specification:'Century Gothic, Bold';font-variation-settings:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" x=\"100.05201\" y=\"102.54202\" id=\"text16-1-5-6-4-4-1-2-1-3\"><tspan id=\"tspan16-7-2-1-1-7-6-6-0-5\" style=\"fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2\" x=\"100.05201\" y=\"102.54202\">9</tspan></text>\n      <text xml:space=\"preserve\" style=\"font-weight:bold;font-size:2.11667px;line-height:1;font-family:'Century Gothic';-inkscape-font-specification:'Century Gothic, Bold';font-variation-settings:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" x=\"96.850693\" y=\"109.16269\" id=\"text16-1-5-6-4-4-1-2-5-2\"><tspan id=\"tspan16-7-2-1-1-7-6-6-2-3\" style=\"fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2\" x=\"96.850693\" y=\"109.16269\">10</tspan></text>\n      <path style=\"font-variation-settings:normal;opacity:1;fill:#000000;fill-opacity:1;stroke:#ffffff;stroke-width:0.3;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 78.545917,113.93622 0.67378,-1.12859\" id=\"path17-8\"/>\n      <path style=\"font-variation-settings:normal;opacity:1;fill:#000000;fill-opacity:1;stroke:#ffffff;stroke-width:0.3;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 72.76825,107.73744 1.212805,-0.6064\" id=\"path18-4\"/>\n      <path style=\"font-variation-settings:normal;opacity:1;fill:#000000;fill-opacity:1;stroke:#ffffff;stroke-width:0.3;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 71.134334,99.416253 1.330717,0.13476\" id=\"path19-4\"/>\n      <path style=\"font-variation-settings:normal;opacity:1;fill:#000000;fill-opacity:1;stroke:#ffffff;stroke-width:0.3;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 74.082123,91.499337 1.061204,0.774848\" id=\"path20-0\"/>\n      <path style=\"font-variation-settings:normal;opacity:1;fill:#000000;fill-opacity:1;stroke:#ffffff;stroke-width:0.3;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 79.682382,86.746093 0.592448,1.166359\" id=\"path21-0\"/>\n      <path style=\"font-variation-settings:normal;opacity:1;fill:#000000;fill-opacity:1;stroke:#ffffff;stroke-width:0.3;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" d=\"M 86.698655,85.064739 V 86.37861\" id=\"path22-7\"/>\n      <path style=\"font-variation-settings:normal;opacity:1;fill:#000000;fill-opacity:1;stroke:#ffffff;stroke-width:0.3;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 94.817704,87.389278 -0.656934,1.07805\" id=\"path23-5\"/>\n      <path style=\"font-variation-settings:normal;opacity:1;fill:#000000;fill-opacity:1;stroke:#ffffff;stroke-width:0.3;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" d=\"M 100.57852,93.588056 99.399409,94.16077\" id=\"path24-2\"/>\n      <path style=\"font-variation-settings:normal;opacity:1;fill:#000000;fill-opacity:1;stroke:#ffffff;stroke-width:0.3;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 102.21244,101.87555 -1.29702,-0.11791\" id=\"path25-3\"/>\n      <path style=\"font-variation-settings:normal;opacity:1;fill:#000000;fill-opacity:1;stroke:#ffffff;stroke-width:0.3;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 99.260568,109.843 -1.023429,-0.80854\" id=\"path26-9\"/>\n      <path style=\"font-variation-settings:normal;opacity:1;fill:#000000;fill-opacity:1;stroke:#ffffff;stroke-width:0.3;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" d=\"M 86.687254,116.25001 V 114.916\" id=\"path27-8\"/>\n    </g>\n  </g>\n  <text xml:space=\"preserve\" style=\"font-style:normal;font-variant:normal;font-weight:bold;font-stretch:normal;font-size:3.52778px;line-height:1;font-family:Arial;-inkscape-font-specification:'Arial, Bold';font-variant-ligatures:normal;font-variant-caps:normal;font-variant-numeric:normal;font-variant-east-asian:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;vector-effect:none;fill:#00a100;fill-opacity:1;stroke-width:0.327017;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:0.654034, 0.654034;stroke-dashoffset:0;stroke-opacity:1;-inkscape-stroke:none;paint-order:markers fill stroke\" x=\"32.615982\" y=\"69.9832\" id=\"text2-6-0\"><tspan id=\"tspan2-7-4\" style=\"font-style:normal;font-variant:normal;font-weight:bold;font-stretch:normal;font-size:3.52778px;font-family:Arial;-inkscape-font-specification:'Arial, Bold';font-variant-ligatures:normal;font-variant-caps:normal;font-variant-numeric:normal;font-variant-east-asian:normal;fill:#000000;fill-opacity:1;stroke-width:0.327017\" x=\"32.615982\" y=\"69.9832\">Value</tspan></text>\n  <g id=\"g29-1-2\" transform=\"matrix(0.7068168,0,0,0.7068168,-19.045516,-32.410828)\">\n    <circle style=\"font-variation-settings:normal;vector-effect:none;fill:#a1a1a1;fill-opacity:1;stroke-width:0.508865;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:1.01773, 1.01773;stroke-dashoffset:0;stroke-opacity:1;-inkscape-stroke:none;paint-order:markers fill stroke;stop-color:#000000\" id=\"path2-1-98-3\" cx=\"86.677017\" cy=\"100.65582\" r=\"16.910416\"/>\n    <g data-vm-needle=\"cleanliness\" data-vm-base-angle=\"-37.7298\"><path style=\"fill:#000000;fill-opacity:1;stroke:#000000;stroke-width:0.508865;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" d=\"M 86.219974,101.1129 98.72901,91.434418\" id=\"path7-7-2\"/>\n    </g><circle style=\"fill:#ffffff;fill-opacity:1;stroke:#000000;stroke-width:0.131856;stroke-linecap:round;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" id=\"path1-9-4-9-5-9-1\" cx=\"86.677017\" cy=\"100.65582\" r=\"1.5422727\"/>\n    <circle style=\"fill:#ffffff;fill-opacity:1;stroke:#000000;stroke-width:0.131856;stroke-linecap:round;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" id=\"path1-9-4-9-4-7-7-8\" cx=\"86.677017\" cy=\"100.65582\" r=\"0.82388818\"/>\n    <g id=\"g28-2-8\">\n      <path id=\"path2-1-8-9-5\" style=\"fill:none;stroke:#ffffff;stroke-width:0.3;stroke-linecap:round;stroke-dasharray:none;stroke-opacity:1;paint-order:markers fill stroke;stop-color:#000000\" d=\"m 86.677017,116.24006 c -8.606938,0 -15.584241,-6.9773 -15.584242,-15.58424 2e-6,-8.606938 6.977304,-15.584239 15.584242,-15.584239 8.606938,-10e-7 15.584243,6.977301 15.584243,15.584239 0,3.42155 -1.10265,6.58556 -2.971975,9.15608\"/>\n      <text xml:space=\"preserve\" style=\"font-weight:bold;font-size:2.11667px;line-height:1;font-family:'Century Gothic';-inkscape-font-specification:'Century Gothic, Bold';font-variation-settings:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;opacity:1;fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" x=\"86.672638\" y=\"114.58619\" id=\"text16-2-7\"><tspan id=\"tspan16-3-0\" style=\"fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2\" x=\"86.672638\" y=\"114.58619\">0</tspan></text>\n      <text xml:space=\"preserve\" style=\"font-weight:bold;font-size:2.11667px;line-height:1;font-family:'Century Gothic';-inkscape-font-specification:'Century Gothic, Bold';font-variation-settings:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" x=\"79.608871\" y=\"112.64206\" id=\"text16-1-0-8\"><tspan id=\"tspan16-7-3-1\" style=\"fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2\" x=\"79.608871\" y=\"112.64206\">1</tspan></text>\n      <text xml:space=\"preserve\" style=\"font-weight:bold;font-size:2.11667px;line-height:1;font-family:'Century Gothic';-inkscape-font-specification:'Century Gothic, Bold';font-variation-settings:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" x=\"74.926537\" y=\"107.46309\" id=\"text16-1-5-5-2\"><tspan id=\"tspan16-7-2-6-4\" style=\"fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2\" x=\"74.926537\" y=\"107.46309\">2</tspan></text>\n      <text xml:space=\"preserve\" style=\"font-weight:bold;font-size:2.11667px;line-height:1;font-family:'Century Gothic';-inkscape-font-specification:'Century Gothic, Bold';font-variation-settings:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" x=\"73.271927\" y=\"100.43938\" id=\"text16-1-5-6-43-8\"><tspan id=\"tspan16-7-2-1-0-2\" style=\"fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2\" x=\"73.271927\" y=\"100.43938\">3</tspan></text>\n      <text xml:space=\"preserve\" style=\"font-weight:bold;font-size:2.11667px;line-height:1;font-family:'Century Gothic';-inkscape-font-specification:'Century Gothic, Bold';font-variation-settings:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" x=\"75.683601\" y=\"93.582016\" id=\"text16-1-5-6-4-45-6\"><tspan id=\"tspan16-7-2-1-1-72-7\" style=\"fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2\" x=\"75.683601\" y=\"93.582016\">4</tspan></text>\n      <text xml:space=\"preserve\" style=\"font-weight:bold;font-size:2.11667px;line-height:1;font-family:'Century Gothic';-inkscape-font-specification:'Century Gothic, Bold';font-variation-settings:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" x=\"80.728996\" y=\"89.738815\" id=\"text16-1-5-6-4-4-7-9\"><tspan id=\"tspan16-7-2-1-1-7-0-2\" style=\"fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2\" x=\"80.728996\" y=\"89.738815\">5</tspan></text>\n      <text xml:space=\"preserve\" style=\"font-weight:bold;font-size:2.11667px;line-height:1;font-family:'Century Gothic';-inkscape-font-specification:'Century Gothic, Bold';font-variation-settings:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" x=\"86.65049\" y=\"88.185745\" id=\"text16-1-5-6-4-4-1-5-0\"><tspan id=\"tspan16-7-2-1-1-7-6-0-9\" style=\"fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2\" x=\"86.65049\" y=\"88.185745\">6</tspan></text>\n      <text xml:space=\"preserve\" style=\"font-weight:bold;font-size:2.11667px;line-height:1;font-family:'Century Gothic';-inkscape-font-specification:'Century Gothic, Bold';font-variation-settings:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" x=\"93.54937\" y=\"90.283485\" id=\"text16-1-5-6-4-4-1-2-8-9\"><tspan id=\"tspan16-7-2-1-1-7-6-6-1-2\" style=\"fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2\" x=\"93.54937\" y=\"90.283485\">7</tspan></text>\n      <text xml:space=\"preserve\" style=\"font-weight:bold;font-size:2.11667px;line-height:1;font-family:'Century Gothic';-inkscape-font-specification:'Century Gothic, Bold';font-variation-settings:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" x=\"98.619057\" y=\"95.377243\" id=\"text16-1-5-6-4-4-1-2-0-4-1\"><tspan id=\"tspan16-7-2-1-1-7-6-6-8-6-5\" style=\"fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2\" x=\"98.619057\" y=\"95.377243\">8</tspan></text>\n      <text xml:space=\"preserve\" style=\"font-weight:bold;font-size:2.11667px;line-height:1;font-family:'Century Gothic';-inkscape-font-specification:'Century Gothic, Bold';font-variation-settings:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" x=\"100.05201\" y=\"102.54202\" id=\"text16-1-5-6-4-4-1-2-1-3-8\"><tspan id=\"tspan16-7-2-1-1-7-6-6-0-5-7\" style=\"fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2\" x=\"100.05201\" y=\"102.54202\">9</tspan></text>\n      <text xml:space=\"preserve\" style=\"font-weight:bold;font-size:2.11667px;line-height:1;font-family:'Century Gothic';-inkscape-font-specification:'Century Gothic, Bold';font-variation-settings:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" x=\"96.850693\" y=\"109.16269\" id=\"text16-1-5-6-4-4-1-2-5-2-1\"><tspan id=\"tspan16-7-2-1-1-7-6-6-2-3-8\" style=\"fill:#ffffff;fill-opacity:1;stroke:none;stroke-width:0.2\" x=\"96.850693\" y=\"109.16269\">10</tspan></text>\n      <path style=\"font-variation-settings:normal;opacity:1;fill:#000000;fill-opacity:1;stroke:#ffffff;stroke-width:0.3;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 78.545917,113.93622 0.67378,-1.12859\" id=\"path17-8-7\"/>\n      <path style=\"font-variation-settings:normal;opacity:1;fill:#000000;fill-opacity:1;stroke:#ffffff;stroke-width:0.3;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 72.76825,107.73744 1.212805,-0.6064\" id=\"path18-4-9\"/>\n      <path style=\"font-variation-settings:normal;opacity:1;fill:#000000;fill-opacity:1;stroke:#ffffff;stroke-width:0.3;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 71.134334,99.416253 1.330717,0.13476\" id=\"path19-4-1\"/>\n      <path style=\"font-variation-settings:normal;opacity:1;fill:#000000;fill-opacity:1;stroke:#ffffff;stroke-width:0.3;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 74.082123,91.499337 1.061204,0.774848\" id=\"path20-0-7\"/>\n      <path style=\"font-variation-settings:normal;opacity:1;fill:#000000;fill-opacity:1;stroke:#ffffff;stroke-width:0.3;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 79.682382,86.746093 0.592448,1.166359\" id=\"path21-0-4\"/>\n      <path style=\"font-variation-settings:normal;opacity:1;fill:#000000;fill-opacity:1;stroke:#ffffff;stroke-width:0.3;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" d=\"M 86.698655,85.064739 V 86.37861\" id=\"path22-7-4\"/>\n      <path style=\"font-variation-settings:normal;opacity:1;fill:#000000;fill-opacity:1;stroke:#ffffff;stroke-width:0.3;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 94.817704,87.389278 -0.656934,1.07805\" id=\"path23-5-3\"/>\n      <path style=\"font-variation-settings:normal;opacity:1;fill:#000000;fill-opacity:1;stroke:#ffffff;stroke-width:0.3;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" d=\"M 100.57852,93.588056 99.399409,94.16077\" id=\"path24-2-8\"/>\n      <path style=\"font-variation-settings:normal;opacity:1;fill:#000000;fill-opacity:1;stroke:#ffffff;stroke-width:0.3;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 102.21244,101.87555 -1.29702,-0.11791\" id=\"path25-3-7\"/>\n      <path style=\"font-variation-settings:normal;opacity:1;fill:#000000;fill-opacity:1;stroke:#ffffff;stroke-width:0.3;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 99.260568,109.843 -1.023429,-0.80854\" id=\"path26-9-2\"/>\n      <path style=\"font-variation-settings:normal;opacity:1;fill:#000000;fill-opacity:1;stroke:#ffffff;stroke-width:0.3;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" d=\"M 86.687254,116.25001 V 114.916\" id=\"path27-8-3\"/>\n    </g>\n  </g>\n  <text xml:space=\"preserve\" style=\"font-style:normal;font-variant:normal;font-weight:bold;font-stretch:normal;font-size:3.52778px;line-height:1;font-family:Arial;-inkscape-font-specification:'Arial, Bold';font-variant-ligatures:normal;font-variant-caps:normal;font-variant-numeric:normal;font-variant-east-asian:normal;text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;vector-effect:none;fill:#00a100;fill-opacity:1;stroke-width:0.327017;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:0.654034, 0.654034;stroke-dashoffset:0;stroke-opacity:1;-inkscape-stroke:none;paint-order:markers fill stroke\" x=\"42.214233\" y=\"42.222717\" id=\"text2-6-0-6\"><tspan id=\"tspan2-7-4-9\" style=\"font-style:normal;font-variant:normal;font-weight:bold;font-stretch:normal;font-size:3.52778px;font-family:Arial;-inkscape-font-specification:'Arial, Bold';font-variant-ligatures:normal;font-variant-caps:normal;font-variant-numeric:normal;font-variant-east-asian:normal;fill:#000000;fill-opacity:1;stroke-width:0.327017\" x=\"42.214233\" y=\"42.222717\">Cleanliness</tspan></text>\n  <path id=\"path1-9-4-5-77\" style=\"fill:none;stroke:#000000;stroke-width:0.5;stroke-linecap:round;stroke-dasharray:none;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 98.501567,22.481036 c 9.602423,9.710409 15.531343,23.061013 15.531343,37.796391 M 22.26028,22.272849 C 31.988604,12.541328 45.430065,6.52195 60.277427,6.521949 m 38.22414,15.959087 C 88.757367,12.627248 75.230377,6.521948 60.277427,6.521949 M 6.5219488,60.277427 c 0,-14.840969 6.0141962,-28.277247 15.7383312,-38.004578 m -5.493405,69.654113 c -0.975016,-1.43416 -2.85848,-4.3819 -3.693854,-5.91071 -0.835374,-1.528814 -1.598641,-3.102669 -2.28523,-4.716994 -0.686588,-1.614324 -1.2964972,-3.269119 -1.8251552,-4.959812 -0.528658,-1.690692 -0.976065,-3.417282 -1.337648,-5.175198 -0.361584,-1.757916 -0.637343,-3.547157 -0.822707,-5.363151 -0.185364,-1.815994 -0.280332,-3.658742 -0.280332,-5.52367\"/>\n  <path id=\"path1-9-4-5-7-9-8\" style=\"fill:none;stroke:#000000;stroke-width:0.5;stroke-linecap:round;stroke-dasharray:none;stroke-opacity:1;paint-order:markers fill stroke\" d=\"M 23.46761,87.325522 C 21.843918,84.908007 20.445676,82.326407 19.302993,79.61083 17.017627,74.179677 14.708805,66.539505 14.708805,60.277427 m 0,0 c 0,-12.613769 5.125068,-24.030514 13.406446,-32.281478 m 0,0 C 36.356788,19.78468 47.724341,14.708804 60.277427,14.708804 m 32.17121,13.296147 c 8.276073,8.250265 13.397413,19.663294 13.397413,32.272476 h 8.01874 M 60.277427,14.708804 c 12.557672,0 23.92894,5.079585 32.17121,13.296147\"/>\n  <g data-vm-needle=\"sociability\" data-vm-base-angle=\"40.0907\"><rect style=\"fill:#cfcfcf;fill-opacity:1;stroke:#000000;stroke-width:0.512163;stroke-linecap:round;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" id=\"rect13\" width=\"3.2357354\" height=\"57.638039\" x=\"83.247078\" y=\"-44.982094\" ry=\"1.7103276\" transform=\"rotate(40.332538)\"/>\n  </g><circle style=\"fill:#ffffff;fill-opacity:1;stroke:#000000;stroke-width:0.5;stroke-linecap:round;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" id=\"path1-9-4-9\" cx=\"60.277428\" cy=\"60.277428\" r=\"5.8483286\"/>\n  <circle style=\"fill:#ffffff;fill-opacity:1;stroke:#000000;stroke-width:0.5;stroke-linecap:round;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1;paint-order:markers fill stroke\" id=\"path1-9-4-9-4\" cx=\"60.277428\" cy=\"60.277428\" r=\"3.1242003\"/>\n  <path style=\"fill:none;fill-opacity:1;stroke:#000000;stroke-width:0;stroke-linecap:round;stroke-dasharray:none;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 23.39507,87.114312 -6.473444,4.78765\" id=\"path4\"/>\n  <path style=\"fill:none;fill-opacity:1;stroke:#000000;stroke-width:0.5;stroke-linecap:round;stroke-dasharray:none;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 23.386889,87.277102 -6.3304,4.62486\" id=\"path5\"/>\n  <path style=\"fill:none;fill-opacity:1;stroke:#000000;stroke-width:0.499999;stroke-linecap:round;stroke-dasharray:none;stroke-opacity:1;paint-order:markers fill stroke\" d=\"M 16.921626,46.250706 9.2344138,43.755733\" id=\"path8\"/>\n  <path style=\"fill:none;fill-opacity:1;stroke:#000000;stroke-width:0.499999;stroke-linecap:round;stroke-dasharray:none;stroke-opacity:1;paint-order:markers fill stroke\" d=\"M 46.186982,16.917918 43.692008,9.298138\" id=\"path9\"/>\n  <path style=\"fill:none;fill-opacity:1;stroke:#000000;stroke-width:0.499999;stroke-linecap:round;stroke-dasharray:none;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 87.252887,23.391362 4.58535,-6.473444\" id=\"path10\"/>\n  <path style=\"fill:#000000;fill-opacity:1;stroke:#000000;stroke-width:0.499999;stroke-linecap:round;stroke-dasharray:none;stroke-opacity:1;paint-order:markers fill stroke\" d=\"M 7.3010178,68.663565 11.429914,68.151466\" id=\"path12-7\"/>\n  <path style=\"fill:#000000;fill-opacity:1;stroke:#000000;stroke-width:0.499999;stroke-linecap:round;stroke-dasharray:none;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 22.421855,22.405414 2.922928,2.960832\" id=\"path12-7-2\"/>\n  <path style=\"fill:#000000;fill-opacity:1;stroke:#000000;stroke-width:0.499999;stroke-linecap:round;stroke-dasharray:none;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 68.647169,7.272072 -0.604104,4.116442\" id=\"path12-7-2-6\"/>\n  <path style=\"fill:#000000;fill-opacity:1;stroke:#000000;stroke-width:0.499999;stroke-linecap:round;stroke-dasharray:none;stroke-opacity:1;paint-order:markers fill stroke\" d=\"m 108.06986,35.922968 -3.68138,1.938413\" id=\"path12-7-2-6-3\"/>\n  <g id=\"g2\" transform=\"translate(-129.43874,-75.810787)\">\n    <text xml:space=\"preserve\" style=\"font-weight:bold;font-size:6.29379px;line-height:0.7;font-family:'Century Gothic';-inkscape-font-specification:'Century Gothic, Bold';text-align:center;letter-spacing:0px;word-spacing:0px;text-anchor:middle;fill:#323232;fill-opacity:1;stroke-width:0.874983;stroke-linecap:round;stroke-dasharray:1.74998, 1.74998;paint-order:markers fill stroke\" x=\"213.41681\" y=\"160.49208\" id=\"text1-1-8-5\"><tspan id=\"tspan1-7-9-1\" style=\"font-style:italic;font-variant:normal;font-weight:bold;font-stretch:normal;font-size:6.29379px;line-height:0.7;font-family:Arial;-inkscape-font-specification:'Arial Bold Italic';font-variant-ligatures:normal;font-variant-caps:normal;font-variant-numeric:normal;font-variant-east-asian:normal;text-align:start;letter-spacing:0px;text-anchor:start;fill:#323232;fill-opacity:1;stroke-width:0.874983\" x=\"213.41681\" y=\"160.49208\">VIBE-</tspan><tspan style=\"font-style:normal;font-variant:normal;font-weight:bold;font-stretch:normal;font-size:6.29379px;line-height:0.7;font-family:Arial;-inkscape-font-specification:'Arial Bold';font-variant-ligatures:normal;font-variant-caps:normal;font-variant-numeric:normal;font-variant-east-asian:normal;text-align:start;letter-spacing:0px;text-anchor:start;fill:#323232;fill-opacity:1;stroke-width:0.874983\" x=\"213.41681\" y=\"164.94255\" id=\"tspan8-6-6\">meter</tspan></text>\n    <text xml:space=\"preserve\" style=\"font-style:normal;font-variant:normal;font-weight:normal;font-stretch:normal;font-size:1.28174px;line-height:1;font-family:'Franklin Gothic Demi Cond';-inkscape-font-specification:'Franklin Gothic Demi Cond, Normal';font-variant-ligatures:normal;font-variant-caps:normal;font-variant-numeric:normal;font-variant-east-asian:normal;text-align:center;letter-spacing:-0.0801084px;word-spacing:0px;text-anchor:middle;fill:#323232;fill-opacity:1;stroke-width:0.151386;stroke-linecap:round;stroke-dasharray:0.302773, 0.302773;paint-order:markers fill stroke\" x=\"231.77939\" y=\"161.66772\" id=\"text2-9\"><tspan id=\"tspan2-9\" style=\"font-style:normal;font-variant:normal;font-weight:bold;font-stretch:normal;font-size:1.28174px;font-family:Arial;-inkscape-font-specification:'Arial, Bold';font-variant-ligatures:normal;font-variant-caps:normal;font-variant-numeric:normal;font-variant-east-asian:normal;fill:#323232;fill-opacity:1;stroke-width:0.151386\" x=\"231.73933\" y=\"161.66772\">TM</tspan></text>\n  </g>\n  <path fill=\"#231f20\" d=\"m 76.22382,88.135255 v -0.416509 c 0,-0.632061 -0.512458,-1.14452 -1.144519,-1.14452 -0.632061,0 -1.14452,0.512459 -1.14452,1.14452 v 0.416509 c -0.221847,0.07883 -0.381507,0.288372 -0.381507,0.537258 v 0.381507 c 0,0.316126 0.256133,0.57226 0.572259,0.57226 h 0.381508 c 0.105439,0 0.190753,-0.08531 0.190753,-0.190753 v -1.144521 c 0,-0.105439 -0.08531,-0.190753 -0.190753,-0.190753 h -0.190754 v -0.381507 c 0,-0.421375 0.341639,-0.763012 0.763014,-0.763012 0.421375,0 0.763012,0.341637 0.763012,0.763012 v 0.381507 h -0.190752 c -0.105439,0 -0.190753,0.08531 -0.190753,0.190753 v 1.144521 c 0,0.105438 0.08531,0.190753 0.190753,0.190753 h 0.381507 c 0.316126,0 0.57226,-0.256134 0.57226,-0.57226 v -0.381507 c 0,-0.248886 -0.15966,-0.458429 -0.381508,-0.537258 z\" id=\"path1-1\" style=\"fill:#000000;fill-opacity:1;stroke-width:0.0476884\"/>\n  </svg>";

  const VM_CAMINO = {
    mainFrom: 234.17,   // sociability needle at a score of 0: where the green arc begins (about 8 o'clock)
    mainTo: 450,        // ... and at a score of 10: where the red arc ends (3 o'clock)
    snoreFrom: 180,     // snore needle at 0: 6 o'clock, the start of the ring
    snoreTo: 450,       // ... and at 10: 3 o'clock, under the headphones
    miniPivot: [86.677017, 100.65582],     // centre of the three small dials, in their own coordinates
    snorePivot: [60.577225, 85.813416],
    mainPivot: [60.277428, 60.277428],
    reelRow: 12.798634, // height of one odometer row (the height of the grey window)
    reelStart: 70       // the odometer rolls from 7.0 to the score, as the standard meter does
  };

  // Where the needle of each small dial points at 0 to 10 (the same artwork as the standard meter's small dials).
  const VM_MINI_SCALE_ANGLES = [
    90.02, 120.53, 149.92, 180.93, 212.76,
    241.42, 269.88, 303.53, 336.15, 368.03, 399.90
  ];

  function flagFrom(card, key) {
    const raw = (card.getAttribute('data-' + key) || '').trim().toLowerCase();
    return raw === 'yes' || raw === 'y' || raw === 'true' || raw === '1';
  }

  function buildCaminoMeter(card, index) {
    card.dataset.vmBuilt = 'v9';

    const locationScore = scoreFrom(card, 'location', 'score');
    const sociabilityScore = scoreFrom(card, 'sociability', 'partyness');
    const snoreScore = scoreFrom(card, 'snore');

    const miniScores = {
      cleanliness: scoreFrom(card, 'cleanliness'),
      value: scoreFrom(card, 'value'),
      friendliness: scoreFrom(card, 'friendliness')
    };

    const hasKitchen = flagFrom(card, 'selfcatering');
    const hasMeals = flagFrom(card, 'meals');
    const name = card.dataset.name || 'Hostel';

    card.setAttribute('role', 'img');
    card.setAttribute(
      'aria-label',
      'Camino vibe meter for ' + name +
      '. Location ' + locationScore.toFixed(1) +
      ' out of 10. Sociability ' + sociabilityScore.toFixed(1) +
      ' out of 10. Snore score ' + snoreScore.toFixed(1) +
      ' out of 10. Cleanliness ' + miniScores.cleanliness.toFixed(1) +
      ' out of 10. Value ' + miniScores.value.toFixed(1) +
      ' out of 10. Friendliness ' + miniScores.friendliness.toFixed(1) +
      ' out of 10. Self-catering ' + (hasKitchen ? 'available' : 'not available') +
      '. Meals ' + (hasMeals ? 'available' : 'not available') + '.'
    );

    card.innerHTML = VM_CAMINO_SVG_TEMPLATE;

    const svg = card.querySelector('svg');

    // Icons: green when available, red with a slash through it when not.
    [['selfcatering', hasKitchen], ['meals', hasMeals]].forEach(pair => {
      const icon = svg.querySelector('[data-vm-icon="' + pair[0] + '"]');
      if (!icon) return;
      icon.querySelectorAll(':scope > [data-vm-state]').forEach(state => {
        const showing = (state.getAttribute('data-vm-state') === 'on') === pair[1];
        state.setAttribute('display', showing ? 'inline' : 'none');
      });
    });

    function pointerAt(from, to, score) {
      return from + (to - from) * (score / 10);
    }

    // The sociability needle waits at the start of its arc until the meter scrolls into view.
    const mainNeedleAtBuild = svg.querySelector('[data-vm-needle="sociability"]');
    const mainBase = Number(mainNeedleAtBuild.getAttribute('data-vm-base-angle'));
    const mainStart = pointerAt(VM_CAMINO.mainFrom, VM_CAMINO.mainTo, 0) - mainBase;
    mainNeedleAtBuild.setAttribute(
      'transform',
      'rotate(' + mainStart + ' ' + VM_CAMINO.mainPivot[0] + ' ' + VM_CAMINO.mainPivot[1] + ')'
    );

    // The odometer: three columns of digits that roll up behind the grey window.
    const SVG_NS = 'http://www.w3.org/2000/svg';
    const reelCols = {};
    svg.querySelectorAll('[data-vm-reel-col]').forEach(col => {
      reelCols[col.getAttribute('data-vm-reel-col')] = col;
    });

    function addReelRow(col, row, digit) {
      const text = document.createElementNS(SVG_NS, 'text');
      text.setAttribute('x', col.getAttribute('data-x'));
      text.setAttribute('y', String(Number(col.getAttribute('data-y')) + row * VM_CAMINO.reelRow));
      text.textContent = String(digit);
      col.appendChild(text);
    }

    const targetValue = Math.round(locationScore * 10);
    const direction = targetValue >= VM_CAMINO.reelStart ? 1 : -1;
    const steps = Math.abs(targetValue - VM_CAMINO.reelStart);

    for (let i = 0; i <= steps; i++) {
      const value = VM_CAMINO.reelStart + i * direction;
      addReelRow(reelCols.tens, i, Math.floor(value / 100));
      addReelRow(reelCols.units, i, Math.floor(value / 10) % 10);
      addReelRow(reelCols.tenths, i, value % 10);
    }

    function setReelPosition(position) {
      Object.keys(reelCols).forEach(key => {
        reelCols[key].setAttribute('transform', 'translate(0 ' + (-position * VM_CAMINO.reelRow) + ')');
      });
    }

    setReelPosition(0);

    uniqueSvgIds(svg, index);

    card.vmStartAnimations = function () {
      if (card.dataset.vmAnimationsStarted === 'true') return;
      card.dataset.vmAnimationsStarted = 'true';

      // Remember every needle's stop function so the map overlay can end the idle wiggle when it closes.
      const stops = [];
      card.vmStopAnimations = function () {
        stops.forEach(function (stop) { stop(); });
        stops.length = 0;
      };

      // The three small dials: same scale, same cascade as the standard meter.
      Object.keys(miniScores).forEach(key => {
        const needle = card.querySelector('[data-vm-needle="' + key + '"]');
        if (!needle) return;

        const settings = VM_NEEDLE_SETTINGS[key];
        const baseAngle = Number(needle.getAttribute('data-vm-base-angle'));

        const score = miniScores[key];
        const wholeScore = Math.floor(score);
        const fraction = score - wholeScore;
        const nextMark = Math.min(10, wholeScore + 1);

        const targetPointerAngle =
          VM_MINI_SCALE_ANGLES[wholeScore] +
          (VM_MINI_SCALE_ANGLES[nextMark] - VM_MINI_SCALE_ANGLES[wholeScore]) * fraction;

        stops.push(animateSvgNeedle(
          needle, 0, targetPointerAngle - baseAngle,
          settings.settle, settings.wiggle,
          settings.delay, settings.idleDuration,
          VM_CAMINO.miniPivot[0], VM_CAMINO.miniPivot[1]
        ));
      });

      // Snore score: takes the timing slot the activities dial has on the standard meter.
      const snoreNeedle = card.querySelector('[data-vm-needle="snore"]');
      if (snoreNeedle) {
        const settings = VM_NEEDLE_SETTINGS.activities;
        const baseAngle = Number(snoreNeedle.getAttribute('data-vm-base-angle'));

        stops.push(animateSvgNeedle(
          snoreNeedle, 0, pointerAt(VM_CAMINO.snoreFrom, VM_CAMINO.snoreTo, snoreScore) - baseAngle,
          settings.settle, settings.wiggle,
          settings.delay, settings.idleDuration,
          VM_CAMINO.snorePivot[0], VM_CAMINO.snorePivot[1]
        ));
      }

      // Sociability: the big needle.
      const mainNeedle = card.querySelector('[data-vm-needle="sociability"]');
      if (mainNeedle) {
        const baseAngle = Number(mainNeedle.getAttribute('data-vm-base-angle'));

        stops.push(animateSvgNeedle(
          mainNeedle, mainStart,
          pointerAt(VM_CAMINO.mainFrom, VM_CAMINO.mainTo, sociabilityScore) - baseAngle,
          VM_SWEEP_MS, 0, 0, 0,
          VM_CAMINO.mainPivot[0], VM_CAMINO.mainPivot[1]
        ));
      }
    };

    card.vmStartOdometer = function () {
      if (card.dataset.vmStarted === 'true') return;
      card.dataset.vmStarted = 'true';

      if (!steps) return;

      const duration = VM_SWEEP_MS * 0.75;
      const startTime = performance.now();

      function frame(now) {
        const progress = Math.min(1, (now - startTime) / duration);
        setReelPosition(steps * progress);
        if (progress < 1) requestAnimationFrame(frame);
      }

      requestAnimationFrame(frame);
    };
  }

  function initialise() {
    const cards = document.querySelectorAll('.vm-vibe-meter-card');

    cards.forEach((card, index) => buildMeter(card, index));

    if (!('IntersectionObserver' in window)) {
      cards.forEach(card => {
        card.classList.add('vm-in-view');
        if (card.vmStartAnimations) card.vmStartAnimations();
        if (card.vmStartOdometer) card.vmStartOdometer();
      });
      return;
    }

    const viewportHeight =
      window.innerHeight || document.documentElement.clientHeight;

    // The central 30% of the screen, calculated in pixels.
    const margin = Math.round(viewportHeight * 0.35);

    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;

        entry.target.classList.add('vm-in-view');

        if (entry.target.vmStartAnimations) {
          entry.target.vmStartAnimations();
        }

        if (entry.target.vmStartOdometer) {
          entry.target.vmStartOdometer();
        }

        obs.unobserve(entry.target);
      });
    }, {
      root: null,
      rootMargin: '-' + margin + 'px 0px -' + margin + 'px 0px',
      threshold: 0
    });

    cards.forEach(card => observer.observe(card));
  }

  // Used by the map's vibe meter overlay (bb-vibe-grow.js): builds one meter on a card it creates.
  window.BB_VibeMeter = { build: buildMeter };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialise);
  } else {
    initialise();
  }
})();




/* =====================================
   22. FOOTER CHARACTER ANIMATION
   ===================================== */

/* FOOTER CHARACTER — SINGLE-IMAGE BOUNCE */

document.addEventListener("DOMContentLoaded", function () {

    const character = document.getElementById("footer-character");

    if (!character) return;

    // Respect reduced-motion preferences.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return;
    }

    let hasPlayed = false;

    function checkCharacterPosition() {

        const isMobile = window.innerWidth <= 768;

        if (isMobile) {

            // Mobile: trigger when the character reaches screen centre.
            const rect = character.getBoundingClientRect();
            const triggerPoint = window.innerHeight * 0.5;

            const reachedTrigger =
                rect.top <= triggerPoint &&
                rect.bottom >= triggerPoint;

            if (rect.bottom < 0 || rect.top > window.innerHeight) {
                hasPlayed = false;
            }

            if (reachedTrigger && !hasPlayed) {
                hasPlayed = true;
                character.classList.remove("is-performing");
                void character.offsetWidth;
                character.classList.add("is-performing");
            }

        } else {

            // Desktop: trigger only at the absolute bottom of the page.
            const atBottom =
                window.innerHeight + window.scrollY >=
                document.documentElement.scrollHeight - 2;

            if (atBottom && !hasPlayed) {
                hasPlayed = true;
                character.classList.remove("is-performing");
                void character.offsetWidth;
                character.classList.add("is-performing");
            }

            // Reset once the user scrolls up from the bottom.
            if (!atBottom) {
                hasPlayed = false;
            }
        }
    }

    window.addEventListener("scroll", checkCharacterPosition, {
        passive: true
    });

    window.addEventListener("resize", checkCharacterPosition);

    checkCharacterPosition();

});


/* =====================================
   23. YOUTUBE EMBED
   ===================================== */



/* === Backpackers Bible: lazy-load YouTube iframe on click === */

document.addEventListener('click', function (event) {

  var btn = event.target.closest('.bb-video-facade');

  if (!btn) return;

  var id = btn.getAttribute('data-video-id');

  if (!id) return;

  var iframe = document.createElement('iframe');

  iframe.className = 'bb-video-iframe';

  iframe.setAttribute('src',
    'https://www.youtube-nocookie.com/embed/' +
    encodeURIComponent(id) +
    '?autoplay=1&rel=0'
  );

  iframe.setAttribute('title',
    btn.getAttribute('aria-label') || 'Hostel video tour'
  );

  iframe.setAttribute('allow',
    'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'
  );

  iframe.setAttribute('referrerpolicy',
    'strict-origin-when-cross-origin'
  );

  iframe.setAttribute('allowfullscreen', '');

  btn.replaceWith(iframe);

});

/* >>> bb-menus:start */
(function () {
    var bar = document.getElementById('quick-jump-menu');
    if (!bar) return;
    function on() { document.documentElement.classList.add('bb-menus-on'); }
    // The bar gets .is-hidden on scroll down. Both menus are then off screen,
    // so releasing the hold causes no jump, and they slide in on scroll up.
    new MutationObserver(function (m, obs) {
        if (bar.classList.contains('is-hidden')) { on(); obs.disconnect(); }
    }).observe(bar, { attributes: true, attributeFilter: ['class'] });
    // A page too short to scroll must still show its menus
    window.addEventListener('load', function () {
        if (document.documentElement.scrollHeight - window.innerHeight < 200) on();
    });
})();
/* <<< bb-menus:end */
