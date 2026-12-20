(() => {
  const SIZE = 720;
  const $ = (id) => document.getElementById(id);

  const els = {
    canvas: $('loomCanvas'),
    frame: $('canvasFrame'),
    divider: $('splitDivider'),
    statusPill: $('statusPill'),
    btnWeaveToggle: $('btnWeaveToggle'),
    btnInstantWeave: $('btnInstantWeave'),
    btnExportPng: $('btnExportPng'),
    btnNewSeed: $('btnNewSeed'),
    splitSlider: $('splitSlider'),
    splitReadout: $('splitReadout'),
    toggleLabels: $('toggleLabels'),
    chipSelect: $('chipSelect'),
    chipBlurb: $('chipBlurb'),
    paletteGrid: $('paletteGrid'),
    weaveSelect: $('weaveSelect'),
    densitySlider: $('densitySlider'),
    densityReadout: $('densityReadout'),
    slubSlider: $('slubSlider'),
    slubReadout: $('slubReadout'),
    speedSlider: $('speedSlider'),
    speedReadout: $('speedReadout'),
    inspComponent: $('inspComponent'),
    inspLayer: $('inspLayer'),
    inspThread: $('inspThread'),
    inspProgress: $('inspProgress'),
    saveForm: $('saveForm'),
    tapestryName: $('tapestryName'),
    savedList: $('savedList'),
    splitPills: [...document.querySelectorAll('[data-split]')],
    layerChecks: [...document.querySelectorAll('[data-layer]')],
  };

  const ctx = els.canvas.getContext('2d');
  const dieBuf = document.createElement('canvas');
  dieBuf.width = SIZE;
  dieBuf.height = SIZE;
  const dieCtx = dieBuf.getContext('2d');

  const loomBuf = document.createElement('canvas');
  loomBuf.width = SIZE;
  loomBuf.height = SIZE;
  const loomCtx = loomBuf.getContext('2d');

  const LAYER_NAMES = {
    substrate: 'SiO2 Oxide Substrate',
    ndiff: 'N-Diffusion Isolation Tub',
    pbase: 'P-Base / Diffused Resistor',
    emitter: 'N+ Emitter / Contact Window',
    metal: 'Aluminum Interconnect',
    pads: 'Aluminum Bond Pad',
  };

  const CHIPS = {
    lm100: {
      name: '1967 LM100 Regulator',
      blurb: 'Bob Widlar\'s 1967 voltage regulator — the iconic silicon die woven in hand-dyed wool by Diné master weaver Marilou Schultz.',
    },
    ne555: {
      name: '1971 NE555 Timer',
      blurb: 'Hans Camenzind\'s classic timer IC featuring its signature 3x5k-ohm serpentine resistor divider, dual comparators, and discharge stage.',
    },
    ua741: {
      name: '1968 uA741 Op-Amp',
      blurb: 'Dave Fullagar\'s internally compensated operational amplifier anchored by a prominent 30pF on-chip MOS compensation capacitor.',
    },
    procedural: {
      name: 'Procedural Analog Die',
      blurb: 'Seeded algorithmic analog IC generator with isolation tubs, NPN transistor cells, serpentine resistors, and Manhattan aluminum routing.',
    },
  };

  const PALETTES = {
    schultz: {
      name: 'Schultz Diné Oxide',
      die: { substrate: '#8b6d43', ndiff: '#49736b', pbase: '#9d3f34', emitter: '#31496b', metal: '#d9d3c3', pads: '#f0dfad' },
      wool: { substrate: '#b9894c', ndiff: '#3f766d', pbase: '#a8332a', emitter: '#263a5c', metal: '#dfd8c8', pads: '#f2e4bd' },
      yarns: { substrate: 'Rabbitbrush Ochre', ndiff: 'Juniper Turquoise', pbase: 'Cochineal Red', emitter: 'Indigo Slate', metal: 'Natural Silver Wool', pads: 'Unbleached Cream' },
    },
    oxide: {
      name: '1967 Thin-Film SiO2',
      die: { substrate: '#5c416e', ndiff: '#31767d', pbase: '#b84a6a', emitter: '#d99b38', metal: '#cfd8e3', pads: '#f2f5f9' },
      wool: { substrate: '#694a7d', ndiff: '#2e7e86', pbase: '#bf4b6d', emitter: '#d89a36', metal: '#d2dae3', pads: '#eef2f7' },
      yarns: { substrate: 'Amethyst Oxide', ndiff: 'Patina Teal', pbase: 'Magenta Film', emitter: 'Amber Interference', metal: 'Alum Heather', pads: 'Chalk White' },
    },
    mesa: {
      name: 'Two Grey Hills',
      die: { substrate: '#4c4641', ndiff: '#7b6c5e', pbase: '#2a2625', emitter: '#9a4f38', metal: '#d4cabd', pads: '#efe8dd' },
      wool: { substrate: '#544d46', ndiff: '#877666', pbase: '#24201f', emitter: '#a25038', metal: '#d8cfc2', pads: '#f2ece1' },
      yarns: { substrate: 'Charcoal Fleece', ndiff: 'Desert Taupe', pbase: 'Obsidian Black', emitter: 'Red Mesa Clay', metal: 'Carded Oat', pads: 'Ivory Fleece' },
    },
    cobalt: {
      name: 'Indigo Photomask',
      die: { substrate: '#1f2e4c', ndiff: '#2e5d7d', pbase: '#3b8d99', emitter: '#c97b4b', metal: '#c9d7e6', pads: '#f2e8cf' },
      wool: { substrate: '#233559', ndiff: '#316587', pbase: '#4097a3', emitter: '#cf7d4a', metal: '#cedbe8', pads: '#f5ebd4' },
      yarns: { substrate: 'Deep Indigo', ndiff: 'Cerulean Dye', pbase: 'Turquoise Wash', emitter: 'Copper Canyon', metal: 'Mist Blue', pads: 'Warm Pearl' },
    },
  };

  const state = {
    chip: 'lm100',
    seed: 1967,
    palette: 'schultz',
    weave: 'interlock',
    density: 84,
    slub: 60,
    speed: 2,
    split: 50,
    showLabels: true,
    layers: { substrate: true, ndiff: true, pbase: true, emitter: true, metal: true, pads: true },
    weaving: true,
    wovenRows: 0,
    rowAcc: 0,
    regions: [],
    grid: [],
    draggingSplit: false,
    hoverCell: null,
  };

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hexToRgb(hex) {
    const v = parseInt(hex.slice(1), 16);
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  }

  function shadeRgb([r, g, b], delta) {
    const c = (n) => Math.max(0, Math.min(255, Math.round(n)));
    return `rgb(${c(r + delta)},${c(g + delta)},${c(b + delta)})`;
  }

  function addPadRing(regions, names) {
    const coords = [
      [0.06, 0.06], [0.45, 0.055], [0.84, 0.06],
      [0.845, 0.45], [0.84, 0.84], [0.45, 0.845],
      [0.06, 0.84], [0.055, 0.45],
    ];
    coords.forEach(([x, y], i) => {
      regions.push({ layer: 'pads', kind: 'pad', label: names[i] || `PAD ${i + 1}`, x, y, w: 0.1, h: 0.1 });
    });
  }

  function addTransistor(regions, label, x, y, w, h, fingers = 2) {
    regions.push({ layer: 'ndiff', kind: 'tub', label: `${label} Collector Tub`, x, y, w, h });
    regions.push({ layer: 'pbase', kind: 'base', label: `${label} P-Base`, x: x + w * 0.14, y: y + h * 0.16, w: w * 0.72, h: h * 0.68 });
    const fw = (w * 0.52) / fingers;
    for (let i = 0; i < fingers; i++) {
      regions.push({
        layer: 'emitter', kind: 'emitter', label: `${label} N+ Emitter`,
        x: x + w * 0.22 + i * fw * 1.08, y: y + h * 0.28, w: fw * 0.72, h: h * 0.44,
      });
    }
  }

  function addSerpentine(regions, label, x, y, w, h, turns = 5) {
    regions.push({ layer: 'ndiff', kind: 'tub', label: `${label} Isolation`, x: x - 0.014, y: y - 0.014, w: w + 0.028, h: h + 0.028 });
    regions.push({ layer: 'pbase', kind: 'resistor', label, x, y, w, h, turns });
    regions.push({ layer: 'emitter', kind: 'via', label: `${label} Tap A`, x: x + 0.008, y: y + 0.008, w: 0.022, h: 0.022 });
    regions.push({ layer: 'emitter', kind: 'via', label: `${label} Tap B`, x: x + w - 0.03, y: y + h - 0.03, w: 0.022, h: 0.022 });
  }

  function addTrace(regions, label, pts, width = 0.022) {
    regions.push({ layer: 'metal', kind: 'trace', label, pts, width });
  }

  function buildChipRegions(chip, seed) {
    const r = [{ layer: 'substrate', kind: 'substrate', label: 'Silicon Oxide Die', x: 0, y: 0, w: 1, h: 1 }];
    if (chip === 'lm100') {
      addTransistor(r, 'Q16 Power Pass NPN', 0.19, 0.56, 0.28, 0.24, 4);
      addTransistor(r, 'Q1/Q2 Diff Amp', 0.2, 0.2, 0.21, 0.17, 2);
      addTransistor(r, 'Q6 Driver NPN', 0.44, 0.2, 0.17, 0.16, 2);
      addTransistor(r, 'Q10 Current Limit', 0.51, 0.62, 0.17, 0.17, 2);
      addSerpentine(r, 'R1-R4 Ref Ladder', 0.65, 0.21, 0.15, 0.34, 6);
      addSerpentine(r, 'R5-R8 Feedback Bank', 0.21, 0.41, 0.25, 0.11, 5);
      r.push({ layer: 'ndiff', kind: 'tub', label: 'D1 Zener Reference Tub', x: 0.5, y: 0.41, w: 0.11, h: 0.16 });
      r.push({ layer: 'pbase', kind: 'base', label: 'D1 Zener Anode', x: 0.52, y: 0.435, w: 0.07, h: 0.11 });
      r.push({ layer: 'emitter', kind: 'emitter', label: 'D1 Zener Cathode', x: 0.535, y: 0.46, w: 0.04, h: 0.06 });
      addTrace(r, 'VIN Power Rail', [[0.11, 0.11], [0.11, 0.28], [0.24, 0.28], [0.24, 0.64], [0.33, 0.64]], 0.024);
      addTrace(r, 'VOUT Bus', [[0.38, 0.72], [0.38, 0.88], [0.11, 0.88]], 0.028);
      addTrace(r, 'Ref Feedback Bus', [[0.5, 0.11], [0.5, 0.27], [0.71, 0.27], [0.71, 0.51], [0.56, 0.51]], 0.019);
      addTrace(r, 'Comp & Bias Rail', [[0.89, 0.11], [0.89, 0.33], [0.77, 0.33], [0.77, 0.69], [0.62, 0.69], [0.62, 0.89], [0.5, 0.89]], 0.02);
      addTrace(r, 'GND Return', [[0.89, 0.89], [0.72, 0.89], [0.72, 0.71], [0.89, 0.71], [0.89, 0.5]], 0.022);
      addPadRing(r, ['VIN', 'BOOST', 'COMP', 'CLIM', 'GND', 'FB', 'VOUT', 'REF']);
    } else if (chip === 'ne555') {
      addSerpentine(r, '3x 5k Divider Ladder', 0.2, 0.2, 0.16, 0.48, 9);
      addTransistor(r, 'Threshold Comp', 0.41, 0.2, 0.18, 0.16, 2);
      addTransistor(r, 'Trigger Comp', 0.63, 0.2, 0.17, 0.16, 2);
      addTransistor(r, 'SR Flip-Flop', 0.42, 0.41, 0.19, 0.16, 3);
      addTransistor(r, 'Q14 Discharge NPN', 0.64, 0.42, 0.16, 0.17, 2);
      addTransistor(r, 'Totem-Pole Output', 0.4, 0.62, 0.38, 0.18, 5);
      addSerpentine(r, 'Bias & Reset Bank', 0.2, 0.71, 0.16, 0.1, 4);
      addTrace(r, 'VCC Rail', [[0.11, 0.11], [0.5, 0.11], [0.5, 0.24], [0.72, 0.24], [0.72, 0.11], [0.89, 0.11]], 0.022);
      addTrace(r, 'Divider Tap Bus', [[0.28, 0.35], [0.47, 0.35], [0.47, 0.46], [0.71, 0.46]], 0.018);
      addTrace(r, 'Output Drive Rail', [[0.58, 0.71], [0.89, 0.71], [0.89, 0.89], [0.5, 0.89]], 0.026);
      addTrace(r, 'Trigger & GND', [[0.11, 0.5], [0.24, 0.5], [0.24, 0.88], [0.11, 0.88]], 0.021);
      addPadRing(r, ['VCC', 'RST', 'DIS', 'THR', 'OUT', 'CTRL', 'GND', 'TRIG']);
    } else if (chip === 'ua741') {
      r.push({ layer: 'ndiff', kind: 'tub', label: 'C1 30pF Comp Cap Tub', x: 0.49, y: 0.2, w: 0.3, h: 0.25 });
      r.push({ layer: 'pbase', kind: 'cap', label: 'C1 30pF Dielectric Plate', x: 0.52, y: 0.23, w: 0.24, h: 0.19 });
      r.push({ layer: 'metal', kind: 'capplate', label: 'C1 Top Aluminum Plate', x: 0.55, y: 0.26, w: 0.18, h: 0.13 });
      addTransistor(r, 'Q1/Q2 Input Diff Pair', 0.2, 0.2, 0.24, 0.19, 3);
      addTransistor(r, 'Q5/Q6 Active Mirror', 0.2, 0.43, 0.22, 0.15, 2);
      addSerpentine(r, 'R1-R5 Offset & Bias', 0.48, 0.49, 0.31, 0.12, 6);
      addTransistor(r, 'Q14/Q20 Class-AB Stage', 0.21, 0.62, 0.36, 0.18, 4);
      addTransistor(r, 'Q15 Short-Circuit Prot', 0.61, 0.64, 0.18, 0.16, 2);
      addTrace(r, 'V+ Supply Bus', [[0.5, 0.11], [0.89, 0.11], [0.89, 0.5], [0.69, 0.5]], 0.023);
      addTrace(r, 'Input Differential Bus', [[0.11, 0.11], [0.11, 0.3], [0.31, 0.3], [0.31, 0.5]], 0.019);
      addTrace(r, 'Miller Comp Trace', [[0.42, 0.32], [0.64, 0.32], [0.64, 0.69]], 0.02);
      addTrace(r, 'Output & V- Rail', [[0.38, 0.72], [0.38, 0.89], [0.89, 0.89], [0.11, 0.89], [0.11, 0.5]], 0.024);
      addPadRing(r, ['IN-', 'V+', 'NC', 'OUT', 'V-', 'OFF2', 'OFF1', 'IN+']);
    } else {
      const rnd = mulberry32(seed);
      const blocks = [
        [0.19, 0.19, 0.27, 0.25], [0.51, 0.19, 0.29, 0.24],
        [0.19, 0.49, 0.25, 0.31], [0.49, 0.48, 0.31, 0.31],
      ];
      blocks.forEach(([bx, by, bw, bh], i) => {
        const mode = rnd();
        if (mode < 0.55) {
          addTransistor(r, `Q${i + 1} Array Cell`, bx, by, bw, bh, 2 + Math.floor(rnd() * 3));
        } else if (mode < 0.85) {
          addSerpentine(r, `R${i + 1} Precision Bank`, bx + 0.02, by + 0.02, bw - 0.04, bh - 0.04, 4 + Math.floor(rnd() * 5));
        } else {
          r.push({ layer: 'ndiff', kind: 'tub', label: `C${i + 1} MOS Cap Tub`, x: bx, y: by, w: bw, h: bh });
          r.push({ layer: 'pbase', kind: 'cap', label: `C${i + 1} Oxide Plate`, x: bx + 0.03, y: by + 0.03, w: bw - 0.06, h: bh - 0.06 });
          r.push({ layer: 'metal', kind: 'capplate', label: `C${i + 1} Top Metal`, x: bx + 0.06, y: by + 0.06, w: bw - 0.12, h: bh - 0.12 });
        }
      });
      for (let t = 0; t < 5; t++) {
        const x1 = 0.11 + Math.floor(rnd() * 4) * 0.25;
        const y1 = 0.11 + Math.floor(rnd() * 4) * 0.25;
        const x2 = 0.11 + Math.floor(rnd() * 4) * 0.25;
        const y2 = 0.11 + Math.floor(rnd() * 4) * 0.25;
        addTrace(r, `Al Bus ${t + 1}`, [[x1, y1], [x2, y1], [x2, y2]], 0.018 + rnd() * 0.009);
      }
      addPadRing(r, ['VDD', 'CLK', 'BIAS', 'OUTA', 'VSS', 'OUTB', 'INA', 'INB']);
    }
    return r;
  }

  function drawSerpentinePath(g, reg, fill, border) {
    const x = reg.x * SIZE, y = reg.y * SIZE, w = reg.w * SIZE, h = reg.h * SIZE;
    const turns = reg.turns || 5;
    const horiz = w >= h;
    const step = (horiz ? w : h) / turns;
    g.save();
    g.strokeStyle = fill;
    g.lineWidth = Math.max(5, step * 0.56);
    g.lineCap = 'square';
    g.lineJoin = 'miter';
    g.beginPath();
    for (let i = 0; i < turns; i++) {
      if (horiz) {
        const cx = x + step * (i + 0.5);
        const yA = i % 2 === 0 ? y + step * 0.35 : y + h - step * 0.35;
        const yB = i % 2 === 0 ? y + h - step * 0.35 : y + step * 0.35;
        if (i === 0) g.moveTo(cx, yA); else g.lineTo(cx, yA);
        g.lineTo(cx, yB);
      } else {
        const cy = y + step * (i + 0.5);
        const xA = i % 2 === 0 ? x + step * 0.35 : x + w - step * 0.35;
        const xB = i % 2 === 0 ? x + w - step * 0.35 : x + step * 0.35;
        if (i === 0) g.moveTo(xA, cy); else g.lineTo(xA, cy);
        g.lineTo(xB, cy);
      }
    }
    g.stroke();
    g.strokeStyle = border;
    g.lineWidth = 1.5;
    g.stroke();
    g.restore();
  }

  function renderSiliconDie() {
    const pal = PALETTES[state.palette];
    const g = dieCtx;
    g.clearRect(0, 0, SIZE, SIZE);
    const subRgb = hexToRgb(pal.die.substrate);
    g.fillStyle = state.layers.substrate ? pal.die.substrate : '#181822';
    g.fillRect(0, 0, SIZE, SIZE);

    if (state.layers.substrate) {
      const grad = g.createLinearGradient(0, 0, SIZE, SIZE);
      grad.addColorStop(0, 'rgba(255,255,255,0.12)');
      grad.addColorStop(0.5, 'rgba(0,0,0,0)');
      grad.addColorStop(1, 'rgba(0,0,0,0.18)');
      g.fillStyle = grad;
      g.fillRect(0, 0, SIZE, SIZE);
      g.strokeStyle = shadeRgb(subRgb, 28);
      g.lineWidth = 4;
      g.strokeRect(14, 14, SIZE - 28, SIZE - 28);
    }

    const order = ['ndiff', 'pbase', 'emitter', 'metal', 'pads'];
    for (const layer of order) {
      if (!state.layers[layer]) continue;
      const col = pal.die[layer];
      const rgb = hexToRgb(col);
      for (const reg of state.regions) {
        if (reg.layer !== layer) continue;
        if (reg.kind === 'resistor') {
          drawSerpentinePath(g, reg, col, shadeRgb(rgb, -40));
        } else if (reg.kind === 'trace') {
          g.save();
          g.strokeStyle = shadeRgb(rgb, -48);
          g.lineWidth = reg.width * SIZE + 4;
          g.lineCap = 'square';
          g.lineJoin = 'miter';
          g.beginPath();
          reg.pts.forEach(([px, py], i) => (i === 0 ? g.moveTo(px * SIZE, py * SIZE) : g.lineTo(px * SIZE, py * SIZE)));
          g.stroke();
          g.strokeStyle = col;
          g.lineWidth = reg.width * SIZE;
          g.stroke();
          g.restore();
        } else {
          const x = reg.x * SIZE, y = reg.y * SIZE, w = reg.w * SIZE, h = reg.h * SIZE;
          g.fillStyle = col;
          g.fillRect(x, y, w, h);
          g.strokeStyle = shadeRgb(rgb, reg.kind === 'pad' ? -55 : -35);
          g.lineWidth = reg.kind === 'pad' ? 3 : 2;
          g.strokeRect(x, y, w, h);
          if (reg.kind === 'pad') {
            g.strokeStyle = 'rgba(255,255,255,0.5)';
            g.lineWidth = 1.5;
            g.strokeRect(x + 8, y + 8, w - 16, h - 16);
          }
        }
      }
    }

    if (state.showLabels) {
      g.save();
      g.font = '600 11px ui-monospace, SFMono-Regular, monospace';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      for (const reg of state.regions) {
        if (!state.layers[reg.layer]) continue;
        if (reg.kind === 'pad') {
          const cx = (reg.x + reg.w / 2) * SIZE, cy = (reg.y + reg.h / 2) * SIZE;
          g.fillStyle = '#1c1816';
          g.fillText(reg.label, cx, cy);
        } else if (reg.kind === 'tub' && reg.w >= 0.14) {
          const cx = (reg.x + reg.w / 2) * SIZE, cy = reg.y * SIZE + 11;
          const text = reg.label.replace(' Collector Tub', '').replace(' Isolation', '');
          const tw = g.measureText(text).width + 10;
          g.fillStyle = 'rgba(15,14,22,0.72)';
          g.fillRect(cx - tw / 2, cy - 8, tw, 16);
          g.fillStyle = '#f6efe4';
          g.fillText(text, cx, cy);
        }
      }
      g.restore();
    }
  }

  function pointInRegion(nx, ny, reg) {
    if (reg.kind === 'trace') {
      const half = reg.width * 0.65;
      for (let i = 0; i < reg.pts.length - 1; i++) {
        const [x1, y1] = reg.pts[i], [x2, y2] = reg.pts[i + 1];
        const minX = Math.min(x1, x2) - half, maxX = Math.max(x1, x2) + half;
        const minY = Math.min(y1, y2) - half, maxY = Math.max(y1, y2) + half;
        if (nx >= minX && nx <= maxX && ny >= minY && ny <= maxY) return true;
      }
      return false;
    }
    return nx >= reg.x && nx <= reg.x + reg.w && ny >= reg.y && ny <= reg.y + reg.h;
  }

  function hitTest(nx, ny) {
    const order = ['pads', 'metal', 'emitter', 'pbase', 'ndiff', 'substrate'];
    for (const layer of order) {
      if (!state.layers[layer]) continue;
      for (let i = state.regions.length - 1; i >= 0; i--) {
        const reg = state.regions[i];
        if (reg.layer === layer && pointInRegion(nx, ny, reg)) return reg;
      }
    }
    return { layer: 'substrate', label: 'Die Background' };
  }

  function buildWeaveGrid() {
    const n = state.density;
    const grid = new Array(n);
    for (let row = 0; row < n; row++) {
      const line = new Array(n);
      const ny = (row + 0.5) / n;
      for (let col = 0; col < n; col++) {
        const nx = (col + 0.5) / n;
        const reg = hitTest(nx, ny);
        line[col] = reg.layer;
      }
      grid[row] = line;
    }
    state.grid = grid;
  }

  function renderWovenTapestry() {
    const n = state.density;
    const cell = SIZE / n;
    const pal = PALETTES[state.palette];
    const slub = state.slub / 100;
    const weave = state.weave;
    const g = loomCtx;

    g.fillStyle = '#1b1815';
    g.fillRect(0, 0, SIZE, SIZE);

    // Exposed vertical warp threads above the fell line
    const woven = Math.min(n, Math.floor(state.wovenRows));
    const fellRow = n - woven;
    for (let col = 0; col < n; col++) {
      const x = col * cell + cell * 0.5;
      g.strokeStyle = col % 2 === 0 ? 'rgba(232,221,201,0.34)' : 'rgba(199,185,163,0.22)';
      g.lineWidth = Math.max(1, cell * 0.22);
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, SIZE);
      g.stroke();
    }

    // Woven weft picks from bottom up
    for (let row = fellRow; row < n; row++) {
      const line = state.grid[row];
      const y = row * cell;
      for (let col = 0; col < n; col++) {
        const layer = line[col];
        const baseRgb = hexToRgb(pal.wool[layer]);
        const hash = Math.sin(col * 12.9898 + row * 78.233 + state.seed * 0.13) * 43758.5453;
        const jitter = (hash - Math.floor(hash) - 0.5) * 2;
        let shade = jitter * 26 * slub;
        let over = true;

        if (weave === 'twill') {
          over = ((col + row) % 4) < 2;
          shade += over ? 14 : -18;
        } else if (weave === 'tabby') {
          over = ((col + row) % 2) === 0;
          shade += over ? 16 : -16;
        } else if (weave === 'ribbing') {
          shade += (row % 2 === 0 ? 15 : -13) + ((col % 2 === 0) ? 5 : -5);
        } else {
          // Diné interlock tapestry: strong weft ribs + dovetail joins at color transitions
          const leftDiff = col > 0 && line[col - 1] !== layer;
          shade += (col % 2 === (row % 2) ? 10 : -8) + (leftDiff ? -16 : 0);
        }

        const x = col * cell;
        const thick = cell * (0.88 + jitter * 0.14 * slub);
        const py = y + (cell - thick) * 0.5;

        g.fillStyle = shadeRgb(baseRgb, shade);
        g.fillRect(x + 0.4, py, cell - 0.8, thick);

        // Yarn cylindrical highlight & shadow
        g.fillStyle = 'rgba(255,250,240,0.16)';
        g.fillRect(x + 0.5, py, cell - 1, Math.max(1, thick * 0.24));
        g.fillStyle = 'rgba(10,8,6,0.22)';
        g.fillRect(x + 0.5, py + thick * 0.76, cell - 1, Math.max(1, thick * 0.24));
      }
    }

    // Woven selvedge borders
    g.fillStyle = 'rgba(240,228,204,0.22)';
    g.fillRect(0, fellRow * cell, 4, woven * cell);
    g.fillRect(SIZE - 4, fellRow * cell, 4, woven * cell);

    // Active wooden batten / shuttle line while weaving
    if (woven < n) {
      const fy = fellRow * cell;
      g.fillStyle = 'rgba(229, 179, 98, 0.9)';
      g.fillRect(0, fy - 2, SIZE, 4);
      g.fillStyle = 'rgba(255, 240, 200, 0.35)';
      g.fillRect(0, fy - 6, SIZE, 4);
    }
  }

  function compositeStage() {
    const splitX = Math.round((state.split / 100) * SIZE);
    ctx.clearRect(0, 0, SIZE, SIZE);
    if (splitX > 0) {
      ctx.drawImage(dieBuf, 0, 0, splitX, SIZE, 0, 0, splitX, SIZE);
    }
    if (splitX < SIZE) {
      ctx.drawImage(loomBuf, splitX, 0, SIZE - splitX, SIZE, splitX, 0, SIZE - splitX, SIZE);
    }
    els.divider.style.left = `${state.split}%`;
    els.divider.style.display = state.split <= 0 || state.split >= 100 ? 'none' : 'block';
    updateProgressUI();
  }

  function updateProgressUI() {
    const n = state.density;
    const woven = Math.min(n, Math.floor(state.wovenRows));
    const pct = Math.round((woven / n) * 100);
    els.inspProgress.textContent = `${pct}% (${woven}/${n} picks)`;
    if (woven >= n) {
      els.statusPill.textContent = 'Tapestry Complete';
      els.btnWeaveToggle.textContent = 'Reweave';
    } else if (state.weaving) {
      els.statusPill.textContent = `Weaving (${pct}%)`;
      els.btnWeaveToggle.textContent = 'Pause Weave';
    } else {
      els.statusPill.textContent = `Paused (${pct}%)`;
      els.btnWeaveToggle.textContent = 'Resume Weave';
    }
  }

  function rebuildDesign(restartWeave = false) {
    state.regions = buildChipRegions(state.chip, state.seed);
    els.chipBlurb.textContent = CHIPS[state.chip].blurb;
    renderSiliconDie();
    buildWeaveGrid();
    if (restartWeave) {
      state.wovenRows = 0;
      state.rowAcc = 0;
      state.weaving = true;
    } else if (state.wovenRows > state.density) {
      state.wovenRows = state.density;
    }
    renderWovenTapestry();
    compositeStage();
  }

  function setSplit(val) {
    state.split = Math.max(0, Math.min(100, Math.round(val)));
    els.splitSlider.value = String(state.split);
    els.splitReadout.textContent = `${state.split}%`;
    els.splitPills.forEach((btn) => btn.classList.toggle('active', Number(btn.dataset.split) === state.split));
    compositeStage();
  }

  function renderPalettes() {
    els.paletteGrid.innerHTML = '';
    Object.entries(PALETTES).forEach(([key, pal]) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `palette-btn${state.palette === key ? ' active' : ''}`;
      const cols = [pal.wool.substrate, pal.wool.ndiff, pal.wool.pbase, pal.wool.emitter, pal.wool.metal, pal.wool.pads];
      btn.innerHTML = `<span class="palette-name">${pal.name}</span><div class="swatches">${cols.map((c) => `<span style="background:${c}"></span>`).join('')}</div>`;
      btn.addEventListener('click', () => {
        state.palette = key;
        renderPalettes();
        renderSiliconDie();
        renderWovenTapestry();
        compositeStage();
      });
      els.paletteGrid.appendChild(btn);
    });
  }

  function syncControlsFromState() {
    els.chipSelect.value = state.chip;
    els.weaveSelect.value = state.weave;
    els.densitySlider.value = String(state.density);
    els.densityReadout.textContent = `${state.density} picks`;
    els.slubSlider.value = String(state.slub);
    els.slubReadout.textContent = `${state.slub}%`;
    els.speedSlider.value = String(state.speed);
    els.speedReadout.textContent = `${state.speed}x`;
    els.toggleLabels.checked = state.showLabels;
    els.layerChecks.forEach((cb) => { cb.checked = !!state.layers[cb.dataset.layer]; });
    renderPalettes();
    setSplit(state.split);
  }

  function getConfig() {
    return {
      chip: state.chip, seed: state.seed, palette: state.palette, weave: state.weave,
      density: state.density, slub: state.slub, speed: state.speed, split: state.split,
      showLabels: state.showLabels, layers: { ...state.layers },
    };
  }

  function applyConfig(cfg) {
    if (!cfg) return;
    if (cfg.chip && CHIPS[cfg.chip]) state.chip = cfg.chip;
    if (typeof cfg.seed === 'number') state.seed = cfg.seed;
    if (cfg.palette && PALETTES[cfg.palette]) state.palette = cfg.palette;
    if (cfg.weave) state.weave = cfg.weave;
    if (typeof cfg.density === 'number') state.density = cfg.density;
    if (typeof cfg.slub === 'number') state.slub = cfg.slub;
    if (typeof cfg.speed === 'number') state.speed = cfg.speed;
    if (typeof cfg.split === 'number') state.split = cfg.split;
    if (typeof cfg.showLabels === 'boolean') state.showLabels = cfg.showLabels;
    if (cfg.layers) state.layers = { ...state.layers, ...cfg.layers };
    syncControlsFromState();
    rebuildDesign(true);
  }

  function renderSavedList(designs) {
    els.savedList.innerHTML = '';
    if (!designs.length) {
      els.savedList.innerHTML = '<div class="hint-text">No saved tapestries yet. Save your current weave above.</div>';
      return;
    }
    designs.forEach((d) => {
      const item = document.createElement('div');
      item.className = 'saved-item';
      const meta = document.createElement('div');
      meta.className = 'saved-meta';
      const chipLabel = (d.config && CHIPS[d.config.chip]) ? CHIPS[d.config.chip].name : 'Custom Die';
      const palLabel = (d.config && PALETTES[d.config.palette]) ? PALETTES[d.config.palette].name : 'Wool';
      meta.innerHTML = `<strong>${escapeHtml(d.name)}</strong><span>${escapeHtml(chipLabel)} &middot; ${escapeHtml(palLabel)}</span>`;
      meta.addEventListener('click', () => applyConfig(d.config));
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'btn btn-small btn-danger';
      del.textContent = 'Delete';
      del.addEventListener('click', () => deleteDesign(d.id));
      item.append(meta, del);
      els.savedList.appendChild(item);
    });
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  async function loadDesigns() {
    try {
      const res = await fetch('/api/designs');
      const data = await res.json();
      renderSavedList(data.designs || []);
    } catch (err) {
      els.savedList.innerHTML = '<div class="hint-text">Unable to load saved designs.</div>';
    }
  }

  async function deleteDesign(id) {
    try {
      const res = await fetch(`/api/designs/${encodeURIComponent(id)}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.designs) renderSavedList(data.designs);
    } catch (_) {}
  }

  function bindEvents() {
    els.chipSelect.addEventListener('change', () => { state.chip = els.chipSelect.value; rebuildDesign(true); });
    els.btnNewSeed.addEventListener('click', () => {
      state.seed = Math.floor(Math.random() * 900000) + 1000;
      state.chip = 'procedural';
      els.chipSelect.value = 'procedural';
      rebuildDesign(true);
    });
    els.weaveSelect.addEventListener('change', () => { state.weave = els.weaveSelect.value; renderWovenTapestry(); compositeStage(); });
    els.densitySlider.addEventListener('input', () => {
      const pct = state.density ? state.wovenRows / state.density : 1;
      state.density = Number(els.densitySlider.value);
      els.densityReadout.textContent = `${state.density} picks`;
      state.wovenRows = Math.round(pct * state.density);
      buildWeaveGrid();
      renderWovenTapestry();
      compositeStage();
    });
    els.slubSlider.addEventListener('input', () => {
      state.slub = Number(els.slubSlider.value);
      els.slubReadout.textContent = `${state.slub}%`;
      renderWovenTapestry();
      compositeStage();
    });
    els.speedSlider.addEventListener('input', () => {
      state.speed = Number(els.speedSlider.value);
      els.speedReadout.textContent = `${state.speed}x`;
    });
    els.splitSlider.addEventListener('input', () => setSplit(Number(els.splitSlider.value)));
    els.splitPills.forEach((btn) => btn.addEventListener('click', () => setSplit(Number(btn.dataset.split))));
    els.toggleLabels.addEventListener('change', () => {
      state.showLabels = els.toggleLabels.checked;
      renderSiliconDie();
      compositeStage();
    });
    els.layerChecks.forEach((cb) => cb.addEventListener('change', () => {
      state.layers[cb.dataset.layer] = cb.checked;
      rebuildDesign(false);
    }));
    els.btnWeaveToggle.addEventListener('click', () => {
      if (state.wovenRows >= state.density) {
        state.wovenRows = 0;
        state.weaving = true;
        renderWovenTapestry();
        compositeStage();
      } else {
        state.weaving = !state.weaving;
        updateProgressUI();
      }
    });
    els.btnInstantWeave.addEventListener('click', () => {
      state.wovenRows = state.density;
      state.weaving = false;
      renderWovenTapestry();
      compositeStage();
    });
    els.btnExportPng.addEventListener('click', () => {
      const a = document.createElement('a');
      a.download = `silicon-loom-${state.chip}-${state.palette}.png`;
      a.href = els.canvas.toDataURL('image/png');
      a.click();
    });

    const updateSplitFromClientX = (clientX) => {
      const rect = els.frame.getBoundingClientRect();
      const pct = ((clientX - rect.left) / rect.width) * 100;
      setSplit(pct);
    };
    els.divider.addEventListener('pointerdown', (e) => {
      state.draggingSplit = true;
      els.divider.setPointerCapture(e.pointerId);
      updateSplitFromClientX(e.clientX);
    });
    window.addEventListener('pointermove', (e) => {
      if (state.draggingSplit) updateSplitFromClientX(e.clientX);
    });
    window.addEventListener('pointerup', () => { state.draggingSplit = false; });

    els.canvas.addEventListener('mousemove', (e) => {
      const rect = els.canvas.getBoundingClientRect();
      const nx = Math.max(0, Math.min(0.999, (e.clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(0.999, (e.clientY - rect.top) / rect.height));
      const reg = hitTest(nx, ny);
      const pal = PALETTES[state.palette];
      els.inspComponent.textContent = reg.label;
      els.inspLayer.textContent = LAYER_NAMES[reg.layer] || reg.layer;
      els.inspThread.textContent = pal.yarns[reg.layer] || 'Wool';
    });

    els.saveForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = els.tapestryName.value.trim();
      if (!name) return;
      try {
        const res = await fetch('/api/designs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, config: getConfig() }),
        });
        const data = await res.json();
        if (res.ok && data.designs) {
          els.tapestryName.value = '';
          renderSavedList(data.designs);
        }
      } catch (_) {}
    });
  }

  function tick() {
    if (state.weaving && state.wovenRows < state.density) {
      state.rowAcc += state.speed * 0.35;
      if (state.rowAcc >= 1) {
        const step = Math.floor(state.rowAcc);
        state.rowAcc -= step;
        state.wovenRows = Math.min(state.density, state.wovenRows + step);
        if (state.wovenRows >= state.density) state.weaving = false;
        renderWovenTapestry();
        compositeStage();
      }
    }
    requestAnimationFrame(tick);
  }

  syncControlsFromState();
  bindEvents();
  rebuildDesign(true);
  loadDesigns();
  requestAnimationFrame(tick);
})();
