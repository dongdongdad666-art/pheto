import { mono, grain, line } from './art.js';
import { rolls } from './album.js';

const W = 1600, M = 96, inner = W - 2 * M, gutter = 56;
const serif = '"Songti SC", STSong, SimSun, serif';
const hand = 'STKaiti, KaiTi, "华文楷体", "Kaiti SC", serif';
const brush = '"STXingkai", "华文行楷", ' + hand;
const ink = '#31291f', soft = '#645342', red = '#ae3925', rule = '#b4a183';
const pair = n => String(n).padStart(2, '0');

function text(c, value, x, y, font, fill, width, align = 'left', tracking = 0) {
  c.save();
  c.font = font;
  c.fillStyle = fill;
  c.textAlign = align;
  c.textBaseline = 'middle';
  if ('letterSpacing' in c) c.letterSpacing = tracking + 'px';
  c.fillText(value, x, y, width);
  c.restore();
}

function paper(c, h) {
  // Tile the fine grain so a long album never needs a second full-size pixel array.
  const tile = document.createElement('canvas');
  tile.width = tile.height = 512;
  const t = tile.getContext('2d');
  t.fillStyle = '#f7efdc';
  t.fillRect(0, 0, 512, 512);
  grain(t, 512, 512, 9, 66);
  c.fillStyle = c.createPattern(tile, 'repeat');
  c.fillRect(0, 0, W, h);
  const light = c.createLinearGradient(0, 0, W, 0);
  light.addColorStop(0, '#9354170b');
  light.addColorStop(.35, '#fffce617');
  light.addColorStop(.8, '#fff9ec12');
  light.addColorStop(1, '#a3621e09');
  c.fillStyle = light;
  c.fillRect(0, 0, W, h);
}

function processed(c, x, y) {
  c.save();
  c.translate(x, y);
  c.rotate(-.16);
  c.globalAlpha = .76;
  c.lineWidth = 5;
  c.strokeStyle = red;
  c.strokeRect(-156, -53, 312, 106);
  c.lineWidth = 1.8;
  c.strokeRect(-148, -45, 296, 90);
  text(c, '已冲印', 3, -12, 'bold 43px ' + serif, red, 270, 'center', 16);
  text(c, '七号暗房 · 私人留念', 2, 24, 'bold 19px ' + serif, red, 260, 'center', 3);
  c.restore();
}

function masthead(c, count) {
  text(c, '七号暗房', M, 85, 'bold 44px ' + serif, ink, 320, 'left', 9);
  const info = '35 毫米胶片　/　共 ' + count + ' 张';
  text(c, info, W - M, 88, 'bold 28px ' + serif, soft, 520, 'right', 2);
  line(c, M, 137, W - M, 137, ink, 2.4);
  text(c, '等它显影', M - 6, 246, '149px ' + brush, ink, 970, 'left', 11);
  text(c, '四卷胶片里的我们', M + 3, 363, '47px ' + hand, soft, 1040, 'left', 6);
  processed(c, W - M - 168, 277);
}

function notes(c, note, size, width) {
  c.font = size + 'px ' + hand;
  const lines = [];
  for (let rest of String(note || '').split(/\r\n?|\n/)) {
    while (c.measureText(rest).width > width) {
      const target = rest.length / Math.ceil(c.measureText(rest).width / width);
      let cut = 1, score = Infinity;
      for (let i = 1; i < rest.length; i++) {
        if (c.measureText(rest.slice(0, i)).width > width) break;
        if ('，、。！？；：”’）…'.includes(rest[i]) || '“‘（'.includes(rest[i-1])) continue;
        const overflow = Math.max(0, c.measureText(rest.slice(i)).width - width);
        const penalty = Math.abs(i - target) + overflow / size * 6 -
          ('。！？'.includes(rest[i-1]) ? 6 : '，、；'.includes(rest[i-1]) ? 4 : 0);
        if (penalty < score) { score = penalty; cut = i; }
      }
      lines.push(rest.slice(0, cut));
      rest = rest.slice(cut);
    }
    lines.push(rest);
  }
  return lines;
}

function layout(c, selected) {
  const rows = [];
  let y = 448, j = 0;
  while (j < selected.length) {
    const full = j === 0 && selected.length % 2 === 1;
    const count = full ? 1 : 2;
    const w = full ? inner : (inner - gutter) / 2;
    const h = Math.round(w * 274 / 227);
    const pitch = full ? 79 : 55;
    const noteY = y + h + (full ? 227 : 167);
    const cells = selected.slice(j, j + count).map((photo, col) => ({
      photo, n: j + col + 1, x: M + (w + gutter) * col,
      lines: notes(c, photo.note, full ? 55 : 37, w - 12)
    }));
    const tallest = Math.max(...cells.map(item => item.lines.length));
    const bottom = noteY + (tallest - 1) * pitch + (full ? 81 : 62);
    rows.push({ full, y, w, h, pitch, noteY, bottom, cells });
    y = bottom + (full ? 60 : 48);
    j += count;
  }
  return { rows, height: rows[rows.length - 1].bottom + 145 };
}

function caption(c, row, cell) {
  const { full, y, w, h, pitch, noteY } = row;
  const { n, photo, x, lines } = cell;
  const mid = y + h + (full ? 51 : 37);
  const source = (rolls[Math.floor(photo.id / 24)]?.[1] || '相片') + '  ·  第 ' + pair((photo.id ?? n - 1)%24+1) + ' 张';
  text(c, source, x, mid, 'bold ' + (full ? 35 : 26) + 'px ' + serif, red, w * .58,'left',1.5);
  text(c, photo.date, x + w, mid, 'bold ' + (full ? 33 : 24) + 'px ' + mono,
    soft, w * .4, 'right', 1);
  text(c, photo.title, x, mid + (full ? 86 : 63), (full ? '80px ' : '57px ') + brush, ink, w - 2, 'left', 3);
  lines.forEach((str, index) => {
    text(c, str, x, noteY + pitch * index, (full ? '55px ' : '37px ') + hand, ink, w);
  });
}

function footer(c, y, selected) {
  const dates = selected.map(photo => photo.date).sort();
  const first = dates[0], last = dates[dates.length - 1];
  const period = first === last ? first : first + '  —  ' + last;
  text(c, '七号暗房 · 私人相册', M, y + 66, 'bold 29px ' + serif, red, 422, 'left', 3);
  text(c, period, W - M, y + 66, 'bold 26px ' + mono, soft, 522, 'right', .8);
  // One small film gate per print, punched top and bottom.
  const step = 29, start = (W - selected.length * step) / 2;
  for (let i = 0; i < selected.length; i++) {
    const x = start + i * step;
    c.fillStyle = i === 0 ? red : '#816b52';
    c.fillRect(x, y + 51, step - 2, 28);
    c.fillStyle = '#f7efdc';
    c.fillRect(x + 4, y + 58, 19, 14);
    for (let j = 0; j < 3; j++) {
      c.fillRect(x + 3 + j * 8, y + 53, 5, 3);
      c.fillRect(x + 3 + j * 8, y + 74, 5, 3);
    }
  }
}

function download(url, count) {
  const a = document.createElement('a');
  a.download = '七号暗房 - 等它显影 - 共' + count + '张.jpg';
  a.href = url;
  document.body.appendChild(a);
  a.click();
  a.remove();
  if (url.startsWith('blob:')) setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export function saveAlbum(ids, photos) {
  if (!ids.length) return;
  const selected = ids.map(id => photos[id]);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  const c = canvas.getContext('2d', { alpha: false });
  const { rows, height } = layout(c, selected);
  canvas.height = height;
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  paper(c, height);
  masthead(c, selected.length);
  for (const row of rows) {
    for (const cell of row.cells) {
      c.drawImage(cell.photo.image, cell.x, row.y, row.w, row.h);
      c.lineWidth = 2;
      c.strokeStyle = '#3421093d';
      c.strokeRect(cell.x + 1, row.y + 1, row.w - 2, row.h - 2);
      caption(c, row, cell);
    }
    line(c, M, row.bottom, W - M, row.bottom, row === rows[rows.length - 1] ? ink : rule, 2);
  }
  footer(c, height - 145, selected);
  const send = blob => download(blob ? URL.createObjectURL(blob) :
    canvas.toDataURL('image/jpeg', .95), selected.length);
  if (canvas.toBlob) canvas.toBlob(send, 'image/jpeg', .95);
  else send();
}
