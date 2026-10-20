// Prints how each strategy does on each route of each level. Run: npm run balance
import { runHeadless, type Strategy } from '../src/game/autoplay';
import { allRoutes, levels, routeLength } from '../src/game/levels';

const STRATEGIES: Strategy[] = ['idle', 'greedy'];

for (const level of levels) {
  console.log(`\n${level.name}`);
  for (const route of allRoutes(level)) {
    const cells = STRATEGIES.map((strategy) => {
      const r = runHeadless(level, strategy, { seed: 1 }, route);
      const res = r.outcome === 'victory' ? `gana (vida ${r.hpLeft})` : 'pierde';
      return `${strategy} ${res.padEnd(16)}`;
    });
    const len = routeLength(level, route);
    console.log(`  ${route.join('→').padEnd(44)} ${String(len).padStart(3)} tiles  ${cells.join('  ')}`);
  }
}
