import { balance } from '../src/game/balance';
import { allRoutes, distance, levels, outgoing } from '../src/game/levels';
import { applyUpgrades } from '../src/game/progression';
import { PROFILES } from '../src/game/profiles';
import { greedyTurn } from '../src/game/autoplay';
import { chooseBranch, createSim, step } from '../src/game/sim';

const report=levels.filter(level=>level.mode!=='boss').map(level=>{
 const routes=allRoutes(level).map(route=>{
  const s=createSim(level,{seed:1,balance:applyUpgrades(balance,PROFILES.medio),deck:PROFILES.medio.deck});
  for(let i=0;i<route.length-1;i++)if(outgoing(level,route[i]).length>1)chooseBranch(s,route[i],route[i+1]);
  let idle=0,maxIdle=0,combat=0;
  while(s.outcome==='playing'&&s.timeMs<600000){
   greedyTurn(s);step(s,100);
   const hasTarget=s.defenders.some(d=>d.alive&&d.revealed&&distance(d.pos,s.bus.pos)<=s.balance.bus.basicAttack.rangeTiles);
   if(hasTarget){combat+=100;idle=0;}else{idle+=100;maxIdle=Math.max(maxIdle,idle);}
   s.events=[];
  }
  return {route:route.join('→'),outcome:s.outcome,timeMs:s.timeMs,hp:Math.round(s.bus.hp),combatFraction:Number((combat/s.timeMs).toFixed(3)),maxIdleMs:maxIdle};
 });
 return {id:level.id,defenders:level.defenders.length,routes};
});
console.log(JSON.stringify(report,null,2));
