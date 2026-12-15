/**
 * SlideFlow AI — Client-Side Export Service (₹0 Budget)
 *
 * Real working exports today:
 *   1. JSON Project Backup (for saving/sharing/re-importing)
 *   2. 1280×720 PNG Slide Frame Export (via HTML5 Canvas)
 *   3. Standalone HTML Interactive Presentation Export (opens offline in any browser)
 *
 * Note: Server-side MP4 video rendering with mixed audio is planned for Phase 2.
 */

import { THEMES } from '../data/templates.js';
import { downloadBlob, escapeHtml, slugify } from '../utils/helpers.js';

export function exportProjectJson(project) {
  const payload = JSON.stringify(project, null, 2);
  const blob = new Blob([payload], { type: 'application/json' });
  downloadBlob(blob, `${slugify(project.title)}.slideflow.json`);
}

function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 4) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  let line = '';
  let currentY = y;
  let lineCount = 0;

  for (let i = 0; i < words.length; i += 1) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, currentY);
      line = words[i];
      currentY += lineHeight;
      lineCount += 1;
      if (lineCount >= maxLines - 1) {
        const rest = words.slice(i + 1).join(' ');
        if (rest) {
          line = `${line.slice(0, 48)}…`;
        }
        break;
      }
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currentY);
    currentY += lineHeight;
  }
  return currentY;
}

export function exportSlidePng(slide, themeId = 'royal', projectTitle = 'slide', slideNumber = 1) {
  const width = 1280;
  const height = 720;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const theme = THEMES[themeId] || THEMES.royal;

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, theme.bgFlat || '#FFFFFF');
  grad.addColorStop(1, theme.bgFlat2 || '#EFF6FF');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle decorative orb
  ctx.save();
  ctx.globalAlpha = 0.1;
  ctx.fillStyle = theme.accent;
  ctx.beginPath();
  ctx.arc(width * 0.94, height * 0.08, 280, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const centered = slide.align === 'center' || slide.layout === 'center' || slide.layout === 'quote';
  const startX = centered ? width / 2 : 96;
  const maxWidth = centered ? 920 : 1040;
  ctx.textAlign = centered ? 'center' : 'left';
  ctx.textBaseline = 'top';

  let cursorY = 135;

  // Accent bar
  ctx.fillStyle = theme.accent;
  const barX = centered ? width / 2 - 28 : 96;
  ctx.beginPath();
  ctx.roundRect(barX, cursorY, 56, 6, 3);
  ctx.fill();
  cursorY += 30;

  // Kicker
  if (slide.kicker) {
    ctx.fillStyle = theme.accent;
    ctx.font = '700 22px system-ui, -apple-system, sans-serif';
    ctx.fillText(slide.kicker.toUpperCase(), startX, cursorY);
    cursorY += 44;
  }

  // Title
  ctx.fillStyle = theme.heading;
  ctx.font = '800 56px system-ui, -apple-system, sans-serif';
  cursorY = wrapCanvasText(ctx, slide.title || 'Untitled Slide', startX, cursorY, maxWidth, 68, 3);
  cursorY += 16;

  // Subtitle
  if (slide.subtitle) {
    ctx.fillStyle = theme.body;
    ctx.font = '400 28px system-ui, -apple-system, sans-serif';
    cursorY = wrapCanvasText(ctx, slide.subtitle, startX, cursorY, maxWidth, 40, 3);
    cursorY += 20;
  }

  // Bullets
  if (slide.bullets && slide.bullets.length && slide.layout !== 'stats' && slide.layout !== 'two-col') {
    ctx.textAlign = 'left';
    ctx.font = '500 25px system-ui, -apple-system, sans-serif';
    slide.bullets.slice(0, 4).forEach((b) => {
      const bx = centered ? 220 : 96;
      ctx.fillStyle = theme.accent;
      ctx.beginPath();
      ctx.arc(bx + 8, cursorY + 14, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = theme.body;
      cursorY = wrapCanvasText(ctx, b, bx + 28, cursorY, 920, 36, 2) + 8;
    });
  }

  // Stats
  if (slide.layout === 'stats' && Array.isArray(slide.stats) && slide.stats.length) {
    const gap = 28;
    const cardW = (1088 - gap * 2) / 3;
    const cardY = Math.max(cursorY + 20, 420);
    slide.stats.slice(0, 3).forEach((st, idx) => {
      const x = 96 + idx * (cardW + gap);
      ctx.fillStyle = theme.dark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.88)';
      ctx.strokeStyle = 'rgba(15,23,42,0.08)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, cardY, cardW, 150, 18);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = theme.accent;
      ctx.font = '800 44px system-ui, -apple-system, sans-serif';
      ctx.fillText(String(st.value || '—'), x + cardW / 2, cardY + 34);

      ctx.fillStyle = theme.body;
      ctx.font = '500 20px system-ui, -apple-system, sans-serif';
      ctx.fillText(String(st.label || ''), x + cardW / 2, cardY + 96);
    });
  }

  // Two-column
  if (slide.layout === 'two-col') {
    const gap = 36;
    const cardW = (1088 - gap) / 2;
    const cardY = Math.max(cursorY + 12, 390);
    const cols = [
      { t: slide.colLeftTitle || 'Column 1', b: slide.colLeftBody || '' },
      { t: slide.colRightTitle || 'Column 2', b: slide.colRightBody || '' },
    ];
    cols.forEach((col, idx) => {
      const x = 96 + idx * (cardW + gap);
      ctx.fillStyle = theme.dark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.88)';
      ctx.beginPath();
      ctx.roundRect(x, cardY, cardW, 200, 18);
      ctx.fill();
      ctx.textAlign = 'left';
      ctx.fillStyle = theme.heading;
      ctx.font = '700 26px system-ui, -apple-system, sans-serif';
      ctx.fillText(col.t, x + 28, cardY + 30);
      ctx.fillStyle = theme.body;
      ctx.font = '400 21px system-ui, -apple-system, sans-serif';
      wrapCanvasText(ctx, col.b, x + 28, cardY + 76, cardW - 56, 30, 4);
    });
  }

  // Footer
  ctx.textAlign = 'left';
  ctx.fillStyle = theme.body;
  ctx.globalAlpha = 0.65;
  ctx.font = '500 18px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${projectTitle} · SlideFlow AI`, 96, height - 56);
  ctx.textAlign = 'right';
  ctx.fillText(`Slide ${slideNumber}`, width - 96, height - 56);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (blob) {
        downloadBlob(blob, `${slugify(projectTitle)}-slide-${slideNumber}.png`);
        resolve(true);
      } else {
        resolve(false);
      }
    }, 'image/png');
  });
}

export function exportStandaloneHtml(project) {
  const theme = THEMES[project.theme] || THEMES.royal;
  const serialized = JSON.stringify(project.slides).replace(/</g, '\\u003c');
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escapeHtml(project.title)} — SlideFlow AI</title>
<style>
  *{box-sizing:border-box}
  body{margin:0;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;font-family:system-ui,-apple-system,sans-serif;background:#0F172A;color:#FFF}
  .stage{width:min(100%,1040px);aspect-ratio:16/9;border-radius:16px;overflow:hidden;background:${theme.bg};color:${theme.heading};padding:7% 8%;display:flex;flex-direction:column;justify-content:center;box-shadow:0 24px 60px rgba(0,0,0,.4);position:relative}
  .kicker{font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:.1em;color:${theme.accent};margin-bottom:10px}
  h1{font-size:clamp(22px,4vw,46px);margin:0 0 14px;line-height:1.12;color:${theme.heading}}
  p{font-size:clamp(14px,2vw,22px);margin:0;line-height:1.5;color:${theme.body};max-width:780px}
  ul{margin:18px 0 0;padding-left:20px;font-size:clamp(13px,1.7vw,19px);color:${theme.body};line-height:1.6}
  .cols{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:20px}
  .box{padding:18px;border-radius:12px;background:rgba(255,255,255,.78);color:#1F2937}
  .stats{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-top:22px}
  .stat{padding:18px;border-radius:12px;background:rgba(255,255,255,.82);text-align:center}
  .stat strong{display:block;font-size:clamp(20px,3vw,34px);color:${theme.accent}}
  .stat span{font-size:13px;color:#4B5563}
  .controls{display:flex;align-items:center;gap:12px}
  button{padding:9px 18px;border-radius:10px;border:1px solid rgba(255,255,255,.25);background:#2563EB;color:#fff;font-weight:600;cursor:pointer}
  button:disabled{opacity:.45;cursor:not-allowed}
</style>
</head>
<body>
  <div id="stage" class="stage"></div>
  <div class="controls">
    <button id="prev">← Previous</button>
    <button id="play">▶ Auto-Play</button>
    <span id="counter">1 / ${project.slides.length}</span>
    <button id="next">Next →</button>
  </div>
<script>
const slides = ${serialized};
let idx = 0, timer = null;
const stage = document.getElementById('stage');
const counter = document.getElementById('counter');
const prev = document.getElementById('prev');
const next = document.getElementById('next');
const play = document.getElementById('play');
function esc(s){return String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function render(){
  const s = slides[idx];
  let html = '';
  if(s.kicker) html += '<div class="kicker">'+esc(s.kicker)+'</div>';
  html += '<h1>'+esc(s.title)+'</h1>';
  if(s.subtitle) html += '<p>'+esc(s.subtitle)+'</p>';
  if(s.layout==='stats' && s.stats?.length){
    html += '<div class="stats">'+s.stats.map(st=>'<div class="stat"><strong>'+esc(st.value)+'</strong><span>'+esc(st.label)+'</span></div>').join('')+'</div>';
  } else if(s.layout==='two-col'){
    html += '<div class="cols"><div class="box"><strong>'+esc(s.colLeftTitle)+'</strong><p>'+esc(s.colLeftBody)+'</p></div><div class="box"><strong>'+esc(s.colRightTitle)+'</strong><p>'+esc(s.colRightBody)+'</p></div></div>';
  } else if(s.bullets?.length){
    html += '<ul>'+s.bullets.map(b=>'<li>'+esc(b)+'</li>').join('')+'</ul>';
  }
  stage.innerHTML = html;
  stage.style.textAlign = (s.align==='center'||s.layout==='center'||s.layout==='quote')?'center':'left';
  stage.style.alignItems = (s.align==='center'||s.layout==='center'||s.layout==='quote')?'center':'flex-start';
  counter.textContent = (idx+1)+' / '+slides.length;
  prev.disabled = idx === 0;
  next.disabled = idx === slides.length - 1;
}
prev.onclick=()=>{if(idx>0){idx--;render();}};
next.onclick=()=>{if(idx<slides.length-1){idx++;render();}};
play.onclick=()=>{
  if(timer){clearInterval(timer);timer=null;play.textContent='▶ Auto-Play';return;}
  play.textContent='⏸ Pause';
  timer=setInterval(()=>{idx=(idx+1)%slides.length;render();}, ${(project.defaultDuration || 4) * 1000});
};
document.addEventListener('keydown',e=>{
  if(e.key==='ArrowRight'&&idx<slides.length-1){idx++;render();}
  if(e.key==='ArrowLeft'&&idx>0){idx--;render();}
});
render();
</script>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html' });
  downloadBlob(blob, `${slugify(project.title)}.html`);
}
