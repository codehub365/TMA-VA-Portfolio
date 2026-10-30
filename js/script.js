// Start new visits and refreshes at Home instead of restoring a section anchor.
history.scrollRestoration = 'manual';
if (window.location.hash) {
  history.replaceState(history.state, '', window.location.pathname + window.location.search);
}
window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
window.addEventListener('pageshow', (event) => {
  if (event.persisted) return;
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  updateActiveSection();
}, { once: true });

const header = document.querySelector('.site-header');
const menuToggle = document.querySelector('#menu-toggle');
const navLinks = [...document.querySelectorAll('.nav-links a')];
const sections = navLinks
  .map((link) => document.getElementById(link.hash.slice(1)))
  .filter(Boolean);

let selectionTimer = 0;
let clickedSection = null;

function setActiveSection(id) {
  navLinks.forEach((link) => {
    const active = link.hash === `#${id}`;
    link.classList.toggle('active', active);
    if (active) {
      link.setAttribute('aria-current', 'location');
    } else {
      link.removeAttribute('aria-current');
    }
  });
}

function updateActiveSection() {
  if (clickedSection) return;

  const marker = header.getBoundingClientRect().bottom
    + (window.innerHeight - header.offsetHeight) * 0.3;
  let current = sections[0];

  sections.forEach((section) => {
    if (section.getBoundingClientRect().top <= marker) current = section;
  });

  // A short final section may never reach the marker before scrolling ends.
  if (window.scrollY > 0
      && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
    current = sections[sections.length - 1];
  }

  if (current) setActiveSection(current.id);
}

document.querySelectorAll('.navbar a[href^="#"]').forEach((link) => {
  link.addEventListener('click', () => {
    const target = document.getElementById(link.hash.slice(1));
    if (!target) return;

    menuToggle.checked = false;
    clickedSection = target;
    setActiveSection(target.id);
    window.clearTimeout(selectionTimer);
    // Keep the clicked link highlighted while native smooth scrolling runs.
    selectionTimer = window.setTimeout(() => {
      clickedSection = null;
      updateActiveSection();
    }, 1200);
  });
});

window.addEventListener('scroll', updateActiveSection, { passive: true });
window.addEventListener('resize', updateActiveSection);
window.addEventListener('hashchange', updateActiveSection);
window.addEventListener('load', updateActiveSection);
updateActiveSection();

const resumeDialog = document.querySelector('#resume-dialog');
const downloadResume = document.querySelector('#download-resume');

downloadResume.addEventListener('click', () => {
  const preview = resumeDialog.querySelector('.resume-preview');
  if (!preview.hasAttribute('src')) preview.src = preview.dataset.src;
  resumeDialog.showModal();
});

document.querySelector('#cancel-resume').addEventListener('click', () => {
  resumeDialog.close();
});

resumeDialog.addEventListener('click', (event) => {
  const bounds = resumeDialog.getBoundingClientRect();
  if (event.target === resumeDialog
      && (event.clientX < bounds.left || event.clientX > bounds.right
        || event.clientY < bounds.top || event.clientY > bounds.bottom)) {
    resumeDialog.close();
  }
});

resumeDialog.addEventListener('close', () => {
  downloadResume.focus({ preventScroll: true });
});

const caseStudy = document.querySelector('#servitech-case-study');
const caseStudyTrigger = document.querySelector('#view-case-study');
// Preserve numerical DOM/mobile order while each desktop column stacks naturally.
const caseCards = [...caseStudy.querySelectorAll('.servitech-card')];
const caseCardObserver = new ResizeObserver(() => {
  caseCards.forEach((card) => {
    const height = card.getBoundingClientRect().height;
    if (height) card.style.setProperty('--card-rows', Math.ceil(height + 24));
  });
});
caseCards.forEach((card) => caseCardObserver.observe(card));
let caseStudyOverflow = '';
caseStudyTrigger.addEventListener('click', () => {
  caseStudyOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  caseStudy.showModal();
  caseStudy.scrollTop = 0;
});
function closeCaseStudy() {
  caseStudy.close();
  document.body.style.overflow = caseStudyOverflow;
  caseStudyTrigger.focus({ preventScroll: true });
}
document.querySelector('#close-case-study').addEventListener('click', closeCaseStudy);
caseStudy.addEventListener('cancel', (event) => {
  event.preventDefault();
  closeCaseStudy();
});
caseStudy.addEventListener('click', (event) => {
  const bounds = caseStudy.getBoundingClientRect();
  if (event.target === caseStudy && (event.clientX < bounds.left || event.clientX > bounds.right
      || event.clientY < bounds.top || event.clientY > bounds.bottom)) closeCaseStudy();
});

// One shared screenshot list powers the carousel and native modal dialog.
const shots = [...document.querySelectorAll('.servitech-shot')];
const lightbox = document.querySelector('#servitech-lightbox');
const lightboxImage = document.querySelector('#lightbox-image');
const imageViewport = document.querySelector('.servitech-image-viewport');
const imageCanvas = document.querySelector('.servitech-image-canvas');
const compactGallery = window.matchMedia('(max-width: 767px)');
let activeShot = 1;
let zoom = 1;
let returnFocus = null;
let savedOverflow = '';
const wrapShot = (index) => (index + shots.length) % shots.length;

function renderGallery() {
  const visible = compactGallery.matches
    ? [activeShot]
    : [wrapShot(activeShot - 1), activeShot, wrapShot(activeShot + 1)];
  shots.forEach((shot, index) => {
    shot.hidden = !visible.includes(index);
    shot.style.order = visible.indexOf(index);
    shot.classList.toggle('is-active', index === activeShot);
    if (index === activeShot) shot.setAttribute('aria-current', 'true');
    else shot.removeAttribute('aria-current');
    shot.setAttribute('aria-label', `Enlarge ${shot.querySelector('img').alt}`);
  });
  document.querySelector('#gallery-status').textContent = `${activeShot + 1} / ${shots.length} · ${shots[activeShot].querySelector('img').alt}`;
}

function renderZoom() {
  if (!lightbox.open || !lightboxImage.naturalWidth) return;
  const width = imageViewport.clientWidth;
  const height = imageViewport.clientHeight;
  const fit = Math.min(width / lightboxImage.naturalWidth, height / lightboxImage.naturalHeight, 1);
  const imageWidth = lightboxImage.naturalWidth * fit * zoom;
  const imageHeight = lightboxImage.naturalHeight * fit * zoom;
  imageCanvas.style.width = `${Math.max(width, imageWidth)}px`;
  imageCanvas.style.height = `${Math.max(height, imageHeight)}px`;
  lightboxImage.style.width = `${imageWidth}px`;
  lightboxImage.style.height = `${imageHeight}px`;
  document.querySelector('#lightbox-zoom').textContent = `${Math.round(zoom * 100)}%`;
  document.querySelector('#lightbox-zoom-out').disabled = zoom <= 1;
  document.querySelector('#lightbox-zoom-in').disabled = zoom >= 4;
}

function showScreenshot(index) {
  activeShot = wrapShot(index);
  renderGallery();
  zoom = 1;
  const source = shots[activeShot].querySelector('img');
  lightboxImage.alt = source.alt;
  lightboxImage.src = source.src;
  document.querySelector('#lightbox-caption').textContent = `${activeShot + 1} / ${shots.length} · ${source.alt}`;
  imageViewport.scrollTo(0, 0);
  renderZoom();
}

document.querySelector('#gallery-prev').addEventListener('click', () => {
  activeShot = wrapShot(activeShot - 1);
  renderGallery();
});
document.querySelector('#gallery-next').addEventListener('click', () => {
  activeShot = wrapShot(activeShot + 1);
  renderGallery();
});
shots.forEach((shot, index) => shot.addEventListener('click', () => {
  returnFocus = shot;
  savedOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  lightbox.showModal();
  showScreenshot(index);
}));
document.querySelector('#lightbox-prev').addEventListener('click', () => showScreenshot(activeShot - 1));
document.querySelector('#lightbox-next').addEventListener('click', () => showScreenshot(activeShot + 1));
document.querySelector('#lightbox-close').addEventListener('click', closeLightbox);
document.querySelector('#lightbox-zoom-in').addEventListener('click', () => { zoom = Math.min(4, zoom + .5); renderZoom(); });
document.querySelector('#lightbox-zoom-out').addEventListener('click', () => { zoom = Math.max(1, zoom - .5); renderZoom(); });
document.querySelector('#lightbox-reset').addEventListener('click', () => {
  zoom = 1;
  renderZoom();
  imageViewport.scrollTo(0, 0);
});
lightboxImage.addEventListener('load', renderZoom);
lightbox.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    showScreenshot(activeShot + (event.key === 'ArrowRight' ? 1 : -1));
  }
});
lightbox.addEventListener('click', (event) => {
  if (event.target === lightbox || event.target === imageViewport || event.target === imageCanvas
      || event.target.classList.contains('servitech-lightbox-body')) closeLightbox();
});
function closeLightbox() {
  lightbox.close();
  document.body.style.overflow = savedOverflow;
  // Keep the opener visible even if the visitor browsed to another image.
  activeShot = shots.indexOf(returnFocus);
  renderGallery();
  returnFocus?.focus({ preventScroll: true });
}
lightbox.addEventListener('cancel', (event) => {
  event.preventDefault();
  closeLightbox();
});
compactGallery.addEventListener('change', renderGallery);
new ResizeObserver(renderZoom).observe(imageViewport);
renderGallery();
