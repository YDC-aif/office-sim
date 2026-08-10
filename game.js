// ============================================================
//  入职第一天 - 像素风办公模拟器 v4.0
//  保留所有低级代码，重写全部高级系统
// ============================================================

window.addEventListener('error', function(e) {
  console.error('[Game Error]', e.message, e.filename, e.lineno);
});

const canvas = document.getElementById('game');
if (!canvas) { console.error('Canvas #game not found!'); }
const ctx = canvas ? canvas.getContext('2d') : null;
if (ctx) ctx.imageSmoothingEnabled = false;

// ==================== 角色立绘图片加载系统 (完全保留) ====================
const PORTRAITS = {
  xiaojie:       'assets/qianzhi.png',
  receptionist:  'assets/xiaomei.png',
  zengzong:      'assets/zhaojingli.png',
  player:        'assets/player.png',
  coworker:      'assets/coworker.png',
  wangjie:       'assets/wangjie.png',
  xiaoxu:        'assets/xiaoxu.png',
  xiaocang:      'assets/xiaocang.png',
  xiaopang:      'assets/xiaopang.png',
  milktea:       'assets/milktea.png',
  xiuxi:         'assets/xiuxi.png',
  bg_desk:       'assets/bg_desk.png',
  item_printer:       'assets/item_printer.png',
  item_fridge:        'assets/item_fridge.png',
  item_phone:         'assets/item_phone.png',
  item_coffee:        'assets/item_coffee.png',
  item_water_cooler:  'assets/item_water_cooler.png',
  item_fish_tank:     'assets/item_fish_tank.png'
};
const imgCache = {};
Object.entries(PORTRAITS).forEach(([key, src]) => {
  const img = new Image();
  imgCache[key] = img;
  img.onload = () => { img._ok = true; };
  img.onerror = () => { img._ok = false; };
  img.src = src;
});
function drawPortraitOnCanvas(pctx, type, w, h) {
  const img = imgCache[type];
  if (!pctx || !pctx.canvas) return;
  const canvasEl = pctx.canvas;
  if (canvasEl.width !== w) canvasEl.width = w;
  if (canvasEl.height !== h) canvasEl.height = h;
  pctx.clearRect(0, 0, w, h);
  if (img && img._ok) {
    const ratio = img.width / img.height;
    const targetRatio = w / h;
    let sx, sy, sw, sh;
    if (ratio > targetRatio) {
      sh = img.height; sw = img.height * targetRatio;
      sx = (img.width - sw) / 2; sy = 0;
    } else {
      sw = img.width; sh = img.width / targetRatio;
      sx = 0; sy = (img.height - sh) / 2;
    }
    pctx.imageSmoothingEnabled = true;
    pctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  } else {
    pctx.fillStyle = '#2a2a3a'; pctx.fillRect(0, 0, w, h);
    pctx.fillStyle = '#ffd93d'; pctx.font = '14px sans-serif';
    pctx.textAlign = 'center'; pctx.fillText(type, w/2, h/2);
  }
}

const GAME = {
  TILE: 16,
  MAP_W: 72, MAP_H: 45,
  VIEW_W: 640, VIEW_H: 400,

  T: { FLOOR:0, WALL:1, DESK:2, CHAIR:3, PHONE:4, COMPUTER:5, FAX:6,
    PLANT:7, COFFEE:8, FISH_TANK:9, CABINET:10, DOOR:11, CLOCK:12,
    SIGN:13, WINDOW:14, RUG:15, PRINTER:16, WATER_COOLER:17,
    FILE_PILE:18, WHITEBOARD:19, LOCKER:20, STALL_WALL:21, SINK:22, MIRROR:23, COUCH:24, FRIDGE:25, MICROWAVE:26, TOILET:27, URINAL:28, TABLE:29, TV:30 },

  C: {
    fl:'#f5e6c8', fd:'#e8d5a8', fshade:'#dcc89a',
    wt:'#c8b89a', ws:'#a89878', wd:'#887858', wline:'#6a5a40',
    dw_light:'#d8b080', dw_mid:'#b88858', dw_dark:'#8a5a30', dw_edge:'#5a3a18',
    cb:'#3a3a4a', cd:'#2a2a3a', ch_shade:'#1a1a28',
    py:'#555566', ps:'#2a2a3a', pon:'#4af0a0', pstand:'#3a3a4a',
    pb:'#7a5a3a', pd:'#5a3a1a', plight:'#aa8866',
    pg_light:'#6aba6a', pg:'#4a9a4a', pg_dark:'#2a6a2a', pot:'#8a5a3a', pot_dark:'#5a3a1a',
    cu:'#ffffff', cd2:'#6a4a2a',
    fw:'#4aa8d0', fw_deep:'#2a7aa0', fo:'#ff9933', fbubble:'#cceeff',
    wo:'#b0885a', wod:'#7a5838',
    db:'#8a5a2a', dd2:'#5a3a1a',
    sk_light:'#ffd9b0', sk:'#f5c99a', sk_shade:'#c89060',
    sh:'#ffffff', sh_dark:'#e0e0e0', sh_collar:'#dddddd',
    sp:'#4a6a9a', sp_dark:'#3a5580',
    hr_light:'#6a4a2a', hr:'#3a2a1a', hr_dark:'#1a0a00',
    se:'#2a2a3a', se_shade:'#1a1a28',
    n1_light:'#88aacc', n1:'#6a8aaa', n1_dark:'#4a6888',
    n2_light:'#cc8888', n2:'#aa6a6a', n2_dark:'#884848',
    n3_light:'#aacc88', n3:'#8aaa6a', n3_dark:'#688848',
    n4_light:'#ccaa77', n4:'#aa8855', n4_dark:'#886633',
    ls_light:'#9a6acc', ls:'#7a4aaa', ls_dark:'#5a2a88',
    lt:'#ff3344', lt_dark:'#cc1122',
    xj_light:'#ffb0cc', xj:'#ff88aa', xj_dark:'#cc5577',
    xj_hr_light:'#d8446a', xj_hr:'#aa2244', xj_hr_dark:'#771128',
    glass:'#88ccff', glass_frame:'#2a4a6a',
    o:'#1a1a2a'
  },

  map: null,
  tick: 0,
  running: false,
  lastMoveX: 0, lastMoveY: 0,
  gameTime: 8 * 60,
  player: null,
  camera: { x: 0, y: 0 },
  npcs: [],
  inDialog: false,
  inMiniGame: false,
  dialogNPC: null,
  musicTimer: null,
  audioCtx: null, musicGain: null, sfxGain: null,

  taskList: [],
  taskCompletedIds: new Set(),
  taskIdCounter: 0,
  taskDeadlines: {},

  affection: {},
  affectionMax: 100,
  affectionEventFired: {},

  stamina: 100,
  maxStamina: 100,
  hp: 100,
  maxHp: 100,
  speedMul: 1,
  difficulty: 'normal',
  day: 1,
  careerLevel: 0,
  playerTitle: '实习生',
  inventory: [],
  sprinting: false,
  sprintTimer: 0,
  sprintStaminaDrain: 1.2,
  lowHpWarnTimer: 0,
  currentPeriod: 'morning',
  pendingEnding: null,
  tutorialShown: false,
  eventCooldown: 0,
  printerBroken: false,
  _stDrainRate: 0.5,
  _eventDamageMul: 1.0,
  activeTask: null,
  activeTaskGlowTimer: 0
};
if (typeof canvas !== "undefined" && canvas) {
  GAME.canvas = canvas;
  GAME.ctx = ctx;
  GAME.W = canvas.width;
  GAME.H = canvas.height;
}

// ==================== 地图生成 (完全保留) ====================
GAME._taskTiles = null;
GAME.generateMap = function() {
  const W = GAME.MAP_W, H = GAME.MAP_H;
  const m = Array(H).fill(null).map(() => Array(W).fill(GAME.T.FLOOR));
  const T = GAME.T;

  // ===== 外墙 =====
  for(let x=0;x<W;x++){ m[0][x]=T.WALL; m[H-1][x]=T.WALL; }
  for(let y=0;y<H;y++){ m[y][0]=T.WALL; m[y][W-1]=T.WALL; }
  // 门口
  for(let x=3;x<=7;x++) m[H-1][x]=T.DOOR;

  // ===== 隔断: CEO 办公室 (x 61-70, row 4-9, 开口 x=60) =====
  for(let y=4;y<=9;y++) m[y][61]=T.STALL_WALL;
  for(let x=61;x<=70;x++) m[3][x]=T.STALL_WALL;
  m[5][60]=T.DOOR; m[5][61]=T.FLOOR; // 门
  // CEO 办公室内
  m[4][65]=T.COMPUTER; m[4][66]=T.DESK; m[3][66]=T.CHAIR;
  m[4][68]=T.PLANT;
  m[7][65]=T.WHITEBOARD; m[8][68]=T.PLANT;

  // ===== 前台隔断 (x 2-6, row 4-6) =====
  for(let y=3;y<=6;y++) m[y][7]=T.STALL_WALL;

  // ===== 工位 A 组 (x 2-17, row 7-12) =====
  for(let x=2;x<=17;x+=4){
    m[9][x]=T.COMPUTER; m[9][x+1]=T.DESK; m[8][x+1]=T.CHAIR;
    m[12][x]=T.COMPUTER; m[12][x+1]=T.DESK; m[13][x+1]=T.CHAIR;
    m[9][x+2]=T.FILE_PILE;
  }
  m[7][2]=T.PLANT; m[7][17]=T.PLANT;
  m[14][4]=T.FAX; m[14][5]=T.FILE_PILE;

  // ===== 工位 B 组 (x 25-40, row 7-12) =====
  for(let x=25;x<=40;x+=4){
    m[9][x]=T.COMPUTER; m[9][x+1]=T.DESK; m[8][x+1]=T.CHAIR;
    m[12][x]=T.COMPUTER; m[12][x+1]=T.DESK; m[13][x+1]=T.CHAIR;
    m[14][x]=T.PHONE;
  }
  m[7][25]=T.PLANT; m[7][40]=T.PLANT;

  // ===== 工位 C 组 (x 45-60, row 7-12) =====
  for(let x=45;x<=60;x+=4){
    m[9][x]=T.COMPUTER; m[9][x+1]=T.DESK; m[8][x+1]=T.CHAIR;
    m[12][x]=T.COMPUTER; m[12][x+1]=T.DESK; m[13][x+1]=T.CHAIR;
  }
  m[7][50]=T.PHONE; m[7][55]=T.FILE_PILE;

  // ===== 复印区 (x 18-22, row 11-13) =====
  m[11][19]=T.PRINTER; m[11][20]=T.PRINTER;
  m[12][19]=T.FILE_PILE; m[12][20]=T.FAX;
  m[13][19]=T.FILE_PILE;

  // ===== 茶水间 (x 2-15, row 19-25) =====
  // 茶水间隔断
  for(let y=18;y<=25;y++) m[y][16]=T.STALL_WALL;
  m[21][16]=T.DOOR; m[21][15]=T.FLOOR;
  m[20][3]=T.WATER_COOLER; m[20][6]=T.COFFEE; m[20][8]=T.MICROWAVE; m[20][10]=T.FRIDGE;
  m[22][4]=T.SINK; m[22][8]=T.FILE_PILE; m[22][11]=T.PLANT;
  m[24][3]=T.TABLE; m[24][8]=T.COUCH; m[25][10]=T.COUCH;

  // ===== 走廊绿植 + 鱼缸 (x 18-22, row 19-25) =====
  m[19][19]=T.PLANT; m[21][20]=T.FISH_TANK; m[23][21]=T.PLANT; m[24][19]=T.CLOCK;

  // ===== 工位 D 组 (x 25-40, row 19-24) =====
  for(let x=25;x<=40;x+=4){
    m[21][x]=T.COMPUTER; m[21][x+1]=T.DESK; m[20][x+1]=T.CHAIR;
    m[24][x]=T.COMPUTER; m[24][x+1]=T.DESK; m[25][x+1]=T.CHAIR;
    m[22][x+2]=T.COFFEE;
  }
  m[19][30]=T.PLANT; m[19][35]=T.PHONE;

  // ===== 工位 E 组 (x 45-58, row 19-24) =====
  for(let x=45;x<=58;x+=4){
    m[21][x]=T.COMPUTER; m[21][x+1]=T.DESK; m[20][x+1]=T.CHAIR;
    m[24][x]=T.COMPUTER; m[24][x+1]=T.DESK; m[25][x+1]=T.CHAIR;
  }
  m[22][45]=T.FILE_PILE; m[22][50]=T.FAX; m[22][55]=T.FILE_PILE;

  // ===== 会议桌 (x 60-70, row 19-23) =====
  m[21][62]=T.TABLE; m[21][63]=T.TABLE; m[21][64]=T.TABLE;
  m[21][65]=T.TABLE; m[21][66]=T.TABLE; m[21][67]=T.TABLE; m[21][68]=T.TABLE;
  m[20][62]=T.CHAIR; m[20][64]=T.CHAIR; m[20][66]=T.CHAIR; m[20][68]=T.CHAIR;
  m[22][62]=T.CHAIR; m[22][64]=T.CHAIR; m[22][66]=T.CHAIR; m[22][68]=T.CHAIR;

  // ===== 公共区 row 30-40 =====
  m[32][3]=T.WHITEBOARD; m[33][3]=T.WHITEBOARD;
  m[35][5]=T.LOCKER; m[35][6]=T.LOCKER; m[35][7]=T.LOCKER; m[35][8]=T.LOCKER;
  m[37][5]=T.LOCKER; m[37][6]=T.LOCKER; m[37][7]=T.LOCKER; m[37][8]=T.LOCKER;
  m[34][12]=T.CLOCK; m[36][12]=T.SIGN;
  m[38][15]=T.PLANT; m[38][55]=T.PLANT; m[34][65]=T.PLANT; m[38][65]=T.PLANT;
  m[35][40]=T.WATER_COOLER; m[36][45]=T.COFFEE;
  m[30][35]=T.FAX; m[30][40]=T.FILE_PILE;

  // ===== 底部卫生间区域 (x 62-70, row 35-42) =====
  for(let y=35;y<=42;y++) m[y][61]=T.STALL_WALL;
  m[38][61]=T.DOOR; m[38][60]=T.FLOOR;
  m[37][64]=T.TOILET; m[38][65]=T.URINAL; m[39][66]=T.SINK; m[37][68]=T.MIRROR;

  return m;
};;


GAME._SOLID_TYPES = new Set([GAME.T.WALL, GAME.T.DESK, GAME.T.CABINET, GAME.T.STALL_WALL, GAME.T.LOCKER, GAME.T.FRIDGE, GAME.T.MICROWAVE, GAME.T.FISH_TANK, GAME.T.WATER_COOLER, GAME.T.PRINTER, GAME.T.COUCH, GAME.T.TABLE, GAME.T.SINK, GAME.T.TOILET, GAME.T.URINAL, GAME.T.WHITEBOARD, GAME.T.FAX, GAME.T.FILE_PILE, GAME.T.COMPUTER, GAME.T.PLANT, GAME.T.PHONE, GAME.T.COFFEE]);
GAME.isSolid = function(x, y) {
  if (x < 0 || y < 0 || x >= GAME.MAP_W || y >= GAME.MAP_H) return true;
  const t = GAME.map[y] && GAME.map[y][x];
  if (t === undefined) return true;
  if (GAME._SOLID_TYPES.has(t)) return true;
  return false;
};

GAME.checkCollision = function(cx, cy, radius) {
  const T = GAME.TILE;
  const minTX = Math.floor((cx - radius) / T);
  const maxTX = Math.floor((cx + radius) / T);
  const minTY = Math.floor((cy - radius) / T);
  const maxTY = Math.floor((cy + radius) / T);
  for (let ty = minTY; ty <= maxTY; ty++) {
    for (let tx = minTX; tx <= maxTX; tx++) {
      if (!GAME.isSolid(tx, ty)) continue;
      const nearestX = Math.max(tx*T, Math.min(cx, tx*T + T));
      const nearestY = Math.max(ty*T, Math.min(cy, ty*T + T));
      const dx = cx - nearestX, dy = cy - nearestY;
      if (dx*dx + dy*dy < radius*radius) return true;
    }
  }
  return false;
};

GAME.clampToMap = function(obj, radius) {
  const T = GAME.TILE;
  const maxX = GAME.MAP_W * T - radius - 1;
  const maxY = GAME.MAP_H * T - radius - 1;
  if (obj.x < radius) obj.x = radius;
  if (obj.y < radius) obj.y = radius;
  if (obj.x > maxX) obj.x = maxX;
  if (obj.y > maxY) obj.y = maxY;
};

// ==================== 精细瓦片绘制 (完全保留 + 新增 LOCKER) ====================
GAME.drawTile = function(ctx, type, px, py, tick) {
  const s = GAME.TILE, c = GAME.C, T = GAME.T;
  const tx = Math.floor(px/s), ty = Math.floor(py/s);
  switch(type) {
    case T.FLOOR: {
      const isEven = (tx + ty) % 2 === 0;
      ctx.fillStyle = isEven ? c.fl : c.fd;
      ctx.fillRect(px, py, s, s);
      const seed = tx * 7 + ty * 13;
      if (seed % 11 === 0) {
        ctx.fillStyle = c.fshade;
        ctx.fillRect(px + (seed % 10), py + 4 + (seed % 5), 2, 1);
      }
      if (seed % 17 === 0) {
        ctx.fillStyle = isEven ? '#e8d5a8' : '#dcc89a';
        ctx.fillRect(px + 3, py + 11, 3, 1);
      }
      ctx.fillStyle = 'rgba(0,0,0,0.05)';
      if (ty % 2 === 0) ctx.fillRect(px, py, s, 1);
      if (tx % 4 === 0) ctx.fillRect(px, py, 1, s);
      break;
    }
    case T.RUG: {
      ctx.fillStyle = c.fl; ctx.fillRect(px, py, s, s);
      ctx.fillStyle = '#8a3a4a'; ctx.fillRect(px+1, py+1, s-2, s-2);
      ctx.fillStyle = '#c85a6a'; ctx.fillRect(px+2, py+2, s-4, s-4);
      ctx.fillStyle = '#e87a8a'; ctx.fillRect(px+3, py+3, s-6, s-6);
      ctx.fillStyle = '#8a3a4a';
      ctx.fillRect(px+5, py+5, 6, 1); ctx.fillRect(px+5, py+9, 6, 1);
      ctx.fillRect(px+7, py+3, 1, s-6); ctx.fillRect(px+8, py+3, 1, s-6);
      ctx.fillStyle = '#ffccaa'; ctx.fillRect(px+7, py+7, 2, 2);
      break;
    }
    case T.WALL: {
      ctx.fillStyle = '#d8c8a8'; ctx.fillRect(px, py, s, 1);
      ctx.fillStyle = c.wt; ctx.fillRect(px, py+1, s, 3);
      ctx.fillStyle = c.ws; ctx.fillRect(px, py+4, s, s-5);
      ctx.fillStyle = c.wd; ctx.fillRect(px, py+s-2, s, 2);
      ctx.fillStyle = c.wline;
      ctx.fillRect(px+s/2, py+4, 1, s-5);
      ctx.fillRect(px, py+4, 1, 1); ctx.fillRect(px+s-1, py+4, 1, 1);
      ctx.fillRect(px+s/4, py+s-3, 1, 1);
      ctx.fillRect(px+s*3/4, py+s-3, 1, 1);
      if ((tx*3+ty*5)%13 === 0) {
        ctx.fillStyle = 'rgba(80,60,40,0.3)';
        ctx.fillRect(px+10, py+8, 2, 1);
      }
      break;
    }
    case T.WINDOW: {
      ctx.fillStyle = c.wt; ctx.fillRect(px, py, s, 3);
      ctx.fillStyle = '#557799'; ctx.fillRect(px, py+3, s, s-3);
      const lightAlpha = Math.sin(tick*0.01)*0.15 + 0.75;
      ctx.globalAlpha = lightAlpha;
      ctx.fillStyle = '#88aacc'; ctx.fillRect(px+2, py+5, s-4, s-8);
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      const cloudX = (tick*0.2 + tx*20) % (s-4);
      ctx.fillRect(px+2+cloudX, py+6, 4, 1);
      ctx.fillRect(px+3+cloudX, py+7, 2, 1);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#446677';
      ctx.fillRect(px, py+3, s, 1);
      ctx.fillRect(px+s/2-0.5, py+3, 1, s-3);
      ctx.fillRect(px, py, 1, s); ctx.fillRect(px+s-1, py, 1, s);
      ctx.fillStyle = c.wd; ctx.fillRect(px, py+s-1, s, 1);
      break;
    }
    case T.DESK: {
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.fillRect(px+1, py+s-3, 2, 2);
      ctx.fillRect(px+s-3, py+s-3, 2, 2);
      ctx.fillStyle = c.dw_edge; ctx.fillRect(px, py, s, s);
      ctx.fillStyle = c.dw_mid; ctx.fillRect(px+1, py+1, s-2, s-5);
      ctx.fillStyle = c.dw_light;
      ctx.fillRect(px+1, py+1, s-2, 2);
      ctx.fillRect(px+1, py+3, s-4, 1);
      ctx.fillStyle = c.dw_dark;
      ctx.fillRect(px+1, py+s-5, s-2, 3);
      ctx.fillStyle = 'rgba(90,60,24,0.25)';
      ctx.fillRect(px+2, py+5, s-4, 1);
      ctx.fillRect(px+2, py+9, s-4, 1);
      ctx.fillRect(px+2, py+12, s-6, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.fillRect(px+3, py+1, 2, 1);
      ctx.fillRect(px+11, py+2, 1, 1);
      ctx.fillStyle = c.dw_edge; ctx.fillRect(px, py+s-1, s, 1);
      break;
    }
    case T.CHAIR: {
      ctx.fillStyle = '#2a2a3a'; ctx.fillRect(px+3, py+2, s-6, 4);
      ctx.fillStyle = c.cb; ctx.fillRect(px+4, py+3, s-8, 2);
      ctx.fillStyle = '#4a4a5a'; ctx.fillRect(px+4, py+3, 2, 1);
      ctx.fillStyle = c.cd; ctx.fillRect(px+2, py+6, s-4, 5);
      ctx.fillStyle = c.ch_shade;
      ctx.fillRect(px+3, py+7, s-6, 3);
      ctx.fillRect(px+2, py+10, s-4, 1);
      ctx.fillStyle = '#3a3a4a'; ctx.fillRect(px+3, py+6, 3, 1);
      ctx.fillStyle = '#2a2a3a';
      ctx.fillRect(px+5, py+11, 1, 3); ctx.fillRect(px+10, py+11, 1, 3);
      ctx.fillRect(px+5, py+s-3, 2, 2); ctx.fillRect(px+s-7, py+s-3, 2, 2);
      break;
    }
    case T.COMPUTER: {
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(px+2, py+15, s-4, 1);
      ctx.fillStyle = c.pstand;
      ctx.fillRect(px+4, py+11, s-8, 2);
      ctx.fillRect(px+3, py+13, s-6, 2);
      ctx.fillRect(px+2, py+15, s-4, 1);
      ctx.fillStyle = '#1a1a28'; ctx.fillRect(px+1, py+1, s-2, 10);
      ctx.fillStyle = c.py; ctx.fillRect(px+2, py+2, s-4, 8);
      ctx.fillStyle = '#333344'; ctx.fillRect(px+3, py+3, s-6, 6);
      ctx.fillStyle = c.ps; ctx.fillRect(px+4, py+4, s-8, 4);
      ctx.fillStyle = Math.floor(tick/60)%2 ? c.pon : '#2a4a3a';
      ctx.fillRect(px+5, py+5, 5, 1);
      ctx.fillRect(px+5, py+6, 3, 1);
      ctx.fillRect(px+5, py+8, 4, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.fillRect(px+4, py+4, 2, 1);
      ctx.fillRect(px+4, py+5, 1, 1);
      ctx.fillStyle = '#222';
      ctx.fillRect(px+2, py+10, s-4, 1);
      ctx.fillStyle = '#444'; ctx.fillRect(px+4, py+14, s-8, 1);
      break;
    }
    case T.PHONE: {
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(px+3, py+14, s-6, 1);
      ctx.fillStyle = c.pb; ctx.fillRect(px+3, py+3, s-6, 5);
      ctx.fillStyle = c.pd; ctx.fillRect(px+3, py+3, s-6, 2);
      ctx.fillStyle = c.plight;
      ctx.fillRect(px+4, py+4, s-8, 1);
      ctx.fillRect(px+4, py+7, 2, 2); ctx.fillRect(px+s-6, py+7, 2, 2);
      ctx.fillStyle = '#111'; ctx.fillRect(px+5, py+8, 1, 1); ctx.fillRect(px+s-6, py+8, 1, 1);
      ctx.fillStyle = '#997755'; ctx.fillRect(px+3, py+3, 1, 4);
      ctx.fillStyle = c.pb; ctx.fillRect(px+5, py+8, s-10, 4);
      ctx.fillStyle = c.pd; ctx.fillRect(px+5, py+11, s-10, 1);
      ctx.fillStyle = c.plight; ctx.fillRect(px+5, py+8, s-10, 1);
      ctx.fillStyle = '#333';
      ctx.fillRect(px+6, py+10, 1, 1); ctx.fillRect(px+8, py+10, 1, 1);
      ctx.fillRect(px+10, py+10, 1, 1); ctx.fillRect(px+12, py+10, 1, 1);
      const ringColor = Math.sin(tick*0.05) > 0.5 ? '#ff3344' : '#661122';
      ctx.fillStyle = ringColor; ctx.fillRect(px+5, py+9, 1, 1);
      break;
    }
    case T.FAX: {
      ctx.fillStyle = '#666'; ctx.fillRect(px+1, py+2, s-2, 10);
      ctx.fillStyle = '#888'; ctx.fillRect(px+2, py+3, s-4, 8);
      ctx.fillStyle = '#555'; ctx.fillRect(px+2, py+3, s-4, 2);
      ctx.fillStyle = '#113322';
      ctx.fillRect(px+3, py+4, 4, 2);
      ctx.fillStyle = '#4af0a0';
      ctx.fillRect(px+4, py+4, 2, 1); ctx.fillRect(px+4, py+5, 1, 1);
      ctx.fillStyle = '#ff5555'; ctx.fillRect(px+10, py+4, 2, 1);
      ctx.fillStyle = '#444'; ctx.fillRect(px+8, py+4, 1, 1);
      ctx.fillStyle = '#222'; ctx.fillRect(px+2, py+7, s-4, 1);
      ctx.fillStyle = '#fff';
      ctx.fillRect(px+3, py+11, s-6, 1);
      ctx.fillRect(px+4, py+12, s-8, 2);
      ctx.fillStyle = '#aaa'; ctx.fillRect(px+4, py+12, s-8, 1);
      ctx.fillStyle = '#333'; ctx.fillRect(px+1, py+13, s-2, 1);
      break;
    }
    case T.PLANT: {
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(px+4, py+14, s-8, 1);
      ctx.fillStyle = c.pot_dark; ctx.fillRect(px+4, py+12, 8, 2);
      ctx.fillStyle = c.pot; ctx.fillRect(px+5, py+8, 6, 5);
      ctx.fillStyle = '#aa7a4a'; ctx.fillRect(px+5, py+8, 1, 5);
      ctx.fillStyle = '#885828'; ctx.fillRect(px+10, py+8, 1, 5);
      ctx.fillStyle = c.pot_dark; ctx.fillRect(px+5, py+12, 6, 1);
      ctx.fillStyle = '#4a2a0a'; ctx.fillRect(px+5, py+7, 6, 2);
      ctx.fillStyle = '#6a3a1a'; ctx.fillRect(px+6, py+8, 4, 1);
      ctx.fillStyle = c.pg_dark; ctx.fillRect(px+6, py+7, 4, 1);
      ctx.fillStyle = c.pg_light; ctx.fillRect(px+5, py+6, 6, 2);
      ctx.fillRect(px+4, py+5, 3, 3); ctx.fillRect(px+10, py+5, 3, 3);
      ctx.fillRect(px+6, py+4, 4, 2);
      ctx.fillStyle = c.pg; ctx.fillRect(px+6, py+3, 4, 2);
      ctx.fillRect(px+7, py+5, 2, 2);
      ctx.fillStyle = c.pg_light; ctx.fillRect(px+7, py+3, 1, 1);
      ctx.fillRect(px+8, py+2, 1, 1);
      break;
    }
    case T.COFFEE: {
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(px+4, py+13, 6, 1);
      ctx.fillStyle = c.cd2; ctx.fillRect(px+10, py+6, 2, 3);
      ctx.fillStyle = c.cu;
      ctx.fillRect(px+4, py+5, 6, 7);
      ctx.fillRect(px+10, py+6, 2, 4);
      ctx.fillStyle = '#bbbbbb'; ctx.fillRect(px+4, py+10, 6, 1);
      ctx.fillRect(px+10, py+9, 2, 1);
      ctx.fillStyle = c.cd2; ctx.fillRect(px+4, py+5, 6, 2);
      ctx.fillStyle = '#3a2a1a'; ctx.fillRect(px+4, py+6, 6, 1);
      ctx.fillStyle = '#5a3a2a'; ctx.fillRect(px+10, py+7, 2, 1);
      ctx.fillStyle = '#fff'; ctx.fillRect(px+4, py+5, 2, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      const so1 = Math.sin(tick*0.08)*2, so2 = Math.sin(tick*0.1+1)*2;
      ctx.fillRect(px+5, py+2+so1, 1, 2);
      ctx.fillRect(px+8, py+1+so2, 1, 2);
      ctx.fillRect(px+6, py-1+so1*1.5, 1, 1);
      break;
    }
    case T.FISH_TANK: {
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(px+1, py+14, s-2, 1);
      ctx.fillStyle = '#223344'; ctx.fillRect(px+1, py+1, s-2, s-1);
      ctx.fillStyle = '#334455'; ctx.fillRect(px+2, py+2, s-4, s-3);
      ctx.fillRect(px+1, py+1, 1, s-1); ctx.fillRect(px+s-2, py+1, 1, s-1);
      ctx.fillStyle = c.fw_deep; ctx.fillRect(px+3, py+3, s-6, s-5);
      ctx.fillStyle = c.fw; ctx.fillRect(px+4, py+4, s-8, s-7);
      ctx.fillStyle = 'rgba(200,240,255,0.4)';
      ctx.fillRect(px+4, py+4, 4, 1); ctx.fillRect(px+9, py+5, 2, 1);
      const fx = Math.sin(tick*0.03)*3+7, fy = Math.cos(tick*0.02)*2+10;
      ctx.fillStyle = c.fo;
      ctx.fillRect(px+fx, py+fy, 3, 2); ctx.fillRect(px+fx-1, py+fy, 1, 2);
      ctx.fillRect(px+fx+3, py+fy, 1, 1);
      ctx.fillStyle = '#222'; ctx.fillRect(px+fx+1, py+fy, 1, 1);
      const bx = 6 + Math.floor((tick*0.5) % 5);
      ctx.fillStyle = c.fbubble; ctx.globalAlpha = 0.6;
      ctx.fillRect(px+bx, py+((tick*0.8)%10)+4, 1, 1);
      ctx.fillRect(px+12, py+((tick*0.4)%10)+4, 1, 1);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffcc88';
      ctx.fillRect(px+3, py+13, 2, 1); ctx.fillRect(px+11, py+13, 2, 1);
      ctx.fillRect(px+6, py+14, 1, 1); ctx.fillRect(px+9, py+14, 1, 1);
      ctx.fillStyle = '#4a9a4a';
      ctx.fillRect(px+4, py+11, 1, 3); ctx.fillRect(px+11, py+10, 1, 4);
      break;
    }
    case T.CABINET: {
      ctx.fillStyle = '#c8a878'; ctx.fillRect(px, py, s, 2);
      ctx.fillStyle = c.wo; ctx.fillRect(px, py+2, s, s-3);
      ctx.fillStyle = c.wod;
      ctx.fillRect(px, py+s-2, s, 2);
      ctx.fillRect(px+1, py+5, s-2, 1);
      ctx.fillRect(px+1, py+10, s-2, 1);
      ctx.fillRect(px+s/2-0.5, py+2, 1, s-4);
      ctx.fillStyle = '#3a2a1a';
      ctx.fillRect(px+3, py+6, 2, 2); ctx.fillRect(px+s-5, py+6, 2, 2);
      ctx.fillStyle = '#ffd93d';
      ctx.fillRect(px+4, py+6, 1, 1); ctx.fillRect(px+s-4, py+6, 1, 1);
      ctx.fillStyle = '#fff'; ctx.fillRect(px+3, py+3, 1, 1); ctx.fillRect(px+12, py+3, 1, 1);
      break;
    }
    case T.LOCKER: {
      ctx.fillStyle = '#aabbcc'; ctx.fillRect(px, py, s, s);
      ctx.fillStyle = '#8899aa'; ctx.fillRect(px, py+s-2, s, 2);
      ctx.fillStyle = '#778899'; ctx.fillRect(px+1, py+1, s-2, s-4);
      ctx.fillStyle = '#fff'; ctx.fillRect(px+2, py+2, s-4, 1);
      ctx.fillStyle = '#445566'; ctx.fillRect(px+s/2-0.5, py+1, 1, s-3);
      ctx.fillStyle = '#ffd93d'; ctx.fillRect(px+s/2-1, py+7, 2, 3);
      ctx.fillStyle = '#667788'; ctx.fillRect(px+2, py+11, s-4, 1);
      ctx.fillStyle = '#ffcc22'; ctx.fillRect(px+3, py+4, 1, 1);
      ctx.fillStyle = '#cc9922'; ctx.fillRect(px+12, py+4, 1, 1);
      break;
    }
    case T.DOOR: {
      ctx.fillStyle = c.dd2; ctx.fillRect(px+2, py, s-4, 1);
      ctx.fillRect(px+2, py+s-2, s-4, 2);
      ctx.fillStyle = c.db; ctx.fillRect(px+2, py+1, s-4, s-2);
      ctx.fillStyle = c.dd2;
      ctx.fillRect(px+2, py+1, s-4, 1);
      ctx.fillRect(px+2, py+s/2-0.5, s-4, 1);
      ctx.fillRect(px+3, py+4, 1, 4); ctx.fillRect(px+s-4, py+8, 1, 4);
      ctx.fillStyle = '#88bbdd';
      ctx.fillRect(px+4, py+3, s-8, 4);
      ctx.fillStyle = '#aaccff'; ctx.fillRect(px+4, py+3, s-8, 1);
      ctx.fillStyle = '#ffd93d';
      ctx.fillRect(px+s-5, py+s/2-1, 2, 3);
      ctx.fillStyle = '#aa8800'; ctx.fillRect(px+s-4, py+s/2-1, 1, 3);
      break;
    }
    case T.CLOCK: {
      ctx.fillStyle = '#ddd'; ctx.fillRect(px+1, py, s-2, s-1);
      ctx.fillStyle = '#bbb'; ctx.fillRect(px+1, py, s-2, 1);
      ctx.fillStyle = '#999'; ctx.fillRect(px+1, py+s-2, s-2, 1);
      ctx.fillStyle = '#2a2a3a'; ctx.fillRect(px+2, py+1, s-4, s-4);
      ctx.fillStyle = '#3a3a4a'; ctx.fillRect(px+2, py+1, s-4, 1);
      ctx.fillStyle = '#fff';
      ctx.fillRect(px+7, py+2, 2, 1); ctx.fillRect(px+7, py+11, 2, 1);
      ctx.fillRect(px+2, py+6, 1, 2); ctx.fillRect(px+13, py+6, 1, 2);
      const hAngle = (GAME.gameTime - 8*60) / 10 * Math.PI / 6;
      const mAngle = (GAME.gameTime % 60) / 60 * Math.PI * 2;
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px+8, py+7);
      ctx.lineTo(px+8 + Math.sin(hAngle)*3, py+7 - Math.cos(hAngle)*3);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(px+8, py+7);
      ctx.lineTo(px+8 + Math.sin(mAngle)*5, py+7 - Math.cos(mAngle)*5);
      ctx.stroke();
      ctx.fillStyle = '#ff3333'; ctx.fillRect(px+7, py+6, 2, 2);
      break;
    }
    case T.PRINTER: {
      ctx.fillStyle = '#ddd'; ctx.fillRect(px+2, py+2, s-4, s-4);
      ctx.fillStyle = '#bbb'; ctx.fillRect(px+2, py+2, s-4, 2);
      ctx.fillStyle = '#444'; ctx.fillRect(px+3, py+5, s-6, 3);
      ctx.fillStyle = '#4af0a0';
      ctx.fillRect(px+4, py+5, 3, 1); ctx.fillRect(px+4, py+6, 2, 1);
      ctx.fillStyle = '#ff5555'; ctx.fillRect(px+s-6, py+5, 2, 2);
      ctx.fillStyle = '#448844'; ctx.fillRect(px+s-9, py+6, 1, 1);
      ctx.fillStyle = '#fff';
      ctx.fillRect(px+4, py+9, s-8, 1);
      ctx.fillRect(px+5, py+10, s-10, 3);
      ctx.fillStyle = '#ddd'; ctx.fillRect(px+5, py+10, s-10, 1);
      ctx.fillStyle = '#888'; ctx.fillRect(px+6, py+12, 3, 1);
      ctx.fillStyle = '#555'; ctx.fillRect(px+2, py+s-2, s-4, 2);
      break;
    }
    case T.WATER_COOLER: {
      ctx.fillStyle = '#aaddff'; ctx.fillRect(px+5, py, 6, 8);
      ctx.fillStyle = '#88ccff'; ctx.fillRect(px+5, py+2, 6, 1);
      ctx.fillStyle = '#66aadd'; ctx.fillRect(px+5, py+7, 6, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.fillRect(px+6, py+1, 2, 3); ctx.fillRect(px+9, py+3, 1, 2);
      ctx.fillStyle = '#777'; ctx.fillRect(px+3, py+8, 10, 7);
      ctx.fillStyle = '#888'; ctx.fillRect(px+3, py+8, 10, 1);
      ctx.fillStyle = '#666'; ctx.fillRect(px+3, py+14, 10, 1);
      ctx.fillStyle = '#444'; ctx.fillRect(px+5, py+10, 6, 3);
      ctx.fillStyle = '#222'; ctx.fillRect(px+6, py+11, 1, 2); ctx.fillRect(px+9, py+11, 1, 2);
      ctx.fillStyle = '#3aaaff'; ctx.fillRect(px+6, py+11, 1, 1);
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(px+6, py+14, 4, 1);
      break;
    }
    case T.FILE_PILE: {
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(px+2, py+14, s-4, 1);
      ctx.fillStyle = '#eee'; ctx.fillRect(px+3, py+4, 10, 10);
      ctx.fillStyle = '#fff'; ctx.fillRect(px+3, py+4, 10, 1);
      ctx.fillStyle = '#ddd';
      ctx.fillRect(px+2, py+5, 10, 1);
      ctx.fillRect(px+4, py+7, 10, 1);
      ctx.fillRect(px+3, py+9, 10, 1);
      ctx.fillRect(px+4, py+11, 10, 1);
      ctx.fillRect(px+3, py+13, 10, 1);
      ctx.fillStyle = '#ff4444';
      ctx.fillRect(px+5, py+6, 4, 1);
      ctx.fillRect(px+6, py+8, 5, 1);
      ctx.fillRect(px+5, py+10, 3, 1);
      ctx.fillRect(px+7, py+12, 4, 1);
      ctx.fillStyle = '#ffdd66'; ctx.fillRect(px+4, py+5, 3, 2);
      break;
    }
    case T.WHITEBOARD: {
      ctx.fillStyle = '#aaa'; ctx.fillRect(px, py, s, s);
      ctx.fillStyle = '#888'; ctx.fillRect(px, py+s-1, s, 1);
      ctx.fillStyle = '#f0f0f0'; ctx.fillRect(px+1, py+1, s-2, s-2);
      ctx.fillStyle = '#ddd'; ctx.fillRect(px+1, py+1, s-2, 1);
      ctx.fillStyle = 'rgba(200,200,200,0.3)';
      ctx.fillRect(px+3, py+6, 4, 1); ctx.fillRect(px+9, py+11, 3, 1);
      ctx.fillStyle = '#2a7a2a';
      ctx.fillRect(px+3, py+3, 6, 1); ctx.fillRect(px+3, py+5, 4, 1);
      ctx.fillStyle = '#3a8a3a';
      ctx.fillRect(px+9, py+7, 4, 1); ctx.fillRect(px+3, py+8, 8, 1);
      ctx.fillStyle = '#cc3333'; ctx.fillRect(px+3, py+10, 8, 1);
      ctx.fillStyle = '#dd4444'; ctx.fillRect(px+3, py+12, 5, 1);
      ctx.fillStyle = '#333'; ctx.fillRect(px+7, py+12, 3, 1);
      ctx.fillStyle = '#cc8844'; ctx.fillRect(px+s-5, py+s-4, 3, 2);
      ctx.fillStyle = '#88ccff'; ctx.fillRect(px+s-5, py+s-4, 3, 1);
      break;
    }
  }
};

// ==================== 角色精灵 (保留身体, 移除头发/脸/眼/嘴) ====================
const SPRITE_W = 24, SPRITE_H = 36;

GAME.drawPlayer = function(ctx, player) {
  // 放大 1.2×: 身体 20×36, 头半径 8.4 → 8
  const SCALE = 1.2;
  const S4 = 4*SCALE|0, S6 = 6*SCALE|0, S7 = 7*SCALE|0, S8 = 8*SCALE|0, S10 = 10*SCALE|0, S11 = 11*SCALE|0, S12 = 12*SCALE|0, S14 = 14*SCALE|0, S15 = 15*SCALE|0, S17 = 17*SCALE|0;
  
  const px = (player.sx ?? player.x) - S12;
  const py = (player.sy ?? player.y) - 14*SCALE|0;

  const bob = (Math.sin(GAME.tick * 0.15) * 0.5 + 0.5) * (GAME.sprinting ? 2 : 1);
  const isMoving = GAME.keys.left || GAME.keys.right || GAME.keys.up || GAME.keys.down;
  const step = isMoving ? Math.floor(GAME.tick / 6) % 2 : 0;

  ctx.save();
  ctx.translate(px, py - bob);

  // 腿
  ctx.fillStyle = '#2a3a5a';
  if (step === 0) {
    ctx.fillRect(S7, 22*SCALE, S4, 6*SCALE);
    ctx.fillRect(S14, 22*SCALE, S4, 6*SCALE);
  } else {
    ctx.fillRect(S6, 22*SCALE, S4, 6*SCALE);
    ctx.fillRect(S15, 22*SCALE, S6, 6*SCALE);
  }

  // 身体/衬衫
  ctx.fillStyle = '#4a80c0';
  ctx.fillRect(S6, 12*SCALE, S12, 11*SCALE);
  ctx.fillStyle = '#3a60a0';
  ctx.fillRect(S6, 21*SCALE, S12, 2*SCALE);

  // 领带
  ctx.fillStyle = '#c04040';
  ctx.fillRect(S11, 13*SCALE, 2*SCALE, 7*SCALE);

  // 手臂
  ctx.fillStyle = '#f0d8b8';
  ctx.fillRect(S4, 13*SCALE, 3*SCALE, 8*SCALE);
  ctx.fillRect(S17, 13*SCALE, 3*SCALE, 8*SCALE);

  // 脖子
  ctx.fillStyle = '#f0d8b8';
  ctx.fillRect(S10, 9*SCALE, S4, 3*SCALE);

  // 立绘圆脑袋（放大后半径 8）
  const portrait = imgCache['player'];
  const HR = 8;
  const headCx = S12, headCy = 5*SCALE;
  if (portrait && portrait._ok) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(headCx, headCy, HR, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    const iR = portrait.width / portrait.height;
    let sx, sy, sw, sh;
    if (iR > 1) { sh = portrait.height; sw = portrait.height; sx = (portrait.width - sw)/2; sy = 0; }
    else { sw = portrait.width; sh = portrait.width; sx = 0; sy = (portrait.height - sh)/2; }
    ctx.drawImage(portrait, sx, sy, sw, sh, headCx-HR, headCy-HR, HR*2, HR*2);
    ctx.restore();
    ctx.strokeStyle = '#2a1810';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(headCx, headCy, HR, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#f0d8b8';
    ctx.fillRect(S6, 1, S12, 10*SCALE);
    ctx.fillStyle = '#2a1810';
    ctx.fillRect(S6, 1, S12, 3*SCALE);
    ctx.fillStyle = '#000';
    ctx.fillRect(S8, 6*SCALE, 2*SCALE, 2*SCALE);
    ctx.fillRect(S14, 6*SCALE, 2*SCALE, 2*SCALE);
  }

  ctx.restore();
};

;



GAME.drawNPC = function(ctx, npc) {
  const SCALE = 1.2;
  const S4 = 4*SCALE|0, S6 = 6*SCALE|0, S7 = 7*SCALE|0, S10 = 10*SCALE|0, S12 = 12*SCALE|0, S14 = 14*SCALE|0;
  
  const px = (npc.sx ?? npc.x) - S12;
  const py = (npc.sy ?? npc.y) - 14*SCALE|0;

  const bob = (Math.sin(GAME.tick * 0.15 + (npc.x + npc.y) * 0.05) * 0.5 + 0.5) * 1;
  const isMoving = Math.abs(npc.vx ?? 0) > 0.05 || Math.abs(npc.vy ?? 0) > 0.05 || (npc.tx !== undefined && Math.abs(npc.x - npc.tx) > 2);
  const step = isMoving ? Math.floor(GAME.tick / 8) % 2 : 0;

  const portraitKey = npc.type || 'coworker';
  const portrait = imgCache[portraitKey] || imgCache['coworker'];

  const bc = npc.color || '#4a80c0';
  const bcd = npc.colorDark || '#3a60a0';

  ctx.save();
  ctx.translate(px, py - bob);

  // 腿
  ctx.fillStyle = '#2a3a4a';
  if (step === 0) {
    ctx.fillRect(S7, 22*SCALE, S4, 6*SCALE);
    ctx.fillRect(S14, 22*SCALE, S4, 6*SCALE);
  } else {
    ctx.fillRect(S6, 22*SCALE, S4, 6*SCALE);
    ctx.fillRect(S15, 22*SCALE, S6, 6*SCALE);
  }

  // 身体
  ctx.fillStyle = bc;
  ctx.fillRect(S6, 12*SCALE, S12, 11*SCALE);
  ctx.fillStyle = bcd;
  ctx.fillRect(S6, 21*SCALE, S12, 2*SCALE);

  // 手臂
  ctx.fillStyle = '#f0d8b8';
  ctx.fillRect(S4, 13*SCALE, 3*SCALE, 8*SCALE);
  ctx.fillRect(S17, 13*SCALE, 3*SCALE, 8*SCALE);

  // 脖子
  ctx.fillStyle = '#f0d8b8';
  ctx.fillRect(S10, 9*SCALE, S4, 3*SCALE);

  // 立绘圆脑袋（半径 8）
  const HR = 8;
  const headCx = S12, headCy = 5*SCALE;
  if (portrait && portrait._ok) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(headCx, headCy, HR, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    const iR = portrait.width / portrait.height;
    let sx, sy, sw, sh;
    if (iR > 1) { sh = portrait.height; sw = portrait.height; sx = (portrait.width - sw)/2; sy = 0; }
    else { sw = portrait.width; sh = portrait.width; sx = 0; sy = (portrait.height - sh)/2; }
    ctx.drawImage(portrait, sx, sy, sw, sh, headCx-HR, headCy-HR, HR*2, HR*2);
    ctx.restore();
    ctx.strokeStyle = '#2a1810';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(headCx, headCy, HR, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = npc.faceStyle === 'long' ? '#f5c99a' : '#f5c99a';
    ctx.fillRect(S6, 1, S12, 10*SCALE);
    ctx.fillStyle = npc.hairColor || '#2a1810';
    ctx.fillRect(S6, 1, S12, 3*SCALE);
    ctx.fillStyle = '#000';
    ctx.fillRect(S8, 6*SCALE, 2*SCALE, 2*SCALE);
    ctx.fillRect(S14, 6*SCALE, 2*SCALE, 2*SCALE);
  }

  ctx.restore();
};

;



// ==================== 交互 (完全保留) ====================
GAME.getInteractable = function() {
  const p = GAME.player;
  const tx = Math.floor(p.x/GAME.TILE), ty = Math.floor(p.y/GAME.TILE);
  const T = GAME.T;
  const HINTS = {
    [T.COMPUTER]:"💻处理任务",[T.PHONE]:"📞接电话",[T.FAX]:"📠收传真",
    [T.COFFEE]:"☕冲咖啡",[T.WATER_COOLER]:"💧接水",[T.PRINTER]:"🖨️打印/维修",
    [T.LOCKER]:"🔒开储物柜",[T.FRIDGE]:"🧊冰箱",[T.MICROWAVE]:"🍱微波炉",
    [T.SINK]:"🚰洗手",[T.TOILET]:"🚽使用",[T.URINAL]:"🚹使用",
    [T.COUCH]:"🛋️坐沙发",[T.TABLE]:"🍽️休息",[T.TV]:"📺看电视",
    [T.DOOR]:"🚪下班",[T.CLOCK]:"⏰看时间",[T.FILE_PILE]:"📂整理文件"
  };
  const TYPES = Object.keys(HINTS).map(k=>parseInt(k));
  for (let dy=-2;dy<=2;dy++) for (let dx=-2;dx<=2;dx++) {
    const x=tx+dx,y=ty+dy;
    if(x<0||y<0||x>=GAME.MAP_W||y>=GAME.MAP_H) continue;
    const t = GAME.map[y][x];
    if (TYPES.includes(t)) return { type:t, x, y, hint:HINTS[t]||"互动" };
  }
  if (GAME.npcs) for (const n of GAME.npcs) {
    const dx=n.x-p.x, dy=n.y-p.y;
    if (dx*dx+dy*dy < 50*50) return { type:"npc", npc:n, hint:"和"+n.name+"对话" };
  }
  return null;
};

// ==================== 音频 (完全保留) ====================
GAME.setupAudio = function() {
  try {
    GAME.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    GAME.musicGain = GAME.audioCtx.createGain(); GAME.musicGain.gain.value = 0.08;
    GAME.musicGain.connect(GAME.audioCtx.destination);
    GAME.sfxGain = GAME.audioCtx.createGain(); GAME.sfxGain.gain.value = 0.15;
    GAME.sfxGain.connect(GAME.audioCtx.destination);
  } catch(e) { console.warn('Audio not supported'); }
};

GAME.playSFX = function(type) {
  if (!GAME.audioCtx) return;
  const ctx = GAME.audioCtx, osc = ctx.createOscillator(), g = ctx.createGain();
  osc.connect(g); g.connect(GAME.sfxGain);
  switch(type) {
    case 'step':
      osc.type='square'; osc.frequency.value=150+Math.random()*50;
      g.gain.setValueAtTime(0.05,ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+0.1);
      osc.start(); osc.stop(ctx.currentTime+0.1); break;
    case 'success':
      osc.type='sine';
      osc.frequency.setValueAtTime(523,ctx.currentTime);
      osc.frequency.setValueAtTime(659,ctx.currentTime+0.1);
      osc.frequency.setValueAtTime(784,ctx.currentTime+0.2);
      g.gain.setValueAtTime(0.2,ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+0.4);
      osc.start(); osc.stop(ctx.currentTime+0.4); break;
    case 'fail':
      osc.type='sawtooth'; osc.frequency.setValueAtTime(300,ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(100,ctx.currentTime+0.3);
      g.gain.setValueAtTime(0.2,ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+0.3);
      osc.start(); osc.stop(ctx.currentTime+0.3); break;
    case 'click':
      osc.type='square'; osc.frequency.value=800;
      g.gain.setValueAtTime(0.1,ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+0.05);
      osc.start(); osc.stop(ctx.currentTime+0.05); break;
    case 'hurt':
      osc.type='sawtooth'; osc.frequency.value=200;
      g.gain.setValueAtTime(0.25,ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+0.2);
      osc.start(); osc.stop(ctx.currentTime+0.2); break;
  }
};

GAME.startMusic = function() {
  if (!GAME.audioCtx) return;
  const ctx = GAME.audioCtx, bpm = 80, beatMs = 60000/bpm;
  const bassPat = [196,196,261,261,174,174,220,220];
  const melPat = [523,659,784,659,587,698,880,698];
  let bi = 0, mi = 0;
  const bassOsc = ctx.createOscillator(), bassG = ctx.createGain();
  bassOsc.type='triangle'; bassG.gain.value=0.15;
  bassOsc.connect(bassG); bassG.connect(GAME.musicGain); bassOsc.start();
  const leadOsc = ctx.createOscillator(), leadG = ctx.createGain();
  leadOsc.type='sine'; leadG.gain.value=0;
  leadOsc.connect(leadG); leadG.connect(GAME.musicGain); leadOsc.start();
  GAME.musicTimer = setInterval(() => {
    if (!GAME.running) return;
    const now = ctx.currentTime;
    bi = (bi+1) % bassPat.length;
    bassOsc.frequency.setValueAtTime(bassPat[bi], now);
    if (bi % 2 === 0) {
      leadOsc.frequency.setValueAtTime(melPat[mi], now);
      leadG.gain.setValueAtTime(0.1, now);
      leadG.gain.exponentialRampToValueAtTime(0.001, now + beatMs*0.8/1000);
      mi = (mi+1) % melPat.length;
    }
  }, beatMs);
};

GAME.stopMusic = function() {
  if (GAME.musicTimer) { clearInterval(GAME.musicTimer); GAME.musicTimer = null; }
};

// ==================== v4.0 初始化 (重写) ====================
GAME.init = function() {
  GAME.map = GAME.generateMap();
  GAME._npcCache = null;

  const diff = {
    easy:   { hp:120, st:120, stDrain:0.35, eventDrain:0.7, name:'休闲摸鱼模式' },
    normal: { hp:100, st:100, stDrain:0.5,  eventDrain:1.0, name:'标准入职模式' },
    hard:   { hp:80,  st:80,  stDrain:0.85, eventDrain:1.5, name:'卷王地狱模式' }
  }[(window._selectedDiff) || GAME.difficulty || 'normal'];
  GAME.difficulty = window._selectedDiff || GAME.difficulty || 'normal';

  let baseHp = diff.hp;
  let baseSt = diff.st;
  if (GAME.careerLevel >= 2) { baseHp += 20; baseSt += 20; GAME.playerTitle = '组长'; }
  else if (GAME.careerLevel >= 1) { baseHp += 10; baseSt += 10; GAME.playerTitle = '专员'; }
  else { GAME.playerTitle = '实习生'; }

  GAME.maxHp = GAME.hp = baseHp;
  GAME.maxStamina = GAME.stamina = baseSt;
  GAME._stDrainRate = diff.stDrain;
  GAME._eventDamageMul = diff.eventDrain;
  GAME.speedMul = 1;
  GAME.currentPeriod = 'morning';
  GAME.pendingEnding = null;
  GAME.lowHpWarnTimer = 0;
  GAME.eventCooldown = 0;
  GAME.printerBroken = false;
  GAME.urgentTasks = [];
  GAME.taskDeadlines = {};
  GAME.activeTask = null;
  GAME.activeTaskGlowTimer = 0;
  GAME.inventory = GAME.inventory || [];
  GAME.playerTitle = GAME.playerTitle;

  GAME.player = {
    x: 5*GAME.TILE+GAME.TILE/2, y: 42*GAME.TILE+GAME.TILE/2,
    facing: 'down', frame: 0, frameTimer: 0, speed: 1.4,
    hp: GAME.hp, maxHp: GAME.maxHp, tasksDone: 0,
    collideRadius: 7,
    stamina: GAME.stamina, maxStamina: GAME.maxStamina
  };
  GAME.lastMoveX = GAME.player.x; GAME.lastMoveY = GAME.player.y;
  GAME.spawnNPCs = function() {
  const T = GAME.TILE;
  const pos = (gx, gy) => ({ x: gx*T+8, y: gy*T+8 });

  GAME.npcs = [
    // 前台小美 — 守前台区 row 3-6, x 2-6
    Object.assign(pos(4, 5), { facing:'up', frame:0, name:'前台小美', role:'receptionist', type:'receptionist', color:'#88ccff', colorDark:'#5599cc', colorLight:'#aaeeff', hairColor:'#4a2a1a', hairHighlight:'#6a4a3a', eyeColor:'#2a1a0a', hasGlasses:false, glassesStyle:'none', faceStyle:'round', homeX:pos(4,5).x, homeY:pos(4,5).y, tx:pos(4,5).x, ty:pos(4,5).y, state:'working', patrolPath:[{x:pos(4,5).x,y:pos(4,5).y},{x:pos(10,5).x,y:pos(5,5).y},{x:pos(10,21).x,y:pos(20,21).y},{x:pos(4,5).x,y:pos(4,5).y}], patrolIdx:0, patrolling:false }),
    // 赵总 — CEO 办公室 row 4-9, x 61-70
    Object.assign(pos(66, 6), { facing:'down', frame:0, name:'赵总', role:'ceo', type:'zengzong', color:'#2a2a3a', colorDark:'#1a1a28', colorLight:'#4a4a5a', hairColor:'#dddddd', hairHighlight:'#ffffff', eyeColor:'#2a1a0a', hasGlasses:true, glassesStyle:'gold', faceStyle:'long', homeX:pos(66,6).x, homeY:pos(66,6).y, tx:pos(66,6).x, ty:pos(66,6).y, state:'working', patrolPath:[{x:pos(66,6).x,y:pos(66,6).y},{x:pos(62,6).x,y:pos(62,6).y},{x:pos(66,8).x,y:pos(66,8).y},{x:pos(68,6).x,y:pos(68,6).y},{x:pos(66,6).x,y:pos(66,6).y}], patrolIdx:0, patrolling:false }),
    // 王姐 — 工位 C 组主管 row 7-12, x 45-60
    Object.assign(pos(47, 9), { facing:'up', frame:0, name:'王姐', role:'leader', type:'wangjie', color:'#aa4a5a', colorDark:'#772a3a', colorLight:'#cc6a7a', hairColor:'#3a2410', hairHighlight:'#5a4430', eyeColor:'#3a2418', hasGlasses:true, glassesStyle:'square', faceStyle:'long', homeX:pos(47,9).x, homeY:pos(47,9).y, tx:pos(47,9).x, ty:pos(47,9).y, state:'working', patrolPath:[{x:pos(47,9).x,y:pos(47,9).y},{x:pos(55,9).x,y:pos(55,9).y},{x:pos(47,12).x,y:pos(47,12).y},{x:pos(40,12).x,y:pos(40,12).y},{x:pos(47,9).x,y:pos(47,9).y}], patrolIdx:0, patrolling:false }),
    // 小许 — 工位 A 组 row 7-12, x 2-17
    Object.assign(pos(5, 12), { facing:'up', frame:0, name:'小许', role:'friendly', type:'xiaoxu', color:'#c0b090', colorDark:'#908070', colorLight:'#e0d0b0', hairColor:'#5a4838', hairHighlight:'#7a6858', eyeColor:'#2a1a0a', hasGlasses:true, glassesStyle:'gold', faceStyle:'round', homeX:pos(5,12).x, homeY:pos(5,12).y, tx:pos(5,12).x, ty:pos(5,12).y, state:'working' }),
    // 小苍 — 工位 B 组 row 7-12, x 25-40
    Object.assign(pos(27, 12), { facing:'up', frame:0, name:'小苍', role:'sloppy', type:'xiaocang', color:'#7a7a5a', colorDark:'#5a5a3a', colorLight:'#9a9a7a', hairColor:'#1a0a0a', hairHighlight:'#3a1a1a', eyeColor:'#1a0a0a', hasGlasses:true, glassesStyle:'thick', faceStyle:'round', homeX:pos(27,12).x, homeY:pos(27,12).y, tx:pos(27,12).x, ty:pos(27,12).y, state:'working' }),
    // 小胖 — 工位 B 组 row 7-12, x 25-40
    Object.assign(pos(31, 12), { facing:'up', frame:0, name:'小胖', role:'jelly', type:'xiaopang', color:'#cc8866', colorDark:'#aa6644', colorLight:'#eeaa88', hairColor:'#2a1a0a', hairHighlight:'#4a2a1a', eyeColor:'#2a1a0a', hasGlasses:false, glassesStyle:'none', faceStyle:'round', homeX:pos(31,12).x, homeY:pos(31,12).y, tx:pos(31,12).x, ty:pos(31,12).y, state:'working' }),
    // 奶茶 — 工位 D 组 row 19-24, x 25-40
    Object.assign(pos(29, 22), { facing:'up', frame:0, name:'奶茶', role:'coworker', type:'milktea', color:'#a0c0d0', colorDark:'#708090', colorLight:'#c0d0e0', hairColor:'#3a1a5a', hairHighlight:'#5a3a7a', eyeColor:'#2a0a3a', hasGlasses:false, glassesStyle:'none', faceStyle:'round', homeX:pos(29,22).x, homeY:pos(29,22).y, tx:pos(29,22).x, ty:pos(29,22).y, state:'working' }),
    // 休息王 — 工位 E 组 row 19-24, x 45-58
    Object.assign(pos(50, 22), { facing:'up', frame:0, name:'休息王', role:'friendly', type:'xiuxi', color:'#b89070', colorDark:'#886040', colorLight:'#d8b090', hairColor:'#4a2a1a', hairHighlight:'#6a4a3a', eyeColor:'#2a1a0a', hasGlasses:true, glassesStyle:'thick', faceStyle:'round', homeX:pos(50,22).x, homeY:pos(50,22).y, tx:pos(50,22).x, ty:pos(50,22).y, state:'working' })
  ];
};
  GAME.affectionEventFired = GAME.affectionEventFired || {};
};

// ==================== NPC生成 (扩展新增同事) ====================
GAME.spawnNPCs = function() {
  const c = GAME.C;
  GAME.npcs = [
{ x:5*GAME.TILE+8, y:5*GAME.TILE+8, facing:'up', frame:0, name:'前台小美', role:'receptionist', type:'receptionist', color:'#88ccff', colorDark:'#5599cc', colorLight:'#aaeeff', hairColor:'#4a2a1a', hairHighlight:'#6a4a3a', eyeColor:'#2a1a0a', hasGlasses:false, glassesStyle:'none', faceStyle:'round', homeX:5*GAME.TILE+8, homeY:5*GAME.TILE+8, tx:5*GAME.TILE+8, ty:5*GAME.TILE+8, mt:0, state:'working'},
{ x:34*GAME.TILE+8, y:5*GAME.TILE+8, facing:'down', frame:0, name:'赵总', role:'ceo', type:'zengzong', color:'#2a2a3a', colorDark:'#1a1a28', colorLight:'#4a4a5a', hairColor:'#dddddd', hairHighlight:'#ffffff', eyeColor:'#2a1a0a', hasGlasses:true, glassesStyle:'gold', faceStyle:'long', homeX:34*GAME.TILE+8, homeY:5*GAME.TILE+8, tx:34*GAME.TILE+8, ty:5*GAME.TILE+8, mt:0, state:'working', hasPipe:true},
{ x:8*GAME.TILE+8, y:12*GAME.TILE+8, facing:'up', frame:0, name:'许师傅', role:'senior', type:'xushifu', color:'#f4f4f4', colorDark:'#e0e0e8', colorLight:'#ffffff', hairColor:'#3a2410', hairHighlight:'#6a4a2a', eyeColor:'#3a2418', hasGlasses:true, glassesStyle:'silver', faceStyle:'round', homeX:8*GAME.TILE+8, homeY:12*GAME.TILE+8, tx:8*GAME.TILE+8, ty:12*GAME.TILE+8, mt:0, state:'working'},
{ x:4*GAME.TILE+8, y:14*GAME.TILE+8, facing:'up', frame:0, name:'小许', role:'friendly', type:'xiaoxu', color:'#c0b090', colorDark:'#908070', colorLight:'#e0d0b0', hairColor:'#5a4838', hairHighlight:'#7a6858', eyeColor:'#2a1a0a', hasGlasses:true, glassesStyle:'gold', faceStyle:'round', homeX:4*GAME.TILE+8, homeY:14*GAME.TILE+8, tx:4*GAME.TILE+8, ty:14*GAME.TILE+8, mt:0, state:'working'},
{ x:26*GAME.TILE+8, y:12*GAME.TILE+8, facing:'up', frame:0, name:'小苍', role:'sloppy', type:'xiaocang', color:'#7a7a5a', colorDark:'#5a5a3a', colorLight:'#9a9a7a', hairColor:'#1a0a0a', hairHighlight:'#3a1a1a', eyeColor:'#1a0a0a', hasGlasses:true, glassesStyle:'thick', faceStyle:'round', homeX:26*GAME.TILE+8, homeY:12*GAME.TILE+8, tx:26*GAME.TILE+8, ty:12*GAME.TILE+8, mt:0, state:'working'},
{ x:30*GAME.TILE+8, y:14*GAME.TILE+8, facing:'up', frame:0, name:'小胖', role:'jelly', type:'xiaopang', color:'#cc8866', colorDark:'#aa6644', colorLight:'#eeaa88', hairColor:'#2a1a0a', hairHighlight:'#4a2a1a', eyeColor:'#2a1a0a', hasGlasses:false, glassesStyle:'none', faceStyle:'round', homeX:30*GAME.TILE+8, homeY:14*GAME.TILE+8, tx:30*GAME.TILE+8, ty:14*GAME.TILE+8, mt:0, state:'working', hasPipe:false},
{ x:28*GAME.TILE+8, y:5*GAME.TILE+8, facing:'down', frame:0, name:'王姐', role:'leader', type:'wangjie', color:'#aa4a5a', colorDark:'#772a3a', colorLight:'#cc6a7a', hairColor:'#3a2410', hairHighlight:'#5a4430', eyeColor:'#3a2418', hasGlasses:true, glassesStyle:'square', faceStyle:'long', homeX:28*GAME.TILE+8, homeY:5*GAME.TILE+8, tx:28*GAME.TILE+8, ty:5*GAME.TILE+8, mt:0, state:'working'},
{ x:10*GAME.TILE+8, y:22*GAME.TILE+8, facing:'up', frame:0, name:'奶茶', role:'coworker', type:'milktea', color:'#a0c0d0', colorDark:'#708090', colorLight:'#c0d0e0', hairColor:'#3a1a5a', hairHighlight:'#5a3a7a', eyeColor:'#2a0a3a', hasGlasses:false, glassesStyle:'none', faceStyle:'round', homeX:10*GAME.TILE+8, homeY:22*GAME.TILE+8, tx:10*GAME.TILE+8, ty:22*GAME.TILE+8, mt:0, state:'working'},
{ x:25*GAME.TILE+8, y:22*GAME.TILE+8, facing:'up', frame:0, name:'休息王', role:'friendly', type:'xiuxi', color:'#b89070', colorDark:'#886040', colorLight:'#d8b090', hairColor:'#4a2a1a', hairHighlight:'#6a4a3a', eyeColor:'#2a1a0a', hasGlasses:true, glassesStyle:'thick', faceStyle:'round', homeX:25*GAME.TILE+8, homeY:22*GAME.TILE+8, tx:25*GAME.TILE+8, ty:22*GAME.TILE+8, mt:0, state:'working'}
  ];
};

// ==== NPC 巡逻/游荡初始化 ====
(function _npcWanderInit() {
  if (!GAME.npcs || GAME._wanderInitDone) return;
  GAME._wanderInitDone = true;
  GAME.npcs.forEach(npc => {
    if (npc.homeX === undefined) { npc.homeX = npc.x; npc.homeY = npc.y; }
    npc.state = npc.state || 'working';
    npc.stateTimer = npc.stateTimer || Math.floor(Math.random()*200);
    npc.wanderRadius = 48 + Math.floor(Math.random()*32);

    if (npc.type === 'zengzong') {
      // 赵总 CEO 办公室 + 门口巡逻
      npc.patrolPath = [
        // CEO 办公室内（起点）
        { x: 33*GAME.TILE+8, y: 5*GAME.TILE+8 },
        // 出门走到门口
        { x: 30*GAME.TILE+8, y: 5*GAME.TILE+8 },
        // 走到会议桌
        { x: 17*GAME.TILE+8, y: 6*GAME.TILE+8 },
        // 走到前台
        { x: 5*GAME.TILE+8, y: 6*GAME.TILE+8 },
        // 走到左团队区域
        { x: 6*GAME.TILE+8, y: 12*GAME.TILE+8 },
        // 走到饮水机
        { x: 19*GAME.TILE+8, y: 19*GAME.TILE+8 },
        // 走到茶水间
        { x: 11*GAME.TILE+8, y: 22*GAME.TILE+8 },
        // 走到打印室
        { x: 4*GAME.TILE+8, y: 17*GAME.TILE+8 },
        // 走到右团队区域
        { x: 27*GAME.TILE+8, y: 12*GAME.TILE+8 },
        // 走到玻璃门门口
        { x: 17*GAME.TILE+8, y: 8*GAME.TILE+8 },
        // 返回办公室
        { x: 33*GAME.TILE+8, y: 5*GAME.TILE+8 }
      ];
      npc.patrolling = true;
      npc.patrolIdx = 0;
      npc.tx = npc.patrolPath[0].x;
      npc.ty = npc.patrolPath[0].y;
    } else {
      npc.patrolling = false;
      npc.tx = npc.homeX; npc.ty = npc.homeY;
    }
  });
})();

// ==================== v4.0 任务系统 ====================
GAME.generateDailyTasks = function(day) {
  GAME.taskList = [];
  GAME.taskDeadlines = {};
  GAME.taskCompletedIds = new Set();
  GAME.taskIdCounter = 0;

  const baseTasks = [
    { type:'computer', text:'🖥️ 处理今日文件', hint:'走到电脑前按 E', baseDeadline: 240 },
    { type:'phone',    text:'📞 客户回访电话',   hint:'走到电话前按 E', baseDeadline: 220 },
    { type:'fax',      text:'📠 接收重要传真',   hint:'走到传真机前按 E', baseDeadline: 260 },
    { type:'water',    text:'💧 去饮水机倒水',   hint:'走到饮水机旁按 E', baseDeadline: 300 },
    { type:'coffee',   text:'☕ 冲一杯咖啡',     hint:'走到咖啡杯旁按 E', baseDeadline: 280 }
  ];

  const dayBonus = Math.min(day - 1, 4) * 0.8;

  let normalCount = 3 + Math.min(day, 2);
  let urgentCount = day >= 2 ? Math.min(day - 1, 2) : 0;
  if (GAME.difficulty === 'hard') { normalCount++; urgentCount++; }
  if (GAME.difficulty === 'easy') { normalCount = Math.max(2, normalCount - 1); }

  const shuffled = baseTasks.sort(() => Math.random() - 0.5);

  for (let i = 0; i < normalCount && i < shuffled.length; i++) {
    const t = shuffled[i];
    const deadlineSeconds = Math.max(120, Math.floor(t.baseDeadline * (1 - dayBonus * 0.1)));
    const task = {
      id: GAME.taskIdCounter++,
      text: t.text, type: t.type, hint: t.hint,
      priority: 'normal',
      done: false,
      deadline: GAME.gameTime + deadlineSeconds,
      originalDeadline: deadlineSeconds
    };
    GAME.taskList.push(task);
    GAME.taskDeadlines[task.id] = task.deadline;
  }

  const urgentPool = [
    { type:'computer', text:'🔥 紧急!处理BUG修复',   hint:'电脑!快!',    dl: 180 },
    { type:'phone',    text:'🔥 紧急!投诉电话',     hint:'电话!快!',    dl: 160 },
    { type:'fax',      text:'🔥 紧急!合同传真',     hint:'传真机!快!',  dl: 200 }
  ];
  for (let i = 0; i < urgentCount; i++) {
    const u = urgentPool[i % urgentPool.length];
    const task = {
      id: GAME.taskIdCounter++,
      text: u.text, type: u.type, hint: u.hint,
      priority: 'urgent',
      done: false,
      deadline: GAME.gameTime + u.dl,
      originalDeadline: u.dl
    };
    GAME.taskList.push(task);
    GAME.taskDeadlines[task.id] = task.deadline;
    GAME.urgentTasks.push(task.id);
  }

  GAME.activeTask = GAME.taskList.find(t => !t.done) || null;
};

GAME.markTaskDone = function(type) {
  const task = GAME.taskList.find(t => !t.done && t.type === type);
  if (task) {
    task.done = true;
    GAME.taskCompletedIds.add(task.id);
    delete GAME.taskDeadlines[task.id];
    GAME.player.tasksDone++;
    const stRecover = 5 + Math.floor(Math.random()*5);
    const hpRecover = 3 + Math.floor(Math.random()*3);
    GAME.stamina = Math.min(GAME.maxStamina, GAME.stamina + stRecover);
    GAME.player.hp = Math.min(GAME.player.maxHp, GAME.player.hp + hpRecover);
    let msg = `✅ 任务完成! +${hpRecover}HP +${stRecover}精力`;
    if (task.priority === 'urgent') msg += ' 紧急任务双倍奖励!';
    GAME.pushToast(msg, 'success');
    GAME.playSFX('success');
    GAME.activeTask = GAME.taskList.find(t => !t.done) || null;
    return true;
  }
  return false;
};

GAME.checkTaskDeadlines = function() {
  const now = GAME.gameTime;
  for (const task of GAME.taskList) {
    if (task.done) continue;
    if (GAME.taskDeadlines[task.id] !== undefined && now >= GAME.taskDeadlines[task.id]) {
      task.done = true;
      delete GAME.taskDeadlines[task.id];
      let penalty = task.priority === 'urgent' ? 12 : 6;
      penalty *= GAME._eventDamageMul;
      GAME.stamina = Math.max(0, GAME.stamina - penalty);
      GAME.player.hp -= penalty;
      GAME.pushToast(`⏰ 任务超时! ${task.text} (-${Math.floor(penalty)})`, 'fail');
      GAME.playSFX('fail');
      if (task.priority === 'urgent') {
        GAME.addAffection('zengzong', -5);
        GAME.pushToast('💢 紧急任务超时!赵总好感-5', 'fail');
      }
    }
  }
  GAME.activeTask = GAME.taskList.find(t => !t.done) || null;
};

// ==================== v4.0 储物柜 & 物品系统 ====================
GAME.LOCKER_ITEMS = [
  { id:'sticky_note', name:'便利贴', emoji:'📝', desc:'下次紧急任务自动完成一个' },
  { id:'headphones',  name:'降噪耳机', emoji:'🎧', desc:'赵总巡视对你的检测范围-50%' },
  { id:'coffee_voucher', name:'咖啡券', emoji:'☕', desc:'使用后+50精力' },
  { id:'amulet',      name:'免责护身符', emoji:'🛡️', desc:'抵挡一次大损失' },
  { id:'chocolate',   name:'巧克力', emoji:'🍫', desc:'+20HP +10精力' },
  { id:'energy_drink', name:'能量饮料', emoji:'🥤', desc:'+35精力 +5HP' }
];

GAME.openLocker = function() {
  const item = GAME.LOCKER_ITEMS[Math.floor(Math.random() * GAME.LOCKER_ITEMS.length)];
  GAME.inventory.push({...item});
  GAME.pushToast(`📦 储物柜里发现了 ${item.emoji} ${item.name}!  按 Q 使用`, 'success');
  GAME.playSFX('success');
};

GAME.useInventoryItem = function() {
  if (GAME.inventory.length === 0) {
    GAME.pushToast('🎒 背包是空的', 'warning');
    return;
  }
  const item = GAME.inventory.shift();
  switch(item.id) {
    case 'coffee_voucher':
      GAME.stamina = Math.min(GAME.maxStamina, GAME.stamina + 50);
      GAME.pushToast(`${item.emoji} 使用了${item.name}! +50精力`, 'success'); break;
    case 'chocolate':
      GAME.player.hp = Math.min(GAME.player.maxHp, GAME.player.hp + 20);
      GAME.stamina = Math.min(GAME.maxStamina, GAME.stamina + 10);
      GAME.pushToast(`${item.emoji} 使用了${item.name}! +20HP +10精力`, 'success'); break;
    case 'energy_drink':
      GAME.stamina = Math.min(GAME.maxStamina, GAME.stamina + 35);
      GAME.player.hp = Math.min(GAME.player.maxHp, GAME.player.hp + 5);
      GAME.pushToast(`${item.emoji} 使用了${item.name}! +35精力`, 'success'); break;
    case 'amulet':
      GAME._hasAmulet = true;
      GAME.pushToast(`${item.emoji} 免责护身符已装备! 下次大损失时自动生效`, 'success'); break;
    case 'headphones':
      GAME._hasHeadphones = true;
      GAME.pushToast(`${item.emoji} 降噪耳机已戴上! 赵总巡视更难发现你`, 'success'); break;
    case 'sticky_note': {
      const urgent = GAME.taskList.find(t => !t.done && t.priority === 'urgent');
      if (urgent) {
        urgent.done = true;
        delete GAME.taskDeadlines[urgent.id];
        GAME.player.tasksDone++;
        GAME.stamina = Math.min(GAME.maxStamina, GAME.stamina + 8);
        GAME.pushToast(`${item.emoji} 便利贴搞定了紧急任务!`, 'success');
      } else {
        GAME.pushToast(`${item.emoji} 暂时没有紧急任务,便利贴先留着`, 'warning');
        GAME.inventory.unshift(item);
        return;
      }
      break;
    }
  }
  GAME.playSFX('success');
  GAME.activeTask = GAME.taskList.find(t => !t.done) || null;
};

// ==================== v4.0 交互系统 (重写) ====================
GAME.interact = function() {
  if (GAME.inDialog || GAME.inMiniGame) return;
  const hit = GAME.getInteractable();
  if (!hit) return;
  const T = GAME.T;
  const t = hit.type;
  if (t === "npc") { GAME.startDialog(hit.npc); return; }
  if (t === T.COMPUTER) { GAME.startComputerTask(); return; }
  if (t === T.PHONE)    { GAME.startPhoneTask();    return; }
  if (t === T.FAX)      { GAME.startFaxTask();      return; }
  if (t === T.WATER_COOLER) {
    GAME.markTaskDone("water"); GAME.stamina=Math.min(GAME.maxStamina,GAME.stamina+15);
    GAME.pushToast("💧接了杯水! +15精力","success"); return;
  }
  if (t === T.COFFEE) {
    GAME.markTaskDone("coffee"); GAME.stamina=Math.min(GAME.maxStamina,GAME.stamina+25);
    GAME.player.hp=Math.min(GAME.player.maxHp,GAME.player.hp+3);
    GAME.pushToast("☕冲了杯咖啡! +25精力","success"); return;
  }
  if (t === T.PRINTER) {
    if (Math.random()<0.4) {
      GAME.player.hp=Math.max(0,GAME.player.hp-5); GAME.stamina=Math.max(0,GAME.stamina-12);
      GAME.pushToast("🖨️打印机卡纸! -5HP -12精力","fail"); GAME.playSFX("hurt");
    } else {
      GAME.stamina=Math.min(GAME.maxStamina,GAME.stamina+5);
      GAME.pushToast("🖨️打印完成! +5精力","success"); GAME.playSFX("success");
    } return;
  }
  if (t === T.FILE_PILE) { GAME.stamina=Math.max(0,GAME.stamina-5); GAME.pushToast("📂整理文件... -5精力","warning"); return; }
  if (t === T.TOILET || t === T.URINAL) {
    GAME.player.hp=Math.min(GAME.player.maxHp,GAME.player.hp+2); GAME.stamina=Math.min(GAME.maxStamina,GAME.stamina+3);
    GAME.pushToast("🚽舒服! +2HP +3精力","success"); GAME.playSFX("success"); return;
  }
  if (t === T.SINK) { GAME.player.hp=Math.min(GAME.player.maxHp,GAME.player.hp+1); GAME.pushToast("🚰洗了把脸 +1HP","success"); return; }
  if (t === T.MIRROR) { GAME.pushToast("🪞还行","warning"); return; }
  if (t === T.FRIDGE) {
    if (Math.random()<0.3) {
      GAME.stamina=Math.min(GAME.maxStamina,GAME.stamina+20); GAME.player.hp=Math.min(GAME.player.maxHp,GAME.player.hp+3);
      GAME.pushToast("🧊找到冰水! +20精力 +3HP","success");
    } else GAME.pushToast("🧊冰箱空空如也","warning"); return;
  }
  if (t === T.MICROWAVE) { GAME.stamina=Math.min(GAME.maxStamina,GAME.stamina+15); GAME.pushToast("🍱加热午餐! +15精力","success"); return; }
  if (t === T.TABLE)    { GAME.stamina=Math.min(GAME.maxStamina,GAME.stamina+5); GAME.pushToast("🍽️休息 +5精力","success"); return; }
  if (t === T.COUCH)    {
    GAME.stamina=Math.min(GAME.maxStamina,GAME.stamina+18); GAME.player.hp=Math.min(GAME.player.maxHp,GAME.player.hp+4);
    GAME.pushToast("🛋️沙发躺会! +18精力 +4HP","success"); GAME.playSFX("success"); return;
  }
  if (t === T.TV) {
    if (Math.random()<0.25) { GAME.stamina=Math.min(GAME.maxStamina,GAME.stamina+10); GAME.pushToast("📺精彩节目! +10精力","success"); }
    else { GAME.stamina=Math.max(0,GAME.stamina-3); GAME.pushToast("📺无聊节目... -3精力","warning"); } return;
  }
  if (t === T.LOCKER)   { GAME.openLocker(); return; }
  if (t === T.DOOR)     { GAME.handleClockOut(); return; }
  if (t === T.CLOCK)    { GAME.pushToast("⏰ 现在是 "+GAME.getDisplayTime(),"warning"); return; }
};

GAME.handleItem = function(info) {
  const T = GAME.T;
  switch(info.type) {
    case T.PHONE: GAME.startPhoneTask(); GAME.markTaskDone('phone'); break;
    case T.COMPUTER: GAME.startComputerTask(); GAME.markTaskDone('computer'); break;
    case T.FAX: GAME.startFaxTask(); GAME.markTaskDone('fax'); break;
    case T.WATER_COOLER: {
      const gain = 12 + Math.floor(Math.random()*8);
      GAME.player.hp = Math.min(GAME.player.maxHp, GAME.player.hp + gain);
      GAME.stamina = Math.min(GAME.maxStamina, GAME.stamina + 8);
      GAME.markTaskDone('water');
      GAME.playSFX('success');
      GAME.pushToast(`💧 倒了杯水! +${gain} HP +8 精力`, 'success');
      break;
    }
    case T.COFFEE: {
      const gain = 6 + Math.floor(Math.random()*4);
      GAME.player.hp = Math.min(GAME.player.maxHp, GAME.player.hp + gain);
      GAME.stamina = Math.min(GAME.maxStamina, GAME.stamina + 15);
      GAME.markTaskDone('coffee');
      GAME.playSFX('success');
      GAME.pushToast(`☕ 冲了杯咖啡! +${gain} HP +15 精力`, 'success');
      break;
    }
    case T.DOOR: {
      const mins = GAME.gameTime;
      if (mins >= 18*60 - 5) {
        GAME.handleClockOut();
      } else if (mins >= 17*60 + 55) {
        GAME.handleClockOut();
      } else {
        GAME.pushToast('🚪 还没到下班时间呢! 再坚持一会~', 'warning');
      }
      break;
    }
    case T.CLOCK: GAME.pushToast('现在是 ' + GAME.getDisplayTime(), 'success'); break;
    case T.LOCKER: GAME.openLocker(); break;
    case T.FILE_PILE: GAME.pushToast('文件堆...先别碰了', 'warning'); break;
    case T.PRINTER: {
      if (GAME.printerBroken) {
        GAME.printerBroken = false;
        GAME.player.hp = Math.min(GAME.player.maxHp, GAME.player.hp + 8);
        GAME.stamina = Math.min(GAME.maxStamina, GAME.stamina + 5);
        GAME.playSFX('success');
        GAME.pushToast('🔧 修好了打印机! +8 HP +5精力', 'success');
      } else {
        GAME.pushToast('打印机在嗡嗡响...', 'warning');
      }
      break;
    }
  }
};

GAME.handleClockOut = function() {
  const allDone = GAME.taskList.every(t => t.done);
  const notManyMissed = GAME.taskList.filter(t => t.done).length >= GAME.taskList.length * 0.5;
  GAME.triggerGameOver(allDone ? 'perfect' : (notManyMissed ? 'normal' : 'overtime'));
};

// ==================== 好感度系统 (保留) ====================
GAME.addAffection = function(npcType, delta) {
  if (!GAME.affection[npcType]) GAME.affection[npcType] = 0;
  GAME.affection[npcType] = Math.max(0, Math.min(GAME.affectionMax, GAME.affection[npcType] + delta));
  const nameMap = { xiaojie:'钱知', receptionist:'小美', zengzong:'赵总', xushifu:'许师傅', coworker:'同事' };
  const n = nameMap[npcType] || npcType;
  if (delta > 0) GAME.pushToast('💖 ' + n + '好感+' + delta, 'success');
  else GAME.pushToast('💔 ' + n + '好感' + delta, 'fail');
  GAME.checkAffectionTrigger(npcType);
};

GAME.checkAffectionTrigger = function(npcType) {
  const v = GAME.affection[npcType] || 0;
  const key = npcType + '_' + v;
  if (GAME.affectionEventFired[key]) return;
  if (npcType === 'xiaojie' && v >= 70 && !GAME.affectionEventFired['xiaojie_70']) {
    GAME.affectionEventFired['xiaojie_70'] = true;
    setTimeout(() => {
      GAME.pushToast('🌟 钱知偷偷塞给你一颗糖! +15HP', 'success');
      GAME.player.hp = Math.min(GAME.player.maxHp, GAME.player.hp + 15);
      GAME.playSFX('success');
    }, 800);
  }
  if (npcType === 'xiaojie' && v >= 90 && !GAME.affectionEventFired['xiaojie_90']) {
    GAME.affectionEventFired['xiaojie_90'] = true;
    GAME.pushToast('🎉 好感度MAX! 钱知邀请你周末一起逛街~', 'success');
  }
  if (npcType === 'receptionist' && v >= 60 && !GAME.affectionEventFired['receptionist_60']) {
    GAME.affectionEventFired['receptionist_60'] = true;
    GAME.pushToast('🌟 小美: 以后打卡包在我身上啦!', 'success');
    GAME.player.hp = Math.min(GAME.player.maxHp, GAME.player.hp + 20);
  }
  if (npcType === 'zengzong' && v >= 70 && !GAME.affectionEventFired['zengzong_70']) {
    GAME.affectionEventFired['zengzong_70'] = true;
    GAME.pushToast('💰 赵总: 这个月给你加绩效!', 'success');
    GAME.player.tasksDone += 2;
  }
  if (npcType === 'xushifu' && v >= 80 && !GAME.affectionEventFired['xushifu_80']) {
    GAME.affectionEventFired['xushifu_80'] = true;
    GAME.pushToast('🌟 许师傅: 以后你就是我徒弟了!', 'success');
    GAME.player.hp = GAME.player.maxHp;
  }
};

// ==================== 对话系统 (保留框架) ====================
GAME.startDialog = function(npc) {
  GAME.inDialog = true; GAME.dialogNPC = npc;
  const dlg = document.getElementById('dialogBox');
  document.getElementById('dSpeaker').textContent = npc.name;
  const choicesDiv = document.getElementById('dChoices');
  choicesDiv.innerHTML = '';
  const dialogs = GAME.getDialogForNPC(npc);
  document.getElementById('dText').textContent = dialogs.text;
  dialogs.choices.forEach((c, i) => {
    const btn = document.createElement('button');
    btn.textContent = c;
    btn.onclick = () => {
      GAME.playSFX('click');
      const t = GAME.getNPCType(npc);
      GAME.pushToast('你: ' + c, 'warning');
      const totalChoices = dialogs.choices.length;
      const affDelta = i === 0 ? 6 : (i === 1 ? 3 : (i === totalChoices - 1 ? -2 : 1));
      GAME.addAffection(t, affDelta);
      if (t === 'zengzong' && i === 0 && GAME.player.hp < 50) {
        GAME.player.hp -= 15; GAME.playSFX('hurt');
        GAME.pushToast('赵总: 身体不行就别来了! (-15 HP)', 'fail');
      }
      GAME.closeDialog();
    };
    choicesDiv.appendChild(btn);
  });
  const portraitWrap = document.getElementById('portraitWrap');
  portraitWrap.className = '';
  const npcType = GAME.getNPCType(npc);
  portraitWrap.classList.add('type-' + npcType);
  const speaker = document.getElementById('dSpeaker');
  const typeColors = { xiaojie:'#ff88aa', xushifu:'#ffcc88', zengzong:'#d4a93e', receptionist:'#88ccff',
    wangjie:'#cc6677', xiaoxu:'#ccb090', xiaocang:'#99aa77', xiaopang:'#dd9977' };
  speaker.style.color = typeColors[npcType] || '#ffd93d';
  GAME.drawDialogPortrait(npc);
  dlg.classList.add('visible');
};

GAME.closeDialog = function() {
  document.getElementById('dialogBox').classList.remove('visible');
  GAME.inDialog = false; GAME.dialogNPC = null;
};

GAME.drawDialogPortrait = function(npc) {
  const pc = document.getElementById('portraitCanvas');
  if (!pc) return;
  const npcType = (GAME.getNPCType && GAME.getNPCType(npc)) || npc.type || 'coworker';
  drawPortraitOnCanvas(pc.getContext('2d'), npcType, pc.width, pc.height);
};

GAME.getNPCType = function(npc) { return npc.type || 'coworker'; };

GAME.getDialogForNPC = function(npc) {
  if (!GAME.chatCount) GAME.chatCount = {};
  const key = GAME.getNPCType(npc);
  const count = (GAME.chatCount[key] || 0);
  const pools = GAME.DIALOG_POOLS[key] || GAME.DIALOG_POOLS.coworker;
  const stage = count < 3 ? 'intro' : count < 6 ? 'mid' : 'late';
  const pool = pools[stage] || pools.intro || pools.mid || pools.late || pools;
  const used = GAME.chatUsed || {};
  const usedKey = key + '_' + stage;
  const alreadyUsed = used[usedKey] || [];
  const remaining = pool.filter((_, i) => !alreadyUsed.includes(i));
  let pick;
  if (remaining.length === 0) pick = pool[Math.floor(Math.random()*pool.length)];
  else {
    pick = remaining[Math.floor(Math.random()*remaining.length)];
    const idx = pool.indexOf(pick);
    alreadyUsed.push(idx);
    used[usedKey] = alreadyUsed;
    GAME.chatUsed = used;
  }
  GAME.chatCount[key] = count + 1;
  return pick;
};

GAME.DIALOG_POOLS = {
  xiaojie: {
    intro: [
      { text:'哈哈你好呀新人!我是钱知,以后有什么不懂的随时问我~', choices:['谢谢钱知!请多关照!','好的钱知!那个...工位在哪呀?','钱知好漂亮!我会努力工作的!'] },
      { text:'今天是第一天上班吧?紧张吗?来喝口水先~', choices:['谢谢钱知!确实有点紧张','好的好的!谢谢!','不紧张!我准备好了!'] },
      { text:'来来来,我教你怎么用这套系统,超简单的!', choices:['好呀好呀!麻烦钱知了!','太棒了!谢谢!','我先自己试试~'] },
      { text:'赵总那人吧...表面威严其实人还不错,别怕他。许师傅是资深前辈,也可以多问问她', choices:['好的我知道了!','钱知能跟我说说公司情况吗?','我会注意的!'] }
    ],
    mid: [
      { text:'你学得挺快的嘛!不错不错~继续保持!', choices:['谢谢钱知鼓励!','我会更努力的!','都是钱知教得好!'] },
      { text:'钱知偷偷告诉你哦,赵总今天心情不太好,小心点~', choices:['好的谢谢提醒!','钱知真好!','我会注意的!'] },
      { text:'对了,茶水间的咖啡不错,推荐你尝尝~', choices:['好的谢谢钱知!','还有什么推荐吗?','我刚才喝过了,确实好喝!'] }
    ],
    late: [
      { text:'又见面啦~今天进展顺利吗?', choices:['挺好的!谢谢钱知!','不太顺利...能请教一下吗?','还行吧~'] },
      { text:'中午一起吃饭吧?我带你去吃公司附近那家新开的!', choices:['好啊好啊!','太棒了!','我今天带饭了...下次一定!'] },
      { text:'加油哦新人!有钱知罩着你呢~', choices:['呜呜呜好感动!','谢谢钱知!','我不会让你失望的!'] }
    ]
  },
  xushifu: {
    intro: [
      { text:'新人,第一天?坐。有什么不懂的先自己查,查了还不会再来问。', choices:['好的许师傅!我先试试...','明白了!谢谢!','麻烦许师傅了!'] },
      { text:'工作不是游戏,数据错了一条全部门陪你加班。先看好了再提交。', choices:['好的我一定仔细检查!','谢谢许师傅提醒!','我会注意的...'] }
    ],
    mid: [
      { text:'嗯...做得还行。比我预想的要快。', choices:['谢谢许师傅认可!','我会继续努力的!','还差得远呢...'] },
      { text:'这个项目涉及客户隐私,处理数据的时候一定要加密。', choices:['好的许师傅!我记住了!','明白了!','我会特别小心的!'] },
      { text:'加班?自己看着办。但明天早上不能迟到,赵总眼睛很尖。', choices:['好的!谢谢提醒!','我不会迟到的!','我记住了'] }
    ],
    late: [
      { text:'哦是你啊。那个文件我看过了,改得不错。', choices:['谢谢许师傅!','我会继续改进的!','太好了!'] },
      { text:'我看你最近加班挺多的,注意身体,别把自己熬坏了。', choices:['谢谢许师傅关心!','我会注意的!','您也是!'] }
    ]
  },
  zengzong: {
    intro: [
      { text:'你是新来的那个...好好干,这个行业不养闲人。', choices:['是!我一定努力!','好的赵总!','明白!'] },
      { text:'今天的任务清单看了吗?钱知、许师傅都是我招进来的,你能找到这两位帮忙,就不会错。', choices:['好的赵总!我知道了','明白!谢谢赵总','我会注意的!'] }
    ],
    mid: [
      { text:'进度怎么样了?报告明天早上放我桌上。', choices:['好的赵总!我会准时交!','明白!','我会加班赶完的!'] },
      { text:'我刚看了你上周的报告,整体还行,但数据来源标注不够清晰。下次注意。', choices:['好的赵总!我下次改!','谢谢赵总指点!','我会改进的...'] }
    ],
    late: [
      { text:'下班前记得打卡,也别加班太晚。身体是革命的本钱。', choices:['好的谢谢赵总关心!','我会注意的!','知道了!'] },
      { text:'最近表现不错,继续保持。年底考核我会记你一功。', choices:['谢谢赵总!我会更努力的!','好开心!','不会让您失望的!'] }
    ]
  },
  receptionist: {
    intro: [
      { text:'新来的吧?欢迎加入!记得按时打卡哦~', choices:['谢谢!请多关照!','请问茶水间在哪?','好的好的!'] },
      { text:'前台小美~有什么需要帮忙的找我就行!', choices:['好的小美!谢谢!','请问打印文件在哪拿?','你好漂亮啊...'] }
    ],
    mid: [
      { text:'小美偷偷告诉你,赵总今天心情不好,小心点~', choices:['好的谢谢提醒!','小美真好!','我会注意的!'] }
    ],
    late: [
      { text:'下班啦下班啦!记得打卡!', choices:['好的!谢谢小美!','你也是!','打卡机在哪来着...'] }
    ]
  },
  coworker: {
    intro: [
      { text:'嘿!新人!我是同部门的,以后一起加油!', choices:['你好你好!请多关照!','好的!一起加油!','谢谢!'] }
    ],
    mid: [
      { text:'赵经理今天心情不太好,小心点别被抓到摸鱼...', choices:['哦...那我还是干活吧','好的我注意!','谢谢提醒!'] }
    ],
    late: [
      { text:'明天团建记得来哦!大家都去的!', choices:['好的一定来!','太棒了!','我看看...'] }
    ]
  }
};

// ==================== 任务小游戏 (保留) ====================
GAME.startPhoneTask = function() {
  GAME.inMiniGame = true;
  const panel = document.getElementById('taskMiniGame');
  panel.innerHTML = ''; panel.style.display = 'flex';
  const questions = [
    { q:'电话!客户:"你们产品有质量问题!我要退货!"', opts:['"非常抱歉!请详细说明情况,我来处理。"','"不在我职责范围,请联系客服。"','"我很忙,等一下再说。"'], cor:0 },
    { q:'电话:"您好,请问张总在吗?" 张总是你上司...', opts:['"张总正在开会,我可以帮您留言。"','"张总不在,你打错了。"','"我就是张总!有什么事?"'], cor:0 },
    { q:'客户:"我要投诉!你们的服务太差了!"', opts:['"我理解您的不满,非常抱歉,我来为您解决。"','"投诉请找投诉部门。"','"你是不是搞错了?我们服务很好的!"'], cor:0 }
  ];
  const q = questions[Math.floor(Math.random()*questions.length)];
  GAME.renderTask('📞 电话外呼', q.q, q.opts, q.cor, panel);
};

GAME.startComputerTask = function() {
  GAME.inMiniGame = true;
  const panel = document.getElementById('taskMiniGame');
  panel.innerHTML = ''; panel.style.display = 'flex';
  const a = Math.floor(Math.random()*50+10), b = Math.floor(Math.random()*50+10);
  const ops = ['+','-','×'], op = ops[Math.floor(Math.random()*ops.length)];
  let ans;
  if (op==='+') ans = a+b; else if (op==='-') ans = a-b; else ans = a*b;
  const opts = [`A. ${ans}`, `B. ${ans+Math.floor(Math.random()*10+5)}`,
                `C. ${ans-Math.floor(Math.random()*10+3)}`,
                `D. ${Math.abs(ans+20)}`];
  GAME.renderTask('💻 数据录入', `${a} ${op} ${b} = ?`, opts, 0, panel);
};

GAME.startFaxTask = function() {
  GAME.inMiniGame = true;
  const panel = document.getElementById('taskMiniGame');
  panel.innerHTML = ''; panel.style.display = 'flex';
  GAME.renderTask('📠 处理传真', '传真机嗡嗡响了。现在应该做什么?',
    ['等待传真完成,然后取出妥善保存','拔掉电源让它安静下来','假装没看见去喝水'], 0, panel);
};

GAME.renderTask = function(title, question, options, correct, panel) {
  const mini = document.createElement('div');
  mini.className = 'mini-panel';
  mini.innerHTML = `<h2>${title}</h2><div class="question">${question}</div>`;
  const od = document.createElement('div'); od.className = 'options';
  options.forEach((opt, i) => {
    const btn = document.createElement('button');
    btn.textContent = opt;
    btn.onclick = () => {
      GAME.playSFX('click');
      if (i === correct) GAME.onTaskSuccess();
      else GAME.onTaskFail();
      setTimeout(() => {
        panel.style.display = 'none'; panel.innerHTML = '';
        GAME.inMiniGame = false;
      }, 800);
    };
    od.appendChild(btn);
  });
  mini.appendChild(od); panel.appendChild(mini);
};

GAME.onTaskSuccess = function() {
  GAME.player.tasksDone++;
  GAME.stamina = Math.min(GAME.maxStamina, GAME.stamina + 5);
  GAME.player.hp = Math.min(GAME.player.maxHp, GAME.player.hp + 3);
  GAME.playSFX('success');
  GAME.pushToast('✅ 操作正确! +3HP +5精力', 'success');
  GAME.totalTasks++;
};

GAME.onTaskFail = function() {
  let dmg = 15;
  if (GAME._hasAmulet) {
    GAME._hasAmulet = false;
    GAME.pushToast('🛡️ 免责护身符生效! 这次免损了!', 'success');
    GAME.playSFX('success');
    return;
  }
  GAME.player.hp -= dmg; GAME.playSFX('fail');
  GAME.pushToast('❌ 操作错误! -15 HP', 'fail');
  GAME.totalTasks++;
  if (GAME.player.hp <= 0) GAME.triggerGameOver('fired');
};

GAME.closeMiniGame = function() {
  const panel = document.getElementById('taskMiniGame');
  panel.style.display = 'none';
  panel.innerHTML = '';
  GAME.inMiniGame = false;
};

let toastTimer = null;
GAME.pushToast = function(msg, type) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg; t.style.display = 'block';
  t.className = type || '';
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.style.display = 'none'; }, 2500);
};

GAME.getDisplayTime = function() {
  const h = Math.floor(GAME.gameTime/60), m = GAME.gameTime%60;
  return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;
};

// ==================== v4.0 输入绑定 (重写) ====================
GAME.keys = {};
GAME.bindInput = function() {
  if ('ontouchstart' in window || navigator.maxTouchPoints > 0)
    document.body.classList.add('is-touch');

  window.addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    GAME.keys[k] = true;
    if (e.key === 'Escape') {
      const _ov = document.getElementById('tutorialOverlay'); if (_ov && _ov.classList.contains('visible')) { GAME.closeTutorial(); return; }
      if (GAME.inMiniGame) GAME.closeMiniGame();
      if (GAME.inDialog) GAME.closeDialog();
    }
    if (k === 'e') GAME.interact();
    if (k === 'q') GAME.useInventoryItem();
    if (k === '1') { GAME.speedMul = 1; GAME.pushToast('⏩ 速度 1x', ''); }
    if (k === '2') { GAME.speedMul = 1.5; GAME.pushToast('⏩ 速度 1.5x', ''); }
    if (k === '3') { GAME.speedMul = 2; GAME.pushToast('⏩ 速度 2x', ''); }
  });
  window.addEventListener('keyup', e => {
    GAME.keys[e.key.toLowerCase()] = false;
  });

  document.querySelectorAll('#mobileControls button').forEach(btn => {
    const key = btn.dataset.key;
    const press = ev => {
      ev.preventDefault();
      if (key === 'e') GAME.interact();
      else if (key === 'q') GAME.useInventoryItem();
      else if (key === 'escape') {
        if (GAME.inMiniGame) GAME.closeMiniGame();
        if (GAME.inDialog) GAME.closeDialog();
      } else if (key === 'speed1') { GAME.speedMul = 1; }
      else if (key === 'speed2') { GAME.speedMul = 1.5; }
      else if (key === 'speed3') { GAME.speedMul = 2; }
      else GAME.keys[key] = true;
    };
    const release = ev => { ev.preventDefault(); GAME.keys[key] = false; };
    btn.addEventListener('touchstart', press, { passive: false });
    btn.addEventListener('touchend', release, { passive: false });
    btn.addEventListener('touchcancel', release, { passive: false });
    btn.addEventListener('mousedown', press);
    btn.addEventListener('mouseup', release);
    btn.addEventListener('mouseleave', release);
  });
};

// ==================== v4.0 玩家更新 (加重力/冲刺) ====================
GAME.updatePlayer = function() {
  if (GAME.inDialog || GAME.inMiniGame) {
    GAME.player.frame = 0;
    GAME.stamina = Math.min(GAME.maxStamina, GAME.stamina + 0.08);
    return;
  }

  let dx = 0, dy = 0;
  if (GAME.keys['w'] || GAME.keys['arrowup']) dy = -1;
  if (GAME.keys['s'] || GAME.keys['arrowdown']) dy = 1;
  if (GAME.keys['a'] || GAME.keys['arrowleft']) dx = -1;
  if (GAME.keys['d'] || GAME.keys['arrowright']) dx = 1;

  let isMoving = dx !== 0 || dy !== 0;

  GAME.sprinting = GAME.keys['shift'] && isMoving && GAME.stamina > 0.1;
  if (GAME.keys['shift'] && GAME.stamina <= 0.1) GAME.pushToast('😵 精力耗尽了,冲不动了...', 'warning');

  let speed = GAME.player.speed;
  if (GAME.sprinting) speed *= 2.0;

  if (isMoving) {
    if (dx !== 0 && dy !== 0) { dx /= Math.sqrt(2); dy /= Math.sqrt(2); }
    if (Math.abs(dx) > Math.abs(dy)) GAME.player.facing = dx > 0 ? 'right' : 'left';
    else GAME.player.facing = dy > 0 ? 'down' : 'up';

    const nx = GAME.player.x + dx * speed;
    const ny = GAME.player.y + dy * speed;

    const r = GAME.player.collideRadius;
    if (!GAME.checkCollision(nx, GAME.player.y, r)) GAME.player.x = nx;
    if (!GAME.checkCollision(GAME.player.x, ny, r)) GAME.player.y = ny;
    GAME.clampToMap(GAME.player, r);

    GAME.player.frameTimer++;
    if (GAME.player.frameTimer > (GAME.sprinting ? 5 : 8)) {
      GAME.player.frame = GAME.player.frame === 0 ? 1 : 0;
      GAME.player.frameTimer = 0;
      if (Math.random() < 0.3) GAME.playSFX('step');
    }
  } else {
    GAME.player.frame = 0;
  }

  let drain = 0.3;
  if (GAME.sprinting) drain = GAME.sprintStaminaDrain;
  else if (isMoving) drain = 0.8;
  else drain = 0.3;

  GAME.stamina = Math.max(0, GAME.stamina - drain * GAME._stDrainRate * 0.01);

  if (GAME.stamina <= 0) {
    GAME.player.hp -= 0.05;
  }

  // 插值平滑，消除抖动
  GAME.player.sx = GAME.player.sx ?? GAME.player.x;
  GAME.player.sy = GAME.player.sy ?? GAME.player.y;
  GAME.player.sx += (GAME.player.x - GAME.player.sx) * 0.35;
  GAME.player.sy += (GAME.player.y - GAME.player.sy) * 0.35;
};

// ==================== NPC更新 (保留现有逻辑) ====================
GAME.updateNPCs = function() {
  if (!GAME._npcCache) {
    const findT = (tt) => {
      for (let y=0; y<GAME.MAP_H; y++)
        for (let x=0; x<GAME.MAP_W; x++)
          if (GAME.map[y][x] === tt)
            return { x: x*GAME.TILE + GAME.TILE/2, y: y*GAME.TILE + GAME.TILE/2 };
      return null;
    };
    GAME._npcCache = {
      water: findT(GAME.T.WATER_COOLER),
      phone: findT(GAME.T.PHONE),
      fax: findT(GAME.T.FAX),
      door: { x: (GAME.MAP_W-7)*GAME.TILE + GAME.TILE/2, y: 8*GAME.TILE + GAME.TILE/2 }
    };
  }

  GAME.npcs.forEach(npc => {
        if (npc.homeX === undefined) { npc.homeX = npc.x; npc.homeY = npc.y; npc.state = 'working'; npc.stateTimer = 0; }

    if (npc.role === 'receptionist' || npc.type === 'xiaojie') {
      // 前台小美 90% 时间站前台，10% 游走取文件/倒水
      if (Math.random() < 0.9) {
        npc.tx = npc.homeX; npc.ty = npc.homeY;
        if (Math.abs(npc.x-npc.homeX) < 2 && Math.abs(npc.y-npc.homeY) < 2) return;
      }
    }

    if (npc.type === 'zengzong') {
      if (npc.patrolling && npc.patrolPath) {
        if (!npc.patrolIdx) npc.patrolIdx = 0;
        const dxP = (npc.tx||npc.x) - npc.x, dyP = (npc.ty||npc.y) - npc.y;
        const dP = Math.sqrt(dxP*dxP + dyP*dyP);
        if (dP < 3) {
          npc.patrolIdx++;
          if (npc.patrolIdx >= npc.patrolPath.length) {
            npc.patrolling = false; npc.patrolIdx = 0;
            npc.tx = npc.homeX; npc.ty = npc.homeY;
          } else {
            npc.tx = npc.patrolPath[npc.patrolIdx].x;
            npc.ty = npc.patrolPath[npc.patrolIdx].y;
          }
        }
      } else {
        npc.tx = npc.homeX; npc.ty = npc.homeY;
      }
    }

    if ((npc.role === 'coworker' || npc.type === 'xushifu' || npc.role === 'leader' || npc.role === 'friendly' || npc.role === 'sloppy' || npc.role === 'jelly') && !npc.patrolling) {
      const dxS = npc.tx - npc.x, dyS = npc.ty - npc.y;
      const dist = Math.sqrt(dxS*dxS + dyS*dyS);
      if (dist < 3) {
        npc.stateTimer++;
        if (npc.state === 'working') {
          if (npc.stateTimer > 300 + Math.floor(Math.random()*240)) {
            npc.stateTimer = 0;
            const r = Math.random();
            if (r < 0.55) {
              npc.tx = npc.homeX; npc.ty = npc.homeY;
            } else if (r < 0.75) {
              const w = GAME._npcCache.water;
              if (w) { npc.state = 'getWater'; npc.tx = w.x; npc.ty = w.y; }
            } else if (r < 0.88) {
              const p = GAME._npcCache.phone;
              if (p) { npc.state = 'makeCall'; npc.tx = p.x; npc.ty = p.y; }
            } else if (r < 0.96) {
              const f = GAME._npcCache.fax;
              if (f) { npc.state = 'sendFax'; npc.tx = f.x; npc.ty = f.y; }
            } else {
              const others = GAME.npcs.filter(n => n !== npc && (n.role === 'coworker' || n.type === 'xushifu'));
              if (others.length > 0) {
                const tgt = others[Math.floor(Math.random()*others.length)];
                npc.state = 'deliverFile';
                const ox = Math.random()<0.5 ? -30 : 30;
                npc.tx = tgt.homeX + ox;
                npc.ty = tgt.homeY + 16;
              }
            }
          }
          return;
        } else {
          if (npc.stateTimer > 120 + Math.floor(Math.random()*120)) {
            npc.state = 'working'; npc.stateTimer = 0;
            npc.tx = npc.homeX; npc.ty = npc.homeY;
          }
          return;
        }
      }
    }


    // === 随机游走增强 ===
    if (npc.homeX !== undefined && !npc.patrolling && Math.abs(npc.x - npc.tx) < 4 && Math.abs(npc.y - npc.ty) < 4) {
      if (Math.random() < 0.008) {
        // 小概率：选择一个 home 周围的随机可走点
        const r = npc.wanderRadius || 64;
        let tries = 0;
        while (tries++ < 20) {
          const ox = (Math.random()*2-1) * r;
          const oy = (Math.random()*2-1) * r;
          const nx = npc.homeX + ox, ny = npc.homeY + oy;
          if (nx > 32 && nx < GAME.MAP_W*GAME.TILE-32 && ny > 32 && ny < GAME.MAP_H*GAME.TILE-32) {
            if (!GAME.checkCollision(nx, ny, 7)) {
              npc.tx = nx; npc.ty = ny;
              if (!npc.stateTimer) npc.stateTimer = 0;
              break;
            }
          }
        }
      }
    }
    if (npc.tx === undefined || npc.ty === undefined) return;
    const dx = npc.tx - npc.x, dy = npc.ty - npc.y;
    const dist = Math.sqrt(dx*dx + dy*dy);
    if (dist < 2) return;

    // ===== 对话时停下 =====
    if (GAME.inDialog && GAME.dialogNPC === npc) return;

    // ===== 时段行为 =====
    const period = GAME.currentPeriod;
    if (npc.state !== 'patrolling' && !npc.patrolPath) {
      // 根据时段随机切换任务（概率触发，避免抖动）
      if (!npc._periodCheck || GAME.tick - npc._periodCheck > 600) {
        npc._periodCheck = GAME.tick;
        if (period === 'noon' && Math.random() < 0.02) {
          // 午休：去茶水间/饮水机
          npc.state = 'lunchBreak';
          const w = GAME._npcCache && GAME._npcCache.water;
          const fr = GAME._npcCache && GAME._npcCache.fridge;
          if (fr && Math.random() < 0.6) { npc.tx = fr.x; npc.ty = fr.y; }
          else if (w) { npc.tx = w.x; npc.ty = w.y; }
        } else if (period === 'rush' && Math.random() < 0.015) {
          // 下班：回工位收拾
          npc.state = 'wrappingUp';
          npc.tx = npc.homeX; npc.ty = npc.homeY;
        } else if (period === 'afternoon' && Math.random() < 0.01) {
          // 下午：可能去复印区
          const f = GAME._npcCache && GAME._npcCache.fax;
          if (f && Math.random() < 0.4) { npc.state = 'sendFax'; npc.tx = f.x; npc.ty = f.y; }
        } else if (period === 'morning' && Math.random() < 0.005) {
          // 上午小概率开始巡逻
          if (npc.patrolPath) { npc.patrolling = true; npc.patrolIdx = 0; }
        }
      }
    }

    // ===== NPC 互斥避让 =====
    const nr = 7;
    let finalSpeed = (npc.type === 'zengzong') ? 0.9 : (npc.role === 'leader' ? 0.6 : 0.5);
    // 检查附近 NPC
    GAME.npcs.forEach(other => {
      if (other === npc) return;
      const ox = other.x - npc.x, oy = other.y - npc.y;
      const dist = Math.sqrt(ox*ox + oy*oy);
      if (dist > 0 && dist < 20) {
        // 非常近：减速 + 推开
        finalSpeed *= 0.3;
        if (dist < 10) {
          const pushX = ox / dist * 0.5;
          const pushY = oy / dist * 0.5;
          if (!GAME.checkCollision(npc.x + pushX, npc.y, nr)) npc.x += pushX;
          if (!GAME.checkCollision(npc.x, npc.y + pushY, nr)) npc.y += pushY;
        }
      }
      // 避免穿玩家
      const pdx = GAME.player.x - npc.x, pdy = GAME.player.y - npc.y;
      const pd = Math.sqrt(pdx*pdx + pdy*pdy);
      if (pd > 0 && pd < 16) finalSpeed *= 0.4;
    });

    const spd = finalSpeed;
    const nx = npc.x + dx/dist*spd;
    const ny = npc.y + dy/dist*spd;
    if (!GAME.checkCollision(nx, npc.y, nr)) npc.x = nx; else npc.tx = npc.x;
    if (!GAME.checkCollision(npc.x, ny, nr)) npc.y = ny; else npc.ty = npc.y;
    GAME.clampToMap(npc, nr);
    if (Math.abs(dx) > Math.abs(dy)) npc.facing = dx>0?'right':'left';
    else npc.facing = dy>0?'down':'up';

    // 插值平滑
    npc.sx = npc.sx ?? npc.x;
    npc.sy = npc.sy ?? npc.y;
    npc.sx += (npc.x - npc.sx) * 0.30;
    npc.sy += (npc.y - npc.sy) * 0.30;
  });
};

// ==================== v4.0 主更新 (重写) ====================
GAME.gameLoop = function() {
  if (!GAME.running) return;
  GAME.tick++;
  GAME.update();
  GAME.render();
  requestAnimationFrame(GAME.gameLoop);
};

GAME.updatePeriod = function() {
  const mins = GAME.gameTime;
  if (mins >= 17*60) GAME.currentPeriod = 'rush';
  else if (mins >= 13*60) GAME.currentPeriod = 'afternoon';
  else if (mins >= 12*60) GAME.currentPeriod = 'noon';
  else GAME.currentPeriod = 'morning';
};

GAME.update = function() {
  if (!GAME.running) return;

  const timeAdvance = GAME.speedMul;
  for (let i = 0; i < timeAdvance; i++) {
    if (GAME.tick % 60 === 0) {
      GAME.gameTime++;
    }
  }

  GAME.updatePeriod();

  GAME.updatePlayer();
  GAME.updateNPCs();

  if (GAME.tick % 600 === 0) {
    const moved = Math.abs(GAME.player.x - GAME.lastMoveX) >= 2 || Math.abs(GAME.player.y - GAME.lastMoveY) >= 2;
    if (!moved && GAME.stamina < GAME.maxStamina * 0.9) {
      GAME.stamina = Math.min(GAME.maxStamina, GAME.stamina + 2);
    }
  }
  GAME.lastMoveX = GAME.player.x; GAME.lastMoveY = GAME.player.y;

  if (GAME.tick % 300 === 0) GAME.checkTaskDeadlines();

  GAME.checkRandomEvent();

  GAME.updateCamera();

  if (GAME.player.hp <= 0) {
    GAME.triggerGameOver('fired');
    return;
  }

  if (GAME.player.hp <= 20) {
    GAME.lowHpWarnTimer++;
    if (GAME.lowHpWarnTimer > 30 && GAME.lowHpWarnTimer % 30 === 0) {
      GAME.pushToast('⚠️ HP很低了! 喝水/咖啡休息一下!', 'fail');
    }
  }

  if (GAME.gameTime >= 18*60 + 10) {
    GAME.triggerGameOver('overtime');
    return;
  }
};

GAME.updateCamera = function() {
  const P = GAME.player;
  const T = GAME.TILE;
  const TW = GAME.MAP_W * T, TH = GAME.MAP_H * T;
  const VW = GAME.W, VH = GAME.H;

  // 目标：玩家居中
  let tx = P.x - VW / 2;
  let ty = P.y - VH / 2;

  // 边界钳制
  tx = Math.max(0, Math.min(tx, Math.max(0, TW - VW)));
  ty = Math.max(0, Math.min(ty, Math.max(0, TH - VH)));

  // 平滑插值（lerp）
  GAME.camera.x += (tx - GAME.camera.x) * 0.12;
  GAME.camera.y += (ty - GAME.camera.y) * 0.12;
};;

// ==================== v4.0 随机事件 (扩展) ====================
GAME.RANDOM_EVENTS = [
  { name:'printer_jam', label:'🖨️ 打印机故障!', good:false, hp:-5, stamina:-10, msg:'打印机卡纸了,你被派去修! +5HP -10精力', wf:'printer_jam' },
  { name:'ac_broken', label:'🌡️ 空调坏了!', good:false, hp:-8, stamina:-5, msg:'空调罢工,好热! -8HP', wf:'ac_broken' },
  { name:'afternoon_tea', label:'🍵 下午茶福利!', good:true, hp:+5, stamina:+15, msg:'公司下午茶免费咖啡和饼干! +15精力 +5HP', wf:'afternoon_tea', period:'afternoon' },
  { name:'boss_patrol', label:'🚶 赵总来视察!', good:false, msg:'赵总今天心情好,你运气不错', wf:'boss_patrol' },
  { name:'impromptu_meeting', label:'📋 部门临时会议!', good:false, stamina:-15, msg:'突然通知部门会议! -15精力', wf:'impromptu_meeting' },
  { name:'power_out', label:'⚡ 瞬间断电!', good:false, hp:-3, msg:'突然停电了! 好怕怕~', wf:'power_out' },
  { name:'overtime_notice', label:'📢 临时加班通知!', good:false, msg:'今天可能要加班哦~', wf:'overtime_notice' },
  { name:'dump_task', label:'🗑️ 同事甩锅派活!', good:false, stamina:-8, msg:'有人甩给你一个额外任务! -8精力', wf:'dump_task' },
  { name:'slack_invite', label:'🤫 摸鱼搭子邀请!', good:true, msg:'同事邀请你一起摸鱼~ +3HP', wf:'slack_invite', hp:+3 },
  { name:'pet_a_cat', label:'🐱 可爱小野猫!', good:true, hp:+5, msg:'发现一只小猫! 心情好多了 +5HP', wf:'pet_a_cat' }
,
  { name:'fire_drill', label:'🚨消防演练!', good:false, stamina:-20, msg:'突然消防警报!全楼疏散! -20精力', wf:'fire_drill' },
  { name:'express_delivery', label:'📦快递到了!', good:true, stamina:+10, hp:+5, msg:'你的快递到了!心情变好了!', wf:'express_delivery' },
  { name:'lucky_draw', label:'🎰公司抽奖!', good:true, hp:+10, stamina:+10, msg:'你中了安慰奖!', wf:'lucky_draw' },
  { name:'mysterious_snack', label:'🍪神秘零食!', good:true, stamina:+15, msg:'桌上多了份零食!谁放的?', wf:'mysterious_snack' },
  { name:'desk_warming', label:'🔥电脑过热!', good:false, hp:-3, stamina:-5, msg:'电脑太热,你被烫了一下!', wf:'desk_warming' },
  { name:'surprise_bonus', label:'💰意外奖金!', good:true, msg:'工资卡里多了一笔钱!', wf:'surprise_bonus' },
  { name:'team_snack', label:'🍩团队零食!', good:true, stamina:+12, hp:+3, msg:'组里买了甜甜圈!', wf:'team_snack' },
  { name:'typo_fix', label:'🔧改错别字', good:false, stamina:-8, msg:'同事让你帮忙改PPT里的错别字', wf:'typo_fix' }
];

GAME.checkRandomEvent = function() {
  GAME._lastEventCheck = GAME._lastEventCheck || 0;
  if (GAME.tick - GAME._lastEventCheck < 1800) return;
  GAME._lastEventCheck = GAME.tick;

  const diffMod = GAME.difficulty === 'easy' ? 1.4 : (GAME.difficulty === 'hard' ? 0.6 : 1);
  const periodMod = GAME.currentPeriod === 'rush' ? 1.3 : (GAME.currentPeriod === 'noon' ? 0.7 : 1);

  const eventChance = 0.15 * diffMod * periodMod;
  if (Math.random() > eventChance) return;

  const ev = GAME.RANDOM_EVENTS[Math.floor(Math.random()*GAME.RANDOM_EVENTS.length)];
  GAME.playSFX(ev.good ? 'success' : 'hurt');
  GAME.pushToast(ev.label + ' ' + ev.msg, ev.good ? 'success' : 'fail');
  if (ev.hp) GAME.player.hp = Math.max(0, Math.min(GAME.player.maxHp, GAME.player.hp + ev.hp));
  if (ev.stamina) GAME.stamina = Math.max(0, Math.min(GAME.maxStamina, GAME.stamina + ev.stamina));
};

// ==================== v4.0 渲染 (简化 + 高亮) ====================
GAME.render = function() {
  const ctx = GAME.ctx;
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;

  // ===== 黑色清屏 =====
  ctx.fillStyle = '#0a0a0a';
  ctx.fillRect(0, 0, GAME.W, GAME.H);

  // ===== 背景图：在 translate(-cx,-cy) 之前画！否则跟着相机飞走 =====
  const bgImg = imgCache['bg_desk'];
  if (bgImg && bgImg._ok) {
    ctx.drawImage(bgImg, 0, 0, GAME.W, GAME.H);
  } else if (bgImg) {
    console.warn('[render] bg_desk not loaded yet, _ok=', bgImg._ok);
  } else {
    console.warn('[render] bg_desk not in imgCache');
  }

  const cx = GAME.camera.x, cy = GAME.camera.y;
  ctx.save();
  ctx.translate(-cx, -cy);

  // ===== 收集实体 =====
  const drawList = [];

  // 交互瓦片（画精灵 + 感叹号）
  for (let y = 0; y < GAME.MAP_H; y++) {
    for (let x = 0; x < GAME.MAP_W; x++) {
      const t = GAME.map[y][x];
      if (t !== GAME.T.FLOOR) {
        drawList.push({ type: 'tile', tx: x, ty: y, tile: t, drawOrder: y * GAME.TILE + 4000 });
      }
    }
  }

  GAME.npcs.forEach(n => {
    drawList.push({ type: 'npc', x: n.x, y: n.y, data: n, drawOrder: n.y + 8 });
  });
  drawList.push({ type: 'player', x: GAME.player.x, y: GAME.player.y, data: GAME.player, drawOrder: GAME.player.y + 8 });

  drawList.sort((a, b) => a.drawOrder - b.drawOrder);

  drawList.forEach(e => {
    if (e.type === 'tile') {
      GAME.drawTileSprite(ctx, e.tx, e.ty, e.tile);
      GAME.drawTileMark(ctx, e.tx, e.ty, e.tile);
    } else if (e.type === 'player') {
      GAME.drawPlayer(ctx, e.data);
      GAME.drawNameLabel(ctx, e.data);
    } else if (e.type === 'npc') {
      GAME.drawNPC(ctx, e.data);
      GAME.drawNameLabel(ctx, e.data);
      GAME.drawNPCBubble(ctx, e.data);
    }
  });

  ctx.restore();

  // ===== HUD =====
  GAME.drawDoorMarker(ctx);
  GAME.drawInteractGlow(ctx);
  GAME.drawInteractHint();

  if (GAME.player.hp <= 20) {
    const flicker = Math.floor(GAME.tick / 4) % 2 === 0;
    if (flicker) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,0,0,0.6)';
      ctx.lineWidth = 12;
      ctx.strokeRect(6, 6, GAME.W - 12, GAME.H - 12);
      ctx.restore();
    }
  }

  if (GAME.sprinting) {
    ctx.save();
    ctx.fillStyle = 'rgba(255,180,50,0.5)';
    ctx.fillRect(0, GAME.H - 80, GAME.W, 4);
    ctx.fillStyle = '#ffb432';
    ctx.font = 'bold 12px "Courier New", monospace';
    ctx.fillText('RUNNING!', 8, GAME.H - 88);
    ctx.restore();
  }
};
;






GAME.drawTileSprite = function(ctx, tx, ty, tile) {
  const T = GAME.T;
  const TILE = GAME.TILE;
  const x = tx * TILE;
  const y = ty * TILE;
  const cx = x + TILE / 2;

  // 跳过这些（画椅子/桌子/地毯的视觉已经在背景图上了）
  if ([T.CHAIR, T.DESK, T.TABLE, T.RUG].includes(tile)) return;
  // 道具整体放大 1.3×（保持居中）
  ctx.save();
  const _SC = 1.3;
  ctx.translate(x + TILE/2, y + TILE/2);
  ctx.scale(_SC, _SC);
  ctx.translate(-(x + TILE/2), -(y + TILE/2));

  switch (tile) {
    case T.PRINTER: {
      // 打印机 — 米色方盒子 + 出纸口
      ctx.fillStyle = '#f0e0c8';
      ctx.fillRect(x+1, y+4, TILE-2, TILE-6);
      ctx.fillStyle = '#a09078';
      ctx.fillRect(x+1, y+4, TILE-2, 3); // 顶
      ctx.fillStyle = '#d8c8a8';
      ctx.fillRect(x+3, y+10, TILE-6, 8); // 纸仓
      ctx.fillStyle = '#3a3a4a';
      ctx.fillRect(x+4, y+11, TILE-8, 3);
      // 出的纸
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x+6, y+TILE-4, 8, 4);
      break;
    }
    case T.FRIDGE: {
      // 冰箱 — 淡蓝灰方盒子 + 把手
      ctx.fillStyle = '#a8b4c0';
      ctx.fillRect(x+2, y+2, TILE-4, TILE-4);
      ctx.fillStyle = '#8a98a8';
      ctx.fillRect(x+2, y+2, TILE-4, 2);
      ctx.fillRect(x+2, y+TILE-3, TILE-4, 2);
      ctx.fillStyle = '#c8d4e0';
      ctx.fillRect(x+4, y+4, 6, TILE-8); // 门
      ctx.fillStyle = '#5a6a7a';
      ctx.fillRect(x+6, y+8, 1, 6); // 把手
      break;
    }
    case T.PHONE: {
      // 电话 — 米色底座 + 听筒 + 数字键区
      ctx.fillStyle = '#e8dcc0';
      ctx.fillRect(x+2, y+6, TILE-4, TILE-9);
      ctx.fillStyle = '#c8b898';
      ctx.fillRect(x+2, y+6, TILE-4, 2); // 顶
      ctx.fillStyle = '#a09880';
      ctx.fillRect(x+5, y+3, TILE-10, 5); // 听筒
      ctx.fillStyle = '#6a7a8a';
      for(let i=0;i<3;i++) for(let j=0;j<3;j++){
        ctx.fillRect(x+4+j*4, y+10+i*3, 2, 2);
        ctx.restore();
}
      break;
    }
    case T.COFFEE: {
      // 咖啡杯 — 杯 + 碟子 + 蒸汽
      ctx.fillStyle = '#f0e4d0';
      ctx.fillRect(x+5, y+10, TILE-10, 6); // 杯子主体
      ctx.fillStyle = '#6a4020';
      ctx.fillRect(x+5, y+10, TILE-10, 2); // 咖啡面
      ctx.fillStyle = '#d8c8a8';
      ctx.fillRect(x+7, y+16, 2, 2); // 杯底
      ctx.fillStyle = '#f0e4d0';
      ctx.fillRect(x+4, y+17, TILE-8, 2); // 碟子
      // 蒸汽
      ctx.strokeStyle = '#e0d8c0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x+8, y+9); ctx.lineTo(x+8, y+6);
      ctx.moveTo(x+10, y+9); ctx.lineTo(x+10, y+5);
      ctx.moveTo(x+12, y+9); ctx.lineTo(x+12, y+7);
      ctx.stroke();
      break;
    }
    case T.WATER_COOLER: {
      // 饮水机 — 下方方盒 + 上方水桶
      ctx.fillStyle = '#e8e0d0';
      ctx.fillRect(x+2, y+8, TILE-4, TILE-10); // 机身
      ctx.fillStyle = '#c8c0b0';
      ctx.fillRect(x+2, y+8, TILE-4, 2); // 机顶
      // 水龙头
      ctx.fillStyle = '#4a5a6a';
      ctx.fillRect(x+6, y+12, 2, 4);
      ctx.fillRect(x+TILE-8, y+12, 2, 4);
      // 水桶
      ctx.fillStyle = '#a8d0e8';
      ctx.fillRect(x+5, y+1, TILE-10, 7);
      ctx.fillStyle = '#80b8d8';
      ctx.fillRect(x+5, y+1, TILE-10, 2);
      break;
    }
    case T.FISH_TANK: {
      // 鱼缸 — 长方形玻璃 + 蓝色水
      ctx.fillStyle = '#4a8ab0';
      ctx.fillRect(x+1, y+3, TILE-2, TILE-5); // 水
      ctx.fillStyle = '#6aa8d0';
      ctx.fillRect(x+1, y+3, TILE-2, 2); // 水面
      // 玻璃边框
      ctx.strokeStyle = '#808890';
      ctx.lineWidth = 1;
      ctx.strokeRect(x+1, y+3, TILE-2, TILE-5);
      // 鱼（两条小色块）
      ctx.fillStyle = '#ff8844';
      ctx.fillRect(x+5, y+10, 2, 1);
      ctx.fillRect(x+6, y+10, 1, 1);
      ctx.fillStyle = '#4488ff';
      ctx.fillRect(x+12, y+13, 2, 1);
      ctx.fillRect(x+14, y+13, 1, 1);
      // 底部石子
      ctx.fillStyle = '#a0a090';
      ctx.fillRect(x+2, y+TILE-3, TILE-4, 1);
      break;
    }
    case T.FAX: {
      ctx.fillStyle = '#c0c0b0';
      ctx.fillRect(x+2, y+5, TILE-4, TILE-7);
      ctx.fillStyle = '#8a8a78';
      ctx.fillRect(x+2, y+5, TILE-4, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x+5, y+2, TILE-10, 4); // 出纸
      break;
    }
    case T.FILE_PILE: {
      ctx.fillStyle = '#d8c8a8';
      ctx.fillRect(x+4, y+8, TILE-8, TILE-12);
      ctx.fillStyle = '#c8b898';
      ctx.fillRect(x+3, y+10, TILE-6, 3);
      ctx.fillRect(x+5, y+13, TILE-10, 3);
      break;
    }
    case T.COMPUTER: {
      // 显示器 + 底座
      ctx.fillStyle = '#2a2a3a';
      ctx.fillRect(x+3, y+3, TILE-6, 8);
      ctx.fillStyle = '#4a90c8';
      ctx.fillRect(x+4, y+4, TILE-8, 6); // 屏幕
      ctx.fillStyle = '#1a1a28';
      ctx.fillRect(x+7, y+11, TILE-14, 2); // 底座
      ctx.fillRect(x+5, y+13, TILE-10, 1);
      break;
    }
    case T.PLANT: {
      ctx.fillStyle = '#608030';
      ctx.fillRect(x+5, y+6, TILE-10, TILE-10); // 叶子
      ctx.fillStyle = '#406020';
      ctx.fillRect(x+7, y+4, 2, 2);
      ctx.fillRect(x+11, y+5, 2, 2);
      ctx.fillRect(x+5, y+5, 2, 2);
      ctx.fillStyle = '#a08050';
      ctx.fillRect(x+6, y+TILE-5, TILE-12, 3); // 花盆
      ctx.fillStyle = '#806030';
      ctx.fillRect(x+6, y+TILE-5, TILE-12, 1);
      break;
    }
    case T.SINK: {
      ctx.fillStyle = '#c8d0d8';
      ctx.fillRect(x+3, y+6, TILE-6, TILE-9);
      ctx.fillStyle = '#4a7090';
      ctx.fillRect(x+5, y+9, TILE-10, 4);
      ctx.fillStyle = '#6a8a9a';
      ctx.fillRect(x+TILE/2-1, y+4, 2, 4); // 水龙头
      break;
    }
    case T.MICROWAVE: {
      ctx.fillStyle = '#e0e0d0';
      ctx.fillRect(x+2, y+4, TILE-4, TILE-7);
      ctx.fillStyle = '#2a2a3a';
      ctx.fillRect(x+4, y+7, 10, TILE-13);
      ctx.fillStyle = '#a0a090';
      ctx.fillRect(x+TILE-7, y+7, 2, TILE-13);
      break;
    }
    case T.TOILET:
    case T.URINAL:
    case T.MIRROR:
    case T.SIGN:
    case T.CLOCK:
    case T.WHITEBOARD: {
      // 其他瓦片用简单色块 + 边框
      ctx.fillStyle = '#555566';
      ctx.fillRect(x+4, y+6, TILE-8, TILE-10);
      ctx.strokeStyle = '#8888aa';
      ctx.strokeRect(x+4, y+6, TILE-8, TILE-10);
      break;
    }
    default: {
      ctx.fillStyle = '#444';
      ctx.fillRect(x+5, y+7, TILE-10, TILE-12);
    }
  }
};

GAME.drawTileMark = function(ctx, tx, ty, tile) {
  const T = GAME.T;
  const TILE = GAME.TILE;
  
  // 这些类型不画感叹号（只是视觉装饰）
  const noMark = [T.CHAIR, T.DESK, T.TABLE, T.RUG, T.COUCH, T.STALL_WALL];
  if (noMark.includes(tile)) return;

  const cx = tx * TILE + TILE / 2;
  const cy = ty * TILE + TILE / 2;

  const pulse = (Math.sin(GAME.tick * 0.08) + 1) / 2;

  // 彩色脉冲光环
  let color = '#4af0a0';
  switch(tile) {
    case T.COMPUTER: color='#4af0a0'; break;
    case T.PHONE: color='#4ac8f0'; break;
    case T.PRINTER: color='#a080ff'; break;
    case T.FRIDGE: color='#80c0f0'; break;
    case T.WATER_COOLER: color='#4ac8f0'; break;
    case T.COFFEE: color='#c89060'; break;
    case T.FISH_TANK: color='#40a0d0'; break;
    case T.SINK: color='#80c0f0'; break;
    case T.FAX: color='#ff80c0'; break;
    case T.FILE_PILE: color='#d8b080'; break;
    case T.MICROWAVE: color='#f0c04a'; break;
    case T.TOILET: case T.URINAL: case T.MIRROR: color='#ffffff'; break;
    case T.WHITEBOARD: color='#ffffff'; break;
    default: color='#ffd93d';
  }

  ctx.save();
  ctx.globalAlpha = 0.3 + pulse * 0.4;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy, 5 + pulse * 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 浮动感叹号
  const floatY = cy - 14 + Math.sin(GAME.tick * 0.12) * 2;
  ctx.save();
  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#000';
  ctx.strokeText('!', cx, floatY);
  ctx.fillStyle = color;
  ctx.fillText('!', cx, floatY);
  ctx.restore();
};

GAME.drawDoorMarker = function(ctx) {
  if (GAME.gameTime < 17*60) return;
  const dx = (GAME.MAP_W - 7) * GAME.TILE + GAME.TILE / 2;
  const dy = 8 * GAME.TILE - 20;
  ctx.save();
  const glow = Math.sin(GAME.tick * 0.1) * 0.5 + 0.5;
  ctx.globalAlpha = 0.4 + glow * 0.6;
  ctx.fillStyle = '#7fff7f';
  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('下班!', dx, dy);
  ctx.restore();
};

GAME.drawNameLabel = function(ctx, entity) {
  if (!entity.name) return;
  const isPlayer = entity === GAME.player;
  if (isPlayer) return;
  ctx.save();
  ctx.font = 'bold 9px "Press Start 2P", monospace';
  const w = ctx.measureText(entity.name).width + 8;
  const cx = entity.x - w / 2;
  const cy = entity.y - 38;
  ctx.fillStyle = 'rgba(0,0,0,0.75)';
  ctx.fillRect(cx, cy, w, 12);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(entity.name, cx + 4, cy + 9);
  ctx.restore();
};

GAME.drawNPCBubble = function(ctx, npc) {
  const type = GAME.getNPCType(npc);
  let emoji = null;
  if (["xiaojie","xushifu","xiaoxu","receptionist"].includes(type)) emoji = "💝";
  else if (["wangjie","zengzong"].includes(type)) emoji = "😠";
  else if (["xiaocang","xiaopang"].includes(type)) emoji = "🗑️";
  else emoji = "🤫";
  const bob = Math.sin((GAME.tick + (npc.mt||0)) * 0.1) * 3;
  const cy = npc.y - 38 + bob;
  ctx.save();
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = "rgba(0,0,0,0.72)";
  ctx.fillRect(npc.x - 12, cy - 12, 24, 18);
  ctx.beginPath();
  ctx.moveTo(npc.x - 4, cy + 6); ctx.lineTo(npc.x + 4, cy + 6); ctx.lineTo(npc.x, cy + 14); ctx.closePath();
  ctx.fill();
  ctx.font = "14px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(emoji, npc.x, cy + 2);
  ctx.restore();
};

GAME.drawInteractHint = function() {
  const hint = document.getElementById('interactHint');
  if (!hint) return;
  const hit = GAME.getInteractable();
  if (hit) {
    hint.style.display = 'block';
    hint.textContent = '按 E ' + hit.hint;
  } else {
    hint.style.display = 'none';
  }
};

// ==================== v4.0 Canvas HUD (任务面板) ====================
GAME.drawHUD = function() {
  const ctx = GAME.ctx;
  if (!ctx) return;
  const tasks = GAME.taskList || [];
  let y = 12;
  ctx.save();
  ctx.font = 'bold 10px "Press Start 2P", monospace';
  tasks.forEach(t => {
    const color = t.done ? '#88ff88' : '#ffaa55';
    ctx.fillStyle = color;
    const icon = t.priority === 'urgent' ? '🔥' : '•';
    const timeStr = GAME.formatTaskTimeLeft(t);
    const txt = `${icon} ${GAME.shortenType(t.targetType)} ${timeStr}${t.done?' ✓':''}`;
    ctx.fillText(txt, 10, y);
    y += 16;
  });
  ctx.restore();
};

GAME.shortenType = function(tt) {
  const m = { computer:'💻', phone:'📞', fax:'📠', print:'🖨️', deliver:'📦', meeting:'📋', urgent:'🔥' };
  return m[tt] || '•';
};

GAME.formatTaskTimeLeft = function(t) {
  if (t.done) return '';
  const left = Math.max(0, t.deadline - GAME.gameTime);
  const m = Math.floor(left / 60), s = left % 60;
  return `${m}:${String(s).padStart(2,'0')}`;
};

// ==================== v4.0 结局系统 (重写) ====================
GAME.triggerGameOver = function(reason) {
  if (GAME._endingShown) return;
  GAME._endingShown = true;
  GAME.running = false;
  try { GAME.stopMusic(); } catch(e) {}

  const ed = document.getElementById('endScreen');
  if (!ed) { console.warn('endScreen not found'); return; }
  const titleEl = document.getElementById('endTitle') || document.createElement('h1');
  const statsEl = document.getElementById('endStats') || document.createElement('div');
  const contBtn = document.getElementById('endContinueBtn');

  let title, color;
  const total = GAME.taskList.length;
  const done = GAME.taskList.filter(t => t.done).length;
  const affTotal = Object.values(GAME.affection).reduce((a,b)=>a+b, 0);

  if (reason === 'perfect') { title = '🌟 完美转正!'; color = '#7fff7f'; }
  else if (reason === 'normal') { title = '☕ 平稳通勤'; color = '#ffd93d'; }
  else if (reason === 'fired') { title = '💢 被炒鱿鱼了!'; color = '#ff5555'; }
  else if (reason === 'hp_zero') { title = '😵 晕倒在工位上'; color = '#ff8855'; }
  else { title = '🎉 下班啦!'; color = '#ffd93d'; }

  titleEl.textContent = title;
  titleEl.style.color = color;
  statsEl.innerHTML =
    '<div>📅 第 ' + GAME.day + ' 天</div>' +
    '<div>✅ 完成任务: ' + done + ' / ' + total + '</div>' +
    '<div>❤️ 剩余HP: ' + Math.floor(GAME.player.hp) + '</div>' +
    '<div>⚡ 剩余精力: ' + Math.floor(GAME.stamina) + '</div>' +
    '<div>💝 总好感: ' + affTotal + '</div>';

  if (contBtn) {
    if (reason !== 'fired' && GAME.day < 5) {
      contBtn.style.display = 'inline-block';
      contBtn.textContent = '继续上班 (第' + (GAME.day + 1) + '天)';
    } else {
      contBtn.style.display = 'none';
    }
  }

  ed.style.display = 'flex';
  ed.classList.add('visible');
};

GAME.nextDay = function() {
  GAME._endingShown = false;
  const _es = document.getElementById('endScreen'); if (_es) { _es.classList.remove('visible'); _es.style.display='none'; }
  GAME.day++;
  if (GAME.day >= 3 && GAME.careerLevel < 1) {
    GAME.careerLevel = 1; GAME.playerTitle = '专员';
    GAME.player.maxHp += 10; GAME.player.hp = GAME.player.maxHp;
    GAME.maxStamina += 10; GAME.stamina = GAME.maxStamina;
    GAME.pushToast('🎉 升职为专员! HP+10 精力+10', 'success');
  } else if (GAME.day >= 5 && GAME.careerLevel < 2) {
    GAME.careerLevel = 2; GAME.playerTitle = '组长';
    GAME.bossPatrolFreq = 0.7;
    GAME.pushToast('🎉 升职为组长! 赵总视察减少30%', 'success');
  }
  GAME.gameTime = 9 * 60;
  GAME.tick = 0;
  GAME.running = true;
  GAME.generateDailyTasks(GAME.day);
  GAME.player.x = 480; GAME.player.y = 320;
  GAME.startMusic();
  GAME.gameLoop();
  GAME.pushToast(`📅 第 ${GAME.day} 天 - ${GAME.playerTitle}`, 'success');
};

// ==================== v4.0 GAME.start (新增) ====================
GAME.start = function() {
  document.getElementById('startScreen').classList.remove('visible');
  document.getElementById('topHUD').classList.add('visible');
  GAME.init();
  GAME.running = true;
  GAME.startMusic();
  GAME.gameLoop();
  if (GAME.day === 1 && !GAME.tutorialShown) {
    setTimeout(() => GAME.showTutorial(), 800);
  }
  GAME.pushToast('📅 第 1 天 - 实习生', 'success');
};

GAME.showTutorial = function() {
  GAME.tutorialShown = true;
  const overlay = document.createElement('div');
  overlay.id = 'tutorialOverlay';
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.85);z-index:9999;display:flex;align-items:center;justify-content:center;flex-direction:column;color:#fff;font-family:"Press Start 2P",monospace;';
  const steps = [
    { title:'🎮 基本操作', text:'WASD / 方向键: 移动\nE: 互动/对话\nSHIFT: 冲刺\n1/2/3: 游戏速度\nESC: 关闭对话框' },
    { title:'📋 任务系统', text:'每天会有多个任务\n走到高亮设备前按 E\n超时会扣 HP 和精力\n紧急任务双倍惩罚!' },
    { title:'🏠 生存指南', text:'💧 饮水机: 恢复 HP+精力\n☕ 咖啡: 恢复更多精力\n📦 储物柜: 随机物品\n🚪 门口: 17:55+ 按 E 下班' }
  ];
  let cur = 0;
  const title = document.createElement('h2');
  const text = document.createElement('pre');
  text.style.whiteSpace = 'pre-wrap'; text.style.fontSize = '11px'; text.style.maxWidth = '500px'; text.style.lineHeight = '1.8';
  const btn = document.createElement('button');
  btn.textContent = '下一个 →';
  btn.style.marginTop = '24px'; btn.style.padding = '12px 24px'; btn.style.fontFamily = 'inherit';
  btn.onclick = () => {
    cur++;
    if (cur >= steps.length) {
      document.body.removeChild(overlay);
      GAME.running = true;
      GAME.pushToast('💼 欢迎入职! 加油!', 'success');
    } else {
      title.textContent = steps[cur].title;
      text.textContent = steps[cur].text;
      btn.textContent = cur === steps.length - 1 ? '开始工作 →' : '下一个 →';
    }
  };
  title.textContent = steps[cur].title;
  text.textContent = steps[cur].text;
  overlay.appendChild(title); overlay.appendChild(text); overlay.appendChild(btn);
  document.body.appendChild(overlay);
  GAME.running = false;
};

// ==================== v4.0 追加: 缺失函数修复 ====================

GAME.toggleSpeed = function() {
  const speeds = [1, 1.5, 2];
  const idx = speeds.indexOf(GAME.speedMul);
  GAME.speedMul = speeds[(idx + 1) % speeds.length];
  GAME.pushToast('⏩ 游戏速度: ' + GAME.speedMul + 'x', 'info');
};

GAME.closeTutorial = function() {
  const ov = document.getElementById('tutorialOverlay');
  if (ov) ov.classList.remove('visible');
  GAME.tutorialShown = true;
  if (!GAME.running) GAME.running = true;
};

GAME.updateTopHUD = function() {
  const p = GAME.player;
  if (!p) return;
  const htb = document.getElementById('hudTime');
  const hpT = document.getElementById('hudPeriod');
  const hpDay = document.getElementById('hudDay');
  const hpB = document.getElementById('hpBar');
  const hpTxt = document.getElementById('hpText');
  const stB = document.getElementById('staminaBar');
  const stTxt = document.getElementById('staminaText');
  const spd = document.getElementById('hudSpeed');
  const inv = document.getElementById('hudInventory');

  if (htb) htb.textContent = '🕐 ' + GAME.getDisplayTime();
  if (hpT) {
    const pmap = { morning:'☀️ 上午轻松', noon:'🍱 午休', afternoon:'📈 下午忙碌', rush:'🔥 下班冲刺' };
    hpT.textContent = pmap[GAME.currentPeriod] || '☕ 办公中';
  }
  if (hpDay) hpDay.textContent = 'Day' + GAME.day + ' ' + GAME.playerTitle;

  if (hpB) {
    const ratio = Math.max(0, p.hp / p.maxHp);
    hpB.style.width = (ratio * 100) + '%';
    hpB.classList.toggle('low', ratio < 0.2);
  }
  if (hpTxt) hpTxt.textContent = Math.max(0, Math.floor(p.hp)) + '/' + p.maxHp;

  if (stB) {
    const ratio = Math.max(0, GAME.stamina / GAME.maxStamina);
    stB.style.width = (ratio * 100) + '%';
    stB.classList.toggle('low', ratio < 0.2);
  }
  if (stTxt) stTxt.textContent = Math.max(0, Math.floor(GAME.stamina)) + '/' + GAME.maxStamina;

  if (spd) spd.textContent = '⏩ ' + GAME.speedMul + 'x';

  if (inv) {
    inv.innerHTML = '';
    GAME.inventory.forEach((item, i) => {
      const el = document.createElement('div');
      el.className = 'hud-item';
      el.textContent = item.emoji;
      el.title = item.name + ' - ' + item.desc + ' (按 Q)';
      el.onclick = () => GAME.useInventoryItem(i);
      inv.appendChild(el);
    });
  }

  // 低血量预警闪烁
  const hud = document.getElementById('topHUD');
  if (hud) {
    if (p.hp < p.maxHp * 0.2 && GAME.tick % 30 < 15) {
      hud.classList.add('low-hp-flash');
    } else {
      hud.classList.remove('low-hp-flash');
    }
  }
};

// 修复 showTutorial 改为使用 HTML 里已有的 #tutorialOverlay
GAME.showTutorial = function() {
  GAME.tutorialShown = true;
  const steps = [
    { title:'🎮 基本操作', text:'<p><span class="key">WASD / 方向键</span> 移动角色</p><p><span class="key">E</span> 互动/对话　<span class="key">ESC</span> 关闭</p><p><span class="key">SHIFT</span> 冲刺　<span class="key">1/2/3</span> 切换倍速</p><p><span class="key">Q</span> 使用道具</p>' },
    { title:'📋 任务系统', text:'<p>每天会有多个任务,走到高亮设备前按 <span class="key">E</span></p><p>超时扣 HP 和精力,紧急任务 <span class="key">双倍惩罚</span>!</p><p>完成任务奖励 HP + 精力</p>' },
    { title:'🏠 生存指南', text:'<p>💧 <span class="key">饮水机</span> 恢复 HP+精力</p><p>☕ <span class="key">咖啡</span> 恢复更多精力</p><p>📦 <span class="key">储物柜</span> 随机道具 (按 Q 使用)</p><p>🚪 门口 17:55+ 按 E 打卡下班</p>' }
  ];
  let cur = 0;
  const tEl = document.getElementById('tutTitle');
  const cEl = document.getElementById('tutContent');
  const ov = document.getElementById('tutorialOverlay');
  const btn = ov.querySelector('.btn');
  tEl.textContent = steps[cur].title;
  cEl.innerHTML = steps[cur].text;
  btn.textContent = cur === steps.length - 1 ? '开始工作 →' : '下一个 →';
  btn.onclick = () => {
    cur++;
    if (cur >= steps.length) {
      GAME.closeTutorial();
    } else {
      tEl.textContent = steps[cur].title;
      cEl.innerHTML = steps[cur].text;
      btn.textContent = cur === steps.length - 1 ? '开始工作 →' : '下一个 →';
    }
  };
  ov.classList.add('visible');
  GAME.running = false;
};

GAME.closeTutorial = function() {
  const ov = document.getElementById('tutorialOverlay');
  if (ov) ov.classList.remove('visible');
  GAME.tutorialShown = true;
  if (!GAME.running) { GAME.running = true; GAME.gameLoop(); }
  GAME.pushToast('💼 欢迎入职! 加油!', 'success');
};

// 在 gameLoop 里加 updateTopHUD 调用和修复 topHUD visible
GAME.gameLoop = function() {
  if (!GAME.running) return;
  GAME.tick++;
  GAME.update();
  GAME.render();
  GAME.updateTopHUD();
  requestAnimationFrame(GAME.gameLoop);
};

// 修复 GAME.start 里的 topHUD visible 切换
GAME.start = function() {
  document.getElementById('startScreen').classList.remove('visible');
  const th = document.getElementById('topHUD');
  th.classList.add('visible');
  GAME.init();
  GAME.running = true;
  GAME.startMusic();
  GAME.gameLoop();
  if (GAME.day === 1 && !GAME.tutorialShown) {
    setTimeout(() => GAME.showTutorial(), 800);
  }
  GAME.pushToast('📅 第 1 天 - 实习生', 'success');
};

// 补充 nextDay 里的 topHUD 重置
GAME.nextDay = function() {
  document.getElementById('endScreen').classList.remove('visible');
  const th = document.getElementById('topHUD');
  th.classList.add('visible');
  GAME._endingShown = false;
  GAME.day++;
  if (GAME.day >= 3 && GAME.careerLevel < 1) {
    GAME.careerLevel = 1; GAME.playerTitle = '专员';
    GAME.player.maxHp += 10; GAME.player.hp = GAME.player.maxHp;
    GAME.maxStamina += 10; GAME.stamina = GAME.maxStamina;
    GAME.pushToast('🎉 升职为专员! HP+10 精力+10', 'success');
  } else if (GAME.day >= 5 && GAME.careerLevel < 2) {
    GAME.careerLevel = 2; GAME.playerTitle = '组长';
    GAME.bossPatrolFreq = 0.7;
    GAME.pushToast('🎉 升职为组长! 赵总视察减少30%', 'success');
  }
  GAME.gameTime = 9 * 60;
  GAME.tick = 0;
  GAME.running = true;
  GAME.generateDailyTasks(GAME.day);
  GAME.player.x = 480; GAME.player.y = 320;
  GAME.startMusic();
  GAME.gameLoop();
  GAME.pushToast('📅 第 ' + GAME.day + ' 天 - ' + GAME.playerTitle, 'success');
};

// 全局暴露
window.game = GAME;
window.GAME = GAME;
console.log('[Game v4.0] Loaded successfully');



// v5.0 互动目标发光环
GAME.drawInteractGlow = function(ctx) {
  const hit = GAME.getInteractable();
  if (!hit) return;
  const t0 = GAME.tick * 0.08;
  const pulse = Math.sin(t0) * 0.3 + 0.7;
  ctx.save();
  if (hit.type === "npc") {
    ctx.globalAlpha = 0.35 * pulse;
    ctx.strokeStyle = "#7fff9f";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(hit.npc.x, hit.npc.y + 4, 16, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 0.2 * pulse;
    ctx.fillStyle = "#7fff9f";
    ctx.beginPath(); ctx.arc(hit.npc.x, hit.npc.y + 4, 14, 0, Math.PI * 2); ctx.fill();
  } else {
    const cx = hit.x * GAME.TILE + GAME.TILE / 2;
    const cy = hit.y * GAME.TILE + GAME.TILE / 2;
    ctx.globalAlpha = 0.4 * pulse;
    ctx.strokeStyle = "#ffee55";
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 12, cy - 12, 24, 24);
    ctx.globalAlpha = 0.18 * pulse;
    ctx.fillStyle = "#ffee55";
    ctx.fillRect(cx - 11, cy - 11, 22, 22);
  }
  ctx.restore();
};

// ==================== v5.0 NPC Personality System ====================
GAME.NPC_PERSONALITIES = {
  warm_senior: {
    name: "热心前辈",
    apply: function(npc) {
      GAME.player.hp = Math.min(GAME.player.maxHp, GAME.player.hp + 8);
      GAME.stamina = Math.min(GAME.maxStamina, GAME.stamina + 12);
      GAME.pushToast("💝 "+npc.name+"给了你工作缓冲! +8HP +12精力","success");
      GAME.addAffection(GAME.getNPCType(npc), 2);
    }
  },
  hotpot_colleague: {
    name: "甩锅同事",
    apply: function(npc) {
      if (Math.random() < 0.4) {
        const et = { id:GAME.taskIdCounter++, text:"💢紧急!同事甩锅!", type:["computer","phone","fax"][Math.floor(Math.random()*3)],
          hint:"甩锅任务", priority:"urgent", done:false, deadline:GAME.gameTime+120, originalDeadline:120, dumpedBy:npc.name };
        GAME.taskList.push(et); GAME.taskDeadlines[et.id]=et.deadline;
        GAME.urgentTasks.push(et.id); GAME.activeTask=et;
        GAME.pushToast("😡 "+npc.name+"又甩给你一个紧急任务!","fail");
      } else GAME.pushToast(npc.name+":这次算你运气好 👋","warning");
      GAME.addAffection(GAME.getNPCType(npc), -2);
    }
  },
  slack_buddy: {
    name: "摸鱼搭子",
    apply: function(npc) {
      const rec = 20 + Math.floor(Math.random()*15);
      GAME.stamina = Math.min(GAME.maxStamina, GAME.stamina + rec);
      GAME.player.hp = Math.min(GAME.player.maxHp, GAME.player.hp + 5);
      GAME.pushToast("🤫 和"+npc.name+"一起摸鱼! +"+rec+"精力 +5HP","success");
      GAME.addAffection(GAME.getNPCType(npc), 3);
      if (Math.random() < 0.5 && GAME.activeTask && GAME.taskDeadlines[GAME.activeTask.id]) {
        GAME.taskDeadlines[GAME.activeTask.id] += 30;
        GAME.pushToast("⏰ "+npc.name+"帮你拖延了一个任务!","success");
      }
    }
  },
  strict_leader: {
    name: "严厉直属领导",
    apply: function(npc) {
      const t = GAME.getNPCType(npc);
      if (GAME.player.hp > 70) { GAME.pushToast(npc.name+":继续保持! 💪","success"); GAME.addAffection(t, 1); }
      else if (GAME.player.hp > 40) {
        GAME.pushToast(npc.name+":别偷懒! 😠","warning"); GAME.stamina = Math.max(0, GAME.stamina - 10);
        GAME.addAffection(t, 0);
      } else {
        GAME.player.hp -= 8;
        GAME.pushToast("💢 "+npc.name+":你状态不行啊! (-8HP)","fail"); GAME.addAffection(t, -3);
      }
    }
  }
};
GAME._personalityMap = {
  receptionist:"warm_senior", xushifu:"warm_senior", xiaoxu:"warm_senior",
  wangjie:"strict_leader", zengzong:"strict_leader",
  xiaocang:"hotpot_colleague", xiaopang:"hotpot_colleague",
  coworker:"slack_buddy", milktea:"slack_buddy", xiuxi:"slack_buddy"
};
GAME._origCloseDialog = GAME.closeDialog;
GAME.closeDialog = function() {
  const npc = GAME.dialogNPC;
  GAME._origCloseDialog.call(this);
  if (!npc) return;
  const ptype = GAME._personalityMap[GAME.getNPCType(npc)] || "slack_buddy";
  const key = (GAME.DAY||0) + "_" + GAME.getNPCType(npc);
  GAME._persApplied = GAME._persApplied || new Set();
  if (!GAME._persApplied.has(key)) {
    GAME._persApplied.add(key);
    const chance = ptype === "slack_buddy" ? 0.6 : 1.0;
    if (Math.random() < chance) GAME.NPC_PERSONALITIES[ptype].apply(npc);
  }
};