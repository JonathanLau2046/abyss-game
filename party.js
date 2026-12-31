const RandomNames = ['凱恩', '莉莉絲', '雷歐', '賽琳娜', '莫德雷德', '艾琳', '加雷斯', '薇薇安'];

// 生成一名指定職業或隨機F/E/D級隊員
function createMemberByJob(jobName, customName) {
  const data = JobDB[jobName] || JobDB['冒險者'];
  const firstSkill = (data.skills && data.skills.length > 0) ? data.skills[0] : 'reckless';
  const skillLv = {};
  skillLv[firstSkill] = 1;

  return {
    id: 'm_' + Math.random().toString(36).substr(2, 5),
    name: customName || jobName,
    job: jobName,
    rank: data.rank,
    lv: 1,
    exp: 0,
    hp: data.hp, maxHp: data.hp,
    armour: data.arm, maxArmour: data.arm,
    move: data.move, atk: data.atk, matk: data.matk,
    weapon: '徒手',
    armor: '無',
    hairId: 1 + Math.floor(Math.random() * 3),
    formation: (data.arm >= 16 || data.hp >= 115) ? 'front' : 'back',
    personalBag: new Array(),
    skillPts: 0,
    skills: new Array(firstSkill), // 初始只擁有 1 招職業起始技能
    skillLv: skillLv,
    cooldowns: {}, charging: null, spells: new Array()
  };
}

function grantPartyExp(expGain) {
  const leveledMembers = new Array();
  getAliveParty().forEach(m => {
    m.exp += expGain;
    while (m.exp >= m.lv * 30) {
      m.exp -= m.lv * 30;
      m.lv += 1;
      m.skillPts = (m.skillPts || 0) + 1; // 每升 1 級獲得 1 點技能點數
      m.maxHp += 12;
      m.hp = Math.min(m.maxHp, m.hp + 12);
      m.atk += 3;
      m.matk += 3;
      if (m.lv % 2 === 0) { m.maxArmour += 3; m.armour += 3; }
      if (!leveledMembers.includes(m)) leveledMembers.push(m);
    }
  });
  return leveledMembers;
}


function generateRandomMember(isMain) {
  if (isMain) {
    const startJob = JobDB[GameData.job] ? GameData.job : '冒險者';
    return createMemberByJob(startJob, '隊長(' + startJob + ')');
  }
  const pool = Object.keys(JobDB).filter(k => ['F', 'E', 'D'].includes(JobDB[k].rank));
  const pick = pool[Math.floor(Math.random() * pool.length)];
  const rName = RandomNames[Math.floor(Math.random() * RandomNames.length)];
  return createMemberByJob(pick, rName + '(' + pick + ')');
}

function initParty() {
  RunState.bagItems = new Array();
  RunState.detachedMembers = new Array();
  // 第 1 位永遠是玩家隊長，接著依序加入酒吧招募的同伴（上限共 4 人）
  RunState.party = new Array(generateRandomMember(true));
  const count = Math.min(3, GameData.hiredCount || 0);
  for (let i = 0; i < count; i++) {
    RunState.party.push(generateRandomMember(false));
  }
}




function getAliveParty() {
  return RunState.party.filter(m => m.hp > 0);
}

// 查詢某隊員目前滿足哪些轉職條件
function getAvailablePromotions(member) {
  return PromotionRecipes.filter(r => {
    const matchJob = r.from ? member.job === r.from : member.rank === r.rankReq;
    const matchLv = member.lv >= r.lv;
    const matchItem = !r.item || (RunState.bagItems && RunState.bagItems.includes(r.item));
    return matchJob && matchLv && matchItem;
  });
}

// 執行轉職並消耗對應裝備
function promoteMember(member, recipe) {
  if (recipe.item) {
    const idx = RunState.bagItems.indexOf(recipe.item);
    if (idx > -1) RunState.bagItems.splice(idx, 1);
    member.weapon = recipe.item;
  }
  const newData = JobDB[recipe.to];
  member.job = recipe.to;
  member.rank = newData.rank;
  member.name = member.name.replace(/\(.*?\)/, '(' + recipe.to + ')');
  member.maxHp = newData.hp; member.hp = newData.hp;
  member.maxArmour = newData.arm; member.armour = newData.arm;
  member.move = newData.move; member.atk = newData.atk; member.matk = newData.matk;
  member.skills = newData.skills.slice();
}

