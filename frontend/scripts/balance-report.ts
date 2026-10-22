// Prints how the bot does on each route of each level, from a fresh account to a maxed one.
// Run: npm run balance
import { runHeadless, simulateCampaign } from '../src/game/autoplay';
import { balance } from '../src/game/balance';
import { allRoutes, levels, routeLength } from '../src/game/levels';
import { applyUpgrades } from '../src/game/progression';
import { PROFILES } from '../src/game/profiles';

console.log('Columnas: idle = sin acciones · el resto = bot greedy con el perfil de mejoras indicado');
for (const level of levels) {
  console.log(`\n${level.name}`);
  for (const route of (level.mode === 'boss' ? [[]] : allRoutes(level))) {
    const idle = runHeadless(level, 'idle', { seed: 1 }, route);
    const cells = [`idle ${idle.outcome === 'victory' ? 'gana' : '  - '}`];
    let earned = 0;
    for (const [name, p] of Object.entries(PROFILES)) {
      const r = runHeadless(level, 'greedy', { seed: 1, balance: applyUpgrades(balance, p), deck: p.deck }, route);
      if (name === 'nuevo') earned = r.earned;
      cells.push(`${name} ${r.outcome === 'victory' ? String(r.hpLeft).padStart(4) : '  - '}`);
    }
    const len = routeLength(level, route);
    console.log(`  ${(level.mode === 'boss' ? 'Arena Gorilón (esquiva activa)' : route.join('→')).padEnd(36)} ${String(len).padStart(3)}t  ${cells.join('  ')}  ganado $${earned}`);
  }
}
console.log('\nNúmero = vida al llegar · "-" = pierde');

const campaigns = Array.from({ length: 50 }, (_, i) => simulateCampaign(i + 1));
const done = campaigns.filter((c) => c.finished);
const avg = (xs: number[]) => (xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length)).toFixed(1);
console.log(`\nCampaña (bot que compra lo más barato, 50 semillas): termina ${done.length}/50`);
levels.forEach((l, i) => console.log(`  partidas hasta pasar ${l.name}: ${avg(done.map((c) => c.runsToClear[i]))}`));
