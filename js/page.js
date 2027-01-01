/* Halaman desktop. Urutan penting: kunci scroll & pin dipasang dari atas ke bawah halaman */
import loader from './sections/loader.js';
import podium from './sections/podium.js';
import racesCard from './sections/races-card.js';
import navbar from './ui/navbar.js';
import hero from './sections/hero.js';
import statement from './sections/statement.js';
import tracks from './sections/podium-tracks.js';
import nextRaces from './sections/next-races.js';
import anatomy from './sections/anatomy.js';
import teams from './sections/teams.js';
import steering from './sections/steering.js';
import aero from './sections/aero.js';
import driven from './sections/driven.js';
import footer from './sections/footer.js';
import menu from './ui/menu.js';
import newsletter from './ui/newsletter.js';
import textLinks from './ui/text-links.js';

for (const init of [loader, podium, racesCard, navbar, hero, statement, tracks, nextRaces, anatomy, teams, steering, aero, driven, footer, menu, newsletter, textLinks]) {
  try { init(); } catch (e) { reportError(e); }   // satu bagian gagal: bagian lain tetap jalan
}
