// Short, locally synthesized foley. A single source plays each complete gesture.
let context, output;
const buffers = new Map(), lastPlay = new Map();
const sr = 32000, tau = Math.PI * 2;
const rand = (a, b) => a + (b - a) * Math.random();

export async function unlock() {
  try {
    if (!context || context.state === 'closed') {
      const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!Audio) return false;
      context = new Audio();
      output = context.createGain();
      output.gain.value = .84;
      output.connect(context.destination);
      lastPlay.clear();
    }
    if (context.state !== 'running') await context.resume();
    return context.state === 'running';
  } catch {
    return false;
  }
}

// Duration, maximum peak, minimum retrigger interval.
const specs = {
  paper: [.61, .223, .14], click: [.138, .15, .048],
  clip: [.267, .209, .067], gear: [.302, .186, .096],
  water: [.55, .203, .135], camera: [.394, .276, .24],
  switch: [.447, .204, .13], wind: [.738, .212, .32],
  pen: [.318, .135, .183], slide: [.403, .182, .12]
};

function render(name) {
  const [seconds, level] = specs[name];
  const n = Math.ceil(sr * seconds), dry = new Float32Array(n);
  // Damped impact modes. A fast frequency bend models the air pocket in a drop.
  function ring(time, hz, endHz, decay, amp, attack = .00064) {
    const start = Math.floor(time * sr), end = Math.min(n, start + Math.ceil(decay * 7 * sr));
    const release = Math.exp(-1 / (decay * sr)), bend = Math.exp(-1 / (decay * .69 * sr));
    let phase = 0, amplitude = amp, delta = (hz - endHz) * tau / sr;
    const freq = endHz * tau / sr;
    for (let i = start; i < end; ++i) {
      phase += freq + delta;
      delta *= bend;
      dry[i] += amplitude * Math.sin(phase) * Math.min(1, (i - start) / (attack * sr));
      amplitude *= release;
    }
  }

  // Friction pressure rises and falls independently of the grain of the surface.
  function rub(time, length, lo, hi, amp, rise = .23, texture = .24) {
    const start = Math.floor(sr * time), count = Math.ceil(sr * length);
    const low = 1 - Math.exp(-tau * lo / sr), high = 1 - Math.exp(-tau * hi / sr);
    const peak = Math.max(1, rise * count);
    let lp = 0, hp = 0, grain = 1, target = 1;
    for (let j = 0; j < count && j + start < n; ++j) {
      if (j % 67 === 0) target = rand(1 - texture, 1 + texture);
      grain += (target - grain) * .05;
      const pressure = j < peak ? j / peak : 1 - (j - peak) / (count - peak);
      lp += (Math.random() * 2 - 1 - lp) * high;
      hp += (lp - hp) * low;
      dry[start + j] += (lp - hp) * amp * pressure * (2 - pressure) * grain;
    }
  }

  function tap(time, hz, amp, decay, edge) {
    const f = hz * rand(.959, 1.041);
    rub(time, .005 + .012 * decay / .02, 640, edge, amp * .83, .055);
    ring(time, f * 1.1, f, decay, amp * .54);
    ring(time, f * 2.42, f * 2.39, decay * .81, amp * .24);
    ring(time + .0006, f * 3.78, f * 3.71, decay * .47, amp * .121);
  }

  switch (name) {
    case 'paper':
      rub(0, .24, 470, 2410, .36, .62);
      rub(.089, .347, 1230, 7730, .32, .21, .67);
      rub(.17, .262, 134, 934, .85, .42);
      for (let i = 0; i < 19; i++)
        rub(rand(.085, .381), rand(.009, .037), 890, rand(3000, 7600), rand(.1, .32), .12);
      rub(.37, .143, 650, 3710, .36, .18);
      tap(.392, 172, .271, .024, 2710);
      break;
    case 'click':
      tap(0, 756, .41, .008, 5200);
      tap(.012, 318, .79, .012, 3450);
      tap(.046, 532, .28, .009, 3960);
      break;
    case 'clip':
      rub(0, .082, 1200, 4860, .115, .68);
      ring(.015, 1640, 1170, .024, .077);
      tap(.077, 612, .83, .015, 6990);
      tap(.084, 340, .56, .018, 3640);
      ring(.082, 2708, 2708, .027, .089);
      tap(.115, 725, .14, .009, 4200);
      break;
    case 'gear':
      rub(.006, .199, 490, 2140, .31, .33);
      for (const [i, t] of [0, .046, .077, .107, .143, .197].entries()) {
        tap(t, 638, i === 5 ? .84 : rand(.37, .57), .009, 4750);
        tap(t + .009, 1077, .19, .005, 6410);
      }
      ring(.193, 238, 200, .016, .263);
      break;
    case 'water':
      rub(0, .106, 95, 1050, .59, .135);
      rub(.011, .21, 1470, 6625, .099, .14);
      ring(.012, 374, 622, .035, .41, .003);
      ring(.033, 771, 1480, .023, .248, .0026);
      ring(.09, 1360, 2088, .012, .058, .0014);
      rub(.085, .397, 186, 1090, .235, .19, .89);
      for (let i = 0; i < 11; ++i) {
        const f = rand(520, 1830);
        ring(rand(.068, .365), f, f * 1.63, rand(.004, .012), rand(.009, .028));
      }
      break;
    case 'camera':
      tap(.001, 1080, .25, .009, 5810);
      tap(.02, 463, .66, .024, 7140);
      tap(.026, 201, .91, .023, 3170);
      rub(.032, .097, 740, 4645, .46, .24);
      ring(.021, 2718, 2677, .025, .114);
      tap(.105, 713, .78, .014, 5710);
      tap(.115, 271, 1, .022, 3640);
      tap(.131, 917, .35, .011, 5750);
      ring(.122, 1451, 1437, .044, .074);
      tap(.176, 678, .19, .009, 4360);
      break;
    case 'switch':
      tap(0, 445, .38, .011, 3310);
      tap(.038, 568, .77, .012, 4870);
      tap(.044, 186, 1, .023, 2260);
      tap(.079, 727, .205, .012, 4570);
      ring(.068, 102, 100, .076, .081, .017);
      rub(.075, .255, 68, 564, .116, .22);
      break;
    case 'wind':
      tap(0, 320, .57, .017, 4370);
      rub(.01, .532, 560, 2540, .268, .41, .49);
      for (let j = 0; j < 21; j++) {
        const s = j / 20;
        const time = .024 + .487 * (.5 + Math.asin(2 * s - 1) / Math.PI);
        tap(time, 871, rand(.26, .49), .0062, 5740);
        ring(time + .004, 364, 319, .008, .088);
      }
      tap(.537, 297, .777, .019, 3820);
      tap(.56, 648, .43, .011, 5370);
      rub(.573, .082, 1270, 5200, .125);
      break;
    case 'pen':
      for (const t of [.002, .079, .136, .226]) {
        const length = rand(.042, .078);
        rub(t, length, 1570, rand(3820, 7250), .257, rand(.18, .69), .89);
        rub(t, length, 320, 1658, .18, .33, .81);
        ring(t, 815, 718, .011, .027);
      }
      break;
    case 'slide':
      rub(0, .312, 146, 1060, .41, .38);
      rub(.012, .264, 1220, 4720, .214, .58, .43);
      rub(.058, .182, 3200, 7150, .05, .61);
      rub(.269, .067, 518, 2180, .38, .13);
      tap(.302, 207, .21, .011, 2380);
      break;
  }

  // Low-level early reflections, with a slightly different path to each ear.
  const buffer = context.createBuffer(2, n, sr);
  let peak = .0001;
  for (let side = 0; side < 2; side++) {
    const out = buffer.getChannelData(side);
    const a = side ? 241 : 193, b = side ? 421 : 495, d = side ? 819 : 753;
    let room = 0;
    for (let i = 0; i < n; ++i) {
      const echoes = .147 * (dry[i - a] || 0) - .104 * (dry[i - b] || 0)
        + .075 * (dry[i - d] || 0) + .043 * (dry[i - b - d] || 0);
      room += (echoes - room) * .53;
      out[i] = (dry[i] + room) * Math.min(1, (n - 1 - i) / 235);
      peak = Math.max(peak, Math.abs(out[i]));
    }
  }
  for (let side = 0; side < 2; side++) {
    const channel = buffer.getChannelData(side);
    for (let i = 0; i < n; ++i) channel[i] *= level / peak;
  }
  return buffer;
}

export function sfx(name) {
  if (!Object.prototype.hasOwnProperty.call(specs, name)) return;
  if (!context || context.state !== 'running') {
    unlock().then(ready => { if (ready && context.state === 'running') play(name); });
    return;
  }
  play(name);
}

function play(name) {
  const now = context.currentTime;
  if (now - (lastPlay.get(name) ?? -Infinity) < specs[name][2]) return;
  lastPlay.set(name, now);
  if (!buffers.has(name)) buffers.set(name, render(name));
  const source = context.createBufferSource();
  source.buffer = buffers.get(name);
  source.playbackRate.value = rand(.953, 1.044);
  source.connect(output);
  source.onended = () => source.disconnect();
  source.start();
}
