/* Titik masuk. Tablet & mobile (html.is-gate, diset di <head>) hanya memuat layar "desktop only" */
import gate from './ui/gate.js';

gate();
if (!document.documentElement.classList.contains('is-gate')) import('./page.js');
