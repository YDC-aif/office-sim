// ============================================================
//  入职第一天 - 像素风办公模拟器 v2.1
// ============================================================

window.addEventListener('error', function(e) {
  console.error('[Game Error]', e.message, e.filename, e.lineno);
});

const canvas = document.getElementById('game');
if (!canvas) { console.error('Canvas #game not found!'); }
const ctx = canvas ? canvas.getContext('2d') : null;
if (ctx) ctx.imageSmoothingEnabled = false;

const GAME = {
  TILE: 16,
  MAP_W: 40, MAP_H: 25,
  VIEW_W: 640, VIEW_H: 400,

  T: { FLOOR:0, WALL:1, DESK:2, CHAIR:3, PHONE:4, COMPUTER:5, FAX:6,
    PLANT:7, COFFEE:8, FISH_TANK:9, CABINET:10, DOOR:11, CLOCK:12,
    SIGN:13, WINDOW:14, RUG:15, PRINTER:16, WATER_COOLER:17,
    FILE_PILE:18, WHITEBOARD:19 },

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
  totalTasks: 0,
  musicTimer: null,
  audioCtx: null, musicGain: null, sfxGain: null,

  taskList: [],
  taskCompletedIds: new Set(),
  taskIdCounter: 0
};

// ==================== 地图生成 ====================
GAME.generateMap = function() {
  const m = Array(GAME.MAP_H).fill(null).map(() => Array(GAME.MAP_W).fill(GAME.T.FLOOR));
  const T = GAME.T;

  for (let x = 0; x < GAME.MAP_W; x++) {
    m[0][x] = T.WALL; m[GAME.MAP_H-1][x] = T.WALL;
  }
  for (let y = 0; y < GAME.MAP_H; y++) {
    m[y][0] = T.WALL; m[y][GAME.MAP_W-1] = T.WALL;
  }
  for (let x = 3; x < GAME.MAP_W-3; x += 6) {
    for (let i = 0; i < 4; i++) {
      if (x+i < GAME.MAP_W-3) m[1][x+i] = T.WINDOW;
    }
  }
  m[5][4]=T.DESK; m[5][5]=T.DESK; m[5][6]=T.DESK;
  m[4][4]=T.COMPUTER; m[4][5]=T.PHONE; m[4][6]=T.PLANT;
  m[6][5]=T.CHAIR;
  for (let x = 9; x < 14; x++) m[7][x] = T.CABINET;

  for (let x = GAME.MAP_W-12; x < GAME.MAP_W-2; x++) {
    m[3][x] = T.WALL; m[8][x] = T.WALL;
  }
  for (let y = 3; y <= 8; y++) {
    m[y][GAME.MAP_W-12] = T.WALL; m[y][GAME.MAP_W-2] = T.WALL;
  }
  m[8][GAME.MAP_W-7] = T.DOOR;
  m[5][GAME.MAP_W-10]=T.DESK; m[5][GAME.MAP_W-9]=T.DESK; m[5][GAME.MAP_W-8]=T.DESK;
  m[4][GAME.MAP_W-10]=T.COMPUTER; m[4][GAME.MAP_W-9]=T.COFFEE; m[4][GAME.MAP_W-8]=T.FILE_PILE;
  m[6][GAME.MAP_W-9]=T.CHAIR; m[4][GAME.MAP_W-4]=T.WHITEBOARD;

  // 左侧留空走廊区 (x=2~10) 避免被左侧面板遮挡
  for (let col = 0; col < 3; col++) {
    const bx = 12 + col*4;
    for (let row = 0; row < 3; row++) {
      const by = 11 + row*4;
      m[by][bx]=T.DESK; m[by][bx+1]=T.DESK;
      m[by-1][bx]=T.COMPUTER;
      if (row === 1) m[by-1][bx+1]=T.PHONE;
      else if (col === 2) m[by-1][bx+1]=T.FAX;
      else m[by-1][bx+1]=T.COFFEE;
      m[by+1][bx+1]=T.CHAIR;
      if (row === 0) m[by-1][bx+2]=T.PLANT;
      if (col === 1 && row === 2) m[by-1][bx-1]=T.FISH_TANK;
    }
  }
  for (let col = 0; col < 3; col++) {
    const bx = GAME.MAP_W-15 + col*4;
    for (let row = 0; row < 3; row++) {
      const by = 11 + row*4;
      m[by][bx]=T.DESK; m[by][bx+1]=T.DESK;
      m[by-1][bx]=T.COMPUTER;
      if (row === 2) m[by-1][bx+1]=T.PHONE;
      else if (col === 0) m[by-1][bx+1]=T.COFFEE;
      else m[by-1][bx+1]=T.FILE_PILE;
      m[by+1][bx+1]=T.CHAIR;
      if (row === 1) m[by-1][bx+2]=T.PLANT;
      if (col === 2 && row === 0) m[by-1][bx-1]=T.FISH_TANK;
    }
  }

  m[11][Math.floor(GAME.MAP_W/2)] = T.CLOCK;
  m[GAME.MAP_H-3][Math.floor(GAME.MAP_W/2)-1] = T.WATER_COOLER;
  for (let i = -2; i <= 2; i++) if (i !== -1) m[GAME.MAP_H-3][Math.floor(GAME.MAP_W/2)+i] = T.RUG;
  m[GAME.MAP_H-4][2] = T.PRINTER;
  m[GAME.MAP_H-5][2] = T.FILE_PILE;
  m[GAME.MAP_H-4][GAME.MAP_W-3] = T.PLANT;
  m[GAME.MAP_H-5][GAME.MAP_W-3] = T.FISH_TANK;

  return m;
};

GAME.isSolid = function(x, y) {
  const T = GAME.T;
  if (x < 0 || y < 0 || x >= GAME.MAP_W || y >= GAME.MAP_H) return true;
  const t = GAME.map[y][x];
  return [T.WALL,T.DESK,T.COMPUTER,T.PHONE,T.FAX,T.PLANT,T.COFFEE,
    T.FISH_TANK,T.CABINET,T.DOOR,T.WINDOW,T.WHITEBOARD,T.PRINTER,
    T.WATER_COOLER,T.FILE_PILE].includes(t);
};

// 精确圆-矩形碰撞检测（扫描圆上多点）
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

// 地图边界保护
GAME.clampToMap = function(obj, radius) {
  const T = GAME.TILE;
  const maxX = GAME.MAP_W * T - radius - 1;
  const maxY = GAME.MAP_H * T - radius - 1;
  if (obj.x < radius) obj.x = radius;
  if (obj.y < radius) obj.y = radius;
  if (obj.x > maxX) obj.x = maxX;
  if (obj.y > maxY) obj.y = maxY;
};

// ==================== 精细瓦片绘制 ====================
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
      // 地板缝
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
      // 顶部高光条
      ctx.fillStyle = '#d8c8a8'; ctx.fillRect(px, py, s, 1);
      // 主墙色
      ctx.fillStyle = c.wt; ctx.fillRect(px, py+1, s, 3);
      ctx.fillStyle = c.ws; ctx.fillRect(px, py+4, s, s-5);
      // 底部阴影
      ctx.fillStyle = c.wd; ctx.fillRect(px, py+s-2, s, 2);
      // 砖缝
      ctx.fillStyle = c.wline;
      ctx.fillRect(px+s/2, py+4, 1, s-5);
      ctx.fillRect(px, py+4, 1, 1); ctx.fillRect(px+s-1, py+4, 1, 1);
      ctx.fillRect(px+s/4, py+s-3, 1, 1);
      ctx.fillRect(px+s*3/4, py+s-3, 1, 1);
      // 小污渍
      if ((tx*3+ty*5)%13 === 0) {
        ctx.fillStyle = 'rgba(80,60,40,0.3)';
        ctx.fillRect(px+10, py+8, 2, 1);
      }
      break;
    }
    case T.WINDOW: {
      ctx.fillStyle = c.wt; ctx.fillRect(px, py, s, 3);
      ctx.fillStyle = '#557799'; ctx.fillRect(px, py+3, s, s-3);
      // 窗户光
      const lightAlpha = Math.sin(tick*0.01)*0.15 + 0.75;
      ctx.globalAlpha = lightAlpha;
      ctx.fillStyle = '#88aacc'; ctx.fillRect(px+2, py+5, s-4, s-8);
      // 外面的云
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      const cloudX = (tick*0.2 + tx*20) % (s-4);
      ctx.fillRect(px+2+cloudX, py+6, 4, 1);
      ctx.fillRect(px+3+cloudX, py+7, 2, 1);
      ctx.globalAlpha = 1;
      // 窗框
      ctx.fillStyle = '#446677';
      ctx.fillRect(px, py+3, s, 1);
      ctx.fillRect(px+s/2-0.5, py+3, 1, s-3);
      ctx.fillRect(px, py, 1, s); ctx.fillRect(px+s-1, py, 1, s);
      // 窗台阴影
      ctx.fillStyle = c.wd; ctx.fillRect(px, py+s-1, s, 1);
      break;
    }
    case T.DESK: {
      // 桌腿阴影
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.fillRect(px+1, py+s-3, 2, 2);
      ctx.fillRect(px+s-3, py+s-3, 2, 2);
      // 桌沿
      ctx.fillStyle = c.dw_edge; ctx.fillRect(px, py, s, s);
      // 桌面主体
      ctx.fillStyle = c.dw_mid; ctx.fillRect(px+1, py+1, s-2, s-5);
      // 桌面高光
      ctx.fillStyle = c.dw_light;
      ctx.fillRect(px+1, py+1, s-2, 2);
      ctx.fillRect(px+1, py+3, s-4, 1);
      // 桌面阴影
      ctx.fillStyle = c.dw_dark;
      ctx.fillRect(px+1, py+s-5, s-2, 3);
      // 木纹线条
      ctx.fillStyle = 'rgba(90,60,24,0.25)';
      ctx.fillRect(px+2, py+5, s-4, 1);
      ctx.fillRect(px+2, py+9, s-4, 1);
      ctx.fillRect(px+2, py+12, s-6, 1);
      // 桌面反光点
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.fillRect(px+3, py+1, 2, 1);
      ctx.fillRect(px+11, py+2, 1, 1);
      // 底部阴影条
      ctx.fillStyle = c.dw_edge; ctx.fillRect(px, py+s-1, s, 1);
      break;
    }
    case T.CHAIR: {
      // 椅背
      ctx.fillStyle = '#2a2a3a'; ctx.fillRect(px+3, py+2, s-6, 4);
      ctx.fillStyle = c.cb; ctx.fillRect(px+4, py+3, s-8, 2);
      // 椅背高光
      ctx.fillStyle = '#4a4a5a'; ctx.fillRect(px+4, py+3, 2, 1);
      // 坐垫
      ctx.fillStyle = c.cd; ctx.fillRect(px+2, py+6, s-4, 5);
      ctx.fillStyle = c.ch_shade;
      ctx.fillRect(px+3, py+7, s-6, 3);
      ctx.fillRect(px+2, py+10, s-4, 1);
      // 坐垫高光
      ctx.fillStyle = '#3a3a4a'; ctx.fillRect(px+3, py+6, 3, 1);
      // 椅腿
      ctx.fillStyle = '#2a2a3a';
      ctx.fillRect(px+5, py+11, 1, 3); ctx.fillRect(px+10, py+11, 1, 3);
      ctx.fillRect(px+5, py+s-3, 2, 2); ctx.fillRect(px+s-7, py+s-3, 2, 2);
      break;
    }
    case T.COMPUTER: {
      // 底座阴影
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(px+2, py+15, s-4, 1);
      // 底座
      ctx.fillStyle = c.pstand;
      ctx.fillRect(px+4, py+11, s-8, 2);
      ctx.fillRect(px+3, py+13, s-6, 2);
      ctx.fillRect(px+2, py+15, s-4, 1);
      // 显示器外壳
      ctx.fillStyle = '#1a1a28'; ctx.fillRect(px+1, py+1, s-2, 10);
      ctx.fillStyle = c.py; ctx.fillRect(px+2, py+2, s-4, 8);
      ctx.fillStyle = '#333344'; ctx.fillRect(px+3, py+3, s-6, 6);
      // 屏幕
      ctx.fillStyle = c.ps; ctx.fillRect(px+4, py+4, s-8, 4);
      // 屏幕内容（动画）
      ctx.fillStyle = Math.floor(tick/60)%2 ? c.pon : '#2a4a3a';
      ctx.fillRect(px+5, py+5, 5, 1);
      ctx.fillRect(px+5, py+6, 3, 1);
      ctx.fillRect(px+5, py+8, 4, 1);
      // 屏幕反光
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.fillRect(px+4, py+4, 2, 1);
      ctx.fillRect(px+4, py+5, 1, 1);
      // 屏幕边框
      ctx.fillStyle = '#222';
      ctx.fillRect(px+2, py+10, s-4, 1);
      // 键盘暗示
      ctx.fillStyle = '#444'; ctx.fillRect(px+4, py+14, s-8, 1);
      break;
    }
    case T.PHONE: {
      // 电话机座阴影
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(px+3, py+14, s-6, 1);
      // 话筒
      ctx.fillStyle = c.pb; ctx.fillRect(px+3, py+3, s-6, 5);
      ctx.fillStyle = c.pd; ctx.fillRect(px+3, py+3, s-6, 2);
      ctx.fillStyle = c.plight;
      ctx.fillRect(px+4, py+4, s-8, 1);
      ctx.fillRect(px+4, py+7, 2, 2); ctx.fillRect(px+s-6, py+7, 2, 2);
      ctx.fillStyle = '#111'; ctx.fillRect(px+5, py+8, 1, 1); ctx.fillRect(px+s-6, py+8, 1, 1);
      // 话筒高光
      ctx.fillStyle = '#997755'; ctx.fillRect(px+3, py+3, 1, 4);
      // 话机座
      ctx.fillStyle = c.pb; ctx.fillRect(px+5, py+8, s-10, 4);
      ctx.fillStyle = c.pd; ctx.fillRect(px+5, py+11, s-10, 1);
      ctx.fillStyle = c.plight; ctx.fillRect(px+5, py+8, s-10, 1);
      // 按钮
      ctx.fillStyle = '#333';
      ctx.fillRect(px+6, py+10, 1, 1); ctx.fillRect(px+8, py+10, 1, 1);
      ctx.fillRect(px+10, py+10, 1, 1); ctx.fillRect(px+12, py+10, 1, 1);
      // 指示灯（动画）
      const ringColor = Math.sin(tick*0.05) > 0.5 ? '#ff3344' : '#661122';
      ctx.fillStyle = ringColor; ctx.fillRect(px+5, py+9, 1, 1);
      break;
    }
    case T.FAX: {
      ctx.fillStyle = '#666'; ctx.fillRect(px+1, py+2, s-2, 10);
      ctx.fillStyle = '#888'; ctx.fillRect(px+2, py+3, s-4, 8);
      ctx.fillStyle = '#555'; ctx.fillRect(px+2, py+3, s-4, 2);
      // 显示屏
      ctx.fillStyle = '#113322';
      ctx.fillRect(px+3, py+4, 4, 2);
      ctx.fillStyle = '#4af0a0';
      ctx.fillRect(px+4, py+4, 2, 1); ctx.fillRect(px+4, py+5, 1, 1);
      // 按钮
      ctx.fillStyle = '#ff5555'; ctx.fillRect(px+10, py+4, 2, 1);
      ctx.fillStyle = '#444'; ctx.fillRect(px+8, py+4, 1, 1);
      // 进纸口
      ctx.fillStyle = '#222'; ctx.fillRect(px+2, py+7, s-4, 1);
      // 出纸口 + 纸
      ctx.fillStyle = '#fff';
      ctx.fillRect(px+3, py+11, s-6, 1);
      ctx.fillRect(px+4, py+12, s-8, 2);
      ctx.fillStyle = '#aaa'; ctx.fillRect(px+4, py+12, s-8, 1);
      // 底部阴影
      ctx.fillStyle = '#333'; ctx.fillRect(px+1, py+13, s-2, 1);
      break;
    }
    case T.PLANT: {
      // 花盆阴影
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(px+4, py+14, s-8, 1);
      // 花盆
      ctx.fillStyle = c.pot_dark; ctx.fillRect(px+4, py+12, 8, 2);
      ctx.fillStyle = c.pot; ctx.fillRect(px+5, py+8, 6, 5);
      // 花盆高光
      ctx.fillStyle = '#aa7a4a'; ctx.fillRect(px+5, py+8, 1, 5);
      ctx.fillStyle = '#885828'; ctx.fillRect(px+10, py+8, 1, 5);
      ctx.fillStyle = c.pot_dark; ctx.fillRect(px+5, py+12, 6, 1);
      // 土壤
      ctx.fillStyle = '#4a2a0a'; ctx.fillRect(px+5, py+7, 6, 2);
      ctx.fillStyle = '#6a3a1a'; ctx.fillRect(px+6, py+8, 4, 1);
      // 叶子
      ctx.fillStyle = c.pg_dark; ctx.fillRect(px+6, py+7, 4, 1);
      ctx.fillStyle = c.pg_light; ctx.fillRect(px+5, py+6, 6, 2);
      ctx.fillRect(px+4, py+5, 3, 3); ctx.fillRect(px+10, py+5, 3, 3);
      ctx.fillRect(px+6, py+4, 4, 2);
      ctx.fillStyle = c.pg; ctx.fillRect(px+6, py+3, 4, 2);
      ctx.fillRect(px+7, py+5, 2, 2);
      // 叶尖高光
      ctx.fillStyle = c.pg_light; ctx.fillRect(px+7, py+3, 1, 1);
      ctx.fillRect(px+8, py+2, 1, 1);
      break;
    }
    case T.COFFEE: {
      // 杯子阴影
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(px+4, py+13, 6, 1);
      // 杯子
      ctx.fillStyle = c.cd2; ctx.fillRect(px+10, py+6, 2, 3);
      ctx.fillStyle = c.cu;
      ctx.fillRect(px+4, py+5, 6, 7);
      ctx.fillRect(px+10, py+6, 2, 4);
      // 杯子阴影
      ctx.fillStyle = '#bbbbbb'; ctx.fillRect(px+4, py+10, 6, 1);
      ctx.fillRect(px+10, py+9, 2, 1);
      // 咖啡液面
      ctx.fillStyle = c.cd2; ctx.fillRect(px+4, py+5, 6, 2);
      ctx.fillStyle = '#3a2a1a'; ctx.fillRect(px+4, py+6, 6, 1);
      ctx.fillStyle = '#5a3a2a'; ctx.fillRect(px+10, py+7, 2, 1);
      // 杯口高光
      ctx.fillStyle = '#fff'; ctx.fillRect(px+4, py+5, 2, 1);
      // 蒸汽动画
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      const so1 = Math.sin(tick*0.08)*2, so2 = Math.sin(tick*0.1+1)*2;
      ctx.fillRect(px+5, py+2+so1, 1, 2);
      ctx.fillRect(px+8, py+1+so2, 1, 2);
      ctx.fillRect(px+6, py-1+so1*1.5, 1, 1);
      break;
    }
    case T.FISH_TANK: {
      // 底部阴影
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(px+1, py+14, s-2, 1);
      // 外框
      ctx.fillStyle = '#223344'; ctx.fillRect(px+1, py+1, s-2, s-1);
      ctx.fillStyle = '#334455'; ctx.fillRect(px+2, py+2, s-4, s-3);
      ctx.fillRect(px+1, py+1, 1, s-1); ctx.fillRect(px+s-2, py+1, 1, s-1);
      // 水
      ctx.fillStyle = c.fw_deep; ctx.fillRect(px+3, py+3, s-6, s-5);
      ctx.fillStyle = c.fw; ctx.fillRect(px+4, py+4, s-8, s-7);
      // 水面高光
      ctx.fillStyle = 'rgba(200,240,255,0.4)';
      ctx.fillRect(px+4, py+4, 4, 1); ctx.fillRect(px+9, py+5, 2, 1);
      // 小鱼动画
      const fx = Math.sin(tick*0.03)*3+7, fy = Math.cos(tick*0.02)*2+10;
      ctx.fillStyle = c.fo;
      ctx.fillRect(px+fx, py+fy, 3, 2); ctx.fillRect(px+fx-1, py+fy, 1, 2);
      ctx.fillRect(px+fx+3, py+fy, 1, 1);
      ctx.fillStyle = '#222'; ctx.fillRect(px+fx+1, py+fy, 1, 1);
      // 气泡
      const bx = 6 + Math.floor((tick*0.5) % 5);
      ctx.fillStyle = c.fbubble; ctx.globalAlpha = 0.6;
      ctx.fillRect(px+bx, py+((tick*0.8)%10)+4, 1, 1);
      ctx.fillRect(px+12, py+((tick*0.4)%10)+4, 1, 1);
      ctx.globalAlpha = 1;
      // 底部装饰（小石子）
      ctx.fillStyle = '#ffcc88';
      ctx.fillRect(px+3, py+13, 2, 1); ctx.fillRect(px+11, py+13, 2, 1);
      ctx.fillRect(px+6, py+14, 1, 1); ctx.fillRect(px+9, py+14, 1, 1);
      // 水草
      ctx.fillStyle = '#4a9a4a';
      ctx.fillRect(px+4, py+11, 1, 3); ctx.fillRect(px+11, py+10, 1, 4);
      break;
    }
    case T.CABINET: {
      // 顶部高光
      ctx.fillStyle = '#c8a878'; ctx.fillRect(px, py, s, 2);
      // 主体
      ctx.fillStyle = c.wo; ctx.fillRect(px, py+2, s, s-3);
      // 木纹
      ctx.fillStyle = c.wod;
      ctx.fillRect(px, py+s-2, s, 2);
      ctx.fillRect(px+1, py+5, s-2, 1);
      ctx.fillRect(px+1, py+10, s-2, 1);
      // 门分割线
      ctx.fillRect(px+s/2-0.5, py+2, 1, s-4);
      // 门把手
      ctx.fillStyle = '#3a2a1a';
      ctx.fillRect(px+3, py+6, 2, 2); ctx.fillRect(px+s-5, py+6, 2, 2);
      ctx.fillStyle = '#ffd93d';
      ctx.fillRect(px+4, py+6, 1, 1); ctx.fillRect(px+s-4, py+6, 1, 1);
      // 高光点
      ctx.fillStyle = '#fff'; ctx.fillRect(px+3, py+3, 1, 1); ctx.fillRect(px+12, py+3, 1, 1);
      break;
    }
    case T.DOOR: {
      ctx.fillStyle = c.dd2; ctx.fillRect(px+2, py, s-4, 1);
      ctx.fillRect(px+2, py+s-2, s-4, 2);
      // 门主体
      ctx.fillStyle = c.db; ctx.fillRect(px+2, py+1, s-4, s-2);
      // 木纹
      ctx.fillStyle = c.dd2;
      ctx.fillRect(px+2, py+1, s-4, 1);
      ctx.fillRect(px+2, py+s/2-0.5, s-4, 1);
      ctx.fillRect(px+3, py+4, 1, 4); ctx.fillRect(px+s-4, py+8, 1, 4);
      // 门玻璃
      ctx.fillStyle = '#88bbdd';
      ctx.fillRect(px+4, py+3, s-8, 4);
      ctx.fillStyle = '#aaccff'; ctx.fillRect(px+4, py+3, s-8, 1);
      // 门把手
      ctx.fillStyle = '#ffd93d';
      ctx.fillRect(px+s-5, py+s/2-1, 2, 3);
      ctx.fillStyle = '#aa8800'; ctx.fillRect(px+s-4, py+s/2-1, 1, 3);
      break;
    }
    case T.CLOCK: {
      // 外框
      ctx.fillStyle = '#ddd'; ctx.fillRect(px+1, py, s-2, s-1);
      ctx.fillStyle = '#bbb'; ctx.fillRect(px+1, py, s-2, 1);
      ctx.fillStyle = '#999'; ctx.fillRect(px+1, py+s-2, s-2, 1);
      // 表盘
      ctx.fillStyle = '#2a2a3a'; ctx.fillRect(px+2, py+1, s-4, s-4);
      ctx.fillStyle = '#3a3a4a'; ctx.fillRect(px+2, py+1, s-4, 1);
      ctx.fillStyle = '#fff';
      ctx.fillRect(px+7, py+2, 2, 1); ctx.fillRect(px+7, py+11, 2, 1);
      ctx.fillRect(px+2, py+6, 1, 2); ctx.fillRect(px+13, py+6, 1, 2);
      // 指针动画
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
      // 显示屏
      ctx.fillStyle = '#444'; ctx.fillRect(px+3, py+5, s-6, 3);
      ctx.fillStyle = '#4af0a0';
      ctx.fillRect(px+4, py+5, 3, 1); ctx.fillRect(px+4, py+6, 2, 1);
      // 按钮
      ctx.fillStyle = '#ff5555'; ctx.fillRect(px+s-6, py+5, 2, 2);
      ctx.fillStyle = '#448844'; ctx.fillRect(px+s-9, py+6, 1, 1);
      // 出纸口 + 纸
      ctx.fillStyle = '#fff';
      ctx.fillRect(px+4, py+9, s-8, 1);
      ctx.fillRect(px+5, py+10, s-10, 3);
      ctx.fillStyle = '#ddd'; ctx.fillRect(px+5, py+10, s-10, 1);
      ctx.fillStyle = '#888'; ctx.fillRect(px+6, py+12, 3, 1);
      // 底部阴影
      ctx.fillStyle = '#555'; ctx.fillRect(px+2, py+s-2, s-4, 2);
      break;
    }
    case T.WATER_COOLER: {
      // 水桶
      ctx.fillStyle = '#aaddff'; ctx.fillRect(px+5, py, 6, 8);
      ctx.fillStyle = '#88ccff'; ctx.fillRect(px+5, py+2, 6, 1);
      ctx.fillStyle = '#66aadd'; ctx.fillRect(px+5, py+7, 6, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.fillRect(px+6, py+1, 2, 3); ctx.fillRect(px+9, py+3, 1, 2);
      // 机身
      ctx.fillStyle = '#777'; ctx.fillRect(px+3, py+8, 10, 7);
      ctx.fillStyle = '#888'; ctx.fillRect(px+3, py+8, 10, 1);
      ctx.fillStyle = '#666'; ctx.fillRect(px+3, py+14, 10, 1);
      // 水龙头
      ctx.fillStyle = '#444'; ctx.fillRect(px+5, py+10, 6, 3);
      ctx.fillStyle = '#222'; ctx.fillRect(px+6, py+11, 1, 2); ctx.fillRect(px+9, py+11, 1, 2);
      // 开关标签
      ctx.fillStyle = '#3aaaff'; ctx.fillRect(px+6, py+11, 1, 1);
      // 水杯位置
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(px+6, py+14, 4, 1);
      break;
    }
    case T.FILE_PILE: {
      // 文件堆阴影
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(px+2, py+14, s-4, 1);
      // 文件堆
      ctx.fillStyle = '#eee'; ctx.fillRect(px+3, py+4, 10, 10);
      ctx.fillStyle = '#fff'; ctx.fillRect(px+3, py+4, 10, 1);
      // 文件层次
      ctx.fillStyle = '#ddd';
      ctx.fillRect(px+2, py+5, 10, 1);
      ctx.fillRect(px+4, py+7, 10, 1);
      ctx.fillRect(px+3, py+9, 10, 1);
      ctx.fillRect(px+4, py+11, 10, 1);
      ctx.fillRect(px+3, py+13, 10, 1);
      // 红色标签
      ctx.fillStyle = '#ff4444';
      ctx.fillRect(px+5, py+6, 4, 1);
      ctx.fillRect(px+6, py+8, 5, 1);
      ctx.fillRect(px+5, py+10, 3, 1);
      ctx.fillRect(px+7, py+12, 4, 1);
      // 胶带
      ctx.fillStyle = '#ffdd66'; ctx.fillRect(px+4, py+5, 3, 2);
      break;
    }
    case T.WHITEBOARD: {
      // 边框
      ctx.fillStyle = '#aaa'; ctx.fillRect(px, py, s, s);
      ctx.fillStyle = '#888'; ctx.fillRect(px, py+s-1, s, 1);
      // 白板主体
      ctx.fillStyle = '#f0f0f0'; ctx.fillRect(px+1, py+1, s-2, s-2);
      ctx.fillStyle = '#ddd'; ctx.fillRect(px+1, py+1, s-2, 1);
      // 擦痕
      ctx.fillStyle = 'rgba(200,200,200,0.3)';
      ctx.fillRect(px+3, py+6, 4, 1); ctx.fillRect(px+9, py+11, 3, 1);
      // 板书（每周变化）
      const weekTick = Math.floor(tick/3600);
      ctx.fillStyle = '#2a7a2a';
      ctx.fillRect(px+3, py+3, 6, 1); ctx.fillRect(px+3, py+5, 4, 1);
      ctx.fillStyle = '#3a8a3a';
      ctx.fillRect(px+9, py+7, 4, 1); ctx.fillRect(px+3, py+8, 8, 1);
      ctx.fillStyle = '#cc3333'; ctx.fillRect(px+3, py+10, 8, 1);
      ctx.fillStyle = '#dd4444'; ctx.fillRect(px+3, py+12, 5, 1);
      ctx.fillStyle = '#333'; ctx.fillRect(px+7, py+12, 3, 1);
      // 白板擦
      ctx.fillStyle = '#cc8844'; ctx.fillRect(px+s-5, py+s-4, 3, 2);
      ctx.fillStyle = '#88ccff'; ctx.fillRect(px+s-5, py+s-4, 3, 1);
      break;
    }
  }
};

// ==================== 精细角色精灵 ====================
const SPRITE_W = 24, SPRITE_H = 36;

GAME.drawPlayer = function(ctx, x, y, facing, tick) {
  const c = GAME.C;
  const bob = Math.floor(Math.sin(tick*0.1)*1.5);
  const step = GAME.player.frame;
  const px = x - 12, py = y - 18 - bob;

  // 地面阴影（椭圆）
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(px+4, py+32, 16, 3);
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.fillRect(px+6, py+34, 12, 2);

  // 脚（走路动画）
  const footOffset = step === 1 ? 1 : 0;
  ctx.fillStyle = c.se_shade;
  ctx.fillRect(px+6-footOffset, py+30, 5, 3);
  ctx.fillRect(px+13+footOffset, py+30, 5, 3);
  ctx.fillStyle = '#111';
  ctx.fillRect(px+6-footOffset, py+29, 5, 1);
  ctx.fillRect(px+13+footOffset, py+29, 5, 1);
  ctx.fillStyle = c.se;
  ctx.fillRect(px+6, py+28, 5, 1);
  ctx.fillRect(px+13, py+28, 5, 1);

  // 裤子 - 主色
  ctx.fillStyle = c.sp;
  ctx.fillRect(px+6, py+22, 5, 7);
  ctx.fillRect(px+13, py+22, 5, 7);
  // 裤子阴影
  ctx.fillStyle = c.sp_dark;
  ctx.fillRect(px+10, py+22, 4, 7);
  ctx.fillRect(px+6, py+27, 5, 2);
  ctx.fillRect(px+13, py+27, 5, 2);
  // 裤子高光
  ctx.fillStyle = '#6a8ab8';
  ctx.fillRect(px+7, py+22, 1, 6);
  ctx.fillRect(px+14, py+22, 1, 6);

  // 腰带
  ctx.fillStyle = '#3a3a50'; ctx.fillRect(px+6, py+20, 12, 2);
  ctx.fillStyle = '#ffd93d'; ctx.fillRect(px+11, py+20, 2, 2);
  ctx.fillStyle = '#aa8800'; ctx.fillRect(px+12, py+21, 1, 1);

  // 衬衫 后背（左侧阴影）
  ctx.fillStyle = c.sh_dark; ctx.fillRect(px+5, py+10, 1, 11);
  // 衬衫主体
  ctx.fillStyle = c.sh; ctx.fillRect(px+6, py+11, 12, 9);
  // 衬衫高光
  ctx.fillStyle = '#ffffee'; ctx.fillRect(px+7, py+11, 2, 2);
  // 衬衫右侧阴影
  ctx.fillStyle = '#e0e0d0'; ctx.fillRect(px+16, py+11, 2, 9);
  // 衬衫缝线
  ctx.fillStyle = '#c0c0a8'; ctx.fillRect(px+11, py+12, 2, 8);
  // 衣领
  ctx.fillStyle = c.sh_collar; ctx.fillRect(px+9, py+10, 6, 2);
  ctx.fillStyle = '#fff'; ctx.fillRect(px+11, py+11, 2, 1);
  // 纽扣
  ctx.fillStyle = '#888'; ctx.fillRect(px+11, py+14, 2, 1);
  ctx.fillStyle = '#999'; ctx.fillRect(px+11, py+17, 2, 1);
  ctx.fillStyle = '#aaa'; ctx.fillRect(px+11, py+19, 2, 1);

  // 手臂
  ctx.fillStyle = c.sh; ctx.fillRect(px+3, py+12, 3, 7);
  ctx.fillRect(px+18, py+12, 3, 7);
  ctx.fillStyle = c.sh_dark; ctx.fillRect(px+3, py+18, 3, 1);
  ctx.fillRect(px+18, py+18, 3, 1);
  // 手臂高光
  ctx.fillStyle = '#ffffee'; ctx.fillRect(px+4, py+12, 1, 5);
  ctx.fillRect(px+19, py+12, 1, 5);
  // 手
  ctx.fillStyle = c.sk; ctx.fillRect(px+3, py+19, 3, 3);
  ctx.fillRect(px+18, py+19, 3, 3);
  ctx.fillStyle = c.sk_shade; ctx.fillRect(px+3, py+21, 3, 1);
  ctx.fillRect(px+18, py+21, 3, 1);

  // 脖子
  ctx.fillStyle = c.sk; ctx.fillRect(px+10, py+9, 4, 2);
  ctx.fillStyle = c.sk_shade; ctx.fillRect(px+10, py+10, 4, 1);

  // 头部基础
  ctx.fillStyle = c.sk; ctx.fillRect(px+7, py+4, 10, 6);
  // 头部高光
  ctx.fillStyle = c.sk_light; ctx.fillRect(px+8, py+5, 3, 2);
  // 头部右侧阴影
  ctx.fillStyle = c.sk_shade; ctx.fillRect(px+15, py+8, 2, 2);
  // 下巴阴影
  ctx.fillStyle = c.sk_shade; ctx.fillRect(px+8, py+9, 8, 1);

  // 头发 - 分层
  // 后发层
  ctx.fillStyle = c.hr_dark; ctx.fillRect(px+5, py+6, 1, 4);
  ctx.fillRect(px+18, py+6, 1, 4);
  // 主发层
  ctx.fillStyle = c.hr; ctx.fillRect(px+6, py+3, 12, 3);
  ctx.fillRect(px+7, py+6, 10, 1);
  // 头顶高光
  ctx.fillStyle = c.hr_light; ctx.fillRect(px+7, py+3, 10, 1);
  ctx.fillRect(px+8, py+2, 6, 1);
  // 头顶翘发/呆毛
  ctx.fillStyle = c.hr; ctx.fillRect(px+11, py+2, 2, 2);
  ctx.fillRect(px+13, py+1, 1, 2);
  // 侧发
  ctx.fillStyle = c.hr_dark; ctx.fillRect(px+6, py+5, 1, 3);
  ctx.fillRect(px+17, py+5, 1, 3);

  // 眉毛
  ctx.fillStyle = c.hr_dark;
  if (facing !== 'up') {
    ctx.fillRect(px+9, py+6, 2, 1);
    ctx.fillRect(px+13, py+6, 2, 1);
  }

  // 眼睛 (根据朝向)
  ctx.fillStyle = c.o;
  if (facing === 'down') {
    ctx.fillRect(px+9, py+7, 2, 2); ctx.fillRect(px+13, py+7, 2, 2);
    ctx.fillStyle = '#fff'; ctx.fillRect(px+9, py+7, 1, 1); ctx.fillRect(px+13, py+7, 1, 1);
    ctx.fillStyle = '#aaa'; ctx.fillRect(px+10, py+8, 1, 1); ctx.fillRect(px+14, py+8, 1, 1);
  } else if (facing === 'up') {
    ctx.fillStyle = c.hr_dark; ctx.fillRect(px+8, py+5, 8, 3);
  } else if (facing === 'left') {
    ctx.fillRect(px+8, py+7, 2, 2); ctx.fillStyle = '#fff'; ctx.fillRect(px+8, py+7, 1, 1);
  } else {
    ctx.fillRect(px+14, py+7, 2, 2); ctx.fillStyle = '#fff'; ctx.fillRect(px+14, py+7, 1, 1);
  }

  // 腮红和嘴
  if (facing === 'down') {
    ctx.fillStyle = '#e88a8a';
    if (tick % 120 < 60) {
      ctx.fillRect(px+8, py+10, 2, 1); ctx.fillRect(px+14, py+10, 2, 1);
    } else {
      ctx.fillRect(px+8, py+10, 1, 1); ctx.fillRect(px+14, py+10, 1, 1);
    }
    ctx.fillStyle = '#c88a5a'; ctx.fillRect(px+11, py+11, 2, 1);
    ctx.fillStyle = '#a86a3a'; ctx.fillRect(px+11, py+12, 2, 1);
  }
};

GAME.drawNPC = function(ctx, npc, tick) {
  const c = GAME.C;
  const bob = npc.sit ? -6 : Math.floor(Math.sin(tick*0.08 + npc.x)*1);
  const step = npc.sit ? 0 : Math.floor(tick/10) % 2;
  const px = npc.x - 12, py = npc.y - 18 - bob;
  const type = npc.type || 'coworker';

  // 赵总身高稍高
  const hOffset = type === 'zengzong' ? -2 : (type === 'xushifu' ? 1 : 0);
  if (hOffset !== 0) { /* 预留，暂时不加 */ }

  // 地面阴影 (椭圆化)
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(px+4, py+32, 16, 3);
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.fillRect(px+6, py+34, 12, 2);

  const shirt = npc.color, shirtDark = npc.colorDark || '#444466';
  const shirtLight = npc.colorLight || '#aabbee';
  const skin = c.sk, skinLight = c.sk_light, skinShade = c.sk_shade;

  // 脚 (根据角色类型用不同鞋色)
  const footOffset = step === 1 ? 1 : 0;
  let shoeColor = c.se_shade, shoeColorTop = c.se;
  if (type === 'zengzong') { shoeColor = '#1a0a0a'; shoeColorTop = '#3a1a1a'; }
  else if (type === 'xushifu') { shoeColor = '#2a1a0a'; shoeColorTop = '#4a2a1a'; }
  ctx.fillStyle = shoeColor;
  ctx.fillRect(px+6-footOffset, py+30, 5, 3);
  ctx.fillRect(px+13+footOffset, py+30, 5, 3);
  ctx.fillStyle = '#111';
  ctx.fillRect(px+6-footOffset, py+29, 5, 1);
  ctx.fillRect(px+13+footOffset, py+29, 5, 1);
  ctx.fillStyle = shoeColorTop;
  ctx.fillRect(px+6, py+28, 5, 1); ctx.fillRect(px+13, py+28, 5, 1);

  // 裤子 (赵总和许师傅用西裤颜色)
  let pantColor = '#5a5a6a', pantHighlight = '#7a7a8a';
  if (type === 'zengzong') { pantColor = '#1a1a2a'; pantHighlight = '#3a3a4a'; }
  else if (type === 'xushifu') { pantColor = '#1a1a2a'; pantHighlight = '#3a3a4a'; }
  ctx.fillStyle = pantColor;
  ctx.fillRect(px+6, py+22, 5, 7); ctx.fillRect(px+13, py+22, 5, 7);
  ctx.fillStyle = '#1a1a2a';
  ctx.fillRect(px+10, py+22, 4, 7);
  ctx.fillRect(px+6, py+27, 5, 2); ctx.fillRect(px+13, py+27, 5, 2);
  ctx.fillStyle = pantHighlight;
  ctx.fillRect(px+7, py+22, 1, 6); ctx.fillRect(px+14, py+22, 1, 6);

  // 腰带
  ctx.fillStyle = '#3a3a50'; ctx.fillRect(px+6, py+20, 12, 2);
  if (type === 'zengzong') {
    ctx.fillStyle = '#ffd93d'; ctx.fillRect(px+11, py+20, 2, 2);
    ctx.fillStyle = '#aa8800'; ctx.fillRect(px+12, py+21, 1, 1);
  } else if (type === 'xiaojie') {
    ctx.fillStyle = '#ff88aa'; ctx.fillRect(px+11, py+20, 2, 2);
  }

  // 身体 (衬衫/上衣)
  ctx.fillStyle = shirtDark; ctx.fillRect(px+5, py+10, 1, 11);
  ctx.fillRect(px+18, py+10, 1, 11);
  ctx.fillStyle = shirt; ctx.fillRect(px+6, py+11, 12, 10);
  ctx.fillStyle = shirtLight; ctx.fillRect(px+7, py+11, 2, 3);
  ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(px+16, py+11, 2, 10);

  // === 西装/马甲/领口 ===
  if (type === 'zengzong') {
    // 赵总: 黑色西装+白色衬衫+深红领带
    ctx.fillStyle = '#1a1a2a'; ctx.fillRect(px+4, py+11, 2, 10);
    ctx.fillRect(px+18, py+11, 2, 10);
    ctx.fillStyle = '#0a0a14'; ctx.fillRect(px+5, py+11, 1, 10);
    ctx.fillRect(px+18, py+11, 1, 10);
    // 衬衫领口
    ctx.fillStyle = '#fff'; ctx.fillRect(px+9, py+11, 6, 2);
    ctx.fillStyle = '#e0e0e0'; ctx.fillRect(px+9, py+12, 6, 1);
    // 领带 (深红色)
    ctx.fillStyle = '#6a1a2a'; ctx.fillRect(px+11, py+12, 2, 8);
    ctx.fillStyle = '#aa2a3a'; ctx.fillRect(px+11, py+13, 2, 6);
    ctx.fillStyle = '#cc3344'; ctx.fillRect(px+11, py+14, 2, 1);
    // 领带结
    ctx.fillStyle = '#8a1a2a'; ctx.fillRect(px+10, py+11, 4, 2);
  } else if (type === 'xushifu') {
    // 许师傅: 白衬衫 + 淡蓝马甲 + 红色蝴蝶结 (优雅知性)
    // 淡蓝马甲外层
    ctx.fillStyle = '#6a9abc'; ctx.fillRect(px+4, py+11, 2, 10);
    ctx.fillRect(px+18, py+11, 2, 10);
    ctx.fillStyle = '#4a7a9c'; ctx.fillRect(px+5, py+11, 1, 10);
    ctx.fillRect(px+18, py+11, 1, 10);
    // 白衬衫内搭
    ctx.fillStyle = '#ffffff'; ctx.fillRect(px+8, py+11, 8, 4);
    ctx.fillStyle = '#e8e8e8'; ctx.fillRect(px+8, py+12, 8, 1);
    // 淡蓝马甲主体 (覆盖在衬衫外面，露出领口)
    ctx.fillStyle = '#a8cce0'; ctx.fillRect(px+7, py+13, 10, 8);
    ctx.fillStyle = '#88b4d4'; ctx.fillRect(px+7, py+13, 1, 8);
    ctx.fillRect(px+16, py+13, 1, 8);
    // 红色蝴蝶结 (领口)
    ctx.fillStyle = '#d4446a'; ctx.fillRect(px+9, py+12, 6, 1);
    ctx.fillRect(px+8, py+13, 1, 3); ctx.fillRect(px+15, py+13, 1, 3);
    ctx.fillRect(px+11, py+13, 2, 3);
    ctx.fillStyle = '#ff6688'; ctx.fillRect(px+11, py+13, 2, 1);
  } else if (type === 'xiaojie') {
    // 千师傅: 粉色马甲 + 白色蕾丝领口 + 红色蝴蝶结
    // 马甲外侧
    ctx.fillStyle = '#cc5577'; ctx.fillRect(px+5, py+11, 2, 9);
    ctx.fillRect(px+17, py+11, 2, 9);
    // 马甲高光
    ctx.fillStyle = '#ff88aa'; ctx.fillRect(px+6, py+11, 1, 7);
    ctx.fillRect(px+17, py+11, 1, 7);
    // 白色内衫领口
    ctx.fillStyle = '#fff'; ctx.fillRect(px+8, py+11, 8, 2);
    ctx.fillStyle = '#f0f0f0'; ctx.fillRect(px+8, py+12, 8, 1);
    // 蕾丝花边
    ctx.fillStyle = '#fff';
    ctx.fillRect(px+7, py+11, 1, 1); ctx.fillRect(px+16, py+11, 1, 1);
    ctx.fillRect(px+6, py+12, 1, 1); ctx.fillRect(px+17, py+12, 1, 1);
    // 红色蝴蝶结
    ctx.fillStyle = '#ff3366';
    ctx.fillRect(px+9, py+12, 6, 1);
    ctx.fillRect(px+8, py+13, 1, 3);
    ctx.fillRect(px+15, py+13, 1, 3);
    ctx.fillRect(px+11, py+13, 2, 3);
    ctx.fillStyle = '#ff99bb'; ctx.fillRect(px+11, py+13, 2, 1);
  }

  // 手臂
  ctx.fillStyle = shirt; ctx.fillRect(px+3, py+12, 3, 7); ctx.fillRect(px+18, py+12, 3, 7);
  ctx.fillStyle = shirtDark; ctx.fillRect(px+3, py+18, 3, 1); ctx.fillRect(px+18, py+18, 3, 1);
  ctx.fillStyle = shirtLight; ctx.fillRect(px+4, py+12, 1, 5); ctx.fillRect(px+19, py+12, 1, 5);
  // 手
  ctx.fillStyle = skin; ctx.fillRect(px+3, py+19, 3, 3); ctx.fillRect(px+18, py+19, 3, 3);
  ctx.fillStyle = skinShade; ctx.fillRect(px+3, py+21, 3, 1); ctx.fillRect(px+18, py+21, 3, 1);

  // 脖子
  ctx.fillStyle = skin; ctx.fillRect(px+10, py+9, 4, 2);
  ctx.fillStyle = skinShade; ctx.fillRect(px+10, py+10, 4, 1);

  // === 头部基础 (根据脸型调整) ===
  const faceW = (npc.faceStyle === 'square') ? 10 : (npc.faceStyle === 'long' ? 9 : 10);
  const faceX = (npc.faceStyle === 'long') ? 7 : 7;
  const faceY = 4;
  ctx.fillStyle = skin; ctx.fillRect(faceX, py+faceY, faceW, 6);
  ctx.fillStyle = skinLight; ctx.fillRect(faceX+1, py+faceY+1, 3, 2);
  ctx.fillStyle = skinShade; ctx.fillRect(faceX+faceW-2, py+faceY+4, 2, 2);
  ctx.fillRect(faceX+1, py+faceY+5, faceW-2, 1);

  // === 头发 (按角色类型差异化) ===
  if (type === 'zengzong') {
    // 赵总: 白发背头 - 往后梳，两侧白发明显
    ctx.fillStyle = '#bbbbbb';
    ctx.fillRect(px+6, py+3, 12, 2);
    ctx.fillRect(px+5, py+4, 1, 5); ctx.fillRect(px+18, py+4, 1, 5);
    ctx.fillRect(px+6, py+7, 1, 2); ctx.fillRect(px+17, py+7, 1, 2);
    // 白发高光
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(px+7, py+2, 10, 1);
    ctx.fillRect(px+8, py+3, 8, 1);
    // 侧边白发鬓角
    ctx.fillStyle = '#dddddd';
    ctx.fillRect(px+6, py+5, 1, 3); ctx.fillRect(px+17, py+5, 1, 3);
    // 黑发根
    ctx.fillStyle = '#999999';
    ctx.fillRect(px+7, py+4, 10, 1);
  } else if (type === 'xushifu') {
    // 许师傅: 深棕高马尾 + 空气刘海 + 红色发带 (马尾美女)
    // 后发层 (包住后脑勺)
    ctx.fillStyle = '#2a1808';
    ctx.fillRect(px+6, py+3, 12, 3);
    ctx.fillRect(px+6, py+5, 1, 10); ctx.fillRect(px+17, py+5, 1, 10);
    ctx.fillRect(px+6, py+14, 12, 2);
    // 主发层
    ctx.fillStyle = '#3a2410';
    ctx.fillRect(px+7, py+3, 10, 3);
    ctx.fillRect(px+8, py+4, 8, 1);
    ctx.fillRect(px+10, py+2, 6, 1);
    // 头顶高光
    ctx.fillStyle = '#5a3a1a';
    ctx.fillRect(px+10, py+2, 4, 1);
    ctx.fillRect(px+8, py+3, 6, 1);
    // 空气刘海 (中间短两边稍长，露一点额头)
    ctx.fillStyle = '#3a2410';
    ctx.fillRect(px+7, py+5, 10, 2);
    ctx.fillStyle = '#2a1808';
    ctx.fillRect(px+7, py+6, 10, 1);
    // 刘海碎发 (不规则)
    ctx.fillStyle = '#3a2410';
    ctx.fillRect(px+8, py+7, 1, 2); ctx.fillRect(px+14, py+7, 1, 2);
    ctx.fillRect(px+11, py+5, 2, 1); // 中间分缝
    // 侧面鬓角 (自然垂落)
    ctx.fillStyle = '#2a1808';
    ctx.fillRect(px+6, py+7, 2, 8);
    ctx.fillRect(px+16, py+7, 2, 8);
    ctx.fillStyle = '#3a2410';
    ctx.fillRect(px+7, py+7, 1, 6);
    ctx.fillRect(px+17, py+7, 1, 6);
    // 红色发带 (头顶扎马尾处)
    ctx.fillStyle = '#d4446a';
    ctx.fillRect(px+15, py+3, 3, 1);
    ctx.fillRect(px+16, py+2, 1, 1); ctx.fillRect(px+17, py+3, 1, 1);
    // 马尾辫 (后面垂下来, 从头部右后方垂到背部)
    ctx.fillStyle = '#2a1808';
    ctx.fillRect(px+17, py+8, 3, 7);
    ctx.fillStyle = '#3a2410';
    ctx.fillRect(px+18, py+10, 2, 5);
    ctx.fillRect(px+19, py+12, 1, 4);
    // 马尾高光
    ctx.fillStyle = '#5a3a1a';
    ctx.fillRect(px+17, py+9, 1, 4);
    ctx.fillRect(px+18, py+11, 1, 3);
    // 红色发带末端 (小蝴蝶结)
    ctx.fillStyle = '#d4446a';
    ctx.fillRect(px+19, py+6, 2, 2);
    ctx.fillRect(px+20, py+5, 1, 1);
  } else if (type === 'xiaojie') {
    // 千师傅: 深紫色头发扎马尾 + 红色发夹 (活泼感)
    // 后发层
    ctx.fillStyle = '#1a0a2a';
    ctx.fillRect(px+5, py+2, 1, 16); ctx.fillRect(px+18, py+2, 1, 16);
    ctx.fillRect(px+5, py+18, 2, 2); ctx.fillRect(px+17, py+18, 2, 2);
    // 主发层
    ctx.fillStyle = '#2a1a3a';
    ctx.fillRect(px+6, py+3, 12, 3);
    ctx.fillRect(px+7, py+6, 10, 2);
    // 侧发延伸到肩
    ctx.fillRect(px+5, py+8, 2, 10); ctx.fillRect(px+17, py+8, 2, 10);
    // 马尾辫 (后面垂着)
    ctx.fillRect(px+17, py+9, 2, 5);
    ctx.fillStyle = '#3a2a4a';
    ctx.fillRect(px+18, py+14, 1, 4);
    // 高光
    ctx.fillStyle = '#4a3a5a';
    ctx.fillRect(px+7, py+3, 10, 1);
    ctx.fillRect(px+8, py+2, 8, 1);
    ctx.fillRect(px+6, py+9, 1, 8); ctx.fillRect(px+17, py+9, 1, 8);
    // 红色发夹 (活泼的标志)
    ctx.fillStyle = '#ff3366';
    ctx.fillRect(px+15, py+3, 3, 1);
    ctx.fillRect(px+15, py+4, 1, 2); ctx.fillRect(px+17, py+4, 1, 2);
    ctx.fillStyle = '#ff99bb'; ctx.fillRect(px+15, py+3, 2, 1);
    // 齐刘海
    ctx.fillStyle = '#2a1a3a';
    ctx.fillRect(px+7, py+4, 10, 2);
    ctx.fillStyle = '#1a0a2a';
    ctx.fillRect(px+7, py+5, 10, 1);
    // 刘海碎发
    ctx.fillStyle = '#2a1a3a';
    ctx.fillRect(px+9, py+6, 1, 2); ctx.fillRect(px+14, py+6, 1, 2);
  } else {
    // 普通NPC
    const hairColor = npc.hairColor || '#2a1a0a';
    ctx.fillStyle = hairColor;
    ctx.fillRect(px+7, py+3, 10, 3);
    ctx.fillRect(px+6, py+5, 1, 3); ctx.fillRect(px+18, py+5, 1, 3);
    ctx.fillStyle = npc.hairHighlight || '#5a3a1a';
    ctx.fillRect(px+8, py+2, 8, 1);
  }

  // === 眉毛 ===
  if (type === 'xushifu') {
    // 许师傅: 细弯眉 (温柔知性)
    ctx.fillStyle = '#4a2a1a';
    ctx.fillRect(px+9, py+6, 2, 1); ctx.fillRect(px+13, py+6, 2, 1);
    ctx.fillRect(px+9, py+5, 1, 1); ctx.fillRect(px+14, py+5, 1, 1);
    ctx.fillStyle = '#6a4a2a';
    ctx.fillRect(px+10, py+6, 1, 1); ctx.fillRect(px+14, py+6, 1, 1);
  } else if (type === 'xiaojie') {
    // 千师傅: 细弯眉 - 温柔活泼
    ctx.fillStyle = '#3a1a2a';
    ctx.fillRect(px+9, py+6, 2, 1); ctx.fillRect(px+13, py+6, 2, 1);
    ctx.fillRect(px+9, py+5, 1, 1); ctx.fillRect(px+14, py+5, 1, 1);
  } else if (type === 'zengzong') {
    // 赵总: 英气浓眉 - 成熟感
    ctx.fillStyle = '#4a2a1a';
    ctx.fillRect(px+9, py+6, 3, 1); ctx.fillRect(px+13, py+6, 3, 1);
  } else {
    ctx.fillStyle = '#2a1a0a';
    ctx.fillRect(px+9, py+6, 2, 1); ctx.fillRect(px+13, py+6, 2, 1);
  }

  // === 眼睛 (用 npc.eyeColor) ===
  const ec = npc.eyeColor || '#2a1a0a';
  ctx.fillStyle = c.o;
  ctx.fillRect(px+9, py+7, 2, 2); ctx.fillRect(px+13, py+7, 2, 2);
  ctx.fillStyle = ec;
  ctx.fillRect(px+9, py+7, 2, 2); ctx.fillRect(px+13, py+7, 2, 2);
  ctx.fillStyle = '#fff'; ctx.fillRect(px+9, py+7, 1, 1); ctx.fillRect(px+13, py+7, 1, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(px+10, py+8, 1, 1); ctx.fillRect(px+14, py+8, 1, 1);
  // 赵总加眼袋
  if (type === 'zengzong') {
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.fillRect(px+9, py+9, 2, 1); ctx.fillRect(px+13, py+9, 2, 1);
  }
  // (移除许师傅眼下阴影 - 温柔版不需要)

  // === 眼镜 ===
  if (npc.hasGlasses) {
    const frame = npc.glassesStyle === 'gold' ? '#d4a93e' :
                  npc.glassesStyle === 'silver' ? '#aabbcc' : c.glass_frame;
    ctx.fillStyle = frame;
    // 眼镜框
    ctx.fillRect(px+8, py+6, 1, 1); ctx.fillRect(px+11, py+6, 1, 1);
    ctx.fillRect(px+8, py+9, 1, 1); ctx.fillRect(px+11, py+9, 1, 1);
    ctx.fillRect(px+8, py+6, 4, 1); ctx.fillRect(px+8, py+8, 4, 1);
    ctx.fillRect(px+13, py+6, 4, 1); ctx.fillRect(px+13, py+8, 4, 1);
    ctx.fillRect(px+16, py+6, 1, 1); ctx.fillRect(px+16, py+9, 1, 1);
    // 鼻梁
    ctx.fillRect(px+12, py+7, 1, 1);
    // 镜腿
    if (npc.glassesStyle === 'gold') {
      ctx.fillRect(px+7, py+5, 1, 3); ctx.fillRect(px+17, py+5, 1, 3);
    } else {
      ctx.fillRect(px+7, py+6, 1, 2); ctx.fillRect(px+17, py+6, 1, 2);
    }
    // 镜片半透明
    ctx.globalAlpha = 0.3; ctx.fillStyle = c.glass;
    ctx.fillRect(px+9, py+7, 2, 2); ctx.fillRect(px+14, py+7, 2, 2);
    ctx.globalAlpha = 1;
    // 反光
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillRect(px+9, py+7, 1, 1); ctx.fillRect(px+14, py+7, 1, 1);
    if (npc.glassesStyle === 'gold') {
      // 赵总金色反光更强
      ctx.fillStyle = 'rgba(255,220,150,0.7)';
      ctx.fillRect(px+9, py+8, 1, 1); ctx.fillRect(px+14, py+8, 1, 1);
    }
  }

  // === 腮红 + 嘴 ===
  // 腮红 (千师傅更明显，赵总和许师傅不明显)
  ctx.fillStyle = '#e88a8a';
  if (type === 'xiaojie' && tick % 120 < 60) {
    ctx.fillRect(px+8, py+10, 2, 1); ctx.fillRect(px+14, py+10, 2, 1);
  } else if (type === 'xiaojie') {
    ctx.fillRect(px+9, py+10, 1, 1); ctx.fillRect(px+14, py+10, 1, 1);
  } else if (type !== 'zengzong') {
    ctx.fillRect(px+9, py+10, 1, 1); ctx.fillRect(px+14, py+10, 1, 1);
  }
  // 嘴 - 每种角色不同表情
  if (type === 'xiaojie') {
    // 活泼笑容
    ctx.fillStyle = '#c84a6a';
    ctx.fillRect(px+10, py+11, 4, 1);
    ctx.fillRect(px+10, py+12, 1, 1); ctx.fillRect(px+13, py+12, 1, 1);
    // 小舌头
    ctx.fillStyle = '#ff88aa'; ctx.fillRect(px+11, py+12, 2, 1);
  } else if (type === 'xushifu') {
    // 温柔的微笑 (粉色唇)
    ctx.fillStyle = '#d45a6a';
    ctx.fillRect(px+10, py+11, 4, 1);
    ctx.fillRect(px+11, py+12, 2, 1);
    ctx.fillStyle = '#ff8899';
    ctx.fillRect(px+11, py+11, 2, 1);
    // 嘴角上扬
    ctx.fillStyle = '#d45a6a';
    ctx.fillRect(px+10, py+10, 1, 1);
    ctx.fillRect(px+13, py+10, 1, 1);
  } else if (type === 'zengzong') {
    // 赵总: 威严紧抿的嘴
    ctx.fillStyle = '#7a4a2a';
    ctx.fillRect(px+10, py+11, 4, 1);
    ctx.fillStyle = '#5a2a0a';
    ctx.fillRect(px+11, py+12, 2, 1);
  } else {
    ctx.fillStyle = '#c88a5a'; ctx.fillRect(px+11, py+11, 2, 1);
  }

  // === 赵总: 烟斗 ===
  if (npc.hasPipe) {
    ctx.fillStyle = '#3a2a1a'; ctx.fillRect(px+15, py+11, 4, 1);
    ctx.fillRect(px+18, py+10, 2, 2);
    ctx.fillStyle = '#5a3a1a'; ctx.fillRect(px+15, py+10, 4, 1);
    ctx.fillRect(px+18, py+9, 2, 1);
    // 烟灰
    ctx.fillStyle = '#2a2a2a'; ctx.fillRect(px+19, py+10, 1, 1);
    // 烟
    if (tick % 40 < 20) {
      ctx.fillStyle = 'rgba(200,200,200,0.3)';
      ctx.fillRect(px+19, py+8, 1, 1);
      ctx.fillRect(px+20, py+7, 1, 1);
    }
  }

  // === 胸牌 ===
  if (type === 'zengzong') {
    ctx.fillStyle = '#ffd93d'; ctx.fillRect(px+7, py+16, 5, 3);
    ctx.fillStyle = '#6a3f00'; ctx.fillRect(px+7, py+16, 5, 1);
    ctx.fillRect(px+8, py+18, 3, 1);
  } else if (type === 'xiaojie') {
    ctx.fillStyle = '#ff88aa'; ctx.fillRect(px+14, py+15, 5, 4);
    ctx.fillStyle = '#fff'; ctx.fillRect(px+15, py+16, 3, 1); ctx.fillRect(px+15, py+18, 3, 1);
  } else if (type === 'xushifu') {
    ctx.fillStyle = '#a8cce0'; ctx.fillRect(px+14, py+15, 5, 4);
    ctx.fillStyle = '#d4446a'; ctx.fillRect(px+14, py+15, 5, 1);
    ctx.fillRect(px+15, py+17, 3, 1);
  }
};

// ==================== 交互 ====================
GAME.getInteractable = function() {
  const p = GAME.player;
  const tx = Math.floor(p.x/GAME.TILE), ty = Math.floor(p.y/GAME.TILE);
  const T = GAME.T;
  for (let dy=-1; dy<=1; dy++) for (let dx=-1; dx<=1; dx++) {
    const x = tx+dx, y = ty+dy;
    if (x<0||y<0||x>=GAME.MAP_W||y>=GAME.MAP_H) continue;
    const t = GAME.map[y][x];
    if ([T.PHONE,T.COMPUTER,T.FAX,T.CLOCK,T.FILE_PILE,T.PRINTER,
         T.WATER_COOLER,T.DOOR,T.COFFEE].includes(t))
      return { type:t, x, y };
  }
  return null;
};

// ==================== 初始化 ====================
GAME.init = function() {
  GAME.map = GAME.generateMap();
  GAME.player = {
    x: 5*GAME.TILE+GAME.TILE/2, y: 14*GAME.TILE+GAME.TILE/2,
    facing: 'down', frame: 0, frameTimer: 0, speed: 1.4,
    hp: 100, maxHp: 100, tasksDone: 0,
    collideRadius: 7
  };
  GAME.lastMoveX = GAME.player.x; GAME.lastMoveY = GAME.player.y;
  GAME.spawnNPCs();
  GAME.generateInitialTasks();
  GAME.setupAudio();
  GAME.bindInput();
};

GAME.spawnNPCs = function() {
  const c = GAME.C;
  // 角色唯一标识: type = xiaojie / xushifu / zengzong / leader / receptionist / coworker
  GAME.npcs = [
    { x:6*GAME.TILE+8, y:5*GAME.TILE+8, facing:'up', frame:0, name:'前台小美', role:'receptionist', type:'receptionist',
      color:c.n1, colorDark:c.n1_dark, colorLight:c.n1_light, hairColor:'#4a2a1a', hairHighlight:'#6a4a3a',
      eyeColor:'#2a1a0a', hasGlasses:false, glassesStyle:'none', faceStyle:'round', tx:6*GAME.TILE+8, ty:5*GAME.TILE+8, mt:0 },
    // 赵总 - CEO, 白发背头, 名牌西装, 金丝眼镜, 烟斗
    { x:(GAME.MAP_W-9)*GAME.TILE+8, y:6*GAME.TILE+8, facing:'down', frame:0, name:'赵总', role:'ceo', type:'zengzong',
      color:'#2a2a3a', colorDark:'#1a1a28', colorLight:'#4a4a5a', hairColor:'#dddddd', hairHighlight:'#ffffff',
      eyeColor:'#2a1a0a', hasGlasses:true, glassesStyle:'gold', faceStyle:'long', hasPipe:true,
      tx:(GAME.MAP_W-8)*GAME.TILE+8, ty:10*GAME.TILE+8, mt:0 },
    // 千师傅 - 坐在左排1工位面对电脑
    { x:12*GAME.TILE+8, y:12*GAME.TILE+8, facing:'up', frame:0, name:'千师傅', role:'mentor', type:'xiaojie', sit:true,
      color:c.xj, colorDark:c.xj_dark, colorLight:c.xj_light, hairColor:'#2a1a3a', hairHighlight:'#4a3a5a',
      eyeColor:'#5a3a2a', hasGlasses:true, glassesStyle:'silver', faceStyle:'round', hasRibbon:true,
      tx:12*GAME.TILE+8, ty:12*GAME.TILE+8, mt:0 },
    // 许师傅 - 马尾美女前辈
    { x:12*GAME.TILE+8, y:16*GAME.TILE+8, facing:'up', frame:0, name:'许师傅', role:'senior', type:'xushifu',
      color:'#f4f4f4', colorDark:'#e0e0e8', colorLight:'#ffffff', hairColor:'#3a2410', hairHighlight:'#6a4a2a',
      eyeColor:'#3a2418', hasGlasses:true, glassesStyle:'silver', faceStyle:'round',
      homeX:12*GAME.TILE+8, homeY:16*GAME.TILE+8, tx:12*GAME.TILE+8, ty:16*GAME.TILE+8, mt:0, state:'working' },
    // 同事们：都移除 sit:true，让 updateNPCs 控制行为
    { x:12*GAME.TILE+8, y:20*GAME.TILE+8, facing:'up', frame:0, name:'小张', role:'coworker', type:'coworker',
      color:c.n1, colorDark:c.n1_dark, colorLight:c.n1_light, hairColor:'#2a1a0a', hairHighlight:'#4a2a1a',
      eyeColor:'#2a1a0a', hasGlasses:false, glassesStyle:'none', faceStyle:'round',
      homeX:12*GAME.TILE+8, homeY:20*GAME.TILE+8, tx:12*GAME.TILE+8, ty:20*GAME.TILE+8, mt:0, state:'working' },
    { x:25*GAME.TILE+8, y:16*GAME.TILE+8, facing:'up', frame:0, name:'老赵', role:'coworker', type:'coworker',
      color:c.n3, colorDark:c.n3_dark, colorLight:c.n3_light, hairColor:'#4a2a1a', hairHighlight:'#6a4a3a',
      eyeColor:'#3a2a1a', hasGlasses:true, glassesStyle:'square', faceStyle:'round',
      homeX:25*GAME.TILE+8, homeY:16*GAME.TILE+8, tx:25*GAME.TILE+8, ty:16*GAME.TILE+8, mt:0, state:'working' },
    { x:25*GAME.TILE+8, y:12*GAME.TILE+8, facing:'up', frame:0, name:'小林', role:'coworker', type:'coworker',
      color:c.n2, colorDark:c.n2_dark, colorLight:c.n2_light, hairColor:'#1a0a0a', hairHighlight:'#3a1a1a',
      eyeColor:'#1a0a0a', hasGlasses:false, glassesStyle:'none', faceStyle:'round',
      homeX:25*GAME.TILE+8, homeY:12*GAME.TILE+8, tx:25*GAME.TILE+8, ty:12*GAME.TILE+8, mt:0, state:'working' },
    { x:25*GAME.TILE+8, y:20*GAME.TILE+8, facing:'up', frame:0, name:'陈哥', role:'coworker', type:'coworker',
      color:c.n4, colorDark:c.n4_dark, colorLight:c.n4_light, hairColor:'#3a2a1a', hairHighlight:'#5a4a2a',
      eyeColor:'#2a1a0a', hasGlasses:false, glassesStyle:'none', faceStyle:'round', hasStubble:true,
      homeX:25*GAME.TILE+8, homeY:20*GAME.TILE+8, tx:25*GAME.TILE+8, ty:20*GAME.TILE+8, mt:0, state:'working' }
  ];
};

GAME.generateInitialTasks = function() {
  GAME.taskList = [
    { id: GAME.taskIdCounter++, text: '🖥️ 打开电脑处理文件', done: false, type: 'computer', hint: '走到电脑前按 E' },
    { id: GAME.taskIdCounter++, text: '📞 打一个客户回访电话', done: false, type: 'phone', hint: '走到电话前按 E' },
    { id: GAME.taskIdCounter++, text: '📠 接收重要传真', done: false, type: 'fax', hint: '走到传真机前按 E' },
    { id: GAME.taskIdCounter++, text: '💬 和千师傅打个招呼', done: false, type: 'xiaojie', hint: '找到千师傅按 E 交谈' },
    { id: GAME.taskIdCounter++, text: '📋 向许师傅请教', done: false, type: 'xushifu', hint: '找到许师傅按 E' },
    { id: GAME.taskIdCounter++, text: '☕ 去茶水间倒杯水', done: false, type: 'water', hint: '走到饮水机旁按 E' }
  ];
};

// ==================== 音频 ====================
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

// ==================== 输入 ====================
GAME.keys = {};
GAME.bindInput = function() {
  if ('ontouchstart' in window || navigator.maxTouchPoints > 0)
    document.body.classList.add('is-touch');

  window.addEventListener('keydown', e => {
    GAME.keys[e.key.toLowerCase()] = true;
    if (e.key === 'Escape') {
      if (GAME.inMiniGame) GAME.closeMiniGame();
      if (GAME.inDialog) GAME.closeDialog();
    }
    if (e.key.toLowerCase() === 'e') GAME.interact();
  });
  window.addEventListener('keyup', e => { GAME.keys[e.key.toLowerCase()] = false; });

  // 手机虚拟按键绑定
  document.querySelectorAll('#mobileControls button').forEach(btn => {
    const key = btn.dataset.key;
    const press = ev => {
      ev.preventDefault();
      if (key === 'e') GAME.interact();
      else if (key === 'escape') {
        if (GAME.inMiniGame) GAME.closeMiniGame();
        if (GAME.inDialog) GAME.closeDialog();
      }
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

GAME.closeMiniGame = function() {
  const panel = document.getElementById('taskMiniGame');
  panel.style.display = 'none';
  panel.innerHTML = '';
  GAME.inMiniGame = false;
};

// ==================== 交互 ====================
GAME.interact = function() {
  if (GAME.inDialog || GAME.inMiniGame) return;
  const info = GAME.getInteractable();
  let closestNPC = null, closestD = Infinity;
  for (const npc of GAME.npcs) {
    const dx = npc.x - GAME.player.x, dy = npc.y - GAME.player.y;
    const d2 = dx*dx + dy*dy;
    if (d2 < 2025 && d2 < closestD) { closestNPC = npc; closestD = d2; }
  }
  // 电脑等可交互物品优先，除非NPC非常近（< 25px）
  if (info && closestD > 625) {
    GAME.handleItem(info);
  } else if (closestNPC) {
    GAME.startDialog(closestNPC);
  } else if (info) {
    GAME.handleItem(info);
  }
};

GAME.handleItem = function(info) {
  const T = GAME.T;
  switch(info.type) {
    case T.PHONE: GAME.startPhoneTask(); GAME.markTaskType('phone'); break;
    case T.COMPUTER: GAME.startComputerTask(); GAME.markTaskType('computer'); break;
    case T.FAX: GAME.startFaxTask(); GAME.markTaskType('fax'); break;
    case T.WATER_COOLER: {
      const gain = 12 + Math.floor(Math.random()*8);
      GAME.player.hp = Math.min(GAME.player.maxHp, GAME.player.hp + gain);
      GAME.markTaskType('water');
      GAME.playSFX('success');
      GAME.pushToast(`💧 倒了杯水！+${gain} HP`, 'success');
      break;
    }
    case T.DOOR: GAME.pushToast('🚪 门...上班时间不能随便出门哦~', 'warning'); break;
    case T.COFFEE: {
      const gain = 6 + Math.floor(Math.random()*4);
      GAME.player.hp = Math.min(GAME.player.maxHp, GAME.player.hp + gain);
      GAME.playSFX('success');
      GAME.pushToast(`☕ 冲了杯咖啡！+${gain} HP`, 'success');
      break;
    }
    case T.FILE_PILE: GAME.pushToast('文件堆...先别碰了', 'warning'); break;
    case T.CLOCK: GAME.pushToast('现在是 ' + GAME.getDisplayTime(), 'success'); break;
    case T.PRINTER: {
      if (GAME.printerBroken) {
        GAME.printerBroken = false;
        GAME.player.hp = Math.min(GAME.player.maxHp, GAME.player.hp + 8);
        GAME.playSFX('success');
        GAME.pushToast('🔧 修好了打印机！+8 HP', 'success');
      } else {
        GAME.pushToast('打印机在嗡嗡响...', 'warning');
      }
      break;
    }
  }
};

GAME.markTaskType = function(type) {
  const task = GAME.taskList.find(t => !t.done && t.type === type);
  if (task) task.done = true;
};

// ==================== 对话系统 ====================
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
      if (t === 'xiaojie') GAME.markTaskType('xiaojie');
      if (t === 'xushifu') GAME.markTaskType('xushifu');
      GAME.pushToast('你: ' + c, 'warning');
      if (t === 'zengzong' && i === 0 && GAME.player.hp < 50) {
        GAME.player.hp -= 15; GAME.playSFX('hurt');
        GAME.pushToast('赵总: 身体不行就别来了！(-15 HP)', 'fail');
      }
      GAME.closeDialog();
    };
    choicesDiv.appendChild(btn);
  });

  // 角色立绘框主题色
  const portraitWrap = document.getElementById('portraitWrap');
  portraitWrap.className = '';
  const npcType = GAME.getNPCType(npc);
  portraitWrap.classList.add('type-' + npcType);

  // speaker 也加角色色
  const speaker = document.getElementById('dSpeaker');
  const typeColors = { xiaojie: '#ff88aa', xushifu: '#ffcc88', zengzong: '#d4a93e', receptionist: '#88ccff' };
  speaker.style.color = typeColors[npcType] || '#ffd93d';

  // 绘制对话立绘
  GAME.drawDialogPortrait(npc);
  dlg.classList.add('visible');
};

GAME.closeDialog = function() {
  document.getElementById('dialogBox').classList.remove('visible');
  GAME.inDialog = false; GAME.dialogNPC = null;
};

// ==================== 对话立绘 (大头立绘版本) ====================
GAME.drawDialogPortrait = function(npc) {
  const pc = document.getElementById('portraitCanvas');
  if (!pc) return;
  const pctx = pc.getContext('2d');
  pctx.imageSmoothingEnabled = false;
  pctx.clearRect(0, 0, pc.width, pc.height);

  const P = 3;
  const type = (GAME.getNPCType && GAME.getNPCType(npc)) || npc.type || 'coworker';

  function px(x, y, w, h, color) { pctx.fillStyle = color; pctx.fillRect(x*P, y*P, w*P, h*P); }
  function pxc(x, y, r, color) {
    pctx.fillStyle = color;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (dx*dx + dy*dy <= r*r) {
          pctx.fillRect((x+dx)*P, (y+dy)*P, P, P);
        }
      }
    }
  }

  // ============ 角色立绘框背景 ============
  let bgDark, bgMid, bgAccent;
  if (type === 'xiaojie') {
    bgDark = '#2a1a28'; bgMid = '#4a2a3a'; bgAccent = '#ff88aa';
  } else if (type === 'xushifu') {
    bgDark = '#1a2030'; bgMid = '#2a3a50'; bgAccent = '#a8cce0';
  } else if (type === 'zengzong') {
    bgDark = '#1a1a28'; bgMid = '#2a2a3a'; bgAccent = '#d4a93e';
  } else if (type === 'receptionist') {
    bgDark = '#1a2830'; bgMid = '#2a3a4a'; bgAccent = '#88ccff';
  } else {
    bgDark = '#1a1a2e'; bgMid = '#3a3a5a'; bgAccent = '#ffd93d';
  }

  // 渐变背景
  px(0, 0, 28, 36, bgDark);
  px(0, 0, 28, 12, bgMid);
  px(0, 10, 28, 2, bgDark);

  // 立绘框主题色顶部光条
  pctx.globalAlpha = 0.5;
  px(0, 0, 28, 1, bgAccent);
  px(0, 35, 28, 1, bgAccent);
  pctx.globalAlpha = 1;

  // 装饰亮点 (角色主题)
  if (type === 'xiaojie') {
    // 千师傅: 粉色星光 + 爱心点
    pctx.globalAlpha = 0.6;
    px(3, 5, 1, 1, '#ffc8dd'); px(25, 8, 1, 1, '#ffc8dd');
    px(5, 12, 1, 1, '#ff88aa'); px(23, 14, 1, 1, '#ff88aa');
    px(2, 22, 1, 1, '#ffc8dd'); px(26, 24, 1, 1, '#ffc8dd');
    // 小爱心
    pctx.globalAlpha = 0.5;
    px(24, 5, 2, 1, '#ff88aa'); px(23, 6, 4, 1, '#ff88aa');
    pctx.globalAlpha = 1;
  } else if (type === 'zengzong') {
    // 赵总: 金色装饰点
    pctx.globalAlpha = 0.5;
    px(2, 4, 1, 1, '#ffd93d'); px(26, 6, 1, 1, '#ffd93d');
    px(4, 10, 1, 1, '#d4a93e'); px(24, 12, 1, 1, '#d4a93e');
    px(3, 26, 1, 1, '#ffd93d'); px(25, 28, 1, 1, '#ffd93d');
    pctx.globalAlpha = 1;
  } else if (type === 'receptionist') {
    // 小美: 蓝色亮点
    pctx.globalAlpha = 0.5;
    px(3, 6, 1, 1, '#aaddff'); px(25, 5, 1, 1, '#aaddff');
    px(5, 20, 1, 1, '#88ccff'); px(23, 22, 1, 1, '#88ccff');
    pctx.globalAlpha = 1;
  } else if (type === 'xushifu') {
    // 许师傅: 淡蓝 + 小红点点缀
    pctx.globalAlpha = 0.55;
    px(3, 6, 1, 1, '#cce8f4'); px(25, 7, 1, 1, '#cce8f4');
    px(5, 14, 1, 1, '#a8cce0'); px(23, 16, 1, 1, '#a8cce0');
    px(2, 26, 1, 1, '#d4446a'); px(26, 24, 1, 1, '#d4446a');
    pctx.globalAlpha = 1;
  }

  // 角色光晕效果 (立绘感)
  pctx.globalAlpha = 0.08;
  for (let r = 12; r >= 4; r--) {
    pxc(14, 18, r, bgAccent);
  }
  pctx.globalAlpha = 1;

  // ============ 公共: 底部阴影 ============
  function drawShadow() {
    pctx.globalAlpha = 0.3;
    px(4, 32, 20, 2, '#000');
    pctx.globalAlpha = 0.15;
    px(3, 33, 22, 2, '#000');
    pctx.globalAlpha = 1;
  }

  // ============ 皮肤色 ============
  const skin = '#f5d5b0', skinShade = '#d4a574', skinLight = '#ffe8cc';

  if (type === 'xiaojie') {

    // ===== 千师傅: 深棕长直长发 + 淡蓝通勤西装 =====
    // 头部轮廓 14x14
    px(7, 5, 14, 13, skin);
    px(8, 4, 12, 1, skin);
    px(9, 3, 10, 1, skin);
    px(10, 2, 8, 1, skin);
    // 脸部高光
    px(9, 7, 3, 2, skinLight);
    px(15, 7, 3, 2, skinLight);
    px(11, 8, 6, 3, skinLight);
    // 脸部阴影
    px(8, 15, 12, 2, skinShade);
    px(19, 12, 2, 4, skinShade);

    // 深棕长直长发 (#4a2a1a) - 后发层
    px(7, 3, 14, 4, '#3a1a0a');
    px(8, 2, 12, 1, '#3a1a0a');
    px(10, 1, 8, 1, '#3a1a0a');
    // 主发层
    px(7, 4, 14, 3, '#4a2a1a');
    px(8, 3, 12, 1, '#4a2a1a');
    px(10, 2, 8, 1, '#4a2a1a');
    // 头顶高光
    px(10, 1, 4, 1, '#6a4a2a');
    px(12, 2, 6, 1, '#6a4a2a');

    // 齐眉刘海 (覆盖额头中部)
    px(8, 5, 12, 3, '#4a2a1a');
    px(9, 6, 10, 2, '#5a3a1a');
    px(11, 5, 6, 1, '#5a3a1a');

    // 长发延伸到颈部两侧 (左侧)
    px(4, 7, 4, 14, '#3a1a0a');
    px(4, 20, 3, 6, '#2a1a00');
    px(5, 8, 2, 12, '#4a2a1a');
    px(4, 24, 3, 2, '#2a1a00');

    // 长发延伸到颈部两侧 (右侧)
    px(20, 7, 4, 14, '#3a1a0a');
    px(21, 20, 3, 6, '#2a1a00');
    px(21, 8, 2, 12, '#4a2a1a');
    px(21, 24, 3, 2, '#2a1a00');

    // 后部长发垂到肩膀上方
    px(7, 16, 14, 4, '#3a1a0a');
    px(8, 18, 12, 2, '#4a2a1a');

    // 发尾阴影
    px(4, 26, 3, 2, '#1a0a00');
    px(21, 26, 3, 2, '#1a0a00');
    px(7, 20, 2, 2, '#2a1a00');
    px(19, 20, 2, 2, '#2a1a00');

    // 耳饰点缀 (小珍珠耳钉)
    px(7, 13, 1, 1, '#ffe8cc');
    px(20, 13, 1, 1, '#ffe8cc');

    // 细长弯眉
    px(9, 8, 2, 1, '#2a1a0a');
    px(17, 8, 2, 1, '#2a1a0a');
    px(10, 7, 1, 1, '#2a1a0a');
    px(18, 7, 1, 1, '#2a1a0a');

    // 更大更亮的杏仁眼
    // 左眼
    px(10, 10, 3, 3, '#ffffff');
    px(11, 11, 2, 2, '#2a1a0a');
    px(11, 11, 1, 1, '#ffffff');
    px(12, 11, 1, 1, '#6a4a3a');
    px(10, 10, 1, 1, '#ffffff');
    // 右眼
    px(17, 10, 3, 3, '#ffffff');
    px(17, 11, 2, 2, '#2a1a0a');
    px(17, 11, 1, 1, '#ffffff');
    px(18, 11, 1, 1, '#6a4a3a');
    px(19, 10, 1, 1, '#ffffff');
    // 下眼线
    px(10, 12, 3, 1, '#8a6a4a');
    px(17, 12, 3, 1, '#8a6a4a');

    // 腮红 (两颊淡粉色 #f4a0a0)
    pctx.globalAlpha = 0.5;
    px(9, 14, 3, 2, '#f4a0a0');
    px(17, 14, 3, 2, '#f4a0a0');
    pctx.globalAlpha = 0.3;
    px(8, 15, 5, 1, '#f4a0a0');
    px(15, 15, 5, 1, '#f4a0a0');
    pctx.globalAlpha = 1;

    // 小嘴 (粉色唇)
    px(13, 16, 3, 1, '#d45a6a');
    px(12, 17, 5, 1, '#d45a6a');
    px(13, 17, 3, 1, '#ff8899');

    // ===== 脖子 =====
    px(12, 18, 4, 2, skin);
    px(12, 19, 4, 1, skinShade);

    // ===== 身体: 淡蓝色通勤西装外套 + 白色内搭 + 细长银项链 =====
    // 肩膀线条 (西装)
    px(5, 20, 18, 2, '#88b4d4');
    px(4, 21, 2, 12, '#88b4d4');
    px(22, 21, 2, 12, '#88b4d4');
    // 淡蓝色西装外套主体
    px(6, 22, 16, 11, '#a4c8e0');
    // 西装阴影
    px(6, 22, 1, 11, '#7a9ab8');
    px(21, 22, 1, 11, '#7a9ab8');
    px(7, 22, 3, 1, '#b8d4e8');
    px(20, 22, 3, 1, '#b8d4e8');
    // 西装翻领
    px(8, 21, 2, 4, '#88b4d4');
    px(18, 21, 2, 4, '#88b4d4');
    px(9, 22, 1, 3, '#7a9ab8');
    px(18, 22, 1, 3, '#7a9ab8');

    // 白色内搭 (领口)
    px(10, 20, 8, 3, '#ffffff');
    px(11, 19, 6, 2, '#ffffff');
    px(10, 21, 1, 2, '#e8e8e8');
    px(17, 21, 1, 2, '#e8e8e8');

    // 细长银项链
    px(11, 21, 1, 3, '#d0d8e0');
    px(16, 21, 1, 3, '#d0d8e0');
    px(12, 23, 4, 1, '#e0e8f0');
    px(13, 24, 2, 1, '#e0e8f0');
    // 小吊坠
    px(13, 25, 2, 2, '#ffe8a0');
    px(13, 25, 2, 1, '#fff8c0');

    // 西装纽扣
    px(14, 24, 1, 1, '#c0d0e0');
    px(14, 27, 1, 1, '#c0d0e0');
    px(14, 30, 1, 1, '#c0d0e0');

    // 胸牌
    px(18, 27, 4, 3, '#a4c8e0');
    px(18, 27, 4, 1, '#b8d4e8');

    drawShadow();

  } else if (type === 'xushifu') {

    // ===== 许师傅: 深棕高马尾 + 空气刘海 + 红色发带 + 淡蓝马甲 =====
    // 头部轮廓 (女性鹅蛋脸)
    px(7, 5, 14, 13, skin);
    px(8, 4, 12, 1, skin);
    px(9, 3, 10, 1, skin);
    px(10, 2, 8, 1, skin);
    // 脸部高光
    px(9, 7, 3, 2, skinLight);
    px(16, 7, 3, 2, skinLight);
    px(12, 8, 4, 3, skinLight);
    // 脸部阴影
    px(9, 15, 10, 2, skinShade);
    px(19, 12, 1, 3, skinShade);

    // ============ 深棕高马尾 ============
    // 后发层 (包住后脑勺)
    px(6, 5, 16, 7, '#2a1808');
    px(6, 11, 16, 2, '#1a1000');
    // 主发层
    px(7, 3, 14, 3, '#3a2410');
    px(8, 2, 12, 1, '#3a2410');
    px(10, 1, 8, 1, '#3a2410');
    // 头顶高光
    px(10, 1, 5, 1, '#5a3a1a');
    px(13, 2, 4, 1, '#5a3a1a');

    // 空气刘海 (中间短两边稍长)
    px(7, 5, 5, 2, '#3a2410');
    px(13, 5, 5, 2, '#3a2410');
    px(8, 6, 3, 2, '#5a3a1a');
    px(14, 6, 3, 2, '#5a3a1a');
    px(10, 4, 3, 1, '#5a3a1a');
    px(15, 4, 2, 1, '#5a3a1a');
    // 中间分缝 (透一点额头)
    px(12, 5, 2, 1, skin);
    // 刘海碎发
    px(9, 7, 1, 1, '#5a3a1a'); px(18, 7, 1, 1, '#5a3a1a');

    // 侧面鬓角 (自然垂落两缕)
    px(4, 8, 3, 8, '#3a2410');
    px(3, 10, 2, 7, '#2a1808');
    px(4, 15, 3, 2, '#2a1808');
    // 左侧鬓角高光
    px(5, 10, 1, 3, '#5a3a1a');
    // 右侧鬓角
    px(21, 8, 3, 8, '#3a2410');
    px(23, 10, 2, 7, '#2a1808');
    px(21, 15, 3, 2, '#2a1808');
    px(22, 10, 1, 3, '#5a3a1a');

    // 红色发带 (头顶扎马尾处)
    px(16, 3, 4, 1, '#d4446a');
    px(17, 2, 2, 1, '#d4446a');
    px(15, 4, 1, 1, '#ff6688');
    px(19, 4, 1, 1, '#ff6688');
    // 发带蝴蝶结 (头顶)
    px(18, 2, 1, 1, '#ff6688');

    // 马尾辫 (从头顶右后垂到后背, 立绘底部)
    px(19, 4, 2, 3, '#2a1808');
    px(20, 6, 2, 4, '#3a2410');
    px(20, 10, 3, 6, '#2a1808');
    px(21, 15, 2, 5, '#3a2410');
    px(21, 19, 3, 6, '#2a1808');
    px(22, 24, 2, 4, '#1a1000');
    // 马尾高光
    px(19, 5, 1, 2, '#5a3a1a');
    px(20, 8, 1, 3, '#5a3a1a');
    px(20, 12, 1, 4, '#5a3a1a');
    // 马尾末端卷曲
    px(21, 27, 2, 2, '#1a1000');

    // ============ 五官 ============
    // 弯眉 (温柔知性)
    px(9, 7, 3, 1, '#4a2a1a');
    px(16, 7, 3, 1, '#4a2a1a');
    px(10, 6, 1, 1, '#4a2a1a');
    px(17, 6, 1, 1, '#4a2a1a');
    px(10, 7, 1, 1, '#6a4a2a');
    px(17, 7, 1, 1, '#6a4a2a');

    // 大而圆的萌系眼
    // 左眼
    px(9, 9, 4, 3, '#ffffff');
    px(10, 10, 2, 2, '#2a1a0a');
    px(10, 10, 1, 1, '#ffffff');
    px(11, 10, 1, 1, '#6a4a3a');
    px(9, 9, 1, 1, '#ffffff');
    px(12, 9, 1, 1, '#ffffff');
    // 右眼
    px(15, 9, 4, 3, '#ffffff');
    px(16, 10, 2, 2, '#2a1a0a');
    px(16, 10, 1, 1, '#ffffff');
    px(17, 10, 1, 1, '#6a4a3a');
    px(15, 9, 1, 1, '#ffffff');
    px(18, 9, 1, 1, '#ffffff');
    // 下眼线
    px(10, 12, 3, 1, '#8a6a4a');
    px(16, 12, 3, 1, '#8a6a4a');
    // 睫毛点缀
    px(9, 8, 1, 1, '#2a1a0a');
    px(18, 8, 1, 1, '#2a1a0a');

    // ====== 银色细框眼镜 ======
    px(8, 9, 1, 5, '#b0c0d0');
    px(14, 9, 1, 5, '#b0c0d0');
    px(8, 9, 7, 1, '#b0c0d0');
    px(8, 13, 7, 1, '#b0c0d0');
    px(15, 9, 1, 5, '#b0c0d0');
    px(21, 9, 1, 5, '#b0c0d0');
    px(15, 9, 7, 1, '#b0c0d0');
    px(15, 13, 7, 1, '#b0c0d0');
    // 镜腿
    px(7, 11, 1, 1, '#b0c0d0');
    px(22, 11, 1, 1, '#b0c0d0');
    // 鼻梁
    px(15, 11, 1, 1, '#b0c0d0');
    // 反光
    pctx.globalAlpha = 0.2;
    px(9, 10, 5, 3, '#ffffff');
    px(16, 10, 5, 3, '#ffffff');
    pctx.globalAlpha = 1;

    // 粉色腮红 (温和)
    pctx.globalAlpha = 0.5;
    px(9, 13, 3, 2, '#ffaabb');
    px(16, 13, 3, 2, '#ffaabb');
    pctx.globalAlpha = 0.3;
    px(8, 14, 5, 1, '#ffaabb');
    px(15, 14, 5, 1, '#ffaabb');
    pctx.globalAlpha = 1;

    // 秀气鼻子
    px(13, 12, 2, 2, skinShade);

    // 温柔微笑 (嘴角上扬)
    px(12, 15, 4, 1, '#c84a5a');
    px(11, 16, 6, 1, '#d45a6a');
    px(12, 16, 4, 1, '#ff8899');
    px(10, 15, 1, 1, '#d45a6a');
    px(18, 15, 1, 1, '#d45a6a');

    // ===== 脖子 =====
    px(12, 17, 4, 2, skin);
    px(12, 18, 4, 1, skinShade);

    // ===== 身体: 白衬衫 + 淡蓝马甲 + 红色蝴蝶结 =====
    // 淡蓝马甲肩膀
    px(5, 19, 18, 2, '#6a9abc');
    // 马甲主体 (外围)
    px(4, 20, 3, 12, '#a8cce0');
    px(21, 20, 3, 12, '#a8cce0');
    px(7, 21, 4, 11, '#88b4d4');
    px(17, 21, 4, 11, '#88b4d4');
    // 马甲中间 (露出白衬衫)
    px(11, 21, 6, 11, '#ffffff');
    // 马甲高光
    px(5, 21, 1, 10, '#c8e0f0');
    px(22, 21, 1, 10, '#c8e0f0');
    // 白衬衫领口
    px(10, 19, 8, 2, '#ffffff');
    px(11, 20, 2, 1, '#e8e8e8');
    px(15, 20, 2, 1, '#e8e8e8');
    // 衬衫领 V
    px(12, 21, 4, 1, '#f0f0f0');
    // 红色蝴蝶结 (领口正中)
    px(11, 21, 6, 2, '#d4446a');
    px(12, 22, 4, 2, '#e85a7a');
    px(11, 22, 1, 1, '#c4345a');
    px(16, 22, 1, 1, '#c4345a');
    // 蝴蝶结中央结
    px(13, 22, 2, 2, '#ff6688');

    // 马甲纽扣
    px(14, 25, 1, 1, '#88b4d4');
    px(14, 28, 1, 1, '#88b4d4');

    // 胸牌
    px(19, 26, 4, 3, '#a8cce0');
    px(19, 26, 4, 1, '#ff6688');
    px(20, 28, 2, 1, '#e8f4f8');

    drawShadow();

  } else if (type === 'zengzong') {

    // ===== 赵总: 头部 =====
    // 头部轮廓
    px(7, 5, 14, 13, skin);
    px(8, 4, 12, 1, skin);
    px(9, 3, 10, 1, skin);
    px(10, 2, 8, 1, skin);
    // 脸部高光
    px(9, 7, 4, 2, skinLight);
    px(15, 7, 4, 2, skinLight);
    px(11, 8, 6, 2, skinLight);
    // 脸部阴影 (眼袋区域加深)
    px(8, 15, 12, 2, skinShade);
    px(19, 12, 2, 4, skinShade);
    px(9, 11, 3, 2, skinShade);
    px(16, 11, 3, 2, skinShade);

    // 灰白色白发背头 (往后梳, 露出额头)
    px(7, 3, 14, 3, '#dddddd');
    px(8, 2, 12, 1, '#dddddd');
    px(10, 1, 8, 1, '#dddddd');
    // 顶部高光
    px(11, 1, 3, 1, '#ffffff');
    px(10, 2, 5, 1, '#ffffff');
    // 侧边头发
    px(6, 5, 1, 5, '#bbbbbb');
    px(21, 5, 1, 5, '#bbbbbb');
    px(6, 5, 1, 2, '#dddddd');
    px(21, 5, 1, 2, '#dddddd');
    // 额头露出 (背头效果)
    px(10, 4, 8, 1, skin);
    px(11, 5, 6, 1, skin);

    // 威严的浓眉
    px(8, 7, 5, 2, '#3a2a1a');
    px(15, 7, 5, 2, '#3a2a1a');
    px(9, 7, 3, 1, '#5a3a2a');
    px(16, 7, 3, 1, '#5a3a2a');

    // 金色粗框眼镜
    // 左镜片粗框
    px(8, 9, 1, 5, '#d4a93e');
    px(14, 9, 1, 5, '#d4a93e');
    px(8, 9, 7, 1, '#d4a93e');
    px(8, 13, 7, 1, '#d4a93e');
    // 右镜片粗框
    px(15, 9, 1, 5, '#d4a93e');
    px(21, 9, 1, 5, '#d4a93e');
    px(15, 9, 7, 1, '#d4a93e');
    px(15, 13, 7, 1, '#d4a93e');
    // 框高光
    px(8, 9, 1, 1, '#ffe89a');
    px(14, 9, 1, 1, '#ffe89a');
    px(15, 9, 1, 1, '#ffe89a');
    px(21, 9, 1, 1, '#ffe89a');
    // 镜腿
    px(7, 11, 1, 1, '#d4a93e');
    px(22, 11, 1, 1, '#d4a93e');
    // 鼻梁
    px(15, 11, 1, 1, '#d4a93e');
    // 眼镜反光
    pctx.globalAlpha = 0.15;
    px(9, 10, 5, 3, '#ffe89a');
    px(16, 10, 5, 3, '#ffe89a');
    pctx.globalAlpha = 1;

    // 眼睛
    px(10, 10, 4, 2, '#ffffff');
    px(17, 10, 4, 2, '#ffffff');
    px(11, 10, 2, 2, '#2a1a0a');
    px(18, 10, 2, 2, '#2a1a0a');
    px(11, 10, 1, 1, '#ffffff');
    px(18, 10, 1, 1, '#ffffff');

    // 眼袋 (下垂)
    pctx.globalAlpha = 0.4;
    px(9, 12, 4, 1, '#8a5a3a');
    px(16, 12, 4, 1, '#8a5a3a');
    px(10, 13, 3, 1, '#a87a5a');
    px(17, 13, 3, 1, '#a87a5a');
    pctx.globalAlpha = 1;

    // 鼻子
    px(13, 12, 2, 2, skinShade);
    px(14, 13, 1, 1, skinShade);

    // 嘴 (微抿) + 烟斗
    px(12, 14, 3, 1, '#5a2a0a');
    px(15, 14, 2, 1, '#5a2a0a');
    px(12, 14, 3, 1, '#8a4a3a');

    // 烟斗 (嘴角右下方)
    px(15, 14, 5, 1, '#3a2a1a');
    px(19, 13, 2, 2, '#5a3a1a');
    px(20, 12, 1, 1, '#7a5a2a');
    px(21, 12, 1, 1, '#2a2a2a');
    px(16, 13, 4, 1, '#5a3a1a');

    // ===== 脖子 =====
    px(12, 17, 4, 2, skin);
    px(12, 18, 4, 1, skinShade);

    // ===== 身体: 黑色西装+白色衬衫+深红领带 =====
    // 肩膀
    px(3, 19, 22, 2, '#1a1a2a');
    // 黑色西装外套
    px(3, 20, 3, 12, '#2a2a3a');
    px(22, 20, 3, 12, '#2a2a3a');
    px(6, 21, 4, 11, '#1a1a2a');
    px(18, 21, 4, 11, '#1a1a2a');
    // 西装光泽
    px(4, 21, 1, 10, '#3a3a4a');
    px(23, 21, 1, 10, '#3a3a4a');
    // 白色衬衫
    px(10, 19, 8, 12, '#ffffff');
    px(10, 19, 1, 12, '#e0e0e0');
    px(17, 19, 1, 12, '#e0e0e0');
    // 衬衫领口 V 形
    px(11, 19, 6, 1, '#ffffff');
    px(11, 20, 1, 2, '#ffffff');
    px(16, 20, 1, 2, '#ffffff');
    px(12, 21, 1, 1, '#ffffff');
    px(15, 21, 1, 1, '#ffffff');
    // 深红领带
    px(13, 19, 2, 1, '#6a1a2a');
    px(12, 20, 4, 2, '#8a2a3a');
    px(12, 22, 4, 9, '#aa3a4a');
    px(12, 22, 1, 9, '#6a1a2a');
    px(15, 22, 1, 9, '#6a1a2a');
    px(11, 30, 1, 2, '#6a1a2a');
    px(16, 30, 1, 2, '#6a1a2a');

    // 金色胸牌
    px(7, 26, 5, 3, '#ffd93d');
    px(7, 26, 5, 1, '#fff08a');
    px(7, 28, 5, 1, '#d4a93e');

    drawShadow();

  } else {

    // ===== 默认角色 =====
    px(7, 5, 14, 13, skin);
    px(8, 4, 12, 1, skin);
    px(9, 3, 10, 1, skin);
    px(10, 2, 8, 1, skin);
    px(9, 7, 4, 2, skinLight);
    px(15, 7, 4, 2, skinLight);
    px(8, 15, 12, 2, skinShade);

    px(7, 3, 14, 3, '#2a1a0a');
    px(8, 2, 12, 1, '#2a1a0a');
    px(10, 1, 8, 1, '#2a1a0a');
    px(11, 2, 4, 1, '#5a3a1a');

    px(9, 7, 3, 1, '#2a1a0a');
    px(16, 7, 3, 1, '#2a1a0a');

    px(10, 9, 3, 2, '#ffffff');
    px(17, 9, 3, 2, '#ffffff');
    px(11, 9, 2, 2, '#2a1a0a');
    px(18, 9, 2, 2, '#2a1a0a');
    px(11, 9, 1, 1, '#ffffff');
    px(18, 9, 1, 1, '#ffffff');

    px(13, 11, 2, 2, skinShade);
    px(12, 14, 4, 1, '#c88a5a');

    px(12, 17, 4, 2, skin);
    px(12, 18, 4, 1, skinShade);

    const c1 = npc.color || '#6677aa';
    const c2 = npc.colorDark || '#445588';
    px(6, 19, 16, 13, c1);
    px(6, 19, 1, 13, c2);
    px(21, 19, 1, 13, c2);
    px(10, 19, 8, 12, '#ffffff');

    drawShadow();
  }
};

GAME.getNPCType = function(npc) { return npc.type || 'coworker'; };

GAME.getDialogForNPC = function(npc) {
  if (!GAME.chatCount) GAME.chatCount = {};
  const key = GAME.getNPCType(npc);
  const count = (GAME.chatCount[key] || 0);
  const pools = GAME.DIALOG_POOLS[key] || GAME.DIALOG_POOLS.coworker;
  // 按对话阶段分桶: 0-2次初始, 3-5次熟悉, 6+次老熟人
  const stage = count < 3 ? 'intro' : count < 6 ? 'mid' : 'late';
  const pool = pools[stage] || pools.intro || pools.mid || pools.late || pools;
  const used = GAME.chatUsed || {};
  const usedKey = key + '_' + stage;
  const alreadyUsed = used[usedKey] || [];
  const remaining = pool.filter((_, i) => !alreadyUsed.includes(i));
  let pick;
  if (remaining.length === 0) {
    pick = pool[Math.floor(Math.random()*pool.length)];
  } else {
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
      { text:'哈哈你好呀新人！我是千师傅，以后有什么不懂的随时问我~', choices:['谢谢千师傅！请多关照！','好的千师傅！那个...工位在哪呀？','千师傅好漂亮！我会努力工作的！'] },
      { text:'今天是第一天上班吧？紧张吗？来喝口水先~', choices:['谢谢千师傅！确实有点紧张','好的好的！谢谢！','不紧张！我准备好了！'] },
      { text:'来来来，我教你怎么用这套系统，超简单的！', choices:['好呀好呀！麻烦千师傅了！','太棒了！谢谢！','我先自己试试~'] },
      { text:'赵总那人吧...表面威严其实人还不错，别怕他。许师傅是资深前辈，也可以多问问她', choices:['好的我知道了！','千师傅能跟我说说公司情况吗？','我会注意的！'] }
    ],
    mid: [
      { text:'你学得挺快的嘛！不错不错~继续保持！', choices:['谢谢千师傅鼓励！','我会更努力的！','都是千师傅教得好！'] },
      { text:'千师傅偷偷告诉你哦，赵总今天心情不太好，小心点~', choices:['好的谢谢提醒！','千师傅真好！','我会注意的！'] },
      { text:'刚才看你操作电脑，手法还挺麻利的嘛。', choices:['哈哈谢谢！我在努力练！','还要多向您学习！','好开心被千师傅夸~'] },
      { text:'对了，茶水间的咖啡不错，推荐你尝尝~', choices:['好的谢谢千师傅！','还有什么推荐吗？','我刚才喝过了，确实好喝！'] },
      { text:'来来来！我给你看看公司团建的老照片，超搞笑的！', choices:['真的吗真的吗！','太棒了！','下次团建我也去！'] },
      { text:'这个表格的公式我教你个小技巧，很快就能做完！', choices:['好呀好呀！','千师傅真是我的救命恩人！','我学会了！谢谢！'] }
    ],
    late: [
      { text:'又见面啦~今天进展顺利吗？', choices:['挺好的！谢谢千师傅！','不太顺利...能请教一下吗？','还行吧~'] },
      { text:'千师傅跟你说哦，许师傅最近在忙大项目，别打扰她太多~', choices:['好的我知道了！','谢谢千师傅提醒！','许师傅好厉害啊...'] },
      { text:'中午一起吃饭吧？我带你去吃公司附近那家新开的！', choices:['好啊好啊！','太棒了！','我今天带饭了...下次一定！'] },
      { text:'加油哦新人！有千师傅罩着你呢~😉', choices:['呜呜呜好感动！','谢谢千师傅！','我不会让你失望的！'] },
      { text:'对了，周末有空吗？大家约了一起唱歌~', choices:['我有空！','听起来好棒！','我...可能有事...'] },
      { text:'你看你看！赵总今天穿了新西装！', choices:['哈哈真的！','赵总好正式啊','嘘...小声点别被听到！'] }
    ]
  },
  xushifu: {
    intro: [
      { text:'新人，第一天？坐。有什么不懂的先自己查，查了还不会再来问。', choices:['好的许师傅！我先试试...','明白了！谢谢！','麻烦许师傅了！'] },
      { text:'工作不是游戏，数据错了一条全部门陪你加班。先看好了再提交。', choices:['好的我一定仔细检查！','谢谢许师傅提醒！','我会注意的...'] },
      { text:'看你站那半天了？千师傅不是带你熟悉环境了吗？', choices:['千师傅教了一些！我正在练习','好的我马上开始工作','我...我在找饮水机'] }
    ],
    mid: [
      { text:'嗯...做得还行。比我预想的要快。', choices:['谢谢许师傅认可！','我会继续努力的！','还差得远呢...'] },
      { text:'这个项目涉及客户隐私，处理数据的时候一定要加密。', choices:['好的许师傅！我记住了！','明白了！','我会特别小心的！'] },
      { text:'千师傅那丫头...表面上大大咧咧的，其实心挺细的。你多跟她学学。', choices:['好的我知道了！','两位师傅都好厉害！','谢谢许师傅分享~'] },
      { text:'我当年像你这么大的时候...算了，时代不一样了。总之别摸鱼。', choices:['好的！我会努力的！','谢谢许师傅的故事！','我记住了...'] },
      { text:'加班？自己看着办。但明天早上不能迟到，赵总眼睛很尖。', choices:['好的！谢谢提醒！','我不会迟到的！','我记住了'] }
    ],
    late: [
      { text:'哦是你啊。那个文件我看过了，改得不错。', choices:['谢谢许师傅！','我会继续改进的！','太好了！'] },
      { text:'紧急的事情可以找我，虽然我很忙...但不会不管你。', choices:['谢谢许师傅！您真好！','好的！我知道了','麻烦您了'] },
      { text:'我看你最近加班挺多的，注意身体，别把自己熬坏了。', choices:['谢谢许师傅关心！','我会注意的！','您也是！','好感动...'] },
      { text:'赵总最近压力大，他发火不是针对你。别往心里去。', choices:['好的...我知道了','谢谢许师傅安慰！','我没事的！'] },
      { text:'这个新的工作流你试试，效率能提一倍。', choices:['哇！真的吗！','谢谢许师傅！我马上试！','学会了！太感谢了！'] },
      { text:'...你刚才在跟千师傅聊什么呢？笑得那么开心。', choices:['没...没什么！','聊工作呢！','千师傅给我讲笑话~'] }
    ]
  },
  zengzong: {
    intro: [
      { text:'你是新来的那个...千师傅带的？好好干，这个行业不养闲人。', choices:['是！我一定努力！','好的赵总！','明白！'] },
      { text:'今天的任务清单看了吗？千师傅、许师傅都是我招进来的，你能找到这两位帮忙，就不会错。', choices:['好的赵总！我知道了','明白！谢谢赵总','我会注意的！'] }
    ],
    mid: [
      { text:'进度怎么样了？报告明天早上放我桌上。', choices:['好的赵总！我会准时交！','明白！','我会加班赶完的！'] },
      { text:'效率和质量，二者缺一不可。如果觉得压力大，也可以跟许师傅多聊聊，她经验丰富。', choices:['好的谢谢赵总','我会加油的！','您也辛苦了...'] },
      { text:'我刚看了你上周的报告，整体还行，但数据来源标注不够清晰。下次注意。', choices:['好的赵总！我下次改！','谢谢赵总指点！','我会改进的...'] }
    ],
    late: [
      { text:'下班前记得打卡，也别加班太晚。身体是革命的本钱。', choices:['好的谢谢赵总关心！','我会注意的！','知道了！'] },
      { text:'小王啊...呃，不对，新人啊。明天有个客户会议，你也来旁听一下。', choices:['好的赵总！谢谢机会！','明白！我会好好准备！','紧张...但我会加油的！'] },
      { text:'最近表现不错，继续保持。年底考核我会记你一功。', choices:['谢谢赵总！我会更努力的！','好开心！','不会让您失望的！'] },
      { text:'千师傅说你学得很快。好，年轻人就该有这股劲头。', choices:['谢谢赵总认可！','都是千师傅教得好！','我会继续加油的！'] }
    ]
  },
  receptionist: {
    intro: [
      { text:'新来的吧？欢迎加入！记得按时打卡哦~', choices:['谢谢！请多关照！','请问茶水间在哪？','好的好的！'] },
      { text:'前台小美~有什么需要帮忙的找我就行！', choices:['好的小美！谢谢！','请问打印文件在哪拿？','你好漂亮啊...'] }
    ],
    mid: [
      { text:'打印文件好了哦~在我台面上！', choices:['好的谢谢小美！','速度好快！','辛苦啦！'] },
      { text:'小美偷偷告诉你，赵总今天心情不好，小心点~', choices:['好的谢谢提醒！','小美真好！','我会注意的！'] },
      { text:'快递到了哦~是你的吗？', choices:['让我看看！','可能是我网购的！','谢谢小美！'] }
    ],
    late: [
      { text:'下班啦下班啦！记得打卡！', choices:['好的！谢谢小美！','你也是！','打卡机在哪来着...'] },
      { text:'听说你今天被赵总夸了？厉害厉害！', choices:['哈哈还好啦~','小美消息好灵通！','运气好而已！'] },
      { text:'周末公司有活动，你去吗？', choices:['去的去的！','什么活动呀？','我想想...'] }
    ]
  },
  coworker: {
    intro: [
      { text:'嘿！新人！我是同部门的，以后一起加油！', choices:['你好你好！请多关照！','好的！一起加油！','谢谢！'] },
      { text:'茶水间有咖啡和零食，随便拿~', choices:['谢谢！太好了！','我这就去看看！','知道啦~'] }
    ],
    mid: [
      { text:'赵经理今天心情不太好，小心点别被抓到摸鱼...', choices:['哦...那我还是干活吧','好的我注意！','谢谢提醒！'] },
      { text:'中午一起拼个外卖吗？', choices:['好啊好啊！','太好了谢谢！','我...我带饭了...'] },
      { text:'你做的那个方案我看了，挺不错的！', choices:['哈哈谢谢！','还差得远呢','可以请教一下哪里需要改进吗？'] }
    ],
    late: [
      { text:'明天团建记得来哦！大家都去的！', choices:['好的一定来！','太棒了！','我看看...'] },
      { text:'上次你推荐的那个餐厅真好吃！下次再一起去！', choices:['好啊好啊！','我也觉得超好吃！','下次换我推荐！'] }
    ]
  }
};

// ==================== 任务系统 ====================
GAME.startPhoneTask = function() {
  GAME.inMiniGame = true;
  const panel = document.getElementById('taskMiniGame');
  panel.innerHTML = ''; panel.style.display = 'flex';
  const questions = [
    { q:'电话！客户:"你们产品有质量问题！我要退货！"', opts:['"非常抱歉！请详细说明情况，我来处理。"','"不在我职责范围，请联系客服。"','"我很忙，等一下再说。"'], cor:0 },
    { q:'电话:"您好，请问张总在吗？" 张总是你上司...', opts:['"张总正在开会，我可以帮您留言。"','"张总不在，你打错了。"','"我就是张总！有什么事？"'], cor:0 },
    { q:'客户:"我要投诉！你们的服务太差了！"', opts:['"我理解您的不满，非常抱歉，我来为您解决。"','"投诉请找投诉部门。"','"你是不是搞错了？我们服务很好的！"'], cor:0 }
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
  GAME.renderTask('📠 处理传真', '传真机嗡嗡响了。现在应该做什么？',
    ['等待传真完成，然后取出妥善保存','拔掉电源让它安静下来','假装没看见去喝水'], 0, panel);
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
  GAME.player.hp = Math.min(GAME.player.maxHp, GAME.player.hp + 5);
  GAME.playSFX('success'); GAME.pushToast('✅ 任务完成！+5 HP', 'success');
  GAME.totalTasks++;
};

GAME.onTaskFail = function() {
  GAME.player.hp -= 15; GAME.playSFX('fail');
  GAME.pushToast('❌ 任务失败！-15 HP', 'fail');
  GAME.totalTasks++;
  if (GAME.player.hp <= 0) GAME.triggerGameOver('hp');
};

let toastTimer = null;
GAME.pushToast = function(msg, type) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.style.display = 'block';
  t.className = type || '';
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.style.display = 'none'; }, 2500);
};

GAME.getDisplayTime = function() {
  const h = Math.floor(GAME.gameTime/60), m = GAME.gameTime%60;
  return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;
};

// ==================== 游戏循环 ====================
GAME.gameLoop = function() {
  if (!GAME.running) return;
  GAME.tick++;
  GAME.update();
  GAME.render();
  requestAnimationFrame(GAME.gameLoop);
};

GAME.update = function() {
  if (GAME.tick % 60 === 0) {
    GAME.gameTime++;
    if (GAME.tick % 300 === 0) GAME.player.hp = Math.max(0, GAME.player.hp - 1);
  }
  if (GAME.gameTime >= 18*60) { GAME.triggerGameOver('win'); return; }

  GAME.updatePlayer();
  GAME.updateNPCs();
  GAME.checkRandomEvent();

  if (GAME.tick % 600 === 0 &&
      Math.abs(GAME.player.x-GAME.lastMoveX)<2 && Math.abs(GAME.player.y-GAME.lastMoveY)<2) {
    GAME.player.hp = Math.min(GAME.player.maxHp, GAME.player.hp + 1);
  }
  GAME.lastMoveX = GAME.player.x; GAME.lastMoveY = GAME.player.y;

  GAME.updateCamera();
  if (GAME.player.hp <= 0) GAME.triggerGameOver('hp');
};

GAME.updatePlayer = function() {
  if (GAME.inDialog || GAME.inMiniGame) return;
  let dx=0, dy=0;
  if (GAME.keys['w']||GAME.keys['arrowup']) dy = -1;
  if (GAME.keys['s']||GAME.keys['arrowdown']) dy = 1;
  if (GAME.keys['a']||GAME.keys['arrowleft']) dx = -1;
  if (GAME.keys['d']||GAME.keys['arrowright']) dx = 1;
  if (dx===0 && dy===0) { GAME.player.frame = 0; return; }

  if (dx!==0 && dy!==0) { dx/=Math.sqrt(2); dy/=Math.sqrt(2); }
  if (Math.abs(dx)>Math.abs(dy)) GAME.player.facing = dx>0?'right':'left';
  else GAME.player.facing = dy>0?'down':'up';

  const nx = GAME.player.x + dx*GAME.player.speed;
  const ny = GAME.player.y + dy*GAME.player.speed;

  const r = GAME.player.collideRadius;
  if (!GAME.checkCollision(nx, GAME.player.y, r)) GAME.player.x = nx;
  if (!GAME.checkCollision(GAME.player.x, ny, r)) GAME.player.y = ny;
  GAME.clampToMap(GAME.player, r);

  GAME.player.frameTimer++;
  if (GAME.player.frameTimer > 8) {
    GAME.player.frame = GAME.player.frame === 0 ? 1 : 0;
    GAME.player.frameTimer = 0;
    if (Math.random() < 0.3) GAME.playSFX('step');
  }
};

GAME.updateNPCs = function() {
  // 查找地图上物品坐标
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
    const nr = 7;

    // 首次进入：保存 home
    if (npc.homeX === undefined) { npc.homeX = npc.x; npc.homeY = npc.y; npc.state = 'working'; npc.stateTimer = 0; }

    // ===== 固定角色：前台小美 & 千师傅 =====
    if (npc.role === 'receptionist' || npc.type === 'xiaojie') {
      npc.tx = npc.homeX; npc.ty = npc.homeY;
      if (Math.abs(npc.x-npc.homeX) < 2 && Math.abs(npc.y-npc.homeY) < 2) return;
    }

    // ===== 赵总 (CEO): 只有巡视时才移动 =====
    if (npc.type === 'zengzong') {
      if (npc.patrolling && npc.patrolPath) {
        if (!npc.patrolIdx) npc.patrolIdx = 0;
        const dxP = (npc.tx||npc.x) - npc.x, dyP = (npc.ty||npc.y) - npc.y;
        const dP = Math.sqrt(dxP*dxP + dyP*dyP);
        if (dP < 3) {
          npc.patrolIdx++;
          if (npc.patrolIdx >= npc.patrolPath.length) {
            npc.patrolling = false;
            npc.patrolIdx = 0;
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

    // ===== AI 状态机 (许师傅 + coworkers) =====
    if ((npc.role === 'coworker' || npc.type === 'xushifu') && !npc.patrolling) {
      const dxS = npc.tx - npc.x, dyS = npc.ty - npc.y;
      const dist = Math.sqrt(dxS*dxS + dyS*dyS);
      if (dist < 3) {
        npc.stateTimer++;
        if (npc.state === 'working') {
          // 在工位工作 5-10 秒后决定要不要走动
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
          // 交互点停留 2-4 秒
          if (npc.stateTimer > 120 + Math.floor(Math.random()*120)) {
            npc.state = 'working';
            npc.stateTimer = 0;
            npc.tx = npc.homeX; npc.ty = npc.homeY;
          }
          return;
        }
      }
    }

    // ===== 通用移动 =====
    if (npc.tx === undefined || npc.ty === undefined) return;
    const dx = npc.tx - npc.x, dy = npc.ty - npc.y;
    const dist = Math.sqrt(dx*dx + dy*dy);
    if (dist < 2) return;
    const spd = (npc.type === 'zengzong') ? 0.7 : 0.5;
    const nx = npc.x + dx/dist*spd;
    const ny = npc.y + dy/dist*spd;
    if (!GAME.checkCollision(nx, npc.y, nr)) npc.x = nx; else npc.tx = npc.x;
    if (!GAME.checkCollision(npc.x, ny, nr)) npc.y = ny; else npc.ty = npc.y;
    GAME.clampToMap(npc, nr);
    if (Math.abs(dx) > Math.abs(dy)) npc.facing = dx>0?'right':'left';
    else npc.facing = dy>0?'down':'up';
  });
};

// ==================== 突发事件系统 ====================
GAME.checkRandomEvent = function() {
  if (!GAME.eventCooldown) GAME.eventCooldown = 0;
  GAME.eventCooldown--;
  if (GAME.eventCooldown > 0) return;

  // 每 10 秒（600 tick）有 15% 概率触发事件
  if (GAME.tick % 600 !== 0) return;
  if (Math.random() > 0.15) { GAME.eventCooldown = 60; return; }

  const events = [
    GAME.eventBossPatrol,
    GAME.eventCheckFromQian,
    GAME.eventPrinterJam,
    GAME.eventACBroken,
    GAME.eventAfternoonTea,
    GAME.eventGossipCaught
  ];
  const ev = events[Math.floor(Math.random()*events.length)];
  ev();
  GAME.eventCooldown = 300;
};

GAME.eventBossPatrol = function() {
  GAME.pushToast('⚠️ 赵总突然出门巡视了！别被他抓到摸鱼！', 'warning');
  GAME.playSFX('hurt');
  const boss = GAME.npcs.find(n => n.type === 'zengzong');
  if (boss) {
    const door = GAME._npcCache ? GAME._npcCache.door : { x:(GAME.MAP_W-7)*GAME.TILE+GAME.TILE/2, y:8*GAME.TILE+GAME.TILE/2 };
    const water = GAME._npcCache ? GAME._npcCache.water : null;
    const path = [
      { x: door.x, y: door.y },
      { x: 12*GAME.TILE+8, y: 14*GAME.TILE+8 },
      { x: 18*GAME.TILE+8, y: 14*GAME.TILE+8 },
      { x: 25*GAME.TILE+8, y: 14*GAME.TILE+8 },
    ];
    if (water) path.push({ x: water.x, y: water.y });
    path.push({ x: boss.homeX, y: boss.homeY });
    boss.patrolPath = path;
    boss.patrolIdx = 0;
    boss.patrolling = true;
    boss.tx = path[0].x; boss.ty = path[0].y;
  }
  setTimeout(() => {
    const b = GAME.npcs.find(n => n.type === 'zengzong');
    if (!b) return;
    const dx = GAME.player.x - b.x;
    const dy = GAME.player.y - b.y;
    const dist = Math.sqrt(dx*dx + dy*dy);
    if (dist < 80) {
      GAME.player.hp -= 12;
      GAME.pushToast('😱 被赵总抓到摸鱼了！-12 HP', 'fail');
      GAME.playSFX('fail');
    } else {
      GAME.pushToast('✅ 还好没被赵总发现~', 'success');
    }
  }, 8000);
};

GAME.eventCheckFromQian = function() {
  GAME.pushToast('📋 千师傅：新员工来一下我工位！', 'warning');
  setTimeout(() => {
    const qian = GAME.npcs.find(n => n.type === 'xiaojie');
    if (!qian) return;
    const dx = GAME.player.x - qian.x;
    const dy = GAME.player.y - qian.y;
    const dist = Math.sqrt(dx*dx + dy*dy);
    if (dist < 60) {
      GAME.player.hp = Math.min(GAME.player.maxHp, GAME.player.hp + 8);
      GAME.player.tasksDone += 1;
      GAME.pushToast('👍 千师傅夸你勤快！+8 HP', 'success');
      GAME.playSFX('success');
    } else {
      GAME.player.hp -= 5;
      GAME.pushToast('😰 千师傅等不及了... -5 HP', 'fail');
    }
  }, 4000);
};

GAME.eventPrinterJam = function() {
  GAME.pushToast('🖨️ 打印机卡纸了！快去修一下！（不修持续减血）', 'warning');
  GAME.playSFX('fail');
  GAME.printerBroken = true;
  let damageTimer = 0;
  const dmgInterval = setInterval(() => {
    if (!GAME.printerBroken) { clearInterval(dmgInterval); return; }
    const dx = GAME.player.x - (2*16+8);
    const dy = GAME.player.y - (22*16+8);
    if (Math.sqrt(dx*dx+dy*dy) < 40) {
      GAME.printerBroken = false;
      GAME.player.hp = Math.min(GAME.player.maxHp, GAME.player.hp + 10);
      GAME.pushToast('🔧 修好了！+10 HP', 'success');
      GAME.playSFX('success');
      clearInterval(dmgInterval);
    } else {
      GAME.player.hp -= 2;
      GAME.pushToast('🖨️ 打印机还卡着... -2 HP', 'fail');
    }
    damageTimer++;
    if (damageTimer > 10) {
      GAME.printerBroken = false;
      clearInterval(dmgInterval);
      GAME.pushToast('有人修好了打印机。', '');
    }
  }, 3000);
};

GAME.eventACBroken = function() {
  GAME.pushToast('🌡️ 空调故障！办公室越来越热...', 'warning');
  let t = 0;
  const iv = setInterval(() => {
    t++;
    GAME.player.hp -= 1;
    GAME.pushToast('🥵 好热... -1 HP', 'fail');
    if (t >= 5) {
      clearInterval(iv);
      GAME.pushToast('❄️ 空调修好了，凉快了~', 'success');
    }
  }, 2000);
};

GAME.eventAfternoonTea = function() {
  GAME.player.hp = Math.min(GAME.player.maxHp, GAME.player.hp + 15);
  GAME.pushToast('🧋 同事请喝奶茶！+15 HP', 'success');
  GAME.playSFX('success');
};

GAME.eventGossipCaught = function() {
  GAME.pushToast('💬 你正在跟同事八卦...', 'warning');
  setTimeout(() => {
    GAME.player.hp -= 10;
    GAME.pushToast('😱 赵总路过听到了！-10 HP', 'fail');
    GAME.playSFX('fail');
  }, 2500);
};

GAME.updateCamera = function() {
  GAME.camera.x = 0;
  GAME.camera.y = 0;
};

// ==================== 渲染 ====================
GAME.render = function() {
  ctx.globalAlpha = 1; ctx.fillStyle = '#87ceeb'; ctx.fillRect(0, 0, GAME.VIEW_W, GAME.VIEW_H);

  const cam = GAME.camera;
  const T = GAME.T;
  const TS = GAME.TILE;
  const startTX = Math.floor(cam.x/TS);
  const startTY = Math.floor(cam.y/TS);
  const endTX = startTX + Math.ceil(GAME.VIEW_W/TS) + 2;
  const endTY = startTY + Math.ceil(GAME.VIEW_H/TS) + 2;

  // 立体/遮挡物体（需要和角色按Y排序）
  const SOLID = new Set([T.WALL,T.DESK,T.CHAIR,T.PHONE,T.COMPUTER,T.FAX,T.PLANT,
    T.COFFEE,T.FISH_TANK,T.CABINET,T.DOOR,T.CLOCK,T.SIGN,T.WINDOW,
    T.PRINTER,T.WATER_COOLER,T.FILE_PILE,T.WHITEBOARD]);

  // 第1层：纯地面（先画完）
  for (let ty=startTY; ty<endTY; ty++) {
    for (let tx=startTX; tx<endTX; tx++) {
      if (tx<0||ty<0||tx>=GAME.MAP_W||ty>=GAME.MAP_H) continue;
      const t = GAME.map[ty][tx];
      if (!SOLID.has(t)) {
        GAME.drawTile(ctx, t, tx*TS - cam.x, ty*TS - cam.y, GAME.tick);
      }
    }
  }

  // 第2层：立体物体 + NPC + 玩家，混合按 Y 排序
  const sprites = [];
  for (let ty=startTY; ty<endTY; ty++) {
    for (let tx=startTX; tx<endTX; tx++) {
      if (tx<0||ty<0||tx>=GAME.MAP_W||ty>=GAME.MAP_H) continue;
      const t = GAME.map[ty][tx];
      if (SOLID.has(t)) {
        // 用 tile 中心偏下作为排序 y，让桌子下半部分遮挡站在其后的角色
        sprites.push({ y: ty*TS + TS*0.6, draw: () => {
          GAME.drawTile(ctx, t, tx*TS - cam.x, ty*TS - cam.y, GAME.tick);
        }});
      }
    }
  }

  GAME.npcs.forEach(npc => {
    const sx = npc.x - cam.x, sy = npc.y - cam.y;
    if (sx<-40||sx>GAME.VIEW_W+40||sy<-40||sy>GAME.VIEW_H+40) return;
    sprites.push({ y: npc.y + 8, draw: () => GAME.drawNPC(ctx, npc, GAME.tick) });
  });

  const p = GAME.player;
  const px = p.x - cam.x, py = p.y - cam.y;
  if (px>-40&&px<GAME.VIEW_W+40&&py>-40&&py<GAME.VIEW_H+40) {
    sprites.push({ y: p.y + 8, draw: () =>
      GAME.drawPlayer(ctx, p.x - cam.x, p.y - cam.y, p.facing, GAME.tick) });
  }

  sprites.sort((a, b) => a.y - b.y);
  sprites.forEach(s => s.draw());

  // 交互物品感叹号（常亮：传真/电话/饮水机）
  const HILITE = new Set([T.PHONE, T.FAX, T.WATER_COOLER]);
  for (let ty=startTY; ty<endTY; ty++) {
    for (let tx=startTX; tx<endTX; tx++) {
      if (tx<0||ty<0||tx>=GAME.MAP_W||ty>=GAME.MAP_H) continue;
      const t = GAME.map[ty][tx];
      if (!HILITE.has(t)) continue;
      const cx = tx*TS + TS/2 - cam.x;
      const cy = ty*TS - 4 - cam.y;
      const sc = t===T.PHONE ? '#ffcc22' : t===T.FAX ? '#33ee99' : '#55aaff';
      ctx.fillStyle = sc;
      ctx.beginPath(); ctx.arc(cx, cy-2, 7, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#111';
      ctx.font = 'bold 10px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('!', cx, cy-1);
    }
  }

  GAME.drawHUD();
};

// ==================== HUD ====================
GAME.drawHUD = function() {
  const p = GAME.player;
  ctx.textBaseline = 'top';

  // HP条
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.fillRect(8, 8, 220, 26);
  ctx.strokeStyle = '#ffd93d'; ctx.lineWidth = 2;
  ctx.strokeRect(8, 8, 220, 26);
  ctx.fillStyle = '#333'; ctx.fillRect(12, 12, 170, 18);
  const hpRatio = p.hp / p.maxHp;
  const hpCol = hpRatio > 0.5 ? '#44cc44' : hpRatio > 0.25 ? '#ccaa22' : '#cc3333';
  ctx.fillStyle = hpCol; ctx.fillRect(12, 12, 170*hpRatio, 18);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 12px Courier New'; ctx.textAlign = 'left';
  ctx.fillText(`❤️ HP ${Math.floor(p.hp)}/${p.maxHp}`, 16, 16);

  // 时间
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.fillRect(GAME.VIEW_W - 180, 8, 172, 26);
  ctx.strokeStyle = '#ffd93d'; ctx.strokeRect(GAME.VIEW_W - 180, 8, 172, 26);
  const prog = GAME.gameTime / (18*60);
  ctx.fillStyle = prog < 0.5 ? '#44cc44' : prog < 0.8 ? '#ccaa22' : '#cc3333';
  ctx.fillRect(GAME.VIEW_W - 176, 12, 164*Math.min(1,prog), 18);
  ctx.fillStyle = '#fff';
  ctx.fillText(`🕐 ${GAME.getDisplayTime()}  ${Math.floor(prog*100)}%`, GAME.VIEW_W - 12, 16);

  // 任务面板 (左侧)
  GAME.drawTaskPanel();

  // 操作提示
  ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '10px Courier New';
  ctx.fillText('WASD/方向键 移动 | E 交互 | ESC 关闭', 8, GAME.VIEW_H - 14);

  // 交互提示
  for (const npc of GAME.npcs) {
    const dx = npc.x - GAME.player.x, dy = npc.y - GAME.player.y;
    if (Math.abs(dx)<45 && Math.abs(dy)<45) {
      const sx = npc.x - GAME.camera.x, sy = npc.y - GAME.camera.y - 24;
      ctx.textAlign = 'center'; ctx.font = 'bold 10px Courier New';
      ctx.fillStyle = 'rgba(0,0,0,0.78)';
      const tipW = (npc.type === 'xiaojie' || npc.type === 'zengzong' || npc.type === 'xushifu') ? 84 : 56;
      ctx.fillRect(Math.floor(sx-tipW/2), Math.floor(sy-8), tipW, 14);
      ctx.fillStyle = '#ffd93d';
      const tipText = (npc.type === 'xiaojie') ? '✨ E 千师傅' :
                      (npc.type === 'zengzong') ? '👑 E 赵总' :
                      (npc.type === 'xushifu') ? '📋 E 许师傅' : 'E 交谈';
      ctx.fillText(tipText, sx, sy-5);
      return;
    }
  }
  const info = GAME.getInteractable();
  if (info) {
    const sx = GAME.player.x - GAME.camera.x, sy = GAME.player.y - GAME.camera.y - 24;
    ctx.textAlign = 'center'; ctx.font = 'bold 10px Courier New';
    ctx.fillStyle = 'rgba(0,0,0,0.78)'; ctx.fillRect(Math.floor(sx-22), Math.floor(sy-8), 44, 14);
    ctx.fillStyle = '#ffd93d'; ctx.fillText('E 操作', sx, sy-5);
  }
};

GAME.drawTaskPanel = function() {
  const panelX = 8;
  const panelY = 52;
  const panelW = 200;
  const lineH = 22;
  const tasks = GAME.taskList;
  const panelH = tasks.length * lineH + 44;

  ctx.fillStyle = 'rgba(0,0,0,0.78)';
  ctx.fillRect(panelX - 2, panelY - 2, panelW, panelH);
  ctx.strokeStyle = '#ffd93d'; ctx.lineWidth = 2;
  ctx.strokeRect(panelX - 2, panelY - 2, panelW, panelH);

  ctx.fillStyle = '#ffd93d'; ctx.font = 'bold 12px Courier New'; ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('📋 今日工作', panelX + 4, panelY + 4);

  const completed = tasks.filter(t => t.done).length;
  ctx.fillStyle = '#aaa'; ctx.font = '10px Courier New';
  ctx.textAlign = 'right';
  ctx.fillText(`${completed}/${tasks.length}`, panelX + panelW - 6, panelY + 6);
  ctx.textAlign = 'left';

  ctx.font = '10px Courier New';
  tasks.forEach((task, i) => {
    const ty = panelY + 26 + i * lineH;
    if (task.done) {
      ctx.fillStyle = 'rgba(68, 204, 68, 0.15)';
      ctx.fillRect(panelX, ty, panelW - 4, lineH - 2);
      ctx.fillStyle = '#44cc44'; ctx.font = 'bold 12px Courier New';
      ctx.fillText('✓', panelX + 2, ty + 2);
      ctx.font = '10px Courier New'; ctx.fillStyle = 'rgba(200,200,200,0.45)';
      ctx.fillText(task.text, panelX + 16, ty + 3);
    } else {
      ctx.fillStyle = 'rgba(255, 217, 61, 0.1)';
      ctx.fillRect(panelX, ty, panelW - 4, lineH - 2);
      ctx.fillStyle = '#ffd93d'; ctx.font = 'bold 12px Courier New';
      ctx.fillText('○', panelX + 2, ty + 2);
      ctx.font = 'bold 10px Courier New'; ctx.fillStyle = '#ffffff';
      ctx.fillText(task.text, panelX + 16, ty + 3);
      if (task.hint) {
        ctx.font = '9px Courier New'; ctx.fillStyle = 'rgba(255,217,61,0.5)';
        ctx.fillText(task.hint, panelX + 16, ty + 14);
      }
    }
  });
};

// ==================== 游戏结束 ====================
GAME.triggerGameOver = function(reason) {
  if (!GAME.running) return;
  GAME.running = false;
  GAME.stopMusic();
  document.getElementById('dialogBox').classList.remove('visible');
  document.getElementById('taskMiniGame').style.display = 'none';
  const end = document.getElementById('endScreen');
  const title = document.getElementById('endTitle');
  const summary = document.getElementById('endSummary');
  end.style.display = 'flex';
  if (reason === 'win') {
    title.textContent = '🎉 下班啦！';
    summary.innerHTML = `恭喜你撑到了18:00！<br>完成了 ${GAME.player.tasksDone} 项任务<br>最终血量：${Math.floor(GAME.player.hp)}<br>明天继续加油！`;
  } else {
    title.textContent = '😫 被骂惨了...';
    summary.innerHTML = `血量归零！赵经理把你骂了一顿...<br>完成了 ${GAME.player.tasksDone} 项任务<br>今天表现不太好哦~<br>要不要再试一次？`;
  }
};

// ==================== 启动 ====================
GAME.start = function() {
  document.getElementById('startScreen').style.display = 'none';
  GAME.running = true;
  GAME.init();
  GAME.startMusic();
  GAME.gameLoop();
};

window.game = GAME;
window.GAME = GAME;
console.log('[Game] Loaded successfully. Start button ready.');
