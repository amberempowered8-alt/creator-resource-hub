// ============================================
// NAIL TECH TEMPLATE — SCROLL EDITION — site behavior
// Don't touch this file unless you know JS — everything you need to edit lives in index.html and style.css
//
// Your SERVICES, GALLERY, and TESTIMONIALS are kept up to date automatically
// from Airtable — see SETUP-GUIDE.md for the one-time setup. You never paste
// any secret token into this file. (Same sync as before — nothing changed there.)
//
// No animation libraries, no subscriptions: every scroll effect below is
// plain JavaScript + CSS, so the site owner owns 100% of it.
// ============================================

const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (REDUCED_MOTION) document.documentElement.classList.add('reduced-motion');

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));

// ---------- Glitter field in the hero (3 depth layers for parallax) ----------
(function generateSparkles() {
  const field = document.getElementById('sparkle-field');
  if (!field) return;
  const DEPTHS = [0.2, 0.45, 0.8]; // far, middle, near
  const PER_LAYER = 16;
  DEPTHS.forEach(depth => {
    const layer = document.createElement('div');
    layer.className = 'sparkle-layer';
    layer.dataset.depth = depth;
    for (let i = 0; i < PER_LAYER; i++) {
      const dot = document.createElement('div');
      dot.className = 'sparkle';
      const size = (Math.random() * 2 + 1.5) * (0.6 + depth); // nearer = bigger
      dot.style.width = `${size}px`;
      dot.style.height = `${size}px`;
      dot.style.left = `${Math.random() * 100}%`;
      dot.style.top = `${Math.random() * 100}%`;
      dot.style.animationDuration = `${Math.random() * 3 + 2}s`;
      dot.style.animationDelay = `${Math.random() * 4}s`;
      layer.appendChild(dot);
    }
    field.appendChild(layer);
  });
})();

// ---------- Mobile nav toggle ----------
(function mobileNav() {
  const toggle = document.getElementById('nav-toggle');
  const nav = document.getElementById('main-nav');
  if (!toggle || !nav) return;
  toggle.addEventListener('click', () => {
    nav.classList.toggle('nav-open');
  });
  nav.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => nav.classList.remove('nav-open'));
  });
})();

// ---------- Booking form: show a friendly fallback until the real Airtable link is pasted in ----------
(function checkBookingEmbed() {
  const iframe = document.getElementById('booking-form-embed');
  const fallback = document.getElementById('booking-fallback');
  if (!iframe || !fallback) return;
  if (iframe.getAttribute('src') === 'YOUR_AIRTABLE_FORM_LINK' || !iframe.getAttribute('src')) {
    iframe.style.display = 'none';
    fallback.style.display = 'block';
  }
})();

// ---------- Smooth scroll for on-page anchor links ----------
document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener('click', function (e) {
    const targetId = this.getAttribute('href');
    if (targetId.length > 1) {
      const target = document.querySelector(targetId);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: REDUCED_MOTION ? 'auto' : 'smooth', block: 'start' });
      }
    }
  });
});

// ---------- Scroll reveal: things fade/slide in as they enter the screen ----------
const revealObserver = (!REDUCED_MOTION && 'IntersectionObserver' in window)
  ? new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' })
  : null;

function observeReveals(root = document) {
  root.querySelectorAll('.reveal:not(.in)').forEach(el => {
    if (revealObserver) revealObserver.observe(el);
    else el.classList.add('in');
  });
}

// ---------- Scroll engine: one smooth loop drives every scroll effect ----------
const els = {
  bar: document.getElementById('scroll-progress-bar'),
  header: document.getElementById('site-header'),
  hero: document.getElementById('hero'),
  heroInner: document.getElementById('hero-inner'),
  anatomy: document.getElementById('anatomy'),
  steps: Array.from(document.querySelectorAll('.anatomy .step')),
  dots: Array.from(document.querySelectorAll('#step-dots span')),
  gallery: document.getElementById('gallery'),
  track: document.getElementById('gallery-grid'),
};

// How far (0 → 1) the visitor has scrolled through a tall "pinned" section
function sectionProgress(el) {
  const rect = el.getBoundingClientRect();
  const travel = rect.height - window.innerHeight;
  if (travel <= 0) return rect.top <= 0 ? 1 : 0;
  return clamp(-rect.top / travel);
}

function updateHero(scrollY) {
  if (!els.hero || !els.heroInner) return;
  const p = clamp(scrollY / els.hero.offsetHeight);
  if (p >= 1) return; // hero is off screen — skip the work
  els.heroInner.style.transform = `translate3d(0, ${p * 90}px, 0) scale(${1 - p * 0.06})`;
  els.heroInner.style.opacity = String(clamp(1 - p * 1.15));
  document.querySelectorAll('.sparkle-layer').forEach(layer => {
    layer.style.transform = `translate3d(0, ${-scrollY * layer.dataset.depth * 0.7}px, 0)`;
  });
}

const ANATOMY_STAGES = ['prep', 'base', 'color', 'art', 'gloss'];
let lastActiveStep = -1;
function updateAnatomy() {
  if (!els.anatomy) return;
  // finish building a little before the end so the finished nail lingers on screen
  const p = clamp(sectionProgress(els.anatomy) / 0.9);
  ANATOMY_STAGES.forEach((name, i) => {
    els.anatomy.style.setProperty(`--s-${name}`, clamp((p - i * 0.2) / 0.2).toFixed(3));
  });
  const active = Math.min(4, Math.floor(p * 5));
  const hint = document.getElementById('nail-hint');
  if (hint) {
    const finished = Math.floor(p * 5 + 0.1);
    const text = finished === 0 ? 'Tap the nail to start your set' : NAIL_HINTS[Math.min(5, finished) - 1];
    if (hint.textContent !== text) hint.textContent = text;
  }
  if (active !== lastActiveStep) {
    els.steps.forEach((step, i) => {
      step.classList.toggle('active', i === active);
      step.classList.toggle('done', i < active);
    });
    els.dots.forEach((dot, i) => dot.classList.toggle('on', i <= active));
    lastActiveStep = active;
  }
}

// ---------- Click or tap to build the nail (scrolling still works too) ----------
const NAIL_HINTS = ['Tap for base coat', 'Tap for color', 'Tap for art', 'Tap for top coat', 'Tap to start over'];
function goToStep(i) {
  const top = els.anatomy.getBoundingClientRect().top + window.scrollY;
  const travel = els.anatomy.offsetHeight - window.innerHeight;
  // stop just before the next step begins, so this one shows finished
  const p = i < 0 ? 0 : (i + 0.97) * 0.2 * 0.9;
  window.scrollTo({ top: top + travel * p, behavior: 'smooth' });
}
(function nailTaps() {
  const nail = document.getElementById('nail-tap');
  if (!nail || !els.anatomy) return;
  if (REDUCED_MOTION) { nail.disabled = true; return; } // the finished set is already showing
  nail.addEventListener('click', () => {
    const p = clamp(sectionProgress(els.anatomy) / 0.9);
    const finished = Math.floor(p * 5 + 0.1); // how many steps are already done
    goToStep(finished >= 5 ? 0 : finished);
  });
  els.steps.forEach((step, i) => {
    const h = step.querySelector('h3');
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'step-btn'; b.textContent = h.textContent;
    b.addEventListener('click', () => goToStep(i));
    h.textContent = ''; h.appendChild(b);
  });
})();

let galleryTravel = 0;
function sizeGallery() {
  if (!els.gallery || !els.track) return;
  els.track.style.transform = '';
  const travel = els.track.scrollWidth - window.innerWidth;
  if (REDUCED_MOTION || travel <= 0) {
    els.gallery.classList.add('no-pin');
    els.gallery.style.height = '';
    galleryTravel = 0;
    return;
  }
  els.gallery.classList.remove('no-pin');
  galleryTravel = travel;
  els.gallery.style.height = `${window.innerHeight + travel}px`;
}
function updateGallery() {
  if (!galleryTravel) return;
  const p = sectionProgress(els.gallery);
  els.track.style.transform = `translate3d(${-p * galleryTravel}px, 0, 0)`;
}

function updateStack() {
  const cards = Array.from(document.querySelectorAll('.testimonial-card'));
  cards.forEach((card, i) => {
    const next = cards[i + 1];
    if (!next) { card.style.transform = ''; return; }
    const gap = next.getBoundingClientRect().top - card.getBoundingClientRect().top;
    const covered = clamp(1 - gap / (window.innerHeight * 0.6));
    card.style.transform = `scale(${1 - covered * 0.06})`;
  });
}

let ticking = false;
function update() {
  ticking = false;
  const scrollY = window.scrollY;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  if (els.bar) els.bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  if (els.header) els.header.classList.toggle('scrolled', scrollY > 20);
  if (REDUCED_MOTION) return;
  updateHero(scrollY);
  updateAnatomy();
  updateGallery();
  updateStack();
}
function requestUpdate() {
  if (!ticking) { ticking = true; requestAnimationFrame(update); }
}

window.addEventListener('scroll', requestUpdate, { passive: true });
let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => { sizeGallery(); requestUpdate(); }, 150);
});
window.addEventListener('load', () => { sizeGallery(); requestUpdate(); }); // fonts/images can change widths

// ---------- Glitter cursor trail (desktop mouse only) ----------
(function glitterTrail() {
  if (REDUCED_MOTION || !window.matchMedia('(pointer: fine)').matches) return;
  let last = 0;
  window.addEventListener('pointermove', e => {
    const now = performance.now();
    if (now - last < 45) return;
    last = now;
    const s = document.createElement('span');
    s.className = 'cursor-sparkle';
    s.style.left = `${e.clientX}px`;
    s.style.top = `${e.clientY}px`;
    s.style.setProperty('--dx', `${Math.random() * 30 - 15}px`);
    s.style.setProperty('--dy', `${Math.random() * 30 + 10}px`);
    document.body.appendChild(s);
    s.addEventListener('animationend', () => s.remove());
  }, { passive: true });
})();

// ---------- Helpers ----------
function escapeHTML(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Reads one of the synced data files (data/services.json, etc.).
 * PREVIEW_DATA is only used by the single-file demo preview — on the real
 * site it doesn't exist, so the live Airtable-synced files are always used.
 */
async function loadData(name) {
  if (window.PREVIEW_DATA && window.PREVIEW_DATA[name]) {
    return { ok: true, data: window.PREVIEW_DATA[name] };
  }
  const response = await fetch(`data/${name}.json`, { cache: 'no-store' });
  if (!response.ok) return { ok: false };
  return { ok: true, data: await response.json() };
}

/**
 * Loads your Services grid from data/services.json — a plain data file that
 * a scheduled GitHub Action keeps in sync with the "Services" table in your
 * Airtable base. See SETUP-GUIDE.md.
 */
async function renderServices() {
  const grid = document.getElementById('services-grid');
  if (!grid) return;

  try {
    const result = await loadData('services');

    if (!result.ok) {
      grid.innerHTML = `<p class="loading">Your services will appear here once the automatic sync runs for the first time.</p>`;
      return;
    }

    const data = result.data;
    if (!data.records || data.records.length === 0) {
      grid.innerHTML = `<p class="loading">No published services yet. Set a row's Status to "Published" in your Services table to display it here.</p>`;
      return;
    }

    const tilt = [-7, 0, 7];
    grid.innerHTML = data.records.map((record, i) => {
      const fields = record.fields || {};
      const name = escapeHTML(fields['Service Name'] || 'Untitled Service');
      const icon = escapeHTML(fields['Icon'] || '💅');
      const desc = escapeHTML(fields['Description'] || '');
      const price = escapeHTML(fields['Price'] || '');
      const featured = !!fields['Featured'];

      return `
        <div class="service-card reveal${featured ? ' featured' : ''}" style="--delay:${(i % 3) * 0.12}s; --rot:${tilt[i % 3]}deg">
          ${featured ? '<span class="service-badge">Most Requested</span>' : ''}
          <div class="service-icon">${icon}</div>
          <h3>${name}</h3>
          <p>${desc}</p>
          <span class="service-price">${price}</span>
        </div>`;
    }).join('');

    observeReveals(grid);
  } catch (error) {
    console.error('Services load error:', error);
    grid.innerHTML = `<p class="loading">Couldn't load services right now. Check the Actions tab in your GitHub repo for errors.</p>`;
  }
}

/**
 * Loads your Gallery from data/gallery.json — synced from the "Gallery"
 * table in your Airtable base. Photos are saved into this repo by the sync
 * job, so they never depend on Airtable's expiring image links.
 * Until real photos are published, styled placeholder tiles show instead.
 */
const PLACEHOLDER_SETS = ['Chrome French', 'Cat-Eye Galaxy', 'Milky Almond', '3D Charm Set', 'Glazed Donut', 'Hand-Painted Florals'];

function placeholderTiles() {
  return PLACEHOLDER_SETS.map((name, i) => `
    <div class="gallery-tile tile-${i + 1}">
      <span>${name}</span>
      <small>your photo here</small>
    </div>`).join('');
}

async function renderGallery() {
  const grid = document.getElementById('gallery-grid');
  if (!grid) return;

  try {
    const result = await loadData('gallery');
    const records = result.ok && result.data.records ? result.data.records : [];

    if (records.length === 0) {
      grid.innerHTML = placeholderTiles();
    } else {
      grid.innerHTML = records.map((record, i) => {
        const fields = record.fields || {};
        const caption = escapeHTML(fields['Caption'] || '');
        const photo = Array.isArray(fields['Photo']) && fields['Photo'].length > 0 ? fields['Photo'][0] : null;

        if (photo && photo.url) {
          return `
            <div class="gallery-tile has-photo">
              <img src="${escapeHTML(photo.url)}" alt="${caption}" loading="lazy">
              ${caption ? `<span>${caption}</span>` : ''}
            </div>`;
        }
        return `<div class="gallery-tile tile-${(i % 6) + 1}"><span>${caption || 'photo coming soon'}</span></div>`;
      }).join('');
    }
  } catch (error) {
    console.error('Gallery load error:', error);
    grid.innerHTML = placeholderTiles();
  }

  sizeGallery();
  requestUpdate();
  // photos can finish loading later and change the track width
  grid.querySelectorAll('img').forEach(img => img.addEventListener('load', sizeGallery, { once: true }));
}

/**
 * Loads your Testimonials from data/testimonials.json — synced from
 * the "Testimonials" table in your Airtable base the same way Services is.
 */
async function renderTestimonials() {
  const grid = document.getElementById('testimonial-grid');
  if (!grid) return;

  try {
    const result = await loadData('testimonials');

    if (!result.ok) {
      grid.innerHTML = `<p class="loading">Your testimonials will appear here once the automatic sync runs for the first time.</p>`;
      return;
    }

    const data = result.data;
    if (!data.records || data.records.length === 0) {
      grid.innerHTML = `<p class="loading">No published testimonials yet. Set a row's Status to "Published" in your Testimonials table to display it here.</p>`;
      return;
    }

    grid.innerHTML = data.records.map((record, i) => {
      const fields = record.fields || {};
      const quote = escapeHTML(fields['Quote'] || '');
      const name = escapeHTML(fields['Client Name'] || 'A happy client');

      return `
        <div class="testimonial-card" style="--i:${i}">
          <p>${quote}</p>
          <span class="testimonial-name">— ${name}</span>
        </div>`;
    }).join('');

    requestUpdate();
  } catch (error) {
    console.error('Testimonials load error:', error);
    grid.innerHTML = `<p class="loading">Couldn't load testimonials right now. Check the Actions tab in your GitHub repo for errors.</p>`;
  }
}

observeReveals();
sizeGallery();
update();

renderServices();
renderGallery();
renderTestimonials();
