// === 第一階段：直向視窗＋橫向卷軸物理原型 ===
// 建議在 index.html 的 Phaser config 中開啟 physics: { default: 'arcade', arcade: { gravity: { y: 900 } } }

class SideDungeonScene extends Phaser.Scene {
  constructor() {
    super('SideDungeonScene');
  }

  create() {
    const viewW = this.scale.width;   // 直向寬度 (例如 360~420)
    const viewH = this.scale.height;  // 直向高度 (例如 640~750)
    const stageH = Math.floor(viewH * 0.56); // 上半部 56% 為橫向戰鬥舞台
    const worldW = 3200; // 單層橫向走廊總長度

    // 1. 設定世界邊界與背景
    this.physics.world.setBounds(0, 0, worldW, stageH);
    this.add.tileSprite(worldW / 2, stageH / 2, worldW, stageH, null)
      .setFillStyle(RunState.direction > 0 ? 0x162238 : 0x241114);

    // 視覺格線輔助（方便看出角色在移動）
    const grid = this.add.grid(worldW / 2, stageH / 2, worldW, stageH, 64, 64, 0x000000, 0, 0xffffff, 0.06);

    // 2. 建立地面與單向浮空平台
    this.platforms = this.physics.add.staticGroup();
    const groundY = stageH - 20;
    const ground = this.add.rectangle(worldW / 2, groundY, worldW, 40, 0x3b302a);
    this.physics.add.existing(ground, true);
    this.platforms.add(ground);

    // 沿路生成幾個測試用浮空平台（支援下跳穿透）
    this.oneWayPlatforms = this.physics.add.staticGroup();
    for (let px = 300; px < worldW - 300; px += 380) {
      const py = groundY - 95 - (px % 2 === 0 ? 0 : 45);
      const plat = this.add.rectangle(px, py, 140, 14, 0x7f8c8d);
      this.physics.add.existing(plat, true);
      plat.body.checkCollision.down = false;
      plat.body.checkCollision.left = false;
      plat.body.checkCollision.right = false;
      this.oneWayPlatforms.add(plat);
    }

    // 3. 初始化隊伍角色實體 (使用不同速度測試掉隊)
    if (!RunState.party || RunState.party.length === 0) {
      // 若直接測試此場景，自動生成 4 名不同 Move 值的測試隊員
      RunState.party = [
        createMemberByJob('小偷', '隊長(小偷)'),     // Move 17 (快)
        createMemberByJob('浪人', '雷歐(浪人)'),     // Move 16 (中)
        createMemberByJob('足輕', '凱恩(足輕)'),     // Move 12 (慢)
        createMemberByJob('喪屍', '阿呆(喪屍)')      // Move 8  (極慢，容易掉隊)
      ];
    }
    RunState.detachedMembers = RunState.detachedMembers || [];

    this.leaderIdx = 0; // 當前主控角色索引
    this.units = [];    // 場上物理角色陣列
    this.jumpHistory = []; // 紀錄隊長跳躍點，讓隊友在同位置起跳

    const rankColors = { F: 0x95a5a6, E: 0x3498db, D: 0x2ecc71, C: 0x9b59b6, B: 0xe67e22, A: 0xe74c3c, S: 0xf1c40f };

    RunState.party.forEach((m, idx) => {
      const startX = 140 - idx * 35;
      const startY = groundY - 50;

      // 角色矩形（未來直接替換為你的像素 Sprite）
      const bodyRect = this.add.rectangle(startX, startY, 26, 38, rankColors[m.rank] || 0x3498db)
        .setStrokeStyle(2, idx === 0 ? 0xf1c40f : 0xffffff);
      this.physics.add.existing(bodyRect);
      bodyRect.body.setCollideWorldBounds(true);
      bodyRect.body.setMaxVelocityY(650);

      // 頭頂名稱與掉隊倒數文字
      const label = this.add.text(startX, startY - 30, m.name + '\nMove:' + m.move, {
        fontFamily: 'Cubic11, monospace', fontSize: '10px', color: '#fff', align: 'center', stroke: '#000', strokeThickness: 2
      }).setOrigin(0.5);

      this.physics.add.collider(bodyRect, this.platforms);
      this.physics.add.collider(bodyRect, this.oneWayPlatforms, null, (u, p) => !u.dropThrough, this);

      this.units.push({
        member: m,
        sprite: bodyRect,
        label: label,
        outTimer: 0,      // 超出畫面計時器
        isCrouching: false
      });
    });

    // 4. 設定相機跟隨（只鎖定在直向畫面的上半部舞台）
    this.cameras.main.setViewport(0, 0, viewW, stageH);
    this.cameras.main.setBounds(0, 0, worldW, stageH);
    this.cameras.main.startFollow(this.units[this.leaderIdx].sprite, true, 0.12, 0.12);

    // 5. 設定鍵盤控制 + 建立直向底部操作面板
    this.keys = this.input.keyboard.addKeys('A,D,W,S,LEFT,RIGHT,UP,DOWN,SPACE,ONE,TWO,THREE,FOUR');
    this.vInput = { left: false, right: false, jump: false, down: false }; // 虛擬按鍵狀態
    this.buildPortraitControls(viewW, viewH, stageH);
  }

  // 切換主控角色 (0 ~ 3)
  switchLeader(newIdx) {
    if (!this.units[newIdx] || this.units[newIdx].member.hp <= 0) return;
    if (this.leaderIdx === newIdx) return;

    // 取消舊隊長金框，套用新隊長金框
    this.units[this.leaderIdx].sprite.setStrokeStyle(2, 0xffffff);
    this.leaderIdx = newIdx;
    this.units[this.leaderIdx].sprite.setStrokeStyle(3, 0xf1c40f);
    this.units[this.leaderIdx].outTimer = 0; // 切換過去立刻重置掉隊計時

    this.cameras.main.startFollow(this.units[this.leaderIdx].sprite, true, 0.12, 0.12);
    this.refreshBottomUI();
  }

  update(time, delta) {
    const dt = delta / 1000;
    const leaderUnit = this.units[this.leaderIdx];
    if (!leaderUnit) return;

    // 快捷鍵 1~4 切換角色
    if (Phaser.Input.Keyboard.JustDown(this.keys.ONE)) this.switchLeader(0);
    if (Phaser.Input.Keyboard.JustDown(this.keys.TWO)) this.switchLeader(1);
    if (Phaser.Input.Keyboard.JustDown(this.keys.THREE)) this.switchLeader(2);
    if (Phaser.Input.Keyboard.JustDown(this.keys.FOUR)) this.switchLeader(3);

    // --- A. 主控角色移動、跳躍、下蹲 ---
    const lBody = leaderUnit.sprite.body;
    const lSpeed = leaderUnit.member.move * 16; // Move值直接決定跑速
    const moveLeft = this.keys.A.isDown || this.keys.LEFT.isDown || this.vInput.left;
    const moveRight = this.keys.D.isDown || this.keys.RIGHT.isDown || this.vInput.right;
    const pressJump = Phaser.Input.Keyboard.JustDown(this.keys.W) || Phaser.Input.Keyboard.JustDown(this.keys.UP) || Phaser.Input.Keyboard.JustDown(this.keys.SPACE) || this.vInput.jump;
    const pressDown = this.keys.S.isDown || this.keys.DOWN.isDown || this.vInput.down;

    if (moveLeft) lBody.setVelocityX(-lSpeed);
    else if (moveRight) lBody.setVelocityX(lSpeed);
    else lBody.setVelocityX(0);

    // 下蹲與穿過浮空平台
    if (pressDown) {
      leaderUnit.sprite.setScale(1, 0.6); // 視覺蹲下
      leaderUnit.sprite.dropThrough = true;
    } else {
      leaderUnit.sprite.setScale(1, 1);
      leaderUnit.sprite.dropThrough = false;
    }

    // 跳躍（只能在地板上跳）
    if (pressJump && lBody.blocked.down) {
      lBody.setVelocityY(-430);
      this.vInput.jump = false; // 消耗單次觸控跳躍
      // 紀錄起跳座標，讓後方隊友經過時跟著跳
      this.jumpHistory.push({ x: leaderUnit.sprite.x, time: time });
      if (this.jumpHistory.length > 10) this.jumpHistory.shift();
    }

    // --- B. 後方隊友跟隨與「超出畫面 5 秒 LOST」判定 ---
    const camView = this.cameras.main.worldView;

    for (let i = this.units.length - 1; i >= 0; i--) {
      const u = this.units[i];
      // 同步頭頂標籤位置
      u.label.setPosition(u.sprite.x, u.sprite.y - 32);

      if (i === this.leaderIdx) {
        u.label.setColor('#f1c40f');
        u.label.setText('▼ ' + u.member.name);
        continue;
      }

      const body = u.sprite.body;
      const spd = u.member.move * 16;
      const targetX = leaderUnit.sprite.x - (i * 38); // 隊形間距
      const dx = targetX - u.sprite.x;

      // 朝隊長位置移動
      if (Math.abs(dx) > 15) {
        body.setVelocityX(dx > 0 ? spd : -spd);
      } else {
        body.setVelocityX(0);
      }

      // 經過隊長起跳點時自動跟著跳
      const nearJump = this.jumpHistory.find(j => Math.abs(u.sprite.x - j.x) < 18 && (time - j.time) < 2500);
      if (nearJump && body.blocked.down) {
        body.setVelocityY(-430);
      }

      // 若隊長在下方且隊友在浮空平台上，自動下跳穿過平台
      if (leaderUnit.sprite.y > u.sprite.y + 50) {
        u.sprite.dropThrough = true;
      } else {
        u.sprite.dropThrough = false;
      }

      // 檢查是否超出直向螢幕視野 (左右邊界外)
      const isOffScreen = (u.sprite.x < camView.x - 15) || (u.sprite.x > camView.right + 15);
      if (isOffScreen) {
        u.outTimer += dt;
        const leftSec = Math.max(0, 5 - u.outTimer).toFixed(1);
        u.label.setColor('#ff4d4d');
        u.label.setText('⚠️掉隊 ' + leftSec + 's');

        // 超過 5 秒正式標記為 LOST 並移出隊伍
        if (u.outTimer >= 5.0) {
          this.markMemberLost(i, '因速度過慢掉隊失聯');
        }
      } else {
        u.outTimer = 0;
        u.label.setColor('#ffffff');
        u.label.setText(u.member.name + ' (M:' + u.member.move + ')');
      }
    }
  }

  // 標記隊員為 LOST 並移出 activeParty
  markMemberLost(unitIdx, reason) {
    const lostUnit = this.units[unitIdx];
    const m = lostUnit.member;

    RunState.detachedMembers.push({
      member: m,
      status: 'lost',
      lostFloor: RunState.floor || 1,
      reason: reason
    });

    // 銷毀場上物件與陣列資料
    lostUnit.sprite.destroy();
    lostUnit.label.destroy();
    this.units.splice(unitIdx, 1);
    RunState.party.splice(unitIdx, 1);

    // 修正隊長索引避免錯位
    if (this.leaderIdx >= unitIdx && this.leaderIdx > 0) {
      this.leaderIdx--;
    }
    this.units[this.leaderIdx].sprite.setStrokeStyle(3, 0xf1c40f);
    this.cameras.main.startFollow(this.units[this.leaderIdx].sprite, true, 0.12, 0.12);

    this.refreshBottomUI('⚠️ ' + m.name + ' ' + reason + ' (已標記為 LOST)！');
  }

  // 建立直向螢幕下半部的操作介面（角色切換卡＋虛擬方向跳蹲鍵）
  buildPortraitControls(viewW, viewH, stageH) {
    let ui = document.getElementById('side-portrait-ui');
    if (ui) ui.remove();

    ui = document.createElement('div');
    ui.id = 'side-portrait-ui';
    ui.style.cssText = `
      position: fixed; left: 0; top: ${stageH}px; width: 100%; height: ${viewH - stageH}px;
      background: #12141d; border-top: 2px solid #f5b041; box-sizing: border-box;
      padding: 8px; display: flex; flex-direction: column; justify-content: space-between;
      font-family: "Cubic11", monospace; color: #fff; user-select: none; z-index: 99;
    `;
    document.body.appendChild(ui);
    this.uiContainer = ui;
    this.refreshBottomUI('💡 嘗試向右狂奔，觀察 Move 8 的喪屍掉隊 5 秒變成 LOST！');
  }

    refreshBottomUI(noticeMsg) {
    if (!this.uiContainer) return;
    if (this.idleHintTimer) clearTimeout(this.idleHintTimer);

    const lostNames = (RunState.detachedMembers || [])
      .filter(d => d.status === 'lost')
      .map(d => d.member.name)
      .join('、') || '無';

    this.uiContainer.innerHTML = `
      <div style="font-size:11px; color:#f5b041; display:flex; justify-content:space-between; gap:6px;">
        <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${noticeMsg || '點擊卡片切換角色'}</span>
        <span style="color:#e74c3c; white-space:nowrap;">LOST: ${lostNames}</span>
      </div>

      <!-- 1~4 號角色切換卡片列 -->
      <div id="switch-bar" style="display:grid; grid-template-columns:repeat(4, 1fr); gap:6px; margin:6px 0; z-index:2;"></div>

      <!-- 全區域觸控感應區 -->
      <div id="joy-zone" style="flex:1; position:relative; touch-action:none; display:flex; align-items:center; justify-content:center;">
        <!-- 預設隱藏，靜止 5 秒才淡入的提示文字 -->
        <span id="joy-hint" style="opacity:0; transition:opacity 0.5s ease; font-size:12px; color:rgba(255,255,255,0.25); pointer-events:none; letter-spacing:1px;">
          [ 按住此區任意位置滑動：左右移動 / 上跳 / 下蹲 ]
        </span>

        <!-- 預設隱藏的浮動搖桿 -->
        <div id="joy-base" style="
          display: none; width: 110px; height: 110px; border-radius: 50%;
          background: radial-gradient(circle, rgba(30,34,48,0.85) 55%, rgba(44,62,80,0.9) 100%);
          border: 2px solid rgba(245,176,65,0.75); position: fixed; pointer-events: none; z-index: 999;
          box-shadow: 0 0 15px rgba(0,0,0,0.6);
        ">
          <span style="position:absolute; top:5px; left:50%; transform:translateX(-50%); font-size:10px; color:#88c0d0;">▲</span>
          <span style="position:absolute; bottom:5px; left:50%; transform:translateX(-50%); font-size:10px; color:#88c0d0;">▼</span>
          <span style="position:absolute; left:7px; top:50%; transform:translateY(-50%); font-size:10px; color:#88c0d0;">◀</span>
          <span style="position:absolute; right:7px; top:50%; transform:translateY(-50%); font-size:10px; color:#88c0d0;">▶</span>

          <div id="joy-knob" style="
            width: 44px; height: 44px; border-radius: 50%;
            background: #f5b041; border: 2px solid #fff;
            position: absolute; left: 33px; top: 33px;
            box-shadow: 0 3px 8px rgba(0,0,0,0.5);
          "></div>
        </div>
      </div>
    `;

    // 渲染 1~4 號切換卡片
    const bar = document.getElementById('switch-bar');
    this.units.forEach((u, idx) => {
      const isLeader = idx === this.leaderIdx;
      const shortName = u.member.name.split('(')[0];
      const card = document.createElement('button');
      card.style.cssText = `
        padding: 6px 2px; font-size: 11px; border-radius: 6px; color: #fff; font-family: inherit;
        background: ${isLeader ? '#3b2d14' : '#1e2230'};
        border: 2px solid ${isLeader ? '#f1c40f' : '#444'};
      `;
      card.innerHTML = `<b>[${idx + 1}] ${shortName}</b><br><span style="color:#88c0d0;">Move:${u.member.move}</span>`;
      card.onclick = () => this.switchLeader(idx);
      bar.appendChild(card);
    });

    // 綁定浮動虛擬搖桿與 5 秒靜止提示計時
    const zone = document.getElementById('joy-zone');
    const base = document.getElementById('joy-base');
    const knob = document.getElementById('joy-knob');
    const hint = document.getElementById('joy-hint');
    if (!zone || !base || !knob) return;

    const startIdleTimer = () => {
      if (this.idleHintTimer) clearTimeout(this.idleHintTimer);
      this.idleHintTimer = setTimeout(() => {
        if (!dragging && hint) hint.style.opacity = '1';
      }, 5000);
    };

    const baseHalf = 55;
    const knobCenter = 33;
    const maxR = 35;
    let dragging = false;
    let originX = 0;
    let originY = 0;
    let jumpTriggered = false;

    const resetJoy = () => {
      dragging = false;
      jumpTriggered = false;
      base.style.display = 'none';
      knob.style.left = knobCenter + 'px';
      knob.style.top = knobCenter + 'px';
      this.vInput.left = false;
      this.vInput.right = false;
      this.vInput.down = false;
      this.vInput.jump = false;
      startIdleTimer(); // 放開手指後開始倒數 5 秒
    };

    const updateJoy = (e) => {
      let dx = e.clientX - originX;
      let dy = e.clientY - originY;

      const dist = Math.hypot(dx, dy);
      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      knob.style.left = (knobCenter + dx) + 'px';
      knob.style.top = (knobCenter + dy) + 'px';

      this.vInput.left = dx < -10;
      this.vInput.right = dx > 10;
      this.vInput.down = dy > 16;

      if (dy < -18) {
        if (!jumpTriggered) {
          this.vInput.jump = true;
          jumpTriggered = true;
        }
      } else {
        jumpTriggered = false;
      }
    };

    zone.onpointerdown = (e) => {
      e.preventDefault();
      zone.setPointerCapture(e.pointerId);
      dragging = true;
      originX = e.clientX;
      originY = e.clientY;

      // 觸碰瞬間清除計時並隱藏提示文字
      if (this.idleHintTimer) clearTimeout(this.idleHintTimer);
      if (hint) hint.style.opacity = '0';

      base.style.left = (originX - baseHalf) + 'px';
      base.style.top = (originY - baseHalf) + 'px';
      base.style.display = 'block';

      updateJoy(e);
    };

    zone.onpointermove = (e) => {
      if (!dragging) return;
      e.preventDefault();
      updateJoy(e);
    };

    zone.onpointerup = resetJoy;
    zone.onpointercancel = resetJoy;

    // 畫面剛載入時啟動初次 5 秒靜止計時
    startIdleTimer();
  }
}