import Phaser from 'phaser';
import { BossAudio } from '../audio/bossAudio';
import { balance } from '../game/balance';
import { arenaPoint, bossActionTargets, bossBot, bossConfig, bossExposed, createBoss, stepBoss, useBossAction, type BossState } from '../game/boss';
import { applyRunResult, applyUpgrades } from '../game/progression';
import { playActionFx } from './actionFx';
import { bossFrame, minionFrame, registerBossFrames } from './bossFrames';
import { drawStadium, hasTexture } from './draw';
import { getProgress, getSettings, getTeam, setProgress } from './store';
import { FONT } from './theme';
import { teamTexture } from './teamPaint';
import { muteButton } from './muteButton';
import { button } from './ui';
import { passiveFx } from './passiveFx';
import { passiveSelector } from './passiveSelector';

const BOSS = { x: 650, y: 353 };
const phaseNames = {
  emerge: 'Se asoma…', laugh: 'Se ríe de vos. ¡Pegale!', windup: '', impact: '¡Esquivá!',
  vulnerable: '¡CANSADO! Tus ataques hacen más daño', chant: 'Dale, dale, dale… ♪', hide: 'Se está escondiendo', hidden: 'Oculto · limpiá los monitos',
};

/** Level 4 has its own simulation: a loop has no exit and cannot trigger route victory. */
export class BossScene extends Phaser.Scene {
  private state!: BossState;
  private levelIndex = 3;
  private paused = false;
  private passiveTick!: ReturnType<typeof passiveFx>;
  private endedAt: number | null = null;
  private modalShown = false;
  private arena: Phaser.GameObjects.Image | null = null;
  private gorilla: Phaser.GameObjects.Image | null = null;
  private bus: Phaser.GameObjects.Image | null = null;
  private busKeys: Record<'bondi_se' | 'bondi_ne', string> = { bondi_se: 'bondi_se', bondi_ne: 'bondi_ne' };
  private actors = new Map<number, Phaser.GameObjects.Image>();
  private world!: Phaser.GameObjects.Graphics;
  private bars!: Phaser.GameObjects.Graphics;
  private status!: Phaser.GameObjects.Text;
  private warning!: Phaser.GameObjects.Text;
  private busInfo!: Phaser.GameObjects.Text;
  private wallet!: Phaser.GameObjects.Text;
  private buttons: Array<{ id: string; label: Phaser.GameObjects.Text; box: Phaser.GameObjects.Rectangle }> = [];
  private directionButtons: Array<{ dir: -1 | 0 | 1; box: Phaser.GameObjects.Rectangle }> = [];
  private audio = new BossAudio();
  private flashes: Array<{ from: { x: number; y: number }; to: { x: number; y: number }; left: number }> = [];
  private message = '';
  private messageUntil = 0;

  constructor() { super('boss'); }

  init(data: { levelIndex?: number; deck?: string[] }) {
    this.levelIndex = data.levelIndex ?? 3;
    const p = getProgress(this);
    this.state = createBoss({ balance: applyUpgrades(balance, p), deck: data.deck ?? p.deck, seed: Math.floor(Math.random() * 1e9) });
    this.paused = false; this.time.paused = false; this.endedAt = null; this.modalShown = false;
    this.arena = null; this.gorilla = null; this.bus = null;
    this.actors = new Map(); this.buttons = []; this.directionButtons = []; this.flashes = [];
    this.message = ''; this.messageUntil = 0; this.audio = new BossAudio();
  }

  create() {
    registerBossFrames(this);
    this.cameras.main.setBackgroundColor(0xb9ab8f);
    const bg = this.add.graphics();
    bg.fillStyle(0xc5b999).fillRect(0, 92, 1280, 550);
    // A continuous street, with a visible perimeter marker; no destination or finish line.
    const route = Array.from({ length: 160 }, (_, i) => arenaPoint(i / 160));
    bg.lineStyle(46, 0x696963).strokePoints(route, true);
    bg.lineStyle(2, 0xe9dcb8).strokePoints(route, true);
    for (let i = 0; i < 90; i++) { const p = arenaPoint(i / 90); bg.fillStyle(0xffdf75, 0.6).fillCircle(p.x, p.y, 2); }
    if (hasTexture(this, 'arena_bombonera')) this.arena = this.add.image(640, 337, 'arena_bombonera').setDisplaySize(900, 600).setDepth(2);
    else { const g = this.add.graphics().setDepth(2); drawStadium(g, 640, 360); }
    this.drawGorillaWall();
    if (hasTexture(this, 'gorilon_v2')) this.gorilla = this.add.image(BOSS.x, BOSS.y, 'gorilon_v2', 0).setOrigin(0.5, 0.9).setDepth(5);
    else if (hasTexture(this, 'gorilon_combat')) this.gorilla = this.add.image(BOSS.x, BOSS.y, 'gorilon_combat', '0').setOrigin(0.5, 1).setDepth(5);
    const colors = getTeam(this).colores;
    this.busKeys = { bondi_se: teamTexture(this, 'bondi_se', colors) ?? 'bondi_se', bondi_ne: teamTexture(this, 'bondi_ne', colors) ?? 'bondi_ne' };
    if (hasTexture(this, 'bondi_se')) this.bus = this.add.image(0, 0, 'bondi_se').setOrigin(0.5, 0.90).setDepth(12).setDisplaySize(126, 94.5);
    this.world = this.add.graphics().setDepth(15);
    this.buildHud();
    const kb = this.input.keyboard!;
    kb.addCapture(['LEFT', 'RIGHT', 'SPACE', 'UP', 'DOWN']);
    kb.on('keydown-LEFT', () => this.drive(-1)); kb.on('keydown-A', () => this.drive(-1));
    kb.on('keydown-RIGHT', () => this.drive(1)); kb.on('keydown-D', () => this.drive(1));
    kb.on('keydown-SPACE', () => this.drive(0));
    kb.on('keydown-P', () => this.togglePause());
    kb.on('keydown-R', () => this.scene.restart({ levelIndex: this.levelIndex, deck: this.state.deck }));
    kb.on('keydown-ESC', () => { this.registry.set('mapSelected', this.levelIndex); this.scene.start('map'); });
    this.state.deck.forEach((id, i) => kb.on(`keydown-${['ONE', 'TWO', 'THREE', 'FOUR'][i]}`, () => this.fire(id)));
    const unlock = () => this.audio.unlock();
    // This scene is started by the map click; a subsequent gesture also unlocks direct URL entry.
    this.input.on('pointerdown', unlock); kb.on('keydown', unlock);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      kb.removeAllListeners(); this.input.off('pointerdown', unlock); this.audio.destroy();
    });
    this.render();
  }

  private buildHud() {
    this.add.rectangle(0, 0, 1280, 94, 0x151f32).setOrigin(0).setDepth(30);
    this.add.rectangle(0, 92, 1280, 3, 0xe9bb48).setOrigin(0).setDepth(30);
    this.text(24, 13, 'EL BONDI / NIVEL 04', 13, '#efcf80');
    this.busInfo = this.text(24, 36, '', 16, '#ffffff');
    this.text(640, 10, 'GORILÓN', 22, '#ffdb65').setOrigin(0.5, 0);
    this.status = this.text(640, 66, '', 13, '#ffffff').setOrigin(0.5, 0);
    this.wallet = this.text(1254, 15, '', 18, '#ffdb65').setOrigin(1, 0);
    this.text(1168, 66, 'P pausa · R reiniciar · Esc mapa', 12, '#d1d7df').setOrigin(1, 0);
    muteButton(this, 1250, 73);
    this.bars = this.add.graphics().setDepth(32);
    this.warning = this.text(640, 111, 'DERROTÁ AL BOSS · NO HAY DESTINO', 16, '#fff2ce').setOrigin(0.5, 0);
    this.warning.setBackgroundColor('#142137df').setPadding(14, 8);
    this.passiveTick = passiveFx(this);
    passiveSelector(this, 24, 145, 34, () => this.state.bus.passive, (mode) => { if (!this.paused && this.state.outcome === 'playing') this.state.bus.passive = mode; });

    this.add.rectangle(0, 636, 1280, 84, 0x151f32).setOrigin(0).setDepth(30);
    this.add.rectangle(0, 635, 1280, 2, 0x91733e).setOrigin(0).setDepth(30);
    const labels: Array<[-1 | 0 | 1, string]> = [[-1, '← Retroceder'], [0, '■ Frenar'], [1, 'Avanzar →']];
    labels.forEach(([dir, label], i) => {
      const b = button(this, 365 + i * 184, 600, 174, 29, label, () => this.drive(dir), { fill: 0x1f2e42, fontSize: 14 });
      b.box.setDepth(30); b.text.setDepth(31); this.directionButtons.push({ dir, box: b.box });
    });
    this.text(25, 610, '←/A · →/D · Espacio frena', 12, '#172338');
    this.state.deck.forEach((id, i) => {
      const a = this.state.balance.actions[id], x = 20 + i * 314;
      const box = this.add.rectangle(x, 649, 299, 58, 0x263349).setOrigin(0).setStrokeStyle(1, 0x526077).setDepth(31);
      const key = `accion_${id}`;
      if (hasTexture(this, key)) this.add.image(x + 29, 678, key).setDisplaySize(44, 44).setDepth(32);
      const label = this.text(x + 57, 657, '', 13, '#ffffff');
      label.setWordWrapWidth(232);
      box.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.fire(id));
      this.buttons.push({ id, box, label });
      this.text(x + 6, 650, String(i + 1), 11, '#ffdb65');
      // Full action name remains available in the visual button, with cooldown and cost.
      label.setText(`${a.name}\n$${a.cost}`);
    });
    const pause = button(this, 1010, 104, 106, 30, 'Pausa (P)', () => this.togglePause(), { fill: 0x1f2e42, fontSize: 13 });
    pause.box.setDepth(30); pause.text.setDepth(31);
    const map = button(this, 1128, 104, 126, 30, 'Mapa (Esc)', () => this.scene.start('map'), { fill: 0x1f2e42, fontSize: 13 });
    map.box.setDepth(30); map.text.setDepth(31);
  }

  private text(x: number, y: number, value: string, size: number, color: string) {
    return this.add.text(x, y, value, { fontFamily: FONT, fontSize: `${size}px`, color, fontStyle: 'bold' }).setDepth(33);
  }

  private drive(direction: -1 | 0 | 1) {
    if (this.state.outcome === 'playing' && !this.paused) this.state.bus.direction = direction;
  }

  private togglePause() {
    if (this.state.outcome !== 'playing') return;
    this.paused = !this.paused;
    this.time.paused = this.paused;
    if (this.paused) { this.audio.stop(); this.tweens.pauseAll(); }
    else this.tweens.resumeAll();
  }

  private fire(id: string) {
    if (this.paused) return;
    if (this.state.outcome === 'playing' && !bossActionTargets(this.state, id).length) { this.toast('Sin objetivos: esperá a que se asome'); return; }
    const result = useBossAction(this.state, id);
    if (result === 'cooldown') this.toast('Esa acción está recargando');
    if (result === 'no_coins') this.toast('No te alcanza la plata');
  }

  private toast(message: string) { this.message = message; this.messageUntil = this.time.now + 1600; }

  update(_time: number, delta: number) {
    const settings = getSettings(this);
    this.audio.setVolume(settings.musicOn ? settings.volume : 0);
    if (!this.paused && this.state.outcome === 'playing') {
      if (this.registry.get('demo')) bossBot(this.state);
      stepBoss(this.state, Math.min(100, delta));
      const bp = arenaPoint(this.state.bus.progress);
      this.passiveTick(this.state.bus.passive, bp.x, bp.y, 13, delta, this.state.bus.hp < this.state.bus.maxHp);
      this.consumeEvents();
      for (const f of this.flashes) f.left -= delta;
      this.flashes = this.flashes.filter((f) => f.left > 0);
    }
    if (this.state.outcome !== 'playing' && this.endedAt === null) this.finish();
    this.render();
    if (this.endedAt !== null && this.time.now - this.endedAt > 1900 && !this.modalShown) this.endModal();
  }

  private consumeEvents() {
    const s = this.state;
    for (const e of s.events) {
      if (e.kind === 'shot') {
        const m = e.target === 'boss' ? null : s.minions.find((m) => m.id === e.target);
        this.flashes.push({ from: arenaPoint(s.bus.progress), to: m ? arenaPoint(m.progress) : { x: BOSS.x, y: BOSS.y - 85 }, left: 130 });
        this.audio.play('shot');
      }
      if (e.kind === 'phase' && e.phase === 'laugh') this.audio.play('laugh');
      if (e.kind === 'phase' && e.phase === 'chant') this.audio.play('chant');
      if (e.kind === 'impact') { this.audio.play(e.attack); this.cameras.main.shake(e.hit ? 150 : 60, e.hit ? 0.005 : 0.001); }
      if (e.kind === 'hurt') {
        this.bus?.setTint(0xff7777);
        this.time.delayedCall(120, () => this.bus?.clearTint());
      }
      if (e.kind === 'action') {
        playActionFx(e.action, { scene: this, bus: arenaPoint(s.bus.progress),
          targets: e.targets.map((id) => id === 'boss' ? { x: BOSS.x, y: BOSS.y - 80 } : arenaPoint(s.minions.find((m) => m.id === id)!.progress)), delayMs: e.delayMs });
      }
      if (e.kind === 'kill') {
        const m = s.minions.find((m) => m.id === e.target);
        if (m) {
          const p = arenaPoint(m.progress); const t = this.text(p.x, p.y - 45, `+$${e.reward}`, 14, '#ffe082');
          this.tweens.add({ targets: t, y: p.y - 80, alpha: 0, duration: 650, onComplete: () => t.destroy() });
        }
      }
    }
    s.events = [];
  }

  private render() {
    const s = this.state, g = this.world, end = this.endedAt === null ? 0 : this.time.now - this.endedAt;
    g.clear();
    const p = arenaPoint(s.bus.progress), next = arenaPoint(s.bus.progress + (s.bus.direction || 1) * 0.003);
    if (this.bus) {
      const key = next.y >= p.y ? 'bondi_se' : 'bondi_ne';
      if (hasTexture(this, key)) this.bus.setTexture(this.busKeys[key]).setScale(94.5 / this.bus.frame.height);
      this.bus.setPosition(p.x, p.y + (this.paused ? 0 : Math.sin(s.timeMs / 100) * 1.1)).setFlipX(next.x < p.x);
      this.bus.setAlpha(s.outcome === 'defeat' ? 0.5 : 1).setDepth(p.y < 350 ? 1 : 12);
    } else g.fillStyle(parseInt(getTeam(this).colores[0].slice(1), 16)).fillRoundedRect(p.x - 40, p.y - 28, 80, 30, 5);
    // Fade the whole arena on the far side, keeping the bus and warning readable.
    const behind = p.y < 350 || s.minions.some((m) => m.hp > 0 && arenaPoint(m.progress).y < 350);
    this.arena?.setAlpha(behind ? 0.48 : 1);
    g.lineStyle(2, 0xfff3cd, 0.8).strokeEllipse(p.x, p.y + 3, 75, 25);

    const f = hasTexture(this, 'gorilon_v2') ? this.newBossFrame() : bossFrame(s, end);
    if (this.gorilla && hasTexture(this, f.key)) {
      this.gorilla.setTexture(f.key, f.frame);
      this.gorilla.setOrigin(0.5, 1);
      this.gorilla.setScale(238 / this.gorilla.frame.width);
      const phase = s.boss.phase;
      const progress = 1 - s.boss.leftMs / s.boss.durationMs;
      const hidden = phase === 'hidden' ? 1 : phase === 'hide' ? progress : phase === 'emerge' ? 1 - progress : 0;
      this.gorilla.setVisible(phase !== 'hidden').setPosition(BOSS.x, BOSS.y + hidden * 150 + Math.sin(s.timeMs / 180) * (phase === 'chant' ? 2 : 0));
      if (s.boss.stunnedMs > 0) this.gorilla.setTint(0x8cffe4); else this.gorilla.clearTint();
      this.gorilla.setAlpha(s.outcome === 'victory' ? Math.max(0, 1 - end / 1400) : 1);
      if (s.outcome === 'victory') this.gorilla.y += Math.min(90, end / 15);
    } else if (bossExposed(s)) {
      g.fillStyle(0x4d3025).fillCircle(BOSS.x, BOSS.y - 85, 60);
      g.fillStyle(0x164f9f).fillRect(BOSS.x - 70, BOSS.y - 60, 140, 60);
    }

    this.renderHazard();
    for (const [id, sprite] of this.actors) if (!s.minions.some((m) => m.id === id && m.hp > 0)) { sprite.destroy(); this.actors.delete(id); }
    for (const m of s.minions) {
      if (m.hp <= 0) continue;
      const mp = arenaPoint(m.progress);
      if (m.attached) { mp.x = p.x - 20; mp.y = p.y - 12; }
      if (hasTexture(this, 'monitos')) {
        let actor = this.actors.get(m.id);
        if (!actor) { actor = this.add.image(mp.x, mp.y, 'monitos', 'hero-0').setOrigin(0.5, 1).setDepth(13); this.actors.set(m.id, actor); }
        const frame = m.attached ? 'hero-0' : minionFrame(m, s.timeMs);
        actor.setTexture('monitos', frame).setDepth(mp.y < 350 ? 1 : 13).setPosition(mp.x, mp.y - (m.stunnedMs > 0 ? 0 : Math.abs(Math.sin(s.timeMs / 160 + m.id)) * 3));
        actor.setScale((m.kind === 'abanderado' ? 66 : 52) / actor.frame.height).setFlipX(p.x < mp.x);
        if (m.stunnedMs > 0) actor.setTint(0x8cffe4); else actor.clearTint();
      } else g.fillStyle(m.kind === 'abanderado' ? 0xffd54f : 0x164f9f).fillCircle(mp.x, mp.y - 12, 12);
      g.fillStyle(0x152030).fillRect(mp.x - 15, mp.y - 63, 30, 4);
      g.fillStyle(m.kind === 'abanderado' ? 0xffd54f : 0x82e59c).fillRect(mp.x - 15, mp.y - 63, 30 * m.hp / bossConfig.minions[m.kind].hp, 4);
    }
    for (const flash of this.flashes) g.lineStyle(3, 0xfff3bf, flash.left / 130).lineBetween(flash.from.x, flash.from.y - 32, flash.to.x, flash.to.y - 25);
    this.renderHud();
  }

  private newBossFrame(): { key: string; frame: string } {
    const s = this.state;
    const frame = s.outcome === 'defeat' ? 5
      : s.outcome === 'victory' || s.boss.phase === 'vulnerable' ? 2
      : s.boss.phase === 'windup' || s.boss.phase === 'impact' ? s.boss.attack === 'drum' ? 4 : s.boss.phase === 'impact' ? 0 : 1
      : s.boss.phase === 'chant' ? 3 : 0;
    return { key: 'gorilon_v2', frame: `pose-${frame}` };
  }

  /** Re-use the exact stadium facade as foreground occlusion: no unrelated floating wall. */
  private drawGorillaWall() {
    if (!this.arena) return;
    const maskShape = this.make.graphics({}, false).fillStyle(0xffffff);
    const outline = [[190, 210], [320, 257], [525, 328], [650, 362], [780, 345], [900, 315], [1090, 260], [1090, 640], [190, 640]].map(([x, y]) => new Phaser.Math.Vector2(x, y));
    maskShape.fillPoints(outline, true);
    this.add.image(640, 337, 'arena_bombonera').setDisplaySize(900, 600).setDepth(6).setMask(maskShape.createGeometryMask());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => maskShape.destroy());
  }

  private renderHazard() {
    const s = this.state, h = s.hazard, g = this.world;
    if (!h) return;
    const color = h.kind === 'stone' ? 0xff655c : 0xffd253;
    const points = Array.from({ length: 31 }, (_, i) => arenaPoint(h.progress - h.radius + 2 * h.radius * i / 30));
    g.lineStyle(h.active ? 38 : 30, color, h.active ? 0.65 : 0.22 + Math.sin(s.timeMs / 110) * 0.08).strokePoints(points, false);
    g.lineStyle(3, color, 0.9).strokePoints(points, false);
    const target = arenaPoint(h.progress);
    g.lineStyle(3, color).strokeEllipse(target.x, target.y, h.kind === 'stone' ? 70 : 110, 32);
    if (s.boss.phase === 'windup') {
      const elapsed = 1 - s.boss.leftMs / s.boss.durationMs;
      if (h.kind === 'stone' && elapsed > 0.68) {
        const t = (elapsed - 0.68) / 0.32;
        const x = Phaser.Math.Linear(BOSS.x + 65, target.x, t), y = Phaser.Math.Linear(BOSS.y - 160, target.y - 10, t) - Math.sin(t * Math.PI) * 110;
        g.fillStyle(0xc6b595).fillCircle(x, y, 13); g.lineStyle(3, 0x514637).strokeCircle(x, y, 13);
      }
      if (h.kind === 'drum' && elapsed > 0.75) {
        const t = (elapsed - 0.75) / 0.25;
        const x = Phaser.Math.Linear(BOSS.x, target.x, t), y = Phaser.Math.Linear(BOSS.y - 30, target.y, t);
        g.lineStyle(5, 0xffd253, 0.8).strokeEllipse(x, y, 40 + t * 65, 20 + t * 25);
      }
    }
  }

  private renderHud() {
    const s = this.state, bar = this.bars;
    bar.clear().fillStyle(0x394353).fillRect(24, 64, 242, 10);
    bar.fillStyle(s.bus.hp / s.bus.maxHp > 0.3 ? 0x7ce0a4 : 0xff7166).fillRect(24, 64, 242 * s.bus.hp / s.bus.maxHp, 10);
    bar.fillStyle(0x394353).fillRect(414, 40, 452, 17);
    bar.fillStyle(s.boss.phase === 'vulnerable' ? 0xffd45f : bossExposed(s) ? 0xeb695c : 0x788395).fillRect(414, 40, 452 * s.boss.hp / bossConfig.hp, 17);
    this.busInfo.setText(`BONDI  ${Math.ceil(s.bus.hp)} / ${s.bus.maxHp}`);
    this.wallet.setText(`Bolsillo $${s.coins}  ·  ${Math.floor(s.timeMs / 1000)} s`);
    const windup = s.boss.attack === 'stone' ? '¡PIEDRAZO! Salí de la zona roja' : '¡BOMBAZO! Salí de la zona amarilla';
    const status = s.boss.phase === 'windup' ? `${windup} · ${(s.boss.leftMs / 1000).toFixed(1)} s` : phaseNames[s.boss.phase];
    this.status.setText(this.paused ? 'PAUSA · P para seguir' : status);
    const warning = this.paused ? 'PAUSA' : s.outcome === 'victory' ? '¡GORILÓN DERROTADO!' : s.outcome === 'defeat' ? 'Te hizo el Topo Gigio…' :
      this.time.now < this.messageUntil ? this.message : s.boss.phase === 'windup' ? windup : s.boss.phase === 'vulnerable' ? '¡AHORA! USÁ TUS ACCIONES' : 'DERROTÁ AL BOSS · NO HAY DESTINO';
    this.warning.setText(warning);
    for (const b of this.buttons) {
      const a = s.balance.actions[b.id], cd = s.actionCooldownLeft[b.id];
      b.label.setText(`${a.name}\n$${a.cost} · ${cd > 0 ? `${(cd / 1000).toFixed(1)} s` : 'Lista'}`);
      const available = s.coins >= a.cost && cd === 0 && s.outcome === 'playing';
      b.box.setStrokeStyle(available ? 2 : 1, available ? 0xb7d49b : 0x526077); b.label.setAlpha(available ? 1 : 0.5);
    }
    for (const b of this.directionButtons) b.box.setStrokeStyle(b.dir === s.bus.direction ? 2 : 1, b.dir === s.bus.direction ? 0xffdf75 : 0x526077);
  }

  private finish() {
    this.endedAt = this.time.now;
    this.flashes = [];
    const s = this.state;
    const result = applyRunResult(getProgress(this), this.levelIndex, s.outcome, s.earned);
    setProgress(this, result.progress);
    this.registry.set('mapSelected', this.levelIndex);
    this.audio.play(s.outcome === 'victory' ? 'victory' : 'laugh');
    this.registry.set('bossPayout', result.payout.pesos);
    if (s.outcome === 'victory') {
      for (let i = 0; i < 65; i++) {
        const c = this.add.rectangle(100 + Math.random() * 1080, -20 - Math.random() * 180, 7, 4, parseInt(getTeam(this).colores[i % 2].slice(1), 16)).setDepth(35);
        this.tweens.add({ targets: c, y: 730, angle: 500, duration: 2200 + Math.random() * 900, onComplete: () => c.destroy() });
      }
    }
  }

  private endModal() {
    this.modalShown = true;
    const win = this.state.outcome === 'victory';
    this.add.rectangle(640, 509, 720, 230, 0x132035, 0.97).setStrokeStyle(2, win ? 0xffdf75 : 0xff8177).setDepth(40);
    this.text(640, 420, win ? '¡Derrotaste al Gorilón!' : 'Te bajaron del Bondi', 30, win ? '#ffe082' : '#ff9389').setOrigin(0.5).setDepth(41);
    this.text(640, 462, win ? 'La vuelta a la Bombonera es tuya.' : 'Esquivá las marcas y pegale cuando se cansa.', 17, '#ffffff').setOrigin(0.5).setDepth(41);
    this.text(640, 498, `Cobraste $${this.registry.get('bossPayout')} · Ahorros $${getProgress(this).pesos}`, 17, '#ffdf75').setOrigin(0.5).setDepth(41);
    const restart = button(this, 388, 545, 240, 48, 'Reintentar (R)', () => this.scene.restart({ levelIndex: this.levelIndex, deck: this.state.deck }), { fontSize: 17 });
    const map = button(this, 650, 545, 240, 48, 'Mapa del barrio (Esc)', () => this.scene.start('map'), { fontSize: 17 });
    for (const b of [restart, map]) { b.box.setDepth(41); b.text.setDepth(42); }
  }
}
