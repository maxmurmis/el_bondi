import Phaser from 'phaser';
import type { Point } from '../game/levels';
import { hasTexture, sprite } from './draw';
import { getTeam } from './store';
import { teamTexture } from './teamPaint';
import { DEPTH } from './theme';

/*
 * One animation per action. Each piece uses its fx_* sprite (see assetSpecs.ts) and falls back
 * to a shape when the PNG is missing. Every action also pops its deck icon over the bus.
 * The simulation applies the effect after `delayMs`: each animation "arrives" at that moment.
 * No text: the player reads what happened from the animation.
 */

export interface FxContext {
  scene: Phaser.Scene;
  /** Bus position on screen when the action was used. */
  bus: Point;
  /** Screen positions of the defenders the action will hit. Can be empty. */
  targets: Point[];
  delayMs: number;
  effectMs?: number;
  /** Real sprites of the affected units, used by jueguitos instead of generic stand-ins. */
  targetArt?: Array<{ point: Point; key: string; frame?: number }>;
}

const D = DEPTH.floating - 10;

export function playActionFx(action: string, ctx: FxContext) {
  badge(ctx.scene, `accion_${action}`, ctx.bus);
  const fx = FX[action];
  if (fx) fx(ctx);
}

type Obj = Phaser.GameObjects.Image | Phaser.GameObjects.Container;

/** The sprite `key` anchored at its feet, or `fallback()` when the PNG is missing. */
function art(scene: Phaser.Scene, key: string, x: number, y: number, fallback: () => Obj, depth = D): Obj {
  return hasTexture(scene, key) ? sprite(scene, key, x, y).setDepth(depth) : fallback();
}

/** The action's deck icon jumps out of the bus and fades, so the player sees what fired. */
function badge(scene: Phaser.Scene, key: string, bus: Point) {
  if (!hasTexture(scene, key)) return;
  const icon = scene.add.image(bus.x, bus.y - 70, key).setDisplaySize(64, 64).setDepth(DEPTH.floating);
  const full = icon.scale;
  icon.setScale(0);
  scene.tweens.chain({
    targets: icon,
    tweens: [
      { scale: full, duration: 220, ease: 'Back.easeOut' },
      { y: bus.y - 120, alpha: 0, delay: 450, duration: 450, ease: 'Cubic.easeIn', onComplete: () => icon.destroy() },
    ],
  });
}

const FX: Record<string, (ctx: FxContext) => void> = {
  bajar_hinchas: (ctx) => {
    const dests = ctx.targets.length ? ctx.targets : around(ctx.bus, 3, 50);
    dests.slice(0, 6).forEach((to, i) => runHincha(ctx.scene, ctx.bus, to, ctx.delayMs, i * 60));
  },

  refuerzos: ({ scene, bus, targets, delayMs }) => {
    const cam = scene.cameras.main;
    const start = { x: cam.worldView.x - 80, y: bus.y + 70 };
    const stop = { x: bus.x - 70, y: bus.y + 50 };
    const key = hasTexture(scene, 'bondi_se_anim') ? 'bondi_se_anim' : hasTexture(scene, 'bondi_se') ? 'bondi_se' : 'fx_camioneta';
    const van = art(scene, key, start.x, start.y + 10, () => camioneta(scene, start.x, start.y));
    if (van instanceof Phaser.GameObjects.Image) {
      const painted = teamTexture(scene, key, getTeam(scene).colores, key.endsWith('_anim') ? 2 : 6);
      if (painted) van.setTexture(painted, key.endsWith('_anim') ? 0 : undefined);
      van.setDisplaySize(van.width * 110 / van.height, 110);
      if (van.texture.frameTotal > 2) {
        let frame = 0;
        const wheels = scene.time.addEvent({ delay: 140, loop: true, callback: () => van.active && van.setFrame(frame++ % 3) });
        van.once(Phaser.GameObjects.Events.DESTROY, () => wheels.remove());
      }
    }
    van.setData('actionFx', 'micro_hinchada');
    const driveMs = delayMs * 0.55;
    scene.tweens.add({ targets: van, x: stop.x, y: stop.y, duration: driveMs, ease: 'Cubic.easeOut' });
    scene.time.delayedCall(driveMs, () => {
      dust(scene, stop.x + 20, stop.y + 6, 6, 0xbcaaa4);
      const dests = targets.length ? targets : around(bus, 4, 70);
      dests.slice(0, 6).forEach((to, i) => runHincha(scene, { x: stop.x, y: stop.y - 10 }, to, delayMs - driveMs, i * 40));
    });
    scene.time.delayedCall(delayMs + 700, () => {
      scene.tweens.add({ targets: van, x: van.x - 900, alpha: 0, duration: 900, ease: 'Cubic.easeIn', onComplete: () => van.destroy() });
    });
  },

  presidente_fifa: ({ scene, bus, targets, delayMs }) => {
    const to = targets[0] ?? { x: bus.x + 60, y: bus.y - 20 };
    const call = scene.add.container(scene.scale.width - 160, -150).setScrollFactor(0).setDepth(DEPTH.hud + 30).setData('actionFx', 'afa_call');
    const frame = scene.add.rectangle(0, 0, 286, 252, 0x17283a).setStrokeStyle(3, 0xe1bb62);
    const header = scene.add.text(-128, -115, 'Presidente de la AFA', { fontSize: '16px', color: '#f3e6c4', fontStyle: 'bold' });
    const status = scene.add.text(-128, 108, '● Llamando…', { fontSize: '13px', color: '#ffd56a' });
    const portrait = hasTexture(scene, 'fx_afa_call')
      ? scene.add.image(0, 5, 'fx_afa_call').setDisplaySize(256, 192)
      : scene.add.image(0, 5, 'accion_presidente_fifa').setDisplaySize(160, 160);
    call.add([frame, portrait, header, status]);
    scene.tweens.add({ targets: call, y: 196, duration: Math.min(220, delayMs * 0.4), ease: 'Back.easeOut' });
    scene.time.delayedCall(delayMs, () => {
      status.setText('● En línea').setColor('#94daaf');
      frame.setStrokeStyle(3, 0x94daaf);
      ring(scene, to.x, to.y, 0xffd54f);
      for (let i = 0; i < 4; i++) papel(scene, to.x, to.y - 20);
    });
    scene.time.delayedCall(Math.max(2400, delayMs + 1000), () => scene.tweens.add({ targets: call, y: -150, alpha: 0, duration: 250, onComplete: () => call.destroy() }));
  },

  coimear_comisario: ({ scene, bus, targets, delayMs }) => {
    const to = targets[0] ?? { x: bus.x + 70, y: bus.y - 30 };
    const sobre = art(scene, 'fx_sobre', bus.x, bus.y - 30, () => {
      const c = scene.add.container(bus.x, bus.y - 30).setDepth(D);
      c.add([scene.add.rectangle(0, 0, 22, 14, 0xfff3e0).setStrokeStyle(1, 0x795548), scene.add.rectangle(0, -9, 14, 5, 0x66bb6a)]);
      return c;
    });
    arc(scene, sobre, bus.x, bus.y - 30, to.x, to.y - 40, delayMs, 90);
    scene.tweens.add({ targets: sobre, angle: 360, duration: delayMs });
    scene.time.delayedCall(delayMs, () => {
      sobre.destroy();
      for (let i = 0; i < 10; i++) billete(scene, to.x, to.y - 40);
      // The comisario pops up beside the defender, pockets the cash and walks off.
      const comisario = art(scene, 'fx_comisario', to.x + 26, to.y + 4, () => gorra(scene, to.x, to.y - 70));
      const y0 = comisario.y;
      comisario.setAlpha(0).setY(y0 + 20);
      scene.tweens.add({ targets: comisario, alpha: 1, y: y0, duration: 250, ease: 'Bounce.easeOut' });
      scene.tweens.add({ targets: comisario, alpha: 0, x: comisario.x + 30, delay: 1800, duration: 500, onComplete: () => comisario.destroy() });
    });
  },

  cortar_luz: ({ scene, bus, targets, delayMs, effectMs = 5000 }) => {
    rayo(scene, bus.x, bus.y - 80, bus.x + 10, bus.y - 20);
    scene.time.delayedCall(delayMs, () => {
      const { width, height } = scene.scale;
      const dark = scene.add.rectangle(0, 0, width, height, 0x050a1a, 0).setOrigin(0).setScrollFactor(0).setDepth(DEPTH.hud - 10);
      scene.tweens.chain({
        targets: dark,
        tweens: [
          { fillAlpha: 0.65, duration: 80 },
          { fillAlpha: 0.2, duration: 70 },
          { fillAlpha: 0.7, duration: 90 },
          { fillAlpha: 0.7, duration: Math.max(0, effectMs - 940) },
          { fillAlpha: 0, duration: 700, onComplete: () => dark.destroy() },
        ],
      });
      for (const t of targets) pregunta(scene, t.x, t.y - 60, 2200);
    });
  },

  jueguitos: ({ scene, bus, targets, targetArt = [], delayMs }) => {
    const x = bus.x + 50;
    const y = bus.y + 30;
    const crackKey = hasTexture(scene, 'fx_crack_anim') ? 'fx_crack_anim' : 'fx_crack';
    const crack = art(scene, crackKey, x, y, () => figura(scene, x, y, 0xffffff, 0xe53935).setScale(1.8));
    if (crack instanceof Phaser.GameObjects.Image && crackKey === 'fx_crack_anim') {
      let frame = 0;
      const poses = scene.time.addEvent({ delay: 180, loop: true, callback: () => { if (crack.active) crack.setFrame(frame++ % 4); } });
      crack.once(Phaser.GameObjects.Events.DESTROY, () => poses.remove());
    }
    const full = crack.scale;
    crack.setScale(0);
    scene.tweens.add({ targets: crack, scale: full, duration: delayMs, ease: 'Back.easeOut' });
    const ballY = y - 19;
    const pelota = art(scene, 'fx_pelota', x + 10, ballY, () => scene.add.container(x + 10, ballY).setDepth(D + 1).add(scene.add.circle(0, 0, 6, 0xffffff).setStrokeStyle(2, 0x000000)), D + 1);
    scene.tweens.add({ targets: pelota, y: ballY - 54, x: x + 26, angle: 360, duration: 180, yoyo: true, repeat: 10, ease: 'Quad.easeOut' });
    scene.time.delayedCall(delayMs, () => {
      for (const t of targets) estrellas(scene, t.x, t.y - 55);
      // Each distracted defender is rendered with its own unit sprite (and fallback only when
      // its art is absent), so the jueguitos effect reads as targeting actual units.
      for (const target of targetArt) {
        const ghost = hasTexture(scene, target.key)
          ? sprite(scene, target.key, target.point.x, target.point.y).setDepth(D + 2).setAlpha(0.76).setTint(0xb8fff8)
          : scene.add.circle(target.point.x, target.point.y - 28, 15, 0x9effd4, 0.8).setDepth(D + 2);
        if (ghost instanceof Phaser.GameObjects.Image && target.frame !== undefined && ghost.texture.frameTotal > target.frame) ghost.setFrame(target.frame);
        scene.tweens.add({ targets: ghost, angle: 7, x: ghost.x + 7, yoyo: true, repeat: 5, duration: 90 });
        scene.tweens.add({ targets: ghost, alpha: 0, delay: 2900, duration: 400, onComplete: () => ghost.destroy() });
      }
    });
    scene.time.delayedCall(4200, () => {
      scene.tweens.add({ targets: [crack, pelota], alpha: 0, duration: 400, onComplete: () => (crack.destroy(), pelota.destroy()) });
    });
  },
};

/* ── building blocks ─────────────────────────────────────────────────────── */

/** A fan: big head, shirt with a diagonal band. */
function figura(scene: Phaser.Scene, x: number, y: number, shirt = 0xffffff, band = 0xe53935) {
  const c = scene.add.container(x, y).setDepth(D);
  c.add([
    scene.add.ellipse(0, 2, 16, 6, 0x000000, 0.3),
    scene.add.rectangle(0, -10, 12, 16, shirt).setStrokeStyle(1, 0x000000),
    scene.add.line(0, 0, -6, -16, 6, -4, band).setLineWidth(3).setOrigin(0),
    scene.add.circle(0, -24, 7, 0xf1c27d).setStrokeStyle(1, 0x000000),
  ]);
  return c;
}

/** A fan jumps off at `from`, runs hopping to `to` in `ms`, fights in a dust cloud, then fades. */
function runHincha(scene: Phaser.Scene, from: Point, to: Point, ms: number, startDelay: number) {
  const h = art(scene, 'fx_hincha', from.x, from.y, () => figura(scene, from.x, from.y, ...teamFigure(scene)));
  if (h instanceof Phaser.GameObjects.Image) {
    // The fan wears the team shirt.
    const key = teamTexture(scene, 'fx_hincha', getTeam(scene).colores, 1);
    if (key) h.setTexture(key);
    h.setFlipX(to.x < from.x);
  }
  h.setAlpha(0);
  scene.tweens.add({ targets: h, alpha: 1, delay: startDelay, duration: 80 });
  scene.tweens.add({ targets: h, x: to.x - 10, y: to.y, delay: startDelay, duration: Math.max(100, ms - startDelay), ease: 'Linear' });
  scene.tweens.add({ targets: h, scaleY: h.scaleY * 0.8, delay: startDelay, duration: 90, yoyo: true, repeat: Math.max(1, Math.floor(ms / 180)) });
  scene.time.delayedCall(ms, () => {
    dust(scene, to.x, to.y - 10, 7, 0xd7ccc8);
    scene.tweens.add({ targets: h, x: h.x - 4, duration: 50, yoyo: true, repeat: 5 });
    scene.tweens.add({ targets: h, alpha: 0, delay: 700, duration: 400, onComplete: () => h.destroy() });
  });
}

function camioneta(scene: Phaser.Scene, x: number, y: number) {
  const c = scene.add.container(x, y).setDepth(D);
  c.add([
    scene.add.ellipse(0, 8, 70, 12, 0x000000, 0.3),
    scene.add.rectangle(0, -10, 64, 22, 0xffffff).setStrokeStyle(2, 0x000000),
    scene.add.rectangle(22, -22, 20, 14, 0xbbdefb).setStrokeStyle(2, 0x000000),
    scene.add.rectangle(-6, -10, 40, 5, 0xe53935),
    scene.add.circle(-20, 2, 7, 0x212121),
    scene.add.circle(20, 2, 7, 0x212121),
    ...[-22, -10, 2].map((dx) => scene.add.circle(dx, -26, 5, 0xf1c27d).setStrokeStyle(1, 0x000000)),
  ]);
  return c;
}

function dust(scene: Phaser.Scene, x: number, y: number, n: number, color: number) {
  for (let i = 0; i < n; i++) {
    const p = scene.add.circle(x + Phaser.Math.Between(-14, 14), y + Phaser.Math.Between(-8, 8), Phaser.Math.Between(6, 11), color, 0.9).setDepth(D + 1);
    scene.tweens.add({ targets: p, scale: 2, alpha: 0, x: p.x + Phaser.Math.Between(-20, 20), y: p.y - Phaser.Math.Between(5, 25), duration: 600, onComplete: () => p.destroy() });
  }
  const stars = scene.add.text(x, y - 18, '✦ ✶ ✦', { fontSize: '14px', color: '#ffeb3b' }).setOrigin(0.5).setDepth(D + 2);
  scene.tweens.add({ targets: stars, angle: 360, alpha: 0, duration: 700, onComplete: () => stars.destroy() });
}

function ring(scene: Phaser.Scene, x: number, y: number, color: number) {
  const r = scene.add.ellipse(x, y, 20, 10).setStrokeStyle(4, color).setDepth(D);
  scene.tweens.add({ targets: r, scaleX: 6, scaleY: 6, alpha: 0, duration: 500, onComplete: () => r.destroy() });
}

function papel(scene: Phaser.Scene, x: number, y: number) {
  const p = scene.add.rectangle(x, y, 10, 13, 0xffffff).setStrokeStyle(1, 0x9e9e9e).setDepth(D + 1);
  scene.tweens.add({
    targets: p,
    x: x + Phaser.Math.Between(-70, 70),
    y: y + Phaser.Math.Between(-60, 20),
    angle: Phaser.Math.Between(-360, 360),
    alpha: 0,
    duration: 1100,
    ease: 'Cubic.easeOut',
    onComplete: () => p.destroy(),
  });
}

function billete(scene: Phaser.Scene, x: number, y: number) {
  const b = hasTexture(scene, 'pesos')
    ? scene.add.image(x, y, 'pesos').setDisplaySize(20, 20).setDepth(D + 1)
    : scene.add.rectangle(x, y, 14, 7, 0x81c784).setStrokeStyle(1, 0x2e7d32).setDepth(D + 1);
  scene.tweens.add({
    targets: b,
    x: x + Phaser.Math.Between(-45, 45),
    y: y + Phaser.Math.Between(-50, 30),
    angle: Phaser.Math.Between(-200, 200),
    alpha: 0,
    duration: 1200,
    onComplete: () => b.destroy(),
  });
}

function gorra(scene: Phaser.Scene, x: number, y: number) {
  const c = scene.add.container(x, y).setDepth(D);
  c.add([scene.add.rectangle(0, 0, 26, 10, 0x1a237e), scene.add.rectangle(4, 6, 30, 4, 0x0d1442), scene.add.circle(0, -1, 3, 0xffd54f)]);
  return c;
}

/** Move `obj` from (x1, y1) to (x2, y2) along a parabola that rises `height` px. */
function arc(scene: Phaser.Scene, obj: Obj, x1: number, y1: number, x2: number, y2: number, ms: number, height: number) {
  const state = { t: 0 };
  scene.tweens.add({
    targets: state,
    t: 1,
    duration: ms,
    onUpdate: () => obj.setPosition(x1 + (x2 - x1) * state.t, y1 + (y2 - y1) * state.t - Math.sin(state.t * Math.PI) * height),
  });
}

function rayo(scene: Phaser.Scene, x1: number, y1: number, x2: number, y2: number) {
  const g = scene.add.graphics().setDepth(D + 2);
  const pts: Point[] = [{ x: x1, y: y1 }];
  for (let i = 1; i < 5; i++) pts.push({ x: x1 + ((x2 - x1) * i) / 5 + (i % 2 ? 10 : -10), y: y1 + ((y2 - y1) * i) / 5 });
  pts.push({ x: x2, y: y2 });
  g.lineStyle(4, 0xfff59d, 1);
  g.strokePoints(pts.map((p) => new Phaser.Math.Vector2(p.x, p.y)));
  g.lineStyle(2, 0xffffff, 1);
  g.strokePoints(pts.map((p) => new Phaser.Math.Vector2(p.x, p.y)));
  scene.tweens.add({ targets: g, alpha: 0, duration: 120, yoyo: true, repeat: 2, onComplete: () => g.destroy() });
}

function pregunta(scene: Phaser.Scene, x: number, y: number, ms: number) {
  const q = scene.add.text(x, y, '?', { fontSize: '26px', color: '#ffffff', fontStyle: 'bold', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5).setDepth(DEPTH.hud - 5);
  scene.tweens.add({ targets: q, y: y - 8, duration: 300, yoyo: true, repeat: Math.floor(ms / 600) });
  scene.tweens.add({ targets: q, alpha: 0, delay: ms, duration: 300, onComplete: () => q.destroy() });
}

function estrellas(scene: Phaser.Scene, x: number, y: number) {
  const s = scene.add.text(x, y, '★ ★ ★', { fontSize: '13px', color: '#ffeb3b', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5).setDepth(D + 2);
  scene.tweens.add({ targets: s, angle: 360, duration: 900, repeat: 3 });
  scene.tweens.add({ targets: s, alpha: 0, delay: 3200, duration: 400, onComplete: () => s.destroy() });
}

/** [shirt, band] colors of the team, for the placeholder fan. */
function teamFigure(scene: Phaser.Scene): [number, number] {
  const [main, accent] = getTeam(scene).colores.map((c) => parseInt(c.slice(1), 16));
  return [accent, main];
}

function around(c: Point, n: number, r: number): Point[] {
  return Array.from({ length: n }, (_, i) => ({ x: c.x + Math.cos((i / n) * Math.PI * 2) * r, y: c.y + Math.sin((i / n) * Math.PI * 2) * r * 0.5 }));
}
