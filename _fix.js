const fs = require('fs');
const f = 'game.js';
let c = fs.readFileSync(f, 'utf8');

// 1. Fix closeTutorial - restart gameLoop
c = c.replace(
  /const _origCloseTutorial[\s\S]*?if \(!GAME\.running\) GAME\.running = true;/,
  `GAME.closeTutorial = function() {
  const ov = document.getElementById('tutorialOverlay');
  if (ov) ov.classList.remove('visible');
  GAME.tutorialShown = true;
  if (!GAME.running) { GAME.running = true; GAME.gameLoop(); }`
);

// 2. Fix render background drawImage - proper aspect ratio
const oldBg = `  const bgImg = imgCache['bg_desk'];
  if (bgImg && bgImg._ok) {
    ctx.save();
    ctx.globalAlpha = 1.0;
    ctx.drawImage(bgImg, 0, 0, GAME.MAP_W * GAME.TILE, GAME.MAP_H * GAME.TILE);
    ctx.restore();
  }`;

const newBg = `  const bgImg = imgCache['bg_desk'];
  if (bgImg && bgImg._ok) {
    ctx.save();
    ctx.globalAlpha = 1.0;
    const canvasW = GAME.MAP_W * GAME.TILE;
    const canvasH = GAME.MAP_H * GAME.TILE;
    const imgRatio = bgImg.width / bgImg.height;
    const canvasRatio = canvasW / canvasH;
    let sx, sy, sw, sh;
    if (imgRatio > canvasRatio) {
      sh = bgImg.height;
      sw = bgImg.height * canvasRatio;
      sx = (bgImg.width - sw) / 2;
      sy = 0;
    } else {
      sw = bgImg.width;
      sh = bgImg.width / canvasRatio;
      sx = 0;
      sy = (bgImg.height - sh) / 2;
    }
    ctx.drawImage(bgImg, sx, sy, sw, sh, 0, 0, canvasW, canvasH);
    ctx.restore();
  }`;

if (c.includes(oldBg)) {
  c = c.replace(oldBg, newBg);
  console.log('Fixed background drawImage');
} else {
  console.log('WARNING: old bg code not found, trying partial match...');
  const partial = /ctx\.drawImage\(bgImg, 0, 0, GAME\.MAP_W \* GAME\.TILE, GAME\.MAP_H \* GAME\.TILE\)/;
  if (partial.test(c)) {
    c = c.replace(partial, `(function(){
    const canvasW = GAME.MAP_W * GAME.TILE;
    const canvasH = GAME.MAP_H * GAME.TILE;
    const imgRatio = bgImg.width / bgImg.height;
    const canvasRatio = canvasW / canvasH;
    let sx, sy, sw, sh;
    if (imgRatio > canvasRatio) {
      sh = bgImg.height; sw = bgImg.height * canvasRatio;
      sx = (bgImg.width - sw) / 2; sy = 0;
    } else {
      sw = bgImg.width; sh = bgImg.width / canvasRatio;
      sx = 0; sy = (bgImg.height - sh) / 2;
    }
    ctx.drawImage(bgImg, sx, sy, sw, sh, 0, 0, canvasW, canvasH);
  })()`);
    console.log('Fixed background (partial)');
  }
}

fs.writeFileSync(f, c, 'utf8');
console.log('All fixes applied.');
