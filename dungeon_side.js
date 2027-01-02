// === 1. CustomSkillDB 映射為橫向即時戰鬥參數 ===
const RealTimeSkillMeta = {
  basic:        { windup: 0.00, cd: 0.85, range: 65,  lockMove: false },
  reckless:     { windup: 0.40, cd: 2.20, range: 65,  lockMove: false },
  observe:      { windup: 0.50, cd: 4.50, range: 999, lockMove: false },
  escape:       { windup: 0.60, cd: 8.00, range: 999, lockMove: false },
  crit_strike:  { windup: 0.45, cd: 4.20, range: 70,  lockMove: false },
  bite:         { windup: 0.40, cd: 3.00, range: 60,  lockMove: false },
  haste:        { windup: 0.00, cd: 7.00, range: 260, lockMove: false },
  sand_scatter: { windup: 0.00, cd: 8.00, range: 180, lockMove: false },
  gather_sand:  { windup: 0.45, cd: 4.00, range: 65,  lockMove: false },
  war_cry:      { windup: 0.00, cd: 8.50, range: 300, lockMove: false },
  slash:        { windup: 0.35, cd: 2.00, range: 70,  lockMove: false },
  pierce:       { windup: 0.45, cd: 2.50, range: 75,  lockMove: false },
  heavy_charge: { windup: 1.50, cd: 5.50, range: 80,  lockMove: true  },
  magic_bolt:   { windup: 0.45, cd: 2.20, range: 220, lockMove: false },
  chant_fire:   { windup: 1.40, cd: 5.00, range: 240, lockMove: false },
  chant_doom:   { windup: 2.00, cd: 7.50, range: 260, lockMove: false },
  med_heal:     { windup: 0.60, cd: 6.50, range: 999, lockMove: false },
  snipe_shot:   { windup: 1.80, cd: 6.50, range: 320, lockMove: true  },
  rapid_fire:   { windup: 0.00, cd: 8.00, range: 260, lockMove: false }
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

  preload() {
    // 1. 冒險者素體 (6格)
    this.load.image('raw_idle', 'char_idle.png');
    this.load.image('raw_run',  'char_run.png');
    this.load.image('raw_atk',  'char_atk.png');

    // 2. 斗笠浪人/武者素體 (你剛上傳的 6格圖)
    this.load.image('raw_ronin_idle', 'ronin_idle.png');
    this.load.image('raw_ronin_run',  'ronin_run.png');
    this.load.image('raw_ronin_atk',  'ronin_atk.png');

    // 3. 單格髮型與單格武器圖檔（日後你畫好 PNG 直接放進資料夾即自動替換）
    this.load.image('hair_1', 'hair_1.png');
    this.load.image('hair_2', 'hair_2.png');
    this.load.image('hair_3', 'hair_3.png');
    this.load.image('wp_sword', 'wp_sword.png');
    this.load.image('wp_bow',   'wp_bow.png');
    this.load.image('wp_gun',   'wp_gun.png');
    this.load.image('wp_staff', 'wp_staff.png');
  }


  registerSheet(rawKey, sheetKey, animKey, frameRate, repeat) {
    if (this.anims.exists(animKey)) return true;
    if (!this.textures.exists(rawKey)) return false;
    const tex = this.textures.get(rawKey);
    const img = tex.getSourceImage();
    if (!img || !img.width) return false;
    if (!this.textures.exists(sheetKey)) {
      this.textures.addSpriteSheet(sheetKey, img, {
        frameWidth: Math.floor(img.width / 6),
        frameHeight: img.height
      });
    }
    this.anims.create({
      key: animKey,
      frames: this.anims.generateFrameNumbers(sheetKey, { start: 0, end: 5 }),
      frameRate: frameRate,
      repeat: repeat
    });
    return true;
  }
    buildFallbackPaperDollTextures() {
    const g = this.make.graphics({ add: false });
    // 備用單格髮型 (16x14)
    if (!this.textures.exists('hair_1')) {
      g.fillStyle(0xe67e22).fillRect(2, 0, 12, 6).fillRect(0, 4, 16, 4).generateTexture('hair_1', 16, 12).clear();
    }
    if (!this.textures.exists('hair_2')) {
      g.fillStyle(0x3498db).fillRect(2, 0, 12, 8).fillRect(0, 6, 4, 6).generateTexture('hair_2', 16, 12).clear();
    }
    if (!this.textures.exists('hair_3')) {
      g.fillStyle(0xe74c3c).fillRect(1, 2, 14, 4).fillRect(0, 4, 3, 7).generateTexture('hair_3', 16, 12).clear();
    }
    // 備用單格武器：刀劍 (24x8)、長弓 (12x26)、槍械 (26x8)、法杖 (26x8)
    if (!this.textures.exists('wp_sword')) {
      g.fillStyle(0x8e44ad).fillRect(0, 3, 5, 2); // 握柄
      g.fillStyle(0xf1c40f).fillRect(5, 1, 2, 6); // 護手
      g.fillStyle(0xecf0f1).fillRect(7, 2, 17, 3); // 刀身
      g.generateTexture('wp_sword', 24, 8).clear();
    }
    if (!this.textures.exists('wp_bow')) {
      g.lineStyle(2, 0xd35400).strokeCircle(2, 13, 10);
      g.lineStyle(1, 0xffffff).lineBetween(4, 3, 4, 23);
      g.generateTexture('wp_bow', 14, 26).clear();
    }
    if (!this.textures.exists('wp_gun')) {
      g.fillStyle(0x7f8c8d).fillRect(0, 2, 24, 4);
      g.fillStyle(0x6e2c00).fillRect(2, 5, 6, 4);
      g.generateTexture('wp_gun', 26, 10).clear();
    }
    if (!this.textures.exists('wp_staff')) {
      g.fillStyle(0x8e44ad).fillRect(0, 3, 22, 3);
      g.fillStyle(0x00cec9).fillRect(21, 1, 5, 6);
      g.generateTexture('wp_staff', 26, 8).clear();
    }
    g.destroy();
  }


  create() {
    this.poiG = null; this.poiL = null; this.units = null; this.mobs = null; this.eventsList = null;
    new Array('action-panel', 'party-hud', 'log-box').forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = 'none';
    });

    this.w = this.scale.width;
    this.h = this.scale.height;
    this.worldW = 2800;
    this.worldH = 1450;
    this.topY = 240;     // 最高層高度 (高塔終點 / 深淵起點)
    this.bottomY = 1320; // 最底層高度 (高塔起點 / 深淵終點)
    this.gy = this.bottomY;
    this.modal = false;

    const isTower = RunState.direction > 0;
    this.cameras.main.setBackgroundColor(isTower ? 0x162238 : 0x241114);
    this.physics.world.setBounds(0, 0, this.worldW, this.worldH);
    // 關閉底部世界邊界碰撞，讓墜落深淵能觸發虛空傳送懲罰
    this.physics.world.setBoundsCollision(true, true, false, false);
    // 註冊冒險者動畫
    this.hasAdvArt = this.registerSheet('raw_idle', 'adv_idle', 'anim_adv_idle', 8, -1);
    this.registerSheet('raw_run', 'adv_run', 'anim_adv_run', 12, -1);
    this.registerSheet('raw_atk', 'adv_atk', 'anim_adv_atk', 15, 0);

    // 註冊斗笠浪人/武者動畫
    this.hasRoninArt = this.registerSheet('raw_ronin_idle', 'ronin_idle', 'anim_ronin_idle', 8, -1);
    this.registerSheet('raw_ronin_run', 'ronin_run', 'anim_ronin_run', 12, -1);
    this.registerSheet('raw_ronin_atk', 'ronin_atk', 'anim_ronin_atk', 14, 0);

    // 若資料夾尚未放入單格髮型/武器 PNG，自動生成精緻像素單格貼圖作為紙娃娃配件
    this.buildFallbackPaperDollTextures();


    if (!this.textures.exists('gnd')) {
      const g = this.make.graphics({ add: false });
      g.fillStyle(0x2c3e50).fillRect(0, 0, 64, 95);
      g.generateTexture('gnd', 64, 95);
      g.clear();
      g.fillStyle(0x7f8c8d).fillRect(0, 0, 140, 14);
      g.fillStyle(0xbdc3c7).fillRect(0, 0, 140, 3);
      g.generateTexture('plat', 140, 14);
      g.clear();
      g.fillStyle(0xffffff).fillRect(0, 0, 26, 40);
      g.generateTexture('unit', 26, 40);
      g.clear();
      g.fillStyle(0xffffff).fillRect(0, 0, 34, 44);
      g.generateTexture('mob', 34, 44);
      g.clear();
      g.fillStyle(0xffffff).fillRect(0, 0, 64, 72);
      g.generateTexture('poi', 64, 72);
      g.destroy();
    }

    this.plats = this.physics.add.staticGroup();
    this.oneWay = this.physics.add.staticGroup();
    this.roomVisuals = this.add.group();

    // 底部虛空警戒霧氣線（無實心大地板，踩空會墜入虛空傳送回上一個安全平台）
    this.add.rectangle(this.worldW / 2, this.bottomY + 85, this.worldW, 40, isTower ? 0x0984e3 : 0xd63031, 0.22);


    
    this.keys = this.input.keyboard.addKeys('A,D,W,S,LEFT,RIGHT,UP,DOWN,SPACE,ONE,TWO,THREE,FOUR');
    this.vin = { l: false, r: false, u: false, d: false };
    RunState.detachedMembers = RunState.detachedMembers || new Array();
    RunState.bagItems = RunState.bagItems || new Array();

    this.initUI();
    this.buildLevel();
  }

  // Phase 3 強化版：4 種隨機地形演算法（大跨度折返 / 雙路線分岔 / 破碎浮島 / 波浪起伏）
  generateRandomRooms(isTower) {
    this.oneWay.clear(true, true);
    if (this.roomVisuals) this.roomVisuals.clear(true, true);

    const rooms = new Array();
    const poiSpots = new Array();
    const modes = new Array('zigzag', 'fork', 'island', 'wave');
    const mode = modes[Math.floor(Math.random() * modes.length)];
    const steps = 15 + Math.floor(Math.random() * 4); // 15 ~ 18 階，確保每階垂直距離 <= 72px

    const startY = isTower ? this.bottomY : this.topY;
    const endY = isTower ? this.topY : this.bottomY;
    const stepDeltaY = (endY - startY) / steps;

    let curRx = 0;
    const tintShift = Math.floor(Math.random() * 0x121218);
    for (let r = 0; r < 5; r++) {
      const rw = (r === 0 || r === 4) ? 500 : (540 + Math.floor(Math.random() * 120));
      rooms.push({ index: r, x: curRx, w: rw });
      const baseBg = isTower ? (r % 2 === 0 ? 0x1b2845 : 0x223152) : (r % 2 === 0 ? 0x2b1519 : 0x361a20);
      this.roomVisuals.add(
        this.add.rectangle(curRx + rw / 2, (this.topY + this.bottomY) / 2, rw - 10, 1180, baseBg + tintShift, 0.45)
          .setStrokeStyle(2, 0x3d485e, 0.5)
      );
      curRx += rw;
    }

    const spawnX = 160;
    const spawnY = startY;
    this.addOneWayPlat(spawnX, spawnY, 240);

    let prevX = spawnX;
    let prevY = spawnY;

    // 安全放置平台：若與上一階水平距離 > 155px 或垂直落差 > 95px，自動在正中間補一塊過渡石階
    const placeReachablePlat = (tx, ty, tw) => {
      if (Math.abs(tx - prevX) > 155 || Math.abs(ty - prevY) > 95) {
        const midX = Math.round((prevX + tx) / 2);
        const midY = Math.round((prevY + ty) / 2);
        this.addOneWayPlat(midX, midY, 105);
      }
      this.addOneWayPlat(tx, ty, tw);
      poiSpots.push({ x: tx, y: ty });
      prevX = tx;
      prevY = ty;
    };

    for (let s = 1; s < steps; s++) {
      const baseX = 240 + (s / steps) * 2240;
      let py = Math.round(startY + s * stepDeltaY);

      if (mode === 'zigzag') {
        const swing = (s % 2 === 0 ? 1 : -1) * (95 + Math.floor(Math.random() * 55));
        const px = Math.max(120, Math.min(this.worldW - 140, baseX + swing));
        placeReachablePlat(px, py, 115 + Math.floor(Math.random() * 25));

      } else if (mode === 'fork') {
        const px = baseX + (Math.random() * 40 - 20);
        const highY = py - 35;
        const lowY = py + 35;
        placeReachablePlat(px, highY, 110 + Math.floor(Math.random() * 20));
        this.addOneWayPlat(px + 65, lowY, 145);
        poiSpots.push({ x: px + 65, y: lowY });

      } else if (mode === 'island') {
        const ix = Math.max(120, Math.min(this.worldW - 140, baseX + (Math.random() * 90 - 45)));
        const iy = py + (Math.random() * 24 - 12);
        placeReachablePlat(ix, iy, 110 + Math.floor(Math.random() * 35));
        // 額外生成一塊鄰近浮島增加路線選擇
        const sideX = Math.max(110, Math.min(this.worldW - 130, ix + (s % 2 === 0 ? 130 : -130)));
        this.addOneWayPlat(sideX, iy + 15, 100);
        poiSpots.push({ x: sideX, y: iy + 15 });

      } else {
        const waveOffset = Math.round(Math.sin(s * 0.9) * 35);
        py = Math.max(this.topY + 20, Math.min(this.bottomY - 20, py + waveOffset));
        const px = baseX + (Math.random() * 50 - 25);
        placeReachablePlat(px, py, 120 + Math.floor(Math.random() * 30));
      }
    }

    const portalX = 2620;
    const portalY = endY;
    placeReachablePlat(portalX, portalY, 210);

    return { rooms, poiSpots, spawnX, spawnY, portalX, portalY, mode };
  }

addOneWayPlat(x, y, width) {
const p = this.oneWay.create(x, y, 'plat');
p.setDisplaySize(width, 14).refreshBody();
p.body.checkCollision.down = false;
p.body.checkCollision.left = false;
p.body.checkCollision.right = false;
return p;
}
addPoi(x, y, col, title, type, data) {
this.poiG.add(this.add.sprite(x, y, 'poi').setOrigin(0.5, 1).setTint(col));
this.poiL.push(this.add.text(x, y - 82, title, { fontFamily: 'GamePixelFont', fontSize: '11px', color: '#fff', stroke: '#000', strokeThickness: 2 }).setOrigin(0.5));
this.pois.push({ x, y, title, type, data });
}
  buildLevel() {
    if (this.poiG) this.poiG.clear(true, true);
    if (this.poiL) this.poiL.forEach(x => x.destroy());
    if (this.units) this.units.forEach(u => { u.sp.destroy(true); u.lbl.destroy(); u.cBg.destroy(); u.cFg.destroy(); });
    if (this.mobs) this.mobs.forEach(e => { e.sp.destroy(); e.lbl.destroy(); });
    if (this.eventsList) this.eventsList.forEach(ev => { if (ev.vis) ev.vis.destroy(); if (ev.lbl) ev.lbl.destroy(); });

    this.poiG = this.add.group(); this.poiL = new Array(); this.pois = new Array(); this.mobs = new Array(); this.eventsList = new Array();
    const depth = Math.abs(RunState.floor || 1);
    const isTower = RunState.direction > 0;
    const isBossFloor = (depth % 5 === 0);
    const floorY = this.bottomY;

    const layout = this.generateRandomRooms(isTower);
    const r1 = layout.rooms.at(1);
    const r2 = layout.rooms.at(2);
    const r3 = layout.rooms.at(3);

    // 1. 將怪物分佈在《NS-SHAFT》沿途不同高度的階梯平台上
    const stepSpots = layout.poiSpots.slice().sort(() => Math.random() - 0.5);
    const mobCount = isBossFloor ? 2 : 4;
    for (let i = 0; i < mobCount; i++) {
      const mSpot = stepSpots.pop() || { x: 500 + i * 450, y: floorY };
      this.spawnMonster(mSpot.x, mSpot.y - 2, depth + Math.floor(i / 2), isTower);
    }

    if (isBossFloor) {
      const bossName = isTower ? ('👑高塔守衛者+' + depth + 'F') : ('👑深淵吞噬者-' + depth + 'F');
      const bHp = 350 + depth * 90;
      const bArm = isTower ? (30 + depth * 6) : (60 + depth * 10);
      const bAtk = 22 + depth * 6;
      const bx = layout.portalX - 110;
      const by = layout.portalY;
      const bSp = this.physics.add.sprite(bx, by - 4, 'mob').setOrigin(0.5, 1).setScale(1.6).setTint(0xf1c40f).setCollideWorldBounds(true);
      this.physics.add.collider(bSp, this.plats);
      this.physics.add.collider(bSp, this.oneWay);
      const bLbl = this.add.text(bx, by - 88, bossName + '\n❤️' + bHp + ' 🛡️' + bArm, { fontFamily: 'GamePixelFont', fontSize: '11px', color: '#f1c40f', align: 'center' }).setOrigin(0.5);
      this.mobs.push({ sp: bSp, lbl: bLbl, hp: bHp, maxHp: bHp, arm: bArm, atk: bAtk, cd: 0, blind: 0, isBoss: true, bossName: bossName, lv: depth, elem: 'fire', statuses: {} });
    }

    // 2. 商店、隨機營火、野外營地與神秘占卜師隨機分佈在各階平台上
    const shopSpot = stepSpots.pop() || { x: r1.x + 260, y: floorY };
    const fireSpot = stepSpots.pop() || { x: r2.x + 260, y: floorY };
    const campSpot = stepSpots.pop() || { x: r3.x + 260, y: floorY };
    const npcSpot  = stepSpots.pop() || { x: r2.x + 420, y: floorY };

    const stock = SideShopPool.slice().sort(() => Math.random() - 0.5).slice(0, 3);
    this.addPoi(shopSpot.x, shopSpot.y, 0x2980b9, '🏪 地下城商店', 'shop', { name: '第' + depth + '層商店', stock });

    if (isBossFloor || Math.random() < 0.75) {
      this.addPoi(fireSpot.x, fireSpot.y, 0xe67e22, '🔥 隨機營火', 'fire', {});
    }
    if (!isBossFloor && Math.random() < 0.55) {
      this.addPoi(campSpot.x, campSpot.y, 0x27ae60, '⛺ 野外營地', 'recruit', {});
    }
    if (Math.random() < 0.50) {
      this.addPoi(npcSpot.x, npcSpot.y, 0x9b59b6, '🧙 神秘占卜師', 'npc', {});
    }

    // 3. 隨機事件（寶箱、地刺陷阱、伏擊圈）分佈在沿途階梯上
    for (let eIdx = 0; eIdx < 3; eIdx++) {
      const evSpot = stepSpots.pop();
      if (!evSpot) break;
      const roll = Math.random();
      if (roll < 0.35) {
        const vis = this.add.rectangle(evSpot.x, evSpot.y - 12, 26, 22, 0xf1c40f).setStrokeStyle(2, 0xffffff);
        const lbl = this.add.text(evSpot.x, evSpot.y - 32, '📦寶箱', { fontFamily: 'GamePixelFont', fontSize: '10px', color: '#f1c40f' }).setOrigin(0.5);
        this.eventsList.push({ type: 'chest', x: evSpot.x, y: evSpot.y, range: 44, maxTriggers: 1, count: 0, cd: 0, vis, lbl });
      } else if (roll < 0.70) {
        const vis = this.add.rectangle(evSpot.x, evSpot.y - 4, 34, 8, 0xe74c3c);
        const lbl = this.add.text(evSpot.x, evSpot.y - 18, '⚠️地刺', { fontFamily: 'GamePixelFont', fontSize: '9px', color: '#ff7675' }).setOrigin(0.5);
        this.eventsList.push({ type: 'trap', x: evSpot.x, y: evSpot.y, range: 36, maxTriggers: 2, count: 0, cd: 0, vis, lbl });
      } else if (roll < 0.90) {
        const vis = this.add.rectangle(evSpot.x, evSpot.y - 2, 48, 4, 0x8e44ad, 0.7);
        const lbl = this.add.text(evSpot.x, evSpot.y - 16, '👁️暗影陣', { fontFamily: 'GamePixelFont', fontSize: '9px', color: '#a29bfe' }).setOrigin(0.5);
        this.eventsList.push({ type: 'ambush', x: evSpot.x, y: evSpot.y, range: 55, maxTriggers: 1, count: 0, cd: 0, vis, lbl });
      }
    }
  ;

    // 4. 下一層傳送門
    const nextName = isTower ? ('高塔 +' + (depth + 1) + 'F (上方)') : ('深淵 -' + (depth + 1) + 'F (下方)');
    this.addPoi(layout.portalX, layout.portalY, isBossFloor ? 0x555555 : 0x8e44ad, isBossFloor ? '🔒 封印傳送門(需擊敗Boss)' : ('🌀 前往 ' + nextName), 'portal', { isBossFloor: isBossFloor });

    this.lead = 0; this.units = new Array(); this.jumps = new Array();
    RunState.party.forEach((m, i) => {
      // 讓 4 名隊員都集中在起始平台 X = 80 ~ 220 範圍內，並從平台上方 8px 處穩穩著陸
      if (m.hp > 0) this.spawnUnit(m, layout.spawnX + (i * 22 - 30), layout.spawnY - 8, i === 0);
    });

    if (this.units.at(0)) {
      this.cameras.main.setBounds(0, 0, this.worldW, this.worldH);
      this.cameras.main.startFollow(this.units.at(0).sp, true, 0.15, 0.15);
    }
    const modeTag = { zigzag: '折返塔', fork: '雙岔道', island: '碎浮島', wave: '波浪階' }[layout.mode] || '';
    this.hud('📍 ' + (isTower ? '高塔 +' : '深淵 -') + depth + 'F [' + modeTag + ']');
  }


  spawnMonster(ex, ey, mobLv, isTower) {
    const safeElements = (typeof ElementMeta !== 'undefined') ? ElementMeta : { none: { name: '', color: 0xffffff, beats: '' } };
    const safeArchetypes = (typeof EnemyArchetypes !== 'undefined') ? EnemyArchetypes : new Array({ name: '魔物', ai: 'melee', elem: 'none', hpMult: 1, atkMult: 1, range: 44, drops: new Array('小刀') });
    const arch = safeArchetypes.at(Math.floor(Math.random() * safeArchetypes.length));
    const maxHp = Math.floor((75 + mobLv * 24) * arch.hpMult);
    const arm = isTower ? (6 + mobLv * 2) : (16 + mobLv * 5);
    const atk = Math.floor((12 + mobLv * 4) * arch.atkMult);
    const elInfo = safeElements[arch.elem] || safeElements.none;

    const sp = this.physics.add.sprite(ex, ey - 2, 'mob').setOrigin(0.5, 1).setTint(elInfo.color).setCollideWorldBounds(true);
    this.physics.add.collider(sp, this.plats);
    this.physics.add.collider(sp, this.oneWay);

    const titleStr = 'Lv.' + mobLv + ' ' + elInfo.name + arch.name + '\n❤️' + maxHp + ' 🛡️' + arm;
    const lbl = this.add.text(ex, ey - 58, titleStr, { fontFamily: 'GamePixelFont', fontSize: '10px', color: '#ff7675', align: 'center' }).setOrigin(0.5);

    this.mobs.push({
      homeX: ex, homeY: ey,
      sp, lbl, hp: maxHp, maxHp, arm, atk, cd: 0, blind: 0,
      isBoss: false, lv: mobLv, arch: arch, elem: arch.elem, statuses: {}
    });
  }

  getWeaponTextureKey(weaponName) {
    if (!weaponName || weaponName === '徒手') return null;
    if (weaponName.includes('弓')) return 'wp_bow';
    if (weaponName.includes('砲') || weaponName.includes('槍') || weaponName.includes('左輪')) return 'wp_gun';
    if (weaponName.includes('杖') || weaponName.includes('書')) return 'wp_staff';
    return 'wp_sword';
  }

  spawnUnit(m, x, y, isLead) {
    const cols = { F: 0x95a5a6, E: 0x3498db, D: 0x2ecc71, C: 0x9b59b6, B: 0xe67e22, A: 0xe74c3c, S: 0xf1c40f };
    const box = this.add.container(x, y);
    this.physics.add.existing(box);
    box.body.setSize(24, 40);
    box.body.setOffset(-12, -40);
    box.body.setCollideWorldBounds(true);
    this.physics.add.collider(box, this.plats);
    this.physics.add.collider(box, this.oneWay, null, (b) => !b.drop, this);

    // 判斷角色素體類型（冒險者 / 斗笠浪人系 / 預設方塊）
    const roninJobs = new Array('浪人', '雙刀浪人', '地侍', '足輕', '足輕頭', '武痴', '武術士', '武術家', '武術宗師', '血武士');
    let rigType = 'box';
    if (m.job === '冒險者' && this.hasAdvArt) rigType = 'adv';
    else if (roninJobs.includes(m.job) && this.hasRoninArt) rigType = 'ronin';

    const initTex = rigType === 'adv' ? 'adv_idle' : (rigType === 'ronin' ? 'ronin_idle' : 'unit');
    const vis = this.add.sprite(0, 0, initTex).setOrigin(0.5, 1);
    if (rigType === 'box') vis.setTint(isLead ? 0xf1c40f : (cols[m.rank] || 0x3498db));
    if (rigType !== 'box') vis.play('anim_' + rigType + '_idle');
    box.add(vis);

    // 掛載單格髮型（斗笠浪人自帶斗笠則自動隱藏髮型，避免穿模）
    const hairKey = 'hair_' + (m.hairId || 1);
    const hairSp = this.add.sprite(0, -34, hairKey).setOrigin(0.5, 0.5);
    hairSp.setVisible(rigType !== 'ronin');
    box.add(hairSp);

    // 掛載單格武器（握於角色腰間右側，隨朝向與瞄準角度旋轉）
    const wpTex = this.getWeaponTextureKey(m.weapon);
    const wpSp = this.add.sprite(6, -18, wpTex || 'wp_sword').setOrigin(0.15, 0.5);
    wpSp.setVisible(Boolean(wpTex));
    box.add(wpSp);

    const sn = m.name.split('(').shift();
    const lbl = this.add.text(x, y - 54, isLead ? '▼' + sn : sn, { fontFamily: 'GamePixelFont', fontSize: '10px', color: isLead ? '#f1c40f' : '#fff' }).setOrigin(0.5);
    const cBg = this.add.rectangle(x, y - 44, 34, 5, 0x000000).setVisible(false);
    const cFg = this.add.rectangle(x - 16, y - 44, 32, 3, 0xf1c40f).setOrigin(0, 0.5).setVisible(false);

    const unitObj = {
      m, sp: box, vis, hairSp, wpSp, lbl, cBg, cFg, last: '', out: 0, col: cols[m.rank] || 0x3498db,
      st: 'IDLE', curId: null, ct: 0, cd: 0, bcd: 0, scds: {}, bspd: 0, atkMult: 1,
      rigType, useAdvArt: (rigType !== 'box'), attacking: false, aiming: false, pendingHit: null, hitTriggered: false
    };

    if (rigType !== 'box') {
      const atkKey = 'anim_' + rigType + '_atk';
      const hitFrameIdx = (rigType === 'ronin') ? 5 : 3; // 斗笠浪人在第 6 格(index 5)伸拳瞬間觸發傷害
      vis.on('animationupdate', (anim, frame) => {
        if (anim.key === atkKey && frame.index === hitFrameIdx && unitObj.pendingHit && !unitObj.hitTriggered) {
          unitObj.hitTriggered = true;
          this.applyHitDamage(unitObj, unitObj.pendingHit.skId, unitObj.pendingHit.mob);
        }
      });
      vis.on('animationcomplete-' + atkKey, () => {
        unitObj.attacking = false;
        unitObj.pendingHit = null;
        unitObj.hitTriggered = false;
        vis.play('anim_' + rigType + '_idle', true);
      });
    }

    this.units.push(unitObj);
  }


  setLbl(u, t, c) { if (u.last !== t) { u.lbl.setText(t).setColor(c); u.last = t; } }

  floatTxt(x, y, t, c = '#fff') {
    const ft = this.add.text(x, y, t, { fontFamily: 'GamePixelFont', fontSize: '11px', color: c, fontStyle: 'bold' }).setOrigin(0.5);
    this.tweens.add({ targets: ft, y: y - 34, alpha: 0, duration: 600, onComplete: () => ft.destroy() });
  }

  switchLead(idx) {
    if (this.modal || !this.units.at(idx) || this.lead === idx) return;
    const oldU = this.units.at(this.lead);
    if (oldU && !oldU.useAdvArt) oldU.vis.setTint(oldU.col);
    this.lead = idx;
    const newU = this.units.at(idx);
    if (!newU.useAdvArt) newU.vis.setTint(0xf1c40f);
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

      // 修復 1：按實下鍵只會穿過當前這一層平台，必須放開再按才會再向下一層
      if (dwn && !this.wasDown && L.sp.body.blocked.down) {
        L.dropStartY = L.sp.y;
        L.isDropping = true;
      }
      this.wasDown = dwn;

      if (L.isDropping) {
        L.sp.drop = true;
        // 向下落過 28px（完全離開當前平台厚度）後立刻恢復平台碰撞，防止連穿
        if (L.sp.y >= L.dropStartY + 28) {
          L.isDropping = false;
          L.sp.drop = false;
        }
      } else {
        L.sp.drop = false;
      }

      if (jmp && L.sp.body.blocked.down) {
        L.sp.body.setVelocityY(-520); // 微調跳躍高度確保所有高台皆可達
        this.jumps.push({ x: L.sp.x, t: time });
      }
    }

    const near = this.pois.find(p => Math.abs(L.sp.x - p.x) < 48 && Math.abs(L.sp.y - p.y) < 55);
    const ib = document.getElementById('ibtn');
    if (ib) {
      ib.style.display = (near && !this.modal) ? 'block' : 'none';
      if (near) {
        ib.textContent = '互動：' + near.title;
        ib.onclick = () => {
          if (near.type === 'shop') this.openShop(near.data);
          else if (near.type === 'fire') this.openFire();
          else if (near.type === 'recruit') this.openRecruit(near);
          else if (near.type === 'npc') this.openFortuneNpc(near);
          else if (near.type === 'portal') this.nextFloor();
        };
      }
    }

    (this.eventsList || new Array()).forEach(ev => {
      if (ev.count >= ev.maxTriggers) return;
      if (ev.cd > 0) { ev.cd = Math.max(0, ev.cd - dt); return; }
      if (Math.abs(L.sp.x - ev.x) < ev.range && Math.abs(L.sp.y - ev.y) < 42) {
        ev.count++;
        if (ev.type === 'chest') {
          const rewardSand = 25 + Math.floor(Math.random() * 25);
          GameData.sand += rewardSand;
          const gift = SideShopPool.at(Math.floor(Math.random() * SideShopPool.length)).name;
          RunState.bagItems.push(gift);
          saveGame();
          this.floatTxt(ev.x, ev.y - 35, '📦寶箱! +' + rewardSand + '沙 & 【' + gift + '】', '#f1c40f');
          ev.vis.setFillStyle(0x7f8c8d);
          ev.lbl.setText('📦已開啟');
          this.hud('📦 發現寶箱！獲得【' + gift + '】');
        } else if (ev.type === 'trap') {
          ev.cd = 5.0;
          const trapDmg = 14 + Math.abs(RunState.floor || 1) * 4;
          this.floatTxt(ev.x, ev.y - 35, '⚠️踩中地刺陷阱!', '#ff4d4d');
          this.damageUnit(L, trapDmg, 'none');
          if (ev.count >= ev.maxTriggers) ev.lbl.setText('⚠️已損壞');
        } else if (ev.type === 'ambush') {
          this.floatTxt(ev.x, ev.y - 45, '👁️觸發暗影伏擊!', '#a29bfe');
          ev.lbl.setText('👁️已觸發');
          const depth = Math.abs(RunState.floor || 1);
          const isTower = RunState.direction > 0;
          this.spawnMonster(ev.x - 90, ev.y, depth, isTower);
          this.spawnMonster(ev.x + 90, ev.y, depth, isTower);
          this.hud('⚔️ 遭遇隨機伏擊！敵人從陰影中現身！');
        }
      }
    });

    const cam = this.cameras.main.worldView;
    for (let i = this.units.length - 1; i >= 0; i--) {
      const u = this.units.at(i);
      u.bcd = Math.max(0, u.bcd - dt);
      for (const k in u.scds) u.scds[k] = Math.max(0, u.scds[k] - dt);
      const sn = u.m.name.split('(').shift();
      const uMeta = u.curId ? RealTimeSkillMeta[u.curId] : null;
      const uLock = u.st === 'CAST' && uMeta && uMeta.lockMove;

      if (i !== this.lead) {
        if (uLock) {
          u.sp.body.setVelocityX(0);
        } else {
          const spd = (u.m.move + u.bspd) * 16;
          const inAir = !u.sp.body.blocked.down;

          if (inAir) {
            // 修復 3：隊員在半空中時不因隊長停下而急煞，持續飛向隊長所在的 X 座標直到著陸
            const airDx = L.sp.x - u.sp.x;
            if (Math.abs(airDx) > 8) {
              const airVx = airDx > 0 ? spd : -spd;
              u.sp.body.setVelocityX(airVx);
              u.sp.scaleX = airVx < 0 ? -1 : 1;
            }
          } else {
            const formOffset = (u.m.formation === 'front') ? (22 - i * 6) : (-32 - i * 12);
            const dx = (L.sp.x + formOffset) - u.sp.x;
            const vx = Math.abs(dx) > 15 ? (dx > 0 ? spd : -spd) : 0;
            u.sp.body.setVelocityX(vx);
            if (vx !== 0) u.sp.scaleX = vx < 0 ? -1 : 1;
          }

          const nj = this.jumps.find(j => Math.abs(u.sp.x - j.x) < 24 && time - j.t < 2500);
          if (nj && u.sp.body.blocked.down) u.sp.body.setVelocityY(-520);

          // 隊員下穿平台同樣採用單層 28px 限制，避免連穿掉進深淵
          if (L.sp.y > u.sp.y + 45 && u.sp.body.blocked.down && !u.isDropping) {
            u.dropStartY = u.sp.y;
            u.isDropping = true;
          }
          if (u.isDropping) {
            u.sp.drop = true;
            if (u.sp.y >= u.dropStartY + 28) {
              u.isDropping = false;
              u.sp.drop = false;
            }
          } else {
            u.sp.drop = false;
          }
        }
      }
      // 墜落底部虛空偵測：踩空墜入深淵直接死亡
      if (u.sp.y > this.bottomY + 65) {
        this.floatTxt(u.sp.x, this.bottomY + 30, '💀墜入虛空!', '#ff4d4d');
        this.onUnitDead(i);
        continue;
      }

      this.autoCombat(u, dt);
      // 同步切換素體動畫（冒險者 / 斗笠浪人）與紙娃娃髮型/武器微幅律動
      if (u.rigType && u.rigType !== 'box' && !u.attacking) {
        const isMoving = Math.abs(u.sp.body.velocity.x) > 10;
        const targetAnim = 'anim_' + u.rigType + (isMoving ? '_run' : '_idle');
        if (u.vis.anims.currentAnim?.key !== targetAnim) u.vis.play(targetAnim, true);

        const bob = isMoving ? Math.sin(time * 0.022) * 1.8 : Math.sin(time * 0.008) * 0.8;
        if (u.hairSp) u.hairSp.y = -34 + bob;
        if (u.wpSp && !u.aiming) {
          u.wpSp.y = -18 + bob;
          u.wpSp.setRotation(isMoving ? 0.25 : -0.15);
        }
      }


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
      if (e.sp.y > this.bottomY + 65 && e.homeX) {
        e.sp.body.setVelocity(0, 0);
        e.sp.setPosition(e.homeX, e.homeY - 4);
      }
      e.cd = Math.max(0, e.cd - dt);
      e.blind = Math.max(0, e.blind - dt);
      e.lbl.setPosition(e.sp.x, e.sp.y - (e.isBoss ? 88 : 58));

      let isFrozen = false;
      for (const stKey in e.statuses) {
        if (e.statuses[stKey] > 0) {
          e.statuses[stKey] -= dt;
          if (stKey === 'freeze') isFrozen = true;
          e.dotTick = (e.dotTick || 0) + dt;
          if (e.dotTick >= 0.6) {
            e.dotTick = 0;
            const dotDmg = Math.max(2, Math.floor(e.maxHp * 0.03));
            e.hp = Math.max(0, e.hp - dotDmg);
            const tag = stKey === 'burn' ? '🔥燃燒' : (stKey === 'poison' ? '☠️中毒' : (stKey === 'bleed' ? '🩸流血' : '❄️冰凍'));
            this.floatTxt(e.sp.x, e.sp.y - 45, tag + ' -' + dotDmg, '#ff9ff3');
            if (e.hp <= 0) { this.handleMobDeath(e); return; }
          }
        }
      }

      if (isFrozen) { e.sp.body.setVelocityX(0); return; }

      const aiType = (e.arch && e.arch.ai) || 'melee';
      const isEnemyRanged = (aiType === 'ranged' || aiType === 'caster');

      let tu = null, md = 9999;
      this.units.forEach(u => {
        const sameFloor = Math.abs(u.sp.y - e.sp.y) < 42;
        if (!isEnemyRanged && !sameFloor) return;
        const dist = Math.hypot(u.sp.x - e.sp.x, u.sp.y - e.sp.y);
        if (dist < md) { md = dist; tu = u; }
      });

      if (!tu || md > 340) { e.sp.body.setVelocityX(0); return; }

      const atkRange = (e.arch && e.arch.range) || 44;
      const dir = tu.sp.x > e.sp.x ? 1 : -1;

      if (aiType === 'ranged' && md < 90 && !e.isBoss) {
        e.sp.body.setVelocityX(-dir * 85);
      } else if (md > atkRange) {
        e.sp.body.setVelocityX(dir * (aiType === 'melee' ? 85 : 55));
      } else {
        e.sp.body.setVelocityX(0);
        if (e.cd <= 0) {
          e.cd = (aiType === 'caster') ? 2.4 : 1.7;
          if (e.blind > 0 && Math.random() < 0.6) { this.floatTxt(tu.sp.x, tu.sp.y - 45, 'MISS(致盲)', '#aaa'); return; }
          if (isEnemyRanged) {
            this.spawnEnemyProjectile(e, tu, dir, aiType === 'caster');
          } else {
            this.damageUnit(tu, e.atk, e.elem);
          }
        }
      }
    });
  }

  spawnEnemyProjectile(mob, targetU, dir, isMagic) {
    const elCol = (ElementMeta[mob.elem] || ElementMeta.none).color;
    const sx = mob.sp.x + dir * 16;
    const sy = mob.sp.y - 24;
    const tx = targetU.sp.x;
    const ty = targetU.sp.y - 22;

    const warnLine = this.add.graphics();
    warnLine.lineStyle(2, elCol, 0.7);
    warnLine.beginPath();
    warnLine.moveTo(sx, sy);
    warnLine.lineTo(tx, ty);
    warnLine.strokePath();

    this.time.delayedCall(300, () => {
      warnLine.destroy();
      if (!mob || mob.hp <= 0 || !targetU || targetU.m.hp <= 0) return;

      const angle = Math.atan2((targetU.sp.y - 22) - sy, targetU.sp.x - sx);
      const speed = isMagic ? 260 : 380;
      const proj = this.add.rectangle(sx, sy, isMagic ? 12 : 10, isMagic ? 12 : 4, elCol);
      proj.setRotation(angle);
      this.physics.add.existing(proj);
      proj.body.setAllowGravity(false);
      proj.body.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);

      const timer = this.time.addEvent({
        delay: 16, repeat: 80,
        callback: () => {
          if (!proj.active) return;
          const hitU = this.units.find(u => Math.hypot(u.sp.x - proj.x, (u.sp.y - 22) - proj.y) < 22);
          if (hitU) {
            proj.destroy(); timer.remove();
            this.damageUnit(hitU, mob.atk, mob.elem);
          }
        }
      });
    });
  }

  damageUnit(u, rawAtk, elem) {
    const armDmg = Math.min(u.m.armour, rawAtk);
    u.m.armour -= armDmg;
    const hpDmg = Math.max(0, rawAtk - armDmg);
    u.m.hp = Math.max(0, u.m.hp - hpDmg);
    this.floatTxt(u.sp.x, u.sp.y - 45, '-' + hpDmg, '#ff4d4d');

    if (elem && elem !== 'none' && Math.random() < 0.25) {
      const stName = elem === 'fire' ? '🔥燃燒' : (elem === 'ice' ? '❄️減速' : '⚡麻痺');
      this.floatTxt(u.sp.x, u.sp.y - 62, stName, '#ffeaa7');
      if (elem === 'ice') { u.bspd = -4; this.time.delayedCall(2500, () => u.bspd = 0); }
    }

    if (u.m.hp <= 0) this.onUnitDead(this.units.indexOf(u));
    else this.hud();
  }

  autoCombat(u, dt) {
    const wp = (typeof WeaponMeta !== 'undefined' && WeaponMeta[u.m.weapon]) || { mode: 'melee', range: 65 };
    const isUnitRanged = (wp.mode === 'ranged' || wp.mode === 'magic') ||
      (u.m.skills || new Array()).some(id => id === 'magic_bolt' || id === 'chant_fire' || id === 'chant_doom' || id === 'snipe_shot');

    let mob = null, md = 9999;
    this.mobs.forEach(e => {
      if (e.hp <= 0) return;
      const sameFloor = Math.abs(e.sp.y - u.sp.y) < 42;
      if (!isUnitRanged && !sameFloor) return;
      const dist = Math.hypot(e.sp.x - u.sp.x, e.sp.y - u.sp.y);
      if (dist < md) { md = dist; mob = e; }
    });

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
    if (u.bcd <= 0 && md <= wp.range) {
      u.bcd = bs.cd;
      this.execSkill(u, 'basic', mob);
    }
  }

  execSkill(u, skId, mob) {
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
    this.fireWeaponAttack(u, skId, mob);
  }

  fireWeaponAttack(u, skId, mob) {
    const wp = (typeof WeaponMeta !== 'undefined' && WeaponMeta[u.m.weapon]) || { mode: 'melee', speed: 0 };
    const isSkillRanged = (skId === 'magic_bolt' || skId === 'chant_fire' || skId === 'chant_doom' || skId === 'snipe_shot');
    const isRangedAtk = (wp.mode === 'ranged' || wp.mode === 'magic' || isSkillRanged);
    const dir = mob.sp.x >= u.sp.x ? 1 : -1;
    u.sp.scaleX = dir;

    if (isRangedAtk) {
      const startX = u.sp.x + dir * 14;
      const startY = u.sp.y - 24;
      const targetX = mob.sp.x;
      const targetY = mob.sp.y - 22;
      const lineCol = (wp.mode === 'magic' || isSkillRanged) ? 0xa29bfe : 0xff4d4d;

      // 計算角色容器內的局部瞄準角度（使用 Math.abs 抵消 scaleX = -1 的鏡像翻轉）
      const localAngle = Math.atan2(targetY - startY, Math.abs(targetX - startX));
      if (u.wpSp && u.wpSp.visible) {
        u.aiming = true;
        u.wpSp.setRotation(localAngle);
      }

      // 1. 發射前先畫出 0.22 秒雷射／法術瞄準線
      const aimLine = this.add.graphics();
      aimLine.lineStyle(2, lineCol, 0.75);
      aimLine.beginPath();
      aimLine.moveTo(startX, startY);
      aimLine.lineTo(targetX, targetY);
      aimLine.strokePath();

      this.time.delayedCall(220, () => {
        aimLine.destroy();
        u.aiming = false;
        if (u.wpSp) u.wpSp.setRotation(0);
        if (!mob || mob.hp <= 0) return;

        // 2. 沿著瞄準線斜向發射投射物
        const angle = Math.atan2((mob.sp.y - 22) - startY, mob.sp.x - startX);
        const speed = wp.speed || 480;
        const bullet = this.add.rectangle(startX, startY, (wp.mode === 'magic' || isSkillRanged) ? 10 : 12, 4, wp.color || lineCol);
        bullet.setRotation(angle);
        this.physics.add.existing(bullet);
        bullet.body.setAllowGravity(false);
        bullet.body.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);

        const checkHit = this.time.addEvent({
          delay: 16, repeat: 70,
          callback: () => {
            if (!bullet.active) return;
            if (!mob || mob.hp <= 0) { bullet.destroy(); checkHit.remove(); return; }
            if (Math.hypot(bullet.x - mob.sp.x, bullet.y - (mob.sp.y - 22)) < 24) {
              bullet.destroy();
              checkHit.remove();
              this.applyHitDamage(u, skId, mob);
            }
          }
        });
      });
      return;
    }

    // 近戰攻擊：必須處於同一高度平台才揮擊
    if (Math.abs(mob.sp.y - u.sp.y) >= 42) return;

    // 近戰武器前劈揮砍動畫
    if (u.wpSp && u.wpSp.visible) {
      this.tweens.add({ targets: u.wpSp, rotation: 1.35, yoyo: true, duration: 130 });
    }

    if (u.useAdvArt) {
      u.attacking = true;
      u.vis.play('anim_' + u.rigType + '_atk', true);
      if (skId === 'basic') {
        u.pendingHit = { skId, mob };
        u.hitTriggered = false;
        return;
      }
    } else {
      this.tweens.add({ targets: u.vis, x: dir * 8, yoyo: true, duration: 90 });
    }
    this.applyHitDamage(u, skId, mob);
  }


  applyHitDamage(u, skId, mob) {
    if (!mob || mob.hp <= 0) return;
    const sk = CustomSkillDB[skId] || { name: '普攻', type: 'Norm' };
    const dir = mob.sp.x >= u.sp.x ? 1 : -1;
    const kb = mob.isBoss ? 1 : (3 + Math.floor(Math.random() * 3));
    mob.sp.x += dir * kb;
    mob.sp.setTint(0xffffff);
    this.time.delayedCall(70, () => {
      if (mob.sp && mob.sp.active) {
        const baseTint = mob.isBoss ? 0xf1c40f : ((ElementMeta[mob.elem] || ElementMeta.none).color);
        mob.sp.setTint(baseTint);
      }
    });

    const wp = (typeof WeaponMeta !== 'undefined' && WeaponMeta[u.m.weapon]) || {};
    const atk = (u.m.atk + (wp.atkBonus || 0)) * u.atkMult;
    const matk = u.m.matk + (wp.matkBonus || 0);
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

    const stMeta = SkillStatusMeta[skId];
    const atkElem = stMeta ? stMeta.elem : 'none';
if (atkElem !== 'none' && ElementMeta[atkElem].beats === mob.elem) {
dmg = Math.floor(dmg * 1.5);
this.floatTxt(mob.sp.x, mob.sp.y - 68, '💥元素剋制 x1.5!', '#ffeaa7');
}
if (stMeta && stMeta.status && Math.random() < stMeta.chance) {
mob.statuses[stMeta.status] = 3.5;
}
mob.hp = Math.max(0, mob.hp - dmg);
if (skId === 'bite' && dmg > 0) u.m.hp = Math.min(u.m.maxHp, u.m.hp + Math.floor(dmg * 0.5));
if (skId === 'gather_sand') {
const g = 5 + Math.floor(Math.random() * 6);
GameData.sand += g; saveGame();
this.floatTxt(u.sp.x, u.sp.y - 55, '+' + g + '沙', '#f5b041');
}
this.floatTxt(mob.sp.x, mob.sp.y - 50, (skId === 'basic' ? '' : sk.name + ' ') + '-' + dmg, dtype === 'True' ? '#f1c40f' : '#fff');
if (mob.hp <= 0) {
this.handleMobDeath(mob);
} else {
const elInfo = ElementMeta[mob.elem] || ElementMeta.none;
const archName = (mob.arch && mob.arch.name) || '魔物';
mob.lbl.setText(mob.isBoss ? (mob.bossName + '\n❤️' + mob.hp + ' 🛡️' + mob.arm) : ('Lv.' + (mob.lv || 1) + ' ' + elInfo.name + archName + '\n❤️' + mob.hp + ' 🛡️' + mob.arm));
}
}
handleMobDeath(mob) {
const mult = mob.isBoss ? 4 : 1;
const lvBonus = 1 + (mob.lv || 1) * 0.15;
const c = Math.floor((25 + Math.floor(Math.random() * 20)) * mult * lvBonus);
const s = Math.floor((15 + Math.floor(Math.random() * 15)) * mult * lvBonus);
const exp = (25 + Math.abs(RunState.floor) * 15) * mult;
GameData.coin += c; GameData.sand += s;
if (mob.isBoss) GameData.gem = (GameData.gem || 0) + 2;
let dropMsg = '';
const dropChance = mob.isBoss ? 1.0 : (0.28 + (mob.lv || 1) * 0.03);
if (Math.random() < dropChance) {
const pool = (mob.arch && mob.arch.drops) || new Array('小刀', '布甲', '木杖', '武士刀');
const maxIdx = Math.min(pool.length - 1, Math.floor((mob.lv || 1) / 2) + 1);
const item = pool.at(Math.floor(Math.random() * (maxIdx + 1)));
RunState.bagItems.push(item);
dropMsg = ' 🎁掉落【' + item + '】';
}
    saveGame();
    const leveledList = (typeof grantPartyExp === 'function') ? grantPartyExp(exp) : new Array();
    this.floatTxt(mob.sp.x, mob.sp.y - 25, '+' + s + '沙' + dropMsg, '#2ecc71');
    mob.sp.destroy(); mob.lbl.destroy();

    if (mob.isBoss) {
      this.unlockBossPortal();
      this.hud('👑 Boss 擊破！撤離傳送門已開啟！' + dropMsg);
    } else {
      this.hud('⚔️ 擊殺 +' + s + '沙' + dropMsg);
    }

    // 角色升級時即時提示並彈出三選一技能學習／升級選單
    if (leveledList && leveledList.length > 0) {
      const m = leveledList[0];
      this.hud('⬆️ ' + m.name + ' 升至 Lv.' + m.lv + '！請選擇技能！');
      this.time.delayedCall(250, () => this.openLevelUpSkillModal(m));
    }
  }

  // 升級即時三選一選單（2 招可學習的新技能 + 1 招升級現有技能）
  openLevelUpSkillModal(m) {
    if (!m || (m.skillPts || 0) <= 0) return;
    this.modal = true;

    const allSkillIds = Object.keys(CustomSkillDB || {});
    const unlearned = allSkillIds.filter(id => id !== 'escape' && !(m.skills || new Array()).includes(id));
    const shuffledNew = unlearned.sort(() => Math.random() - 0.5).slice(0, 2);
    const existingSkill = m.skills[Math.floor(Math.random() * m.skills.length)];

    const b = this.mkModal(
      '🎉 升級了！【' + m.name + '】升至 Lv.' + m.lv + '\n' +
      '獲得 1 點技能點數（剩餘 ' + m.skillPts + ' 點），請從以下 3 項選擇：'
    );

    // 選項 1 & 2：學習 2 招新技能
    shuffledNew.forEach(newId => {
      const sk = CustomSkillDB[newId];
      this.mkBtn(b, '📖 學習新技能：【' + (sk ? sk.name : newId) + '】\n(' + (sk ? sk.desc : '') + ')', () => {
        m.skillPts -= 1;
        m.skills.push(newId);
        m.skillLv = m.skillLv || {};
        m.skillLv[newId] = 1;
        saveGame();
        this.closeM();
        this.hud('✨ ' + m.name + ' 學會了【' + (sk ? sk.name : newId) + '】！');
      }, '#2ecc71');
    });

    // 選項 3：升級 1 招現有技能
    if (existingSkill) {
      const sk = CustomSkillDB[existingSkill];
      const curLv = (m.skillLv && m.skillLv[existingSkill]) || 1;
      this.mkBtn(b, '⬆️ 升級技能：【' + (sk ? sk.name : existingSkill) + '】 Lv.' + curLv + ' ➔ Lv.' + (curLv + 1) + '\n(技能威力與基礎攻魔永久 +3)', () => {
        m.skillPts -= 1;
        m.skillLv = m.skillLv || {};
        m.skillLv[existingSkill] = curLv + 1;
        m.atk += 3;
        m.matk += 3;
        saveGame();
        this.closeM();
        this.hud('🔥 ' + m.name + ' 的【' + (sk ? sk.name : existingSkill) + '】升至 Lv.' + (curLv + 1) + '！');
      }, '#f1c40f');
    }
  }

openFortuneNpc(poi) {
if (poi.used) return alert('占卜師已經為你的隊伍祈福過了。');
this.modal = true;
const b = this.mkModal('🧙 神秘占卜師 (金沙: ' + GameData.sand + ')\n「花費 30 金沙，為全隊祈求深淵祝福？」');
this.mkBtn(b, '✨ 獻上 30 金沙祈福（全隊永久 ATK+3 & 回滿生命）', () => {
if (GameData.sand < 30) return alert('金沙不足 30！');
GameData.sand -= 30;
this.units.forEach(u => { u.m.atk += 3; u.m.matk += 3; u.m.hp = u.m.maxHp; u.m.armour = u.m.maxArmour; });
saveGame();
poi.used = true;
this.closeM();
this.hud('🌟 獲得占卜師祝福：全隊永久 ATK+3 並回滿狀態！');
}, '#9b59b6');
this.mkBtn(b, '婉拒離開', () => this.closeM(), '#666');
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
    const newL = this.units.at(this.lead);
    if (newL && !newL.useAdvArt) newL.vis.setTint(0xf1c40f);
    this.cameras.main.startFollow(newL.sp, true, 0.15, 0.15);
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
    const newL = this.units.at(this.lead);
    if (newL) {
      if (!newL.useAdvArt) newL.vis.setTint(0xf1c40f);
      this.cameras.main.startFollow(newL.sp, true, 0.15, 0.15);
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
    const L = this.units.at(this.lead);
    this.spawnUnit(en.m, L.sp.x - 30, L.sp.y, false);
    this.hud('✨ ' + msg); this.openFire();
  }

  openRecruit(poi) {
    if (poi.used) return;
    this.modal = true;
    const L = this.units.at(this.lead);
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
          this.spawnUnit(old.m, L.sp.x - 30, L.sp.y, false);
          this.closeM(); this.hud('✨ ' + old.m.name + ' 重逢歸隊！');
        }, '#2ecc71');
      } else {
        this.units.forEach((u, i) => this.mkBtn(b, '遺棄【' + u.m.name + '】以讓出位置', () => {
          poi.used = true;
          this.detach(i, 'abandoned', '野外營地');
          RunState.detachedMembers.splice(RunState.detachedMembers.indexOf(old), 1);
          RunState.party.push(old.m);
          this.spawnUnit(old.m, L.sp.x - 30, L.sp.y, false);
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
        this.spawnUnit(cand, L.sp.x - 30, L.sp.y, false);
        this.closeM(); this.hud('🤝 招募了 ' + cand.name);
      }, '#2ecc71');
    } else {
      this.units.forEach((u, i) => this.mkBtn(b, '遺棄【' + u.m.name + '】換他入隊', () => {
        poi.used = true; this.detach(i, 'abandoned', '野外營地');
        RunState.party.push(cand); this.spawnUnit(cand, L.sp.x - 30, L.sp.y, false);
        this.closeM();
      }, '#e67e22'));
    }
    this.mkBtn(b, '婉拒離開', () => { poi.used = true; this.closeM(); }, '#666');
  }

  unlockBossPortal() {
    const portal = this.pois.find(p => p.type === 'portal');
    if (portal) {
      portal.title = '✨ 凱旋傳送門 (可安全撤離)';
      const idx = this.pois.indexOf(portal);
      if (this.poiL.at(idx)) this.poiL.at(idx).setText(portal.title).setColor('#2ecc71');
      const sp = this.poiG.getChildren().at(idx);
      if (sp) sp.setTint(0x2ecc71);
    }
  }

  nextFloor() {
    const bossAlive = this.mobs.some(m => m.isBoss && m.hp > 0);
    if (bossAlive) {
      alert('🔒 傳送門被強大的氣息封印了！必須先擊敗本層的守關 Boss！');
      return;
    }

    const depth = Math.abs(RunState.floor || 1);
    if (depth % 5 === 0) {
      this.modal = true;
      const shoppers = (RunState.detachedMembers || new Array()).filter(x => x.status === 'shop').length;
      const warn = shoppers > 0 ? ('\n⚠️ 注意：仍有 ' + shoppers + ' 名留守商店隊員未召回，離開將變為 LOST！') : '';
      const b = this.mkModal('👑 守關 Boss 討伐完成！\n當前攜帶：⏳' + GameData.sand + ' 金沙 | 🪙' + GameData.coin + ' 金幣' + warn);

      this.mkBtn(b, '🏠 安全撤離回集會所 (保留100%戰利品)', () => {
        (RunState.detachedMembers || new Array()).forEach(e => { if (e.status === 'shop') e.status = 'lost'; });
        saveGame();
        this.closeM();
        this.cleanupUI();
        this.scene.start('HubScene');
      }, '#2ecc71');

      this.mkBtn(b, '🌀 不回城，繼續深入下一層！', () => {
        this.closeM();
        this.proceedToNextFloor();
      }, '#8e44ad');
      return;
    }

    this.proceedToNextFloor();
  }

  proceedToNextFloor() {
    saveGame();
    let lost = 0;
    (RunState.detachedMembers || new Array()).forEach(e => { if (e.status === 'shop') { e.status = 'lost'; lost++; } });
    RunState.floor += RunState.direction;
    this.buildLevel();
    if (lost) this.hud('⚠️ 過層！' + lost + '名未歸隊留守者變 LOST！');
  }

  openSkillsPanel() {
    this.modal = true;
    const b = this.mkModal('📜 隊伍一覽 (點擊角色可命名/點技能點/裝備)');
    const tag = { Fast: '⚡瞬發', Norm: '⚔️招式', Charge: '🔒蓄力', Spell: '🔮吟唱' };
    this.units.forEach((u, idx) => {
      const skNames = (u.m.skills || new Array()).map(id => {
        const s = CustomSkillDB[id];
        return s ? s.name + '[' + (tag[s.type] || s.type) + ']' : id;
      }).join('、');
      const card = document.createElement('div');
      card.style.cssText = 'background:rgba(255,255,255,0.08);border:1px solid #f5b041;border-radius:5px;padding:6px;margin-top:6px;cursor:pointer;';
      const tDiv = document.createElement('div');
      tDiv.style.cssText = 'color:#f1c40f;font-weight:bold;';
      tDiv.textContent = u.m.name + ' Lv.' + u.m.lv + ((u.m.skillPts > 0) ? (' [✨' + u.m.skillPts + '點可用]') : '') + ' ➔ 點擊管理';
      const sDiv = document.createElement('div');
      sDiv.style.cssText = 'font-size:11px;color:#88c0d0;';
      sDiv.textContent = '招式：' + skNames;
      card.append(tDiv, sDiv);
      card.onclick = () => this.openMemberDetailPanel(idx);
      b.appendChild(card);
    });
    this.mkBtn(b, '關閉招式表', () => this.closeM(), '#666');
  }

  openMemberDetailPanel(unitIdx) {
    const u = this.units.at(unitIdx);
    if (!u || !u.m) return;
    const m = u.m;

    this.modal = true;
    const wp = (typeof WeaponMeta !== 'undefined' && WeaponMeta[m.weapon]) || { mode: 'melee', atkBonus: 0, matkBonus: 0 };
    const formTxt = m.formation === 'front' ? '🛡️前排坦克' : '🏹後排輸出';
    const armorTypes = new Array('布甲', '圓盾', '斗篷', '暗殺面紗', '跆拳白帶', '黑帶', '魔法靴', '頭帶', '巫師帽', '宗師之袍');

    const b = this.mkModal(
      '👤 ' + m.name + ' [Lv.' + m.lv + ' ' + m.rank + '級]\n' +
      '❤️' + m.hp + '/' + m.maxHp + ' 🛡️' + m.armour + '/' + m.maxArmour + ' 👟M:' + m.move + '\n' +
      '⚔️ATK:' + (m.atk + (wp.atkBonus || 0)) + ' 🔮MATK:' + (m.matk + (wp.matkBonus || 0)) + '\n' +
      '武器: ' + m.weapon + ' | 防具: ' + (m.armor || '無') + '\n' +
      '陣型: ' + formTxt + ' | ✨技能點: ' + (m.skillPts || 0)
    );

    if (m.weapon && m.weapon !== '徒手') {
      this.mkBtn(b, '❌ 解除武器【' + m.weapon + '】(退回背包)', () => {
        RunState.bagItems.push(m.weapon);
        m.weapon = '徒手';
        if (u.wpSp) u.wpSp.setVisible(false);
        saveGame();
        this.hud('🎒 已卸下武器');
        this.openMemberDetailPanel(unitIdx);
      }, '#e74c3c');
    }

    if (m.armor && m.armor !== '無') {
      this.mkBtn(b, '❌ 解除防具【' + m.armor + '】(退回背包)', () => {
        const aInfo = (typeof WeaponMeta !== 'undefined') ? WeaponMeta[m.armor] : null;
        const armVal = (aInfo && aInfo.armBonus) ? aInfo.armBonus : 8;
        m.maxArmour = Math.max(0, m.maxArmour - armVal);
        m.armour = Math.min(m.armour, m.maxArmour);
        RunState.bagItems.push(m.armor);
        m.armor = '無';
        saveGame();
        this.hud('🎒 已卸下防具');
        this.openMemberDetailPanel(unitIdx);
      }, '#e74c3c');
    }

    if (RunState.bagItems && RunState.bagItems.length > 0) {
      RunState.bagItems.forEach((itemName, bIdx) => {
        const isArmor = armorTypes.includes(itemName);
        this.mkBtn(b, (isArmor ? '🛡️ 穿戴防具' : '⚔️ 裝備武器') + '【' + itemName + '】', () => {
          if (isArmor) {
            if (m.armor && m.armor !== '無') {
              const oldInfo = (typeof WeaponMeta !== 'undefined') ? WeaponMeta[m.armor] : null;
              const oldVal = (oldInfo && oldInfo.armBonus) ? oldInfo.armBonus : 8;
              m.maxArmour = Math.max(0, m.maxArmour - oldVal);
              m.armour = Math.min(m.armour, m.maxArmour);
              RunState.bagItems.push(m.armor);
            }
            m.armor = itemName;
            const wInfo = (typeof WeaponMeta !== 'undefined') ? WeaponMeta[itemName] : null;
            const addArm = (wInfo && wInfo.armBonus) ? wInfo.armBonus : 8;
            m.maxArmour += addArm;
            m.armour += addArm;
          } else {
            if (m.weapon && m.weapon !== '徒手') RunState.bagItems.push(m.weapon);
            m.weapon = itemName;
            const newWpTex = this.getWeaponTextureKey ? this.getWeaponTextureKey(m.weapon) : null;
            if (u.wpSp) {
              u.wpSp.setVisible(Boolean(newWpTex));
              if (newWpTex) u.wpSp.setTexture(newWpTex);
            }
          }
          RunState.bagItems.splice(bIdx, 1);
          saveGame();
          this.hud('✨ ' + m.name + ' 裝備了 ' + itemName);
          this.openMemberDetailPanel(unitIdx);
        }, '#e67e22');
      });
    }

    this.mkBtn(b, '✏️ 重新命名角色', () => {
      const newName = prompt('請輸入角色新名字：', m.name.split('(').shift());
      if (newName && newName.trim()) {
        m.name = newName.trim() + '(' + m.job + ')';
        saveGame(); this.hud(); this.openMemberDetailPanel(unitIdx);
      }
    }, '#3498db');

    this.mkBtn(b, '🔄 切換陣型 (目前: ' + formTxt + ')', () => {
      m.formation = (m.formation === 'front') ? 'back' : 'front';
      saveGame(); this.openMemberDetailPanel(unitIdx);
    }, '#9b59b6');

    if ((m.skillPts || 0) > 0) {
      this.mkBtn(b, '🌟 使用技能點（開啟三選一學習／升級視窗）', () => {
        this.openLevelUpSkillModal(m);
      }, '#f1c40f');
    }

    if (typeof getAvailablePromotions === 'function') {
      getAvailablePromotions(m).forEach(rec => {
        this.mkBtn(b, '👑 立即轉職 ➔ 【' + rec.to + '】', () => {
          promoteMember(m, rec); saveGame();
          this.hud('🌟 ' + m.name + ' 轉職成功！');
          this.openMemberDetailPanel(unitIdx);
        }, '#2ecc71');
      });
    }

    this.mkBtn(b, '返回隊伍列表', () => this.openSkillsPanel(), '#666');
  }


openBagPanel() {
this.modal = true;
const b = this.mkModal('🎒 團隊物品欄 (' + RunState.bagItems.length + ' 件)');
const info = document.createElement('div');
info.style.cssText = 'margin:8px 0;color:' + (RunState.bagItems.length ? '#2ecc71' : '#aaa') + ';';
info.textContent = RunState.bagItems.length ? ('持有：' + RunState.bagItems.join('、') + '\n(點擊右上角📜隊伍/招式可為各隊員分配裝備)') : '背包為空，擊敗敵人或在商店可獲得裝備。';
b.appendChild(info);
this.mkBtn(b, '關閉物品欄', () => this.closeM(), '#666');
}
mkModal(txt) {
this.closeM(false);
const b = document.createElement('div'); b.id = 'm-box';
b.style.cssText = 'position:fixed;top:44%;left:50%;transform:translate(-50%,-50%);width:90%;max-width:340px;max-height:78%;overflow-y:auto;background:rgba(18,20,29,0.96);border:2px solid #f5b041;border-radius:8px;padding:12px;z-index:500;font-size:12px;color:#fff;';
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
closeM(res = true) {
const o = document.getElementById('m-box');
if (o) o.remove();
if (res) this.modal = false;
}
cleanupUI() {
new Array('thud', 'ibtn', 'sbar', 'jbase', 'm-box').forEach(id => {
const el = document.getElementById(id);
if (el) el.remove();
});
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
btnSk.textContent = '📜隊伍/招式';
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