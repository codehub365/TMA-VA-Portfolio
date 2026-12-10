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
  link.addEventListener('click', (event) => {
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

// Close a dialog only when the click lands outside its visible bounds.
function onBackdropClick(dialog, close = () => dialog.close()) {
  dialog.addEventListener('click', (event) => {
    const bounds = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < bounds.left || event.clientX > bounds.right
        || event.clientY < bounds.top || event.clientY > bounds.bottom)) close();
  });
}
const bootcampProjectsDialog = document.querySelector('#bootcamp-projects-dialog');
const bootcampProjectsTrigger = document.querySelector('#view-bootcamp-projects');
bootcampProjectsTrigger.addEventListener('click', () => bootcampProjectsDialog.showModal());
onBackdropClick(bootcampProjectsDialog);
bootcampProjectsDialog.addEventListener('close', () => bootcampProjectsTrigger.focus({ preventScroll: true }));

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

onBackdropClick(resumeDialog);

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
onBackdropClick(caseStudy, closeCaseStudy);

const vaProjects = document.querySelector('#va-projects-dialog');
const vaProjectsTrigger = document.querySelector('#view-va-projects');
let vaProjectsOverflow = '';
vaProjectsTrigger.addEventListener('click', () => {
  vaProjectsOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  vaProjects.showModal();
  vaProjects.scrollTop = 0;
});
vaProjects.addEventListener('close', () => {
  document.body.style.overflow = vaProjectsOverflow;
  vaProjectsTrigger.focus({ preventScroll: true });
});
document.querySelector('#close-va-projects').addEventListener('click', () => vaProjects.close());
onBackdropClick(vaProjects);

// One shared screenshot list powers the carousel and native modal dialog.
let shots = [...document.querySelectorAll('#servitech-case-study .servitech-shot')];
const originalShots = shots;
const calendarShots = [...document.querySelectorAll('.calendar-shot')];
let statusElement = document.querySelector('#gallery-status');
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
  statusElement.textContent = `${activeShot + 1} / ${shots.length} · ${shots[activeShot].querySelector('img').alt}`;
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
  selectServitech();
  activeShot = wrapShot(activeShot - 1);
  renderGallery();
});
document.querySelector('#gallery-next').addEventListener('click', () => {
  selectServitech();
  activeShot = wrapShot(activeShot + 1);
  renderGallery();
});
originalShots.forEach((shot, index) => shot.addEventListener('click', () => {
  selectServitech();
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

// Reuse the case study carousel and viewer for the calendar project.
const calendarDialog = document.querySelector('#calendar-project-dialog');
const calendarTrigger = document.querySelector('#view-calendar-project');
let calendarIndex = 0;
let servitechIndex = activeShot;
function selectServitech() {
  if (shots !== originalShots) {
    shots = originalShots;
    statusElement = document.querySelector('#gallery-status');
    activeShot = servitechIndex;
  }
}
function selectCalendar() {
  if (shots !== calendarShots) servitechIndex = activeShot;
  shots = calendarShots;
  statusElement = document.querySelector('#calendar-status');
  activeShot = calendarIndex;
}
calendarTrigger.addEventListener('click', () => {
  selectCalendar();
  renderGallery();
  calendarDialog.showModal();
  calendarDialog.scrollTop = 0;
});
document.querySelector('#close-calendar-project').addEventListener('click', () => calendarDialog.close());
calendarDialog.addEventListener('close', () => {
  selectServitech();
  calendarTrigger.focus({ preventScroll: true });
});
onBackdropClick(calendarDialog);
function moveCalendar(direction) {
  selectCalendar();
  calendarIndex = wrapShot(calendarIndex + direction);
  activeShot = calendarIndex;
  renderGallery();
}
document.querySelector('#calendar-prev').addEventListener('click', () => moveCalendar(-1));
document.querySelector('#calendar-next').addEventListener('click', () => moveCalendar(1));
calendarShots.forEach((shot, index) => shot.addEventListener('click', () => {
  if (index !== calendarIndex) { calendarIndex = index; selectCalendar(); renderGallery(); return; }
  selectCalendar();
  returnFocus = shot;
  savedOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  lightbox.showModal();
  showScreenshot(index);
}));
// CRM shares the existing gallery renderer and full-size screenshot viewer.
const crmDialog = document.querySelector('#crm-project-dialog');
const crmTrigger = document.querySelector('#view-crm-project');
const crmShots = [...document.querySelectorAll('.crm-shot')];
let crmIndex = 0;
function selectCrm() {
  if (shots === originalShots) servitechIndex = activeShot;
  shots = crmShots;
  statusElement = document.querySelector('#crm-status');
  activeShot = crmIndex;
}
crmTrigger.addEventListener('click', () => {
  crmIndex = 0;
  selectCrm();
  renderGallery();
  crmDialog.showModal();
  crmDialog.scrollTop = 0;
});
document.querySelector('#close-crm-project').addEventListener('click', () => crmDialog.close());
crmDialog.addEventListener('close', () => {
  selectServitech();
  crmTrigger.focus({ preventScroll: true });
});
onBackdropClick(crmDialog);
function moveCrm(direction) {
  selectCrm();
  crmIndex = wrapShot(crmIndex + direction);
  activeShot = crmIndex;
  renderGallery();
}
document.querySelector('#crm-prev').addEventListener('click', () => moveCrm(-1));
document.querySelector('#crm-next').addEventListener('click', () => moveCrm(1));
crmShots.forEach((shot, index) => shot.addEventListener('click', () => {
  if (index !== crmIndex) { crmIndex = index; selectCrm(); renderGallery(); return; }
  selectCrm();
  returnFocus = shot;
  savedOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  lightbox.showModal();
  showScreenshot(index);
}));
const leadDialog = document.querySelector('#lead-project-dialog');
const leadTrigger = document.querySelector('#view-lead-project');
const leadPreview = leadDialog.querySelector('.lead-sheet-preview');
leadTrigger.addEventListener('click', () => {
  if (!leadPreview.src) leadPreview.src = leadPreview.dataset.src;
  leadDialog.showModal();
  leadDialog.scrollTop = 0;
});
document.querySelector('#close-lead-project').addEventListener('click', () => leadDialog.close());
leadDialog.addEventListener('close', () => leadTrigger.focus({ preventScroll: true }));
onBackdropClick(leadDialog);
const financialDialog = document.querySelector('#financial-project-dialog');
const financialTrigger = document.querySelector('#view-financial-project');
const invoiceViewer = document.querySelector('#invoice-viewer');
const invoicePreview = document.querySelector('#invoice-preview');
const invoicePreviewButton = document.querySelector('#invoice-preview-button');
const invoiceOpen = document.querySelector('#invoice-open');
function markInvoiceUnavailable() {
  invoicePreviewButton.hidden = true;
  document.querySelector('#invoice-unavailable').hidden = false;
  invoiceOpen.disabled = true;
}
invoicePreview.addEventListener('error', markInvoiceUnavailable);
if (invoicePreview.complete && !invoicePreview.naturalWidth) markInvoiceUnavailable();
financialTrigger.addEventListener('click', () => {
  financialDialog.querySelectorAll('iframe[data-src]').forEach((frame) => { if (!frame.src) frame.src = frame.dataset.src; });
  financialDialog.showModal();
  financialDialog.scrollTop = 0;
});
document.querySelector('#close-financial-project').addEventListener('click', () => financialDialog.close());
financialDialog.addEventListener('close', () => financialTrigger.focus({ preventScroll: true }));
onBackdropClick(financialDialog);
let invoiceOpener;
function openInvoice(event) { invoiceOpener = event.currentTarget; invoiceViewer.showModal(); }
invoicePreviewButton.addEventListener('click', openInvoice);
invoiceOpen.addEventListener('click', openInvoice);
document.querySelector('#close-invoice-viewer').addEventListener('click', () => invoiceViewer.close());
invoiceViewer.addEventListener('close', () => invoiceOpener?.focus({ preventScroll: true }));
const socialDialog = document.querySelector('#social-project-dialog');
const socialTrigger = document.querySelector('#view-social-project');
const socialShots = [...document.querySelectorAll('.social-shot')];
let socialIndex = 0;
function selectSocial() {
  if (shots === originalShots) servitechIndex = activeShot;
  shots = socialShots;
  statusElement = document.querySelector('#social-status');
  activeShot = socialIndex;
}
socialTrigger.addEventListener('click', () => {
  socialIndex = 0;
  selectSocial();
  renderGallery();
  socialDialog.showModal();
  socialDialog.scrollTop = 0;
});
document.querySelector('#close-social-project').addEventListener('click', () => socialDialog.close());
socialDialog.addEventListener('close', () => {
  selectServitech();
  socialTrigger.focus({ preventScroll: true });
});
onBackdropClick(socialDialog);
function moveSocial(direction) {
  selectSocial();
  socialIndex = wrapShot(socialIndex + direction);
  activeShot = socialIndex;
  renderGallery();
}
document.querySelector('#social-prev').addEventListener('click', () => moveSocial(-1));
document.querySelector('#social-next').addEventListener('click', () => moveSocial(1));
socialShots.forEach((shot, index) => shot.addEventListener('click', () => {
  if (index !== socialIndex) { socialIndex = index; selectSocial(); renderGallery(); return; }
  selectSocial();
  returnFocus = shot;
  savedOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  lightbox.showModal();
  showScreenshot(index);
}));
const featuredDialog = document.querySelector('#featured-projects-dialog');
const featuredTrigger = document.querySelector('#view-featured-projects');
let featuredOverflow = '';
let featuredOpener = featuredTrigger;
function openFeaturedProjects(opener) {
  featuredOpener = opener;
  featuredOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  featuredDialog.showModal();
  featuredDialog.scrollTop = 0;
}
featuredTrigger.addEventListener('click', () => openFeaturedProjects(featuredTrigger));
document.querySelector('#close-featured-projects').addEventListener('click', () => featuredDialog.close());
featuredDialog.addEventListener('close', () => {
  document.body.style.overflow = featuredOverflow;
  featuredOpener.focus({ preventScroll: true });
});
onBackdropClick(featuredDialog);
