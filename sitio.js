'use strict';

const one = (selector, el = document) => el.querySelector(selector);
const all = (selector, el = document) => Array.from(el.querySelectorAll(selector));
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

one('#year').textContent = new Date().getFullYear();

// Navegación móvil
const menu = one('.nav');
const menuButton = one('.menu-button');
const header = one('.header');
menuButton.hidden = false;
function toggleNav(open) {
  menu.classList.toggle('open', open);
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  if (open) one('a', menu).focus({preventScroll:true});
}
menuButton.addEventListener('click', () => toggleNav(!menu.classList.contains('open')));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.classList.contains('open')) {
    toggleNav(false);
    menuButton.focus();
  }
});
document.addEventListener('click', event => {
  if (!header.contains(event.target) || event.target.closest('a')) toggleNav(false);
});
header.addEventListener('focusout', event => {
  if (event.relatedTarget && !header.contains(event.relatedTarget)) toggleNav(false);
});
matchMedia('(max-width: 940px)').addEventListener('change',() => toggleNav(false));

// Cada ejemplo tiene una URL y se puede usar con flechas, Inicio y Fin.
const panels = all('.case');
const tabBar = one('.choices');
const tabs = all('[data-choice]', tabBar);
const mobileTabs = matchMedia('(max-width: 940px)');
const projectMessages = {
  historia: one('#ejemplo-mensaje').textContent,
  agenda: 'Hola, ModoClin. En recepción coordinamos las citas de dos sedes. Queremos ver en un mismo lugar los cambios de horario. ¿Cómo podríamos empezar?',
  seguimiento: 'Hola, ModoClin. Somos un equipo de fisioterapia y queremos comparar la evolución entre sesiones. ¿Cómo podríamos hacerlo?'
};
tabBar.setAttribute('role','tablist');
const setOrientation = () => tabBar.setAttribute('aria-orientation', mobileTabs.matches ? 'horizontal' : 'vertical');
setOrientation();
mobileTabs.addEventListener('change', setOrientation);
function showExample(id, useMessage = true) {
  tabs.forEach((tab, idx) => {
    const selected = id === tab.dataset.choice;
    tab.setAttribute('role','tab');
    tab.setAttribute('aria-controls', panels[idx].id);
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
    panels[idx].hidden = !selected;
    panels[idx].setAttribute('role', 'tabpanel');
    panels[idx].setAttribute('aria-labelledby', tab.id);
    panels[idx].tabIndex = 0;
  });
  if (useMessage) {
    one('#ejemplo-mensaje').textContent = projectMessages[id];
    one('.copy-status').textContent = '';
    one('.copy span').textContent = 'Copiar ejemplo';
  }
}
function readHash() {
  const id = location.hash.slice(1);
  if (panels.some(el => el.id === id)) {
    showExample(id);
    one('#soluciones').scrollIntoView({block:'start',behavior:'instant'});
  }
}
showExample('historia', false);
window.addEventListener('hashchange', readHash);
all('[data-choice]').forEach(link => link.addEventListener('click', event => {
  if(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const id = link.dataset.choice;
  showExample(id);
  if (link.closest('.solution-strip')) {
    one('#soluciones').scrollIntoView({block:'start'});
    one('#op-' + id).focus({preventScroll:true});
  }
  if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
}));
tabBar.addEventListener('keydown', event => {
  const key = event.key;
  if (key === ' ') {event.preventDefault(); event.target.click(); return;}
  if (!['ArrowRight','ArrowDown','ArrowLeft','ArrowUp','Home','End'].includes(key)) return;
  const index = tabs.indexOf(event.target);
  const shift = ['ArrowRight','ArrowDown'].includes(key) ? 1 : -1;
  const next = key === 'Home' ? 0 : key === 'End' ? tabs.length - 1 : (index + shift + tabs.length) % tabs.length;
  event.preventDefault();
  tabs[next].click();
  tabs[next].focus();
});

// Lectura por etapas. En pantallas pequeñas todas las etapas se seleccionan a mano.
const processSection = one('.process');
const steps = all('.step');
const shots = all('.shot');
const pin = matchMedia('(min-width:1000px) and (min-height:670px) and (prefers-reduced-motion:no-preference)');
let activeStep = -1;
function selectStep(index) {
  if(activeStep === index) return;
  activeStep = index;
  steps.forEach((step, n) => {
    const current = n === index;
    one('p', step).hidden = !current;
    const button = one('button', step);
    button.setAttribute('aria-expanded', String(current));
    button.setAttribute('aria-disabled', String(current));
    shots[n].hidden = !current;
    shots[n].classList.toggle('current',current);
  });
}
steps.forEach((step,n) => one('button',step).addEventListener('click', () => {
  if(activeStep === n) return;
  selectStep(n);
  if(pin.matches) {
    const distance = Math.max(0,processSection.offsetHeight - innerHeight);
    window.scrollTo({top:window.scrollY + processSection.getBoundingClientRect().top + distance*n/2, behavior:'instant'});
  }
}));
let queued = false;
function handleScroll() {
  if (queued || !pin.matches) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    const bounds = processSection.getBoundingClientRect();
    if (bounds.top > innerHeight || bounds.bottom < 0) return;
    const phase = -bounds.top / Math.max(1, bounds.height - innerHeight);
    selectStep(phase < .27 ? 0 : phase < .73 ? 1 : 2);
  });
}
window.addEventListener('scroll', handleScroll, {passive:true});
window.addEventListener('resize', handleScroll);
selectStep(0);

// No se transmiten ni se almacenan datos del visitante.
const copy = one('.copy');
copy.hidden = false;
copy.addEventListener('click', async () => {
  const message = one('#ejemplo-mensaje');
  const status = one('.copy-status');
  try {
    await navigator.clipboard.writeText(message.innerText);
    one('span',copy).textContent = 'Ejemplo copiado';
    status.textContent = 'Puedes pegarlo en un mensaje de Instagram.';
  } catch {
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(message);
    selection.removeAllRanges();
    selection.addRange(range);
    status.textContent = 'Usa la opción Copiar de tu dispositivo para guardar el texto seleccionado.';
  }
});
document.documentElement.classList.add('ready');
readHash();
handleScroll();
