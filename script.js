/* ============================================================
   SeoHQ — interactions
   ============================================================ */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- Lenis smooth scroll ---- */
  var lenis = null;
  if (!reduced && window.Lenis) {
    var navH = parseInt(
      getComputedStyle(document.documentElement).getPropertyValue('--nav-h'), 10
    ) || 90;

    lenis = new Lenis({
      duration: 1.05,
      easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
      smoothWheel: true,
      // touch keeps native momentum — smoothing it makes phones feel laggy
      syncTouch: false,
      autoRaf: true,
      // in-page links routed through Lenis, offset to clear the sticky header
      anchors: { offset: -(navH + 10) }
    });
  } else {
    // no Lenis: give the browser back its own smooth anchor scrolling
    document.documentElement.style.scrollBehavior = reduced ? 'auto' : 'smooth';
  }

  /* ---- scroll reveal ---- */
  var revealables = document.querySelectorAll('.reveal');
  if (reduced || !('IntersectionObserver' in window)) {
    revealables.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    revealables.forEach(function (el) { io.observe(el); });
  }

  /* ---- hero background video ---- */
  var hero = document.querySelector('.hero-video');
  if (hero) {
    if (reduced) {
      hero.pause();
      hero.removeAttribute('autoplay');
    } else {
      // iOS low-power mode rejects autoplay; the poster frame stays up, so
      // swallow the rejection rather than letting it surface as an error
      var started = hero.play();
      if (started && typeof started.catch === 'function') started.catch(function () {});

      // don't burn cycles decoding a video nobody is looking at
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              var r = hero.play();
              if (r && typeof r.catch === 'function') r.catch(function () {});
            } else {
              hero.pause();
            }
          });
        }, { threshold: 0 }).observe(hero);
      }
    }
  }

  /* ---- mobile menu ---- */
  var toggle = document.querySelector('.nav-toggle');
  var menu = document.getElementById('mobile-menu');
  if (toggle && menu) {
    var scrollY = 0;

    var setMenu = function (open) {
      menu.classList.toggle('is-open', open);
      toggle.classList.toggle('is-active', open);
      // keeps the header (and so the close button) pinned while scrolling is locked
      document.documentElement.classList.toggle('menu-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      // inert keeps the closed panel out of the tab order and a11y tree
      if (open) { menu.removeAttribute('inert'); } else { menu.setAttribute('inert', ''); }

      // Lock the page behind the overlay.
      // With Lenis, stop() plus its .lenis-stopped{overflow:clip} rule holds
      // the page without touching the body, so the scroll position is never
      // lost and there is nothing to restore. Pinning the body as well fought
      // Lenis and dumped the user back at the top on close.
      if (lenis) {
        if (open) { lenis.stop(); } else { lenis.start(); }
      } else if (open) {
        scrollY = window.scrollY;
        document.body.style.position = 'fixed';
        document.body.style.top = -scrollY + 'px';
        document.body.style.width = '100%';
      } else if (document.body.style.position === 'fixed') {
        document.body.style.position = '';
        document.body.style.top = '';
        document.body.style.width = '';
        window.scrollTo(0, scrollY);
      }
    };

    toggle.addEventListener('click', function () {
      setMenu(!menu.classList.contains('is-open'));
    });

    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('is-open')) {
        setMenu(false);
        toggle.focus();
      }
    });

    // a menu left open while rotating/resizing to desktop would strand the lock
    window.addEventListener('resize', function () {
      if (window.innerWidth > 1024 && menu.classList.contains('is-open')) setMenu(false);
    });
  }

  /* ---- testimonial carousel ---- */
  var rail = document.getElementById('quotes');
  if (rail) {
    document.querySelectorAll('.qbtn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var card = rail.querySelector('.quote');
        if (!card) return;
        var step = card.getBoundingClientRect().width + 18;
        rail.scrollBy({
          left: step * Number(btn.dataset.dir),
          behavior: reduced ? 'auto' : 'smooth'
        });
      });
    });
  }

  /* ---- align each card's refraction layer with the real wordmark ----
     Every card holds its own static copy of "Pricing"; it has to sit exactly
     where the real one does, or the refracted image won't line up with the
     sharp text above the cards. */
  var priceWord = document.querySelector('.price-word');
  var glassCopies = document.querySelectorAll('.tier-glass span');

  var alignGlass = function () {
    if (!priceWord || !glassCopies.length) return;
    if (getComputedStyle(document.querySelector('.tier-glass')).display === 'none') return;
    var w = priceWord.getBoundingClientRect();
    var size = getComputedStyle(priceWord).fontSize;
    glassCopies.forEach(function (copy) {
      var card = copy.parentElement.getBoundingClientRect();
      copy.style.fontSize = size;
      copy.style.left = (w.left - card.left) + 'px';
      copy.style.top = (w.top - card.top) + 'px';
    });
  };

  alignGlass();
  // fonts change the wordmark's metrics; reveals translate it 22px on entry
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(alignGlass);
  setTimeout(alignGlass, 1500);

  var alignTimer;
  window.addEventListener('resize', function () {
    clearTimeout(alignTimer);
    alignTimer = setTimeout(alignGlass, 120);
  });

  /* ---- monthly / yearly billing toggle ---- */
  var billing = document.getElementById('billing-switch');
  if (billing) {
    var prices = document.querySelectorAll('.tier-price b');
    var label = document.querySelector('.billing-label');

    var setBilling = function (yearly) {
      billing.setAttribute('aria-checked', String(yearly));
      // yearly shows the monthly-equivalent rate, so the "/mo" suffix stands
      prices.forEach(function (el) {
        el.textContent = yearly ? el.dataset.yearly : el.dataset.monthly;
      });
    };

    billing.addEventListener('click', function () {
      setBilling(billing.getAttribute('aria-checked') !== 'true');
    });
    if (label) {
      label.addEventListener('click', function () { billing.click(); });
    }
  }

  /* ---- accordion: one open at a time ---- */
  var items = document.querySelectorAll('.faq-list details');
  items.forEach(function (item) {
    item.addEventListener('toggle', function () {
      if (!item.open) return;
      items.forEach(function (other) {
        if (other !== item) other.open = false;
      });
    });
  });
})();
