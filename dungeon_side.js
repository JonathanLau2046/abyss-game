// === 1. CustomSkillDB 映射為橫向即時戰鬥參數 ===
const RealTimeSkillMeta = {
  basic:        { windup: 0.00, cd: 0.85, range: 65,  lockMove: false }, // 普攻零讀條直接揮擊
  reckless:     { windup: 0.40, cd: 2.20, range: 65,  lockMove: false },
  observe:      { windup: 0.50, cd: 4.50, range: 999, lockMove: false },
  escape:       { windup: 0.60, cd: 8.00, range: 999, lockMove: false },
  crit_strike:  { windup: 0.45, cd: 4.20, range: 70,  lockMove: false },
  bite:         { windup: 0.40, cd: 3.00, range: 60,  lockMove: false },
  haste:        { windup: 0.00, cd: 7.00, range: 260, lockMove: false }, // [前] 0s 瞬發
  sand_scatter: { windup: 0.00, cd: 8.00, range: 180, lockMove: false }, // [前] 0s 瞬發
  gather_sand:  { windup: 0.45, cd: 4.00, range: 65,  lockMove: false },
  war_cry:      { windup: 0.00, cd: 8.50, range: 300, lockMove: false }, // [前] 0s 瞬發
  slash:        { windup: 0.35, cd: 2.00, range: 70,  lockMove: false },
  pierce:       { windup: 0.45, cd: 2.50, range: 75,  lockMove: false },
  heavy_charge: { windup: 1.50, cd: 5.50, range: 80,  lockMove: true  }, // [束] 定身蓄力
  magic_bolt:   { windup: 0.45, cd: 2.20, range: 220, lockMove: false },
  chant_fire:   { windup: 1.40, cd: 5.00, range: 240, lockMove: false }, // [咒] 移動吟唱
  chant_doom:   { windup: 2.00, cd: 7.50, range: 260, lockMove: false }, // [咒] 移動吟唱
  med_heal:     { windup: 0.60, cd: 6.50, range: 999, lockMove: false },
  snipe_shot:   { windup: 1.80, cd: 6.50, range: 320, lockMove: true  }, // [束] 定身狙擊
  rapid_fire:   { windup: 0.00, cd: 8.00, range: 260, lockMove: false }  // [前] 0s 瞬發
};

const SideShopPool = new Array(
  { name: '小刀', cost: 20 }, { name: '布甲', cost: 20 }, { name: '木杖', cost: 20 },
  { name: '武士刀', cost: 25 }, { name: '解剖刀', cost: 25 }, { name: '竹矛', cost: 25 },
  { name: '警棍', cost: 25 }, { name: '斧頭', cost: 25 }, { name: '圓盾', cost: 25 },
  { name: '跆拳白帶', cost: 20 }, { name: '斗篷', cost: 35 }, { name: '弓', cost: 35 },
  { name: '暗殺面紗', cost: 40 }, { name: '鐵砲', cost: 40 }, { name: '掌心魔杖', cost: 40 },
  { name: '血石', cost: 45 }, { name: '黑帶', cost: 40 }, { name: '魔法靴', cost: 50 },
  { name: '頭帶', cost: 50 }, { name: '鐵指虎', cost: 50 }, { name: '自動步槍', cost: 75 },
  { name: '魔法禁書', cost: 85 }, { name: '巫師帽', cost: 85 }, { name: '黑魔杖', cost: 110 },
  { name: 'AWP狙擊槍', cost: 110 }, { name: '宗師之袍', cost: 120 }, { name: '反應爐核心', cost: 120 }
);

class SideDungeonScene extends Phaser.Scene {
  constructor() { super('SideDungeonScene'); }

  create() {
    ['action-panel', 'party-hud', 'log-box'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = 'none';
    });

    this.w = this.scale.width; this.h = this.scale.height;
    this.worldW = 2800; this.gy = this.h - 95; this.modal = false;
    const isTower = RunState.direction > 0;
    this.cameras.main.setBackgroundColor(isTower ? 0x162238 : 0x241114);
    this.physics.world.setBounds(0, 0, this.worldW, this.h);

    const g = this.make.graphics({ add: false });
    g.fillStyle(0x2c3e50).fillRect(0, 0, 64, 95);
    g.fillStyle(0x95a5a6).fillRect(0, 0, 64, 4);
    g.lineStyle(1, 0x1a252f).strokeRect(0, 4, 64, 45);
    g.generateTexture('gnd', 64, 95).clear();
    g.fillStyle(0x7f8c8d).fillRect(0, 0, 140, 14).generateTexture('plat', 140, 14).clear();
    g.fillStyle(0xffffff).fillRect(0, 0, 26, 40).generateTexture('unit', 26, 40).clear();
    g.fillStyle(0xffffff).fillRect(0, 0, 34, 44).generateTexture('mob', 34, 44).clear();
    g.fillStyle(0xffffff).fillRect(0, 0, 64, 72).generateTexture('poi', 64, 72).destroy();

    this.plats = this.physics.add.staticGroup();
    const gnd = this.add.tileSprite(this.worldW / 2, this.gy + 47.5, this.worldW, 95, 'gnd');
    this.physics.add.existing(gnd, true);
    this.plats.add(gnd);

    this.oneWay = this.physics.add.staticGroup();
    for (let px = 360; px < this.worldW - 400; px += 460) {
      const p = this.oneWay.create(px, this.gy - 105, 'plat');
      p.body.checkCollision.down = p.body.checkCollision.left = p.body.checkCollision.right = false;
    }

    this.keys = this.input.keyboard.addKeys('A,D,W,S,LEFT,RIGHT,UP,DOWN,SPACE,ONE,TWO,THREE,FOUR');
    this.vin = { l: false, r: false, u: false, d: false };
    RunState.detachedMembers = RunState.detachedMembers || new Array();
    RunState.bagItems = RunState.bagItems || new Array();

    this.initUI();
    this.buildLevel();
  }

  buildLevel() {
    if (this.poiG) this.poiG.clear(true, true);
    if (this.poiL) this.poiL.forEach(x => x.destroy());
    if (this.units) this.units.forEach(u => { u.sp.destroy(true); u.lbl.destroy(); u.cBg.destroy(); u.cFg.destroy(); });
    if (this.mobs) this.mobs.forEach(e => { e.sp.destroy(); e.lbl.destroy(); });

    this.poiG = this.add.group(); this.poiL = new Array(); this.pois = new Array(); this.mobs = new Array();
    const depth = Math.abs(RunState.floor || 1);
    const isTower = RunState.direction > 0;

    // 1. 生成怪物波次
    new Array(480, 1180, 1880).forEach((ex, i) => {
      const maxHp = 75 + depth * 22 + i * 12;
      const arm = isTower ? (6 + depth * 2) : (16 + depth * 5);
      const atk = 12 + depth * 4;
      const sp = this.physics.add.sprite(ex, this.gy - 2, 'mob').setOrigin(0.5, 1).setTint(isTower ? 0x2980b9 : 0xc0392b).setCollideWorldBounds(true);
      this.physics.add.collider(sp, this.plats);
      const lbl = this.add.text(ex, this.gy - 52, `👹${maxHp}❤️ ${arm}🛡️`, { fontFamily: 'GamePixelFont', fontSize: '10px', color: '#ff7675' }).setOrigin(0.5);
      this.mobs.push({ sp, lbl, hp: maxHp, maxHp, arm, atk, cd: 0, blind: 0 });
    });

    // 2. 地下城商店（隨機抽 3 件轉職裝備）
    const stock = SideShopPool.slice().sort(() => Math.random() - 0.5).slice(0, 3);
    this.addPoi(820, 0x2980b9, '🏪 地下城商店', 'shop', { name: `第${depth}層商店`, stock });

    // 3. 隨機營火（70% 機率出現，位置隨機在商店前或商店後）
    if (Math.random() < 0.70) {
      this.addPoi(Math.random() < 0.5 ? 1560 : 600, 0xe67e22, '🔥 隨機營火', 'fire', {});
    }

    // 4. 野外遇見流浪者 / 遺棄重逢事件（55% 機率出現）
    if (Math.random() < 0.55) {
      this.addPoi(2120, 0x27ae60, '⛺ 野外營地', 'recruit', {});
    }

    // 5. 盡頭下一層傳送門
    const nextName = isTower ? `高塔 +${depth + 1}F` : `深淵 -${depth + 1}F`;
    this.addPoi(2550, 0x8e44ad, `🌀 前往 ${nextName}`, 'portal', {});

    this.lead = 0; this.units = new Array(); this.jumps = new Array();
    RunState.party.forEach((m, i) => { if (m.hp > 0) this.spawnUnit(m, 140 - i * 38, i === 0); });
    if (this.units.at(0)) {
      this.cameras.main.setBounds(0, 0, this.worldW, this.h);
      this.cameras.main.startFollow(this.units.at(0).sp, true, 0.15, 0.15);
    }
    this.hud(`📍 ${isTower ? '高塔 +' : '深淵 -'}${depth}F`);
  }

  addPoi(x, col, title, type, data) {
    this.poiG.add(this.add.sprite(x, this.gy, 'poi').setOrigin(0.5, 1).setTint(col));
    this.poiL.push(this.add.text(x, this.gy - 82, title, { fontFamily: 'GamePixelFont', fontSize: '11px', color: '#fff' }).setOrigin(0.5));
    this.pois.push({ x, title, type, data });
  }

  spawnUnit(m, x, isLead) {
    const cols = { F: 0x95a5a6, E: 0x3498db, D: 0x2ecc71, C: 0x9b59b6, B: 0xe67e22, A: 0xe74c3c, S: 0xf1c40f };
    const box = this.add.container(x, this.gy);
    this.physics.add.existing(box);
    box.body.setSize(24, 40);
    box.body.setOffset(-12, -40);
    box.body.setCollideWorldBounds(true);
    this.physics.add.collider(box, this.plats);
    this.physics.add.collider(box, this.oneWay, null, (b) => !b.drop, this);

    // 預留 Sprite 接口（目前先用純色方塊代表，之後替換為 Spritesheet）
    const vis = this.add.sprite(0, 0, 'unit').setOrigin(0.5, 1).setTint(isLead ? 0xf1c40f : (cols[m.rank] || 0x3498db));
    box.add(vis);

    const sn = m.name.split('(').shift();
    const lbl = this.add.text(x, this.gy - 54, isLead ? '▼' + sn : sn, { fontFamily: 'GamePixelFont', fontSize: '10px', color: isLead ? '#f1c40f' : '#fff' }).setOrigin(0.5);
    const cBg = this.add.rectangle(x, this.gy - 44, 34, 5, 0x000000).setVisible(false);
    const cFg = this.add.rectangle(x - 16, this.gy - 44, 32, 3, 0xf1c40f).setOrigin(0, 0.5).setVisible(false);

    this.units.push({
      m, sp: box, vis, lbl, cBg, cFg, last: '', out: 0, col: cols[m.rank] || 0x3498db,
      st: 'IDLE', curId: null, ct: 0, cd: 0, bcd: 0, scds: {}, bspd: 0, atkMult: 1
    });
  }

  setLbl(u, t, c) { if (u.last !== t) { u.lbl.setText(t).setColor(c); u.last = t; } }

  floatTxt(x, y, t, c = '#fff') {
    const ft = this.add.text(x, y, t, { fontFamily: 'GamePixelFont', fontSize: '11px', color: c, fontStyle: 'bold' }).setOrigin(0.5);
    this.tweens.add({ targets: ft, y: y - 34, alpha: 0, duration: 600, onComplete: () => ft.destroy() });
  }

  switchLead(idx) {
    if (this.modal || !this.units.at(idx) || this.lead === idx) return;
    const oldU = this.units.at(this.lead);
    if (oldU) oldU.vis.setTint(oldU.col);
    this.lead = idx;
    const newU = this.units.at(idx);
    newU.vis.setTint(0xf1c40f);
    newU.out = 0;
    this.cameras.main.startFollow(newU.sp, true, 0.15, 0.15);
    this.hud();
  }

  update(time, delta) {
    const dt = Math.min(delta / 1000, 0.05);
    const L = this.units.at(this.lead);
    if (!L) return;
    if (this.modal) { L.sp.body.setVelocityX(0); return; }

    if (Phaser.Input.Keyboard.JustDown(this.keys.ONE)) this.switchLead(0);
    if (Phaser.Input.Keyboard.JustDown(this.keys.TWO)) this.switchLead(1);
    if (Phaser.Input.Keyboard.JustDown(this.keys.THREE)) this.switchLead(2);
    if (Phaser.Input.Keyboard.JustDown(this.keys.FOUR)) this.switchLead(3);

    const curMeta = L.curId ? RealTimeSkillMeta[L.curId] : null;
    const locked = L.st === 'CAST' && curMeta && curMeta.lockMove;
    if (locked) { L.sp.body.setVelocityX(0); }
    else {
      const spd = (L.m.move + L.bspd) * 16;
      const ml = this.keys.A.isDown || this.keys.LEFT.isDown || this.vin.l;
      const mr = this.keys.D.isDown || this.keys.RIGHT.isDown || this.vin.r;
      const jmp = this.keys.W.isDown || this.keys.UP.isDown || this.keys.SPACE.isDown || this.vin.u;
const dwn = this.keys.S.isDown || this.keys.DOWN.isDown || this.vin.d;
const vx = ml ? -spd : (mr ? spd : 0);
L.sp.body.setVelocityX(vx);
if (vx !== 0) L.sp.scaleX = vx < 0 ? -1 : 1;
L.vis.scaleY = dwn ? 0.65 : 1;
L.sp.drop = dwn;
if (jmp && L.sp.body.blocked.down) { L.sp.body.setVelocityY(-450); this.jumps.push({ x: L.sp.x, t: time }); }
}
const near = this.pois.find(p => Math.abs(L.sp.x - p.x) < 48);
const ib = document.getElementById('ibtn');
if (ib) {
ib.style.display = (near && !this.modal) ? 'block' : 'none';
if (near) {
ib.textContent = '互動：' + near.title;
ib.onclick = () => {
if (near.type === 'shop') this.openShop(near.data);
else if (near.type === 'fire') this.openFire();
else if (near.type === 'recruit') this.openRecruit(near);
else if (near.type === 'portal') this.nextFloor();
};
}
}
const cam = this.cameras.main.worldView;
for (let i = this.units.length - 1; i >= 0; i--) {
const u = this.units.at(i);
u.bcd = Math.max(0, u.bcd - dt);
for (const k in u.scds) u.scds[k] = Math.max(0, u.scds[k] - dt);
const sn = u.m.name.split('(').shift();
const uMeta = u.curId ? RealTimeSkillMeta[u.curId] : null;
const uLock = u.st === 'CAST' && uMeta && uMeta.lockMove;
if (i !== this.lead) {
if (uLock) u.sp.body.setVelocityX(0);
else {
const spd = (u.m.move + u.bspd) * 16;
const dx = (L.sp.x - i * 38) - u.sp.x;
const vx = Math.abs(dx) > 15 ? (dx > 0 ? spd : -spd) : 0;
u.sp.body.setVelocityX(vx);
if (vx !== 0) u.sp.scaleX = vx < 0 ? -1 : 1;
const nj = this.jumps.find(j => Math.abs(u.sp.x - j.x) < 18 && time - j.t < 2500);
if (nj && u.sp.body.blocked.down) u.sp.body.setVelocityY(-450);
u.sp.drop = L.sp.y > u.sp.y + 50;
}
}
this.autoCombat(u, dt);
u.lbl.setPosition(u.sp.x, u.sp.y - 54);
u.cBg.setPosition(u.sp.x, u.sp.y - 44);
u.cFg.setPosition(u.sp.x - 16, u.sp.y - 44);
if (i === this.lead) this.setLbl(u, uLock ? '🔒蓄力' : '▼' + sn, '#f1c40f');
else if (u.sp.x < cam.x - 15 || u.sp.x > cam.right + 15) {
u.out += dt;
this.setLbl(u, '⚠️' + Math.max(0, 5 - u.out).toFixed(1) + 's', '#ff4d4d');
if (u.out >= 5) this.detach(i, 'lost', '速度過慢掉隊');
} else {
u.out = 0;
this.setLbl(u, uLock ? '🔒蓄力' : (u.st === 'CAST' ? '🔮讀條' : sn), uLock ? '#f39c12' : '#fff');
}
}
this.mobs.forEach(e => {
if (e.hp <= 0) return;
e.cd = Math.max(0, e.cd - dt); e.blind = Math.max(0, e.blind - dt);
e.lbl.setPosition(e.sp.x, e.sp.y - 52);
let tu = null, md = 9999;
this.units.forEach(u => { const d = Math.abs(u.sp.x - e.sp.x); if (d < md) { md = d; tu = u; } });
if (tu && md < 220) {
if (md > 42) e.sp.body.setVelocityX(tu.sp.x > e.sp.x ? 75 : -75);
else {
e.sp.body.setVelocityX(0);
if (e.cd <= 0) {
e.cd = 1.6;
if (e.blind > 0 && Math.random() < 0.6) { this.floatTxt(tu.sp.x, tu.sp.y - 45, 'MISS(致盲)', '#aaa'); return; }
const armDmg = Math.min(tu.m.armour, e.atk); tu.m.armour -= armDmg;
const hpDmg = Math.max(0, e.atk - armDmg); tu.m.hp = Math.max(0, tu.m.hp - hpDmg);
this.floatTxt(tu.sp.x, tu.sp.y - 45, '-' + hpDmg, '#ff4d4d');
if (tu.m.hp <= 0) this.onUnitDead(this.units.indexOf(tu));
else this.hud();
}
}
} else e.sp.body.setVelocityX(0);
});
}
autoCombat(u, dt) {
let mob = null, md = 9999;
this.mobs.forEach(e => { if (e.hp > 0) { const d = Math.abs(e.sp.x - u.sp.x); if (d < md) { md = d; mob = e; } } });
if (u.st === 'CAST' && u.curId) {
u.ct += dt;
u.cBg.setVisible(true); u.cFg.setVisible(true);
u.cFg.width = 32 * Math.min(1, u.ct / u.cd);
const skObj = CustomSkillDB[u.curId];
u.cFg.setFillStyle((skObj && skObj.type === 'Charge') ? 0xf39c12 : ((skObj && skObj.type === 'Spell') ? 0x9b59b6 : 0xecf0f1));
if (u.ct >= u.cd) {
this.execSkill(u, u.curId, mob);
u.st = 'IDLE'; u.curId = null; u.cBg.setVisible(false); u.cFg.setVisible(false);
}
return;
}
if (!mob) return;
for (const skId of (u.m.skills || new Array())) {
if (skId === 'escape') continue;
if (skId === 'observe' && u.m.hp > u.m.maxHp * 0.5) continue;
if (skId === 'med_heal' && !this.units.some(x => x.m.hp < x.m.maxHp * 0.75)) continue;
const meta = RealTimeSkillMeta[skId] || RealTimeSkillMeta.basic;
if ((u.scds[skId] || 0) <= 0 && md <= meta.range) {
u.scds[skId] = meta.cd;
if (meta.windup <= 0) this.execSkill(u, skId, mob);
else { u.st = 'CAST'; u.curId = skId; u.ct = 0; u.cd = meta.windup; }
return;
}
}
const bs = RealTimeSkillMeta.basic;
if (u.bcd <= 0 && md <= bs.range) {
u.bcd = bs.cd;
this.execSkill(u, 'basic', mob);
}
}
execSkill(u, skId, mob) {
const sk = CustomSkillDB[skId] || { name: '普攻', type: 'Norm' };
if (skId === 'haste') { u.bspd = 5; this.floatTxt(u.sp.x, u.sp.y - 55, '⚡加速!', '#2ecc71'); this.time.delayedCall(5000, () => u.bspd = 0); return; }
if (skId === 'war_cry') { this.units.forEach(a => { a.m.atk++; a.m.matk++; a.bspd++; }); this.floatTxt(u.sp.x, u.sp.y - 55, '📣吶喊!', '#f1c40f'); return; }
if (skId === 'rapid_fire') { u.atkMult = 2; this.floatTxt(u.sp.x, u.sp.y - 55, '🔥火力壓制!', '#e67e22'); this.time.delayedCall(4000, () => u.atkMult = 1); return; }
if (skId === 'sand_scatter' && mob) {
const cost = Math.max(1, Math.floor(GameData.sand * 0.05)); GameData.sand = Math.max(0, GameData.sand - cost); saveGame();
mob.blind = 4; this.floatTxt(mob.sp.x, mob.sp.y - 50, '🌪️致盲!', '#f39c12'); this.hud(); return;
}
if (skId === 'observe') {
u.m.hp = Math.min(u.m.maxHp, u.m.hp + Math.floor(u.m.maxHp * 0.05)); u.m.armour = Math.min(u.m.maxArmour, u.m.armour + 1);
this.floatTxt(u.sp.x, u.sp.y - 55, '🛡️靜觀', '#88c0d0'); this.hud(); return;
}
if (skId === 'med_heal') {
this.units.forEach(a => { a.m.hp = Math.min(a.m.maxHp, a.m.hp + Math.floor(a.m.maxHp * 0.25)); });
this.floatTxt(u.sp.x, u.sp.y - 55, '💚急救!', '#2ecc71'); this.hud(); return;
}
if (!mob || mob.hp <= 0) return;
// 揮擊位移與敵人擊退 (3~5px)
const dir = mob.sp.x >= u.sp.x ? 1 : -1;
u.sp.scaleX = dir;
this.tweens.add({ targets: u.vis, x: dir * 8, yoyo: true, duration: 90 });
mob.sp.x += dir * (3 + Math.floor(Math.random() * 3));
mob.sp.setTint(0xffffff);
this.time.delayedCall(70, () => { if (mob.sp && mob.sp.active) mob.sp.setTint(RunState.direction > 0 ? 0x2980b9 : 0xc0392b); });
const atk = u.m.atk * u.atkMult, matk = u.m.matk;
let raw = atk, dtype = 'Attack';
if (skId === 'reckless') { u.m.armour = Math.max(0, u.m.armour - 2); raw = Math.floor(atk * 1.3); }
else if (skId === 'crit_strike') { raw = Math.floor(atk * 1.8); dtype = 'True'; }
else if (skId === 'bite') { raw = Math.floor(atk * 1.1); }
else if (skId === 'gather_sand') { raw = Math.floor((u.m.move + u.bspd) * 1.2); }
else if (skId === 'slash') { raw = Math.floor(atk * 1.1); }
else if (skId === 'pierce') { raw = Math.floor(atk * 1.2); dtype = 'Mega'; }
else if (skId === 'heavy_charge') { raw = Math.floor(atk * 2.6); }
else if (skId === 'magic_bolt') { raw = Math.floor(matk * 1.15); dtype = 'Skill'; }
else if (skId === 'chant_fire') { raw = Math.floor(matk * 2.2); dtype = 'Skill'; }
else if (skId === 'chant_doom') { raw = Math.floor(matk * 3.0); dtype = 'True'; }
else if (skId === 'snipe_shot') { raw = Math.floor(atk * 3.5); dtype = 'True'; }
let dmg = 0;
if (dtype === 'Attack') { const ad = Math.min(mob.arm, raw); mob.arm -= ad; dmg = Math.max(0, raw - ad); }
else if (dtype === 'Skill') { const ea = Math.floor(mob.arm * 0.5); const ad = Math.min(ea, raw); mob.arm = Math.max(0, mob.arm - ad); dmg = Math.max(0, raw - ea); }
else if (dtype === 'Mega') { if (mob.arm > 0) { const ad = Math.min(mob.arm, Math.floor(raw * 1.5)); mob.arm -= ad; dmg = Math.max(0, raw - Math.floor(ad / 1.5)); } else dmg = raw; }
else dmg = raw;
mob.hp = Math.max(0, mob.hp - dmg);
if (skId === 'bite' && dmg > 0) u.m.hp = Math.min(u.m.maxHp, u.m.hp + Math.floor(dmg * 0.5));
if (skId === 'gather_sand') { const g = 5 + Math.floor(Math.random() * 6); GameData.sand += g; saveGame(); this.floatTxt(u.sp.x, u.sp.y - 55, '+' + g + '沙', '#f5b041'); }
this.floatTxt(mob.sp.x, mob.sp.y - 50, (skId === 'basic' ? '' : sk.name + ' ') + '-' + dmg, dtype === 'True' ? '#f1c40f' : '#fff');

if (mob.hp <= 0) {
  const c = 25 + Math.floor(Math.random() * 20), s = 15 + Math.floor(Math.random() * 15), exp = 25 + Math.abs(RunState.floor) * 15;
  GameData.coin += c; GameData.sand += s; saveGame();
  if (typeof grantPartyExp === 'function') grantPartyExp(exp);
  this.floatTxt(mob.sp.x, mob.sp.y - 25, '+' + s + '沙 +' + c + '幣', '#2ecc71');
  mob.sp.destroy(); mob.lbl.destroy();
  this.hud('⚔️ 擊殺 +' + s + '沙');
} else {
  mob.lbl.setText('👹' + mob.hp + '❤️ ' + mob.arm + '🛡️');
}
}

onUnitDead(idx) {
  if (idx < 0) return;
  const d = this.units.at(idx);
  d.sp.destroy(true); d.lbl.destroy(); d.cBg.destroy(); d.cFg.destroy();
  this.units.splice(idx, 1);

  if (this.units.length === 0) {
    const kept = Math.floor(GameData.sand * 0.20), lost = GameData.sand - kept;
    GameData.bankSand += kept; GameData.sand = 0; saveGame();
    this.cleanupUI();
    alert('💀 全隊覆沒！\n沒收 80% 金沙 (-' + lost + ')\n保留 20% 存入銀行 (+' + kept + ')');
    this.scene.start('HubScene');
    return;
  }
  if (this.lead >= idx && this.lead > 0) this.lead--;
  this.units.at(this.lead).vis.setTint(0xf1c40f);
  this.cameras.main.startFollow(this.units.at(this.lead).sp, true, 0.15, 0.15);
  this.hud('💀 ' + d.m.name + ' 陣亡！');
}

detach(idx, status, loc, extra = {}) {
  const t = this.units.at(idx);
  RunState.detachedMembers.push({ m: t.m, status, loc, floor: RunState.floor, ...extra });
  t.sp.destroy(true); t.lbl.destroy(); t.cBg.destroy(); t.cFg.destroy();
  this.units.splice(idx, 1);
  const pIdx = RunState.party.indexOf(t.m);
  if (pIdx > -1) RunState.party.splice(pIdx, 1);
  if (this.lead >= idx && this.lead > 0) this.lead--;
  if (this.units.at(this.lead)) {
    this.units.at(this.lead).vis.setTint(0xf1c40f);
    this.cameras.main.startFollow(this.units.at(this.lead).sp, true, 0.15, 0.15);
  }
  this.hud(status === 'shop' ? '🏪 ' + t.m.name + ' 留守【' + loc + '】' : '⚠️ ' + t.m.name + ' 標記 LOST');
}

openShop(d) {
  this.modal = true;
  const b = this.mkModal('🏪 ' + d.name + ' (金沙: ' + GameData.sand + ')');
  d.stock.forEach(it => this.mkBtn(b, '購買【' + it.name + '】(' + it.cost + '沙)', () => {
    if (GameData.sand < it.cost) return alert('金沙不足！可派隊員留守等打怪湊錢');
    GameData.sand -= it.cost; saveGame(); RunState.bagItems.push(it.name);
    this.hud('🎒 購得 ' + it.name); this.openShop(d);
  }));
  if (this.units.length > 1) {
    this.units.forEach((u, i) => this.mkBtn(b, '留守：' + u.m.name, () => {
      this.closeM(); this.detach(i, 'shop', d.name, { stock: d.stock });
    }, '#3498db'));
  }
  this.mkBtn(b, '離開商店', () => this.closeM(), '#666');
}

openFire() {
  this.modal = true;
  this.units.forEach(u => { u.m.armour = u.m.maxArmour; });
  this.hud('🔥 營火休憩：全隊護甲修復');
  const b = this.mkModal('🔥 隨機營火 (金沙: ' + GameData.sand + ')\n背包: ' + (RunState.bagItems.join('、') || '空'));

  this.units.forEach(u => {
    if (typeof getAvailablePromotions === 'function') {
      getAvailablePromotions(u.m).forEach(rec => {
        this.mkBtn(b, '✨ 轉職：' + u.m.name + ' ➔ 【' + rec.to + '】', () => {
          promoteMember(u.m, rec);
          this.hud('🌟 ' + u.m.name + ' 轉職成功！');
          this.openFire();
        }, '#2ecc71');
      });
    }
  });

  const list = RunState.detachedMembers.filter(x => x.status === 'shop');
  list.forEach(en => this.mkBtn(b, '📡 ' + en.m.name + ' / ' + en.loc + ' ➔ 切換視角', () => this.openRemote(en), '#f1c40f'));
  this.mkBtn(b, '結束休息', () => this.closeM(), '#666');
}

openRemote(en) {
  const b = this.mkModal('📡 遠端：【' + en.m.name + '】在【' + en.loc + '】\n金沙: ' + GameData.sand);
  (en.stock || new Array()).forEach(it => this.mkBtn(b, '💰 買【' + it.name + '】(' + it.cost + '沙) 並歸隊', () => {
    if (GameData.sand < it.cost) return alert('金沙不足');
    GameData.sand -= it.cost; saveGame(); RunState.bagItems.push(it.name);
    this.recall(en, '購得【' + it.name + '】歸隊！');
  }, '#2ecc71'));
  this.mkBtn(b, '🏃 空手返回歸隊', () => this.recall(en, en.m.name + ' 空手歸隊'));
  this.mkBtn(b, '⏳ 繼續留守 (過層未歸變LOST)', () => this.openFire(), '#7f8c8d');
}

recall(en, msg) {
  RunState.detachedMembers.splice(RunState.detachedMembers.indexOf(en), 1);
  RunState.party.push(en.m);
  this.spawnUnit(en.m, this.units.at(this.lead).sp.x - 30, false);
  this.hud('✨ ' + msg); this.openFire();
}

openRecruit(poi) {
  if (poi.used) return;
  this.modal = true;
  const abandonedList = RunState.detachedMembers.filter(x => x.status === 'abandoned');
  if (abandonedList.length > 0 && Math.random() < 0.45) {
    const old = abandonedList.at(0);
    old.m.atk += 5; old.m.hp = old.m.maxHp;
    const b = this.mkModal('🌟 重逢！昔日遺棄的【' + old.m.name + '】獨自存活並變強了！');
    if (this.units.length < 4) {
      this.mkBtn(b, '歡迎歸隊！', () => {
        poi.used = true;
        RunState.detachedMembers.splice(RunState.detachedMembers.indexOf(old), 1);
        RunState.party.push(old.m);
        this.spawnUnit(old.m, this.units.at(this.lead).sp.x - 30, false);
        this.closeM(); this.hud('✨ ' + old.m.name + ' 重逢歸隊！');
      }, '#2ecc71');
    } else {
      this.units.forEach((u, i) => this.mkBtn(b, '遺棄【' + u.m.name + '】以讓出位置', () => {
        poi.used = true;
        this.detach(i, 'abandoned', '野外營地');
        RunState.detachedMembers.splice(RunState.detachedMembers.indexOf(old), 1);
        RunState.party.push(old.m);
        this.spawnUnit(old.m, this.units.at(this.lead).sp.x - 30, false);
        this.closeM();
      }, '#e67e22'));
    }
    this.mkBtn(b, '不接納（轉為 LOST）', () => { poi.used = true; old.status = 'lost'; this.closeM(); this.hud(); }, '#e74c3c');
    return;
  }

  const pool = new Array('冒險者', '足輕', '小偷', '野魔', '武痴', '鐵砲足輕', '跆拳學徒', '浪人');
  const jobName = pool.at(Math.floor(Math.random() * pool.length));
  const cand = createMemberByJob(jobName);
  const b = this.mkModal('⛺ 遇見流浪者【' + cand.name + '】(' + cand.rank + '級)\nHP:' + cand.hp + ' ATK:' + cand.atk + ' Move:' + cand.move);
  if (this.units.length < 4) {
    this.mkBtn(b, '招募【' + cand.name + '】入隊', () => {
      poi.used = true; RunState.party.push(cand);
      this.spawnUnit(cand, this.units.at(this.lead).sp.x - 30, false);
      this.closeM(); this.hud('🤝 招募了 ' + cand.name);
    }, '#2ecc71');
  } else {
    this.units.forEach((u, i) => this.mkBtn(b, '遺棄【' + u.m.name + '】換他入隊', () => {
      poi.used = true; this.detach(i, 'abandoned', '野外營地');
      RunState.party.push(cand); this.spawnUnit(cand, this.units.at(this.lead).sp.x - 30, false);
      this.closeM();
    }, '#e67e22'));
  }
  this.mkBtn(b, '婉拒離開', () => { poi.used = true; this.closeM(); }, '#666');
}

nextFloor() {
  let lost = 0;
  RunState.detachedMembers.forEach(e => { if (e.status === 'shop') { e.status = 'lost'; lost++; } });
  RunState.floor += RunState.direction;
  this.buildLevel();
  if (lost) this.hud('⚠️ 過層！' + lost + '名未歸隊留守者變 LOST！');
}

  openSkillsPanel() {
    this.modal = true;
    const b = this.mkModal('📜 隊伍招式與屬性一覽');
    const tag = { Fast: '⚡零起手瞬發', Norm: '⚔️短前搖技', Charge: '🔒定身蓄力', Spell: '🔮移動吟唱' };
    this.units.forEach(u => {
      const skNames = (u.m.skills || new Array()).map(id => {
        const s = CustomSkillDB[id];
        return s ? s.name + '[' + (tag[s.type] || s.type) + ']' : id;
      }).join('、');
      const card = document.createElement('div');
      card.style.cssText = 'background:rgba(255,255,255,0.06);border:1px solid #444;border-radius:5px;padding:6px;margin-top:6px;';
      const tDiv = document.createElement('div');
      tDiv.style.cssText = 'color:#f1c40f;font-weight:bold;';
      tDiv.textContent = u.m.name + ' Lv.' + u.m.lv + ' (ATK:' + u.m.atk + ' MATK:' + u.m.matk + ' M:' + u.m.move + ')';
      const sDiv = document.createElement('div');
      sDiv.style.cssText = 'font-size:11px;color:#88c0d0;';
      sDiv.textContent = '招式：' + skNames;
      card.append(tDiv, sDiv);
      b.appendChild(card);
    });
    this.mkBtn(b, '關閉招式表', () => this.closeM(), '#666');
  }

  openBagPanel() {
    this.modal = true;
    const b = this.mkModal('🎒 團隊物品欄 (' + RunState.bagItems.length + ' 件)');
    const info = document.createElement('div');
    info.style.cssText = 'margin:8px 0;color:' + (RunState.bagItems.length ? '#2ecc71' : '#aaa') + ';';
    info.textContent = RunState.bagItems.length ? ('持有：' + RunState.bagItems.join('、') + '\n(到達營火處即可消耗道具進行轉職)') : '背包為空，可在商店購買轉職道具。';
    b.appendChild(info);
    this.mkBtn(b, '關閉物品欄', () => this.closeM(), '#666');
  }

  mkModal(txt) {
    this.closeM(false);
    const b = document.createElement('div'); b.id = 'm-box';
    b.style.cssText = 'position:fixed;top:44%;left:50%;transform:translate(-50%,-50%);width:90%;max-width:340px;background:rgba(18,20,29,0.96);border:2px solid #f5b041;border-radius:8px;padding:12px;z-index:500;font-size:12px;color:#fff;';
    const title = document.createElement('div');
    title.style.cssText = 'font-weight:bold;color:#f5b041;white-space:pre-line;margin-bottom:6px;';
    title.textContent = txt;
    b.appendChild(title);
    document.body.appendChild(b); return b;
  }


mkBtn(p, txt, fn, col = '#666') {
  const btn = document.createElement('button');
  btn.style.cssText = 'width:100%;padding:8px;margin-top:6px;border-radius:5px;border:1px solid ' + col + ';background:#2c3e50;color:#fff;font-size:12px;';
  btn.textContent = txt; btn.onclick = fn; p.appendChild(btn);
}

closeM(res = true) { const o = document.getElementById('m-box'); if (o) o.remove(); if (res) this.modal = false; }

cleanupUI() {
  new Array('thud', 'ibtn', 'sbar', 'jbase', 'm-box').forEach(id => { const el = document.getElementById(id); if (el) el.remove(); });
  if (this._onDown) {
    window.removeEventListener('pointerdown', this._onDown);
    window.removeEventListener('pointermove', this._onMove);
    window.removeEventListener('pointerup', this._onUp);
    window.removeEventListener('pointercancel', this._onUp);
  }
}

initUI() {
  this.cleanupUI();


    const th = document.createElement('div');
    th.id = 'thud';
    th.style.cssText = 'position:fixed;top:52px;left:12px;right:12px;display:flex;justify-content:space-between;align-items:center;font-size:11px;color:#f5b041;z-index:50;';
    document.body.appendChild(th);

    const ib = document.createElement('button');
    ib.id = 'ibtn';
    ib.style.cssText = 'display:none;position:fixed;top:38%;left:50%;transform:translate(-50%,-50%);padding:10px 18px;background:#f5b041;color:#000;font-weight:bold;border:2px solid #fff;border-radius:20px;z-index:80;';
    document.body.appendChild(ib);

    const sb = document.createElement('div');
    sb.id = 'sbar';
    sb.style.cssText = 'position:fixed;bottom:18px;left:10px;right:10px;display:grid;grid-template-columns:repeat(4,1fr);gap:6px;z-index:60;';
    document.body.appendChild(sb);

    const base = document.createElement('div');
    base.id = 'jbase';
    base.style.cssText = 'display:none;width:110px;height:110px;border-radius:50%;background:rgba(30,34,48,0.75);border:2px solid #f5b041;position:fixed;pointer-events:none;z-index:999;';
    const knob = document.createElement('div');
    knob.style.cssText = 'width:44px;height:44px;border-radius:50%;background:#f5b041;position:absolute;left:33px;top:33px;';
    base.appendChild(knob);
    document.body.appendChild(base);

    let drag = false, ox = 0, oy = 0;
    const reset = () => { drag = false; base.style.display = 'none'; this.vin = { l: false, r: false, u: false, d: false }; };
    const move = (e) => {
      let dx = e.clientX - ox, dy = e.clientY - oy, dist = Math.hypot(dx, dy);
      if (dist > 35) { dx = (dx / dist) * 35; dy = (dy / dist) * 35; }
      knob.style.left = (33 + dx) + 'px'; knob.style.top = (33 + dy) + 'px';
      this.vin = { l: dx < -10, r: dx > 10, d: dy > 16, u: dy < -18 };
    };
    this._onDown = e => {
      if (this.modal || e.target.closest('button') || e.target.closest('#m-box')) return;
      drag = true; ox = e.clientX; oy = e.clientY;
      base.style.left = (ox - 55) + 'px'; base.style.top = (oy - 55) + 'px'; base.style.display = 'block'; move(e);
    };
    this._onMove = e => { if (drag) move(e); };
    this._onUp = reset;
    window.addEventListener('pointerdown', this._onDown);
    window.addEventListener('pointermove', this._onMove);
    window.addEventListener('pointerup', this._onUp);
    window.addEventListener('pointercancel', this._onUp);
    this.events.once('shutdown', () => this.cleanupUI());
  }

  hud(msg) {
    const th = document.getElementById('thud'), sb = document.getElementById('sbar');
    if (!th || !sb) return;
    const lost = (RunState.detachedMembers || new Array()).filter(x => x.status === 'lost').map(x => x.m.name.split('(').shift()).join('、') || '無';

    th.textContent = '';
    const leftSpan = document.createElement('span');
    leftSpan.style.pointerEvents = 'none';
    leftSpan.textContent = msg || '';

    const rightBox = document.createElement('div');
    rightBox.style.cssText = 'display:flex;gap:4px;align-items:center;';

    const sandSpan = document.createElement('span');
    sandSpan.textContent = '⏳' + GameData.sand;

    const btnSk = document.createElement('button');
    btnSk.style.cssText = 'padding:3px 6px;font-size:10px;background:#2980b9;color:#fff;border:1px solid #fff;border-radius:4px;';
    btnSk.textContent = '📜招式';
    btnSk.onclick = () => this.openSkillsPanel();

    const btnBg = document.createElement('button');
    btnBg.style.cssText = 'padding:3px 6px;font-size:10px;background:#8e44ad;color:#fff;border:1px solid #fff;border-radius:4px;';
    btnBg.textContent = '🎒物品(' + RunState.bagItems.length + ')';
    btnBg.onclick = () => this.openBagPanel();

    const lostB = document.createElement('b');
    lostB.style.cssText = 'color:#e74c3c;pointer-events:none;';
    lostB.textContent = 'LOST:' + lost;

    rightBox.append(sandSpan, btnSk, btnBg, lostB);
    th.append(leftSpan, rightBox);

    if (!sb.children.length) {
      for (let i = 0; i < 4; i++) {
        const c = document.createElement('button');
        c.style.cssText = 'padding:6px 2px;font-size:10px;border-radius:6px;color:#fff;';
        c.onclick = () => this.switchLead(i);
        sb.appendChild(c);
      }
    }
    for (let i = 0; i < 4; i++) {
      const c = sb.children.item(i), u = this.units.at(i);
      if (!u) { c.style.visibility = 'hidden'; continue; }
      c.style.visibility = 'visible';
      c.style.background = i === this.lead ? 'rgba(59,45,20,0.9)' : 'rgba(30,34,48,0.85)';
      c.style.border = '2px solid ' + (i === this.lead ? '#f1c40f' : '#555');
      c.textContent = '';

      const titleB = document.createElement('b');
      titleB.textContent = '[' + (i + 1) + '] ' + u.m.name.split('(').shift();
      const br = document.createElement('br');
      const hpSp = document.createElement('span');
      hpSp.style.color = '#2ecc71';
      hpSp.textContent = '❤️' + u.m.hp + ' ';
      const armSp = document.createElement('span');
      armSp.style.color = '#88c0d0';
      armSp.textContent = '🛡️' + u.m.armour;

      c.append(titleB, br, hpSp, armSp);
    }
  }
}
