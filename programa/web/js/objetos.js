// Casas, tejados, muebles y árboles del mapa: catálogo y dibujo. Se manejan desde mapa.js.
// Un objeto es {id, k, x, y, w, h, r, c, t}: sitio y tamaño en casillas, r en cuartos de vuelta,
// c = color de la madera, t = color de la tela, las hojas, las tejas o el agua.

const TINTA = '#1c130d';
export const MADERAS = [
  '#9a6f47',
  '#7d5a3a',
  '#5a3d29',
  '#3b2a20',
  '#b98d5a',
  '#d0b083',
  '#8a4b32',
  '#77756f',
];
export const TELAS = ['#b3261e', '#1f4e79', '#4f7a34', '#8a5a9c', '#c9a63f', '#c4574a', '#5f6b73', '#e6dfd0'];

/** [clase, nombre, ancho, alto, madera, color, qué es ese color] */
export const OBJETOS = {
  planta: ['Habitación', 6, 5, '#9a6f47'],
  pared: ['Pared', 3, 0.25, '#5a3d29'],
  puerta: ['Puerta', 1, 0.25, '#b98d5a'],
  ventana: ['Ventana', 1.5, 0.25, '#5a3d29'],
  dos: ['Tejado a dos aguas', 6, 4, null, '#a8452c', 'Tejas'],
  cuatro: ['Tejado a cuatro aguas', 7, 4, null, '#4f7196', 'Tejas'],
  ele: ['Tejado en L', 7, 6, null, '#a8452c', 'Tejas'],
  cruz: ['Tejado en cruz', 7, 6, null, '#4f7196', 'Tejas'],
  plano: ['Azotea', 6, 4, null, '#8d9296', 'Suelo'],
  cama: ['Cama', 1.25, 2, '#7d5a3a', '#b3261e', 'Tela'],
  sofa: ['Sofá', 2.5, 1, null, '#a03a30', 'Tela'],
  sofal: ['Sofá en L', 3, 2.5, null, '#a03a30', 'Tela'],
  mesa: ['Mesa', 2, 1, '#7d5a3a'],
  redonda: ['Mesa redonda', 1.5, 1.5, '#7d5a3a'],
  silla: ['Silla', 0.75, 0.75, '#6b4a30'],
  taburete: ['Taburete', 0.5, 0.5, '#6b4a30'],
  estante: ['Estantería', 2, 0.5, '#5a3d29'],
  armario: ['Armario', 1.5, 0.75, '#6b4a30'],
  cofre: ['Cofre', 1, 0.75, '#8a5a34'],
  barril: ['Barril', 0.75, 0.75, '#8a5a34'],
  alfombra: ['Alfombra', 3, 2, null, '#8c2f2a', 'Tela'],
  fuego: ['Chimenea', 1.5, 0.75],
  banera: ['Bañera', 2, 1, null, '#4f8f9c', 'Agua'],
  escalera: ['Escalera', 1.5, 3, '#7d5a3a'],
  jardinera: ['Jardinera', 2, 0.75, '#6b4a30', '#4f8a3a', 'Hojas'],
  arbol: ['Árbol', 2, 2, null, '#4f7a34', 'Hojas'],
  arbusto: ['Arbusto', 1, 1, null, '#5f8f3c', 'Hojas'],
  seto: ['Seto', 4, 1, null, '#4a7a34', 'Hojas'],
  estanque: ['Estanque', 4, 3, null, '#3d8fa6', 'Agua'],
};
/** Conjuntos ya montados: el primero es la casa; el resto, [clase, x, y, w, h, r, cambios]. */
const CASAS = [
  [
    'Cabaña',
    7,
    6,
    [
      ['puerta', 3, 5.75, 1, 0.25],
      ['ventana', 1, 0, 1.5, 0.25],
      ['cama', 0.25, 0.25, 1.25, 2],
      ['cofre', 0.375, 2.375, 1, 0.75],
      ['fuego', 3, 0.25, 1.5, 0.75],
      ['alfombra', 2.25, 1.75, 3, 2],
      ['mesa', 5, 3.5, 1, 1.5, 1],
      ['silla', 4.25, 3.875, 0.75, 0.75, 3],
      ['silla', 6, 3.875, 0.75, 0.75, 1],
      ['estante', 6.25, 0.5, 0.5, 2, 1],
    ],
  ],
  [
    'Casa familiar',
    12,
    10,
    [
      ['pared', 7.25, 0.25, 0.25, 9.5, 1],
      ['pared', 7.375, 3.5, 4.375, 0.25],
      ['pared', 7.375, 6.75, 4.375, 0.25],
      ['puerta', 7.25, 2.25, 0.25, 1, 1],
      ['puerta', 7.25, 4.75, 0.25, 1, 1],
      ['puerta', 7.25, 7.75, 0.25, 1, 1],
      ['puerta', 3, 9.75, 1, 0.25],
      ['ventana', 2.5, 0, 1.5, 0.25],
      ['fuego', 0.25, 1, 0.75, 1.5, 3],
      ['mesa', 2.5, 1, 2.5, 1.25],
      ['silla', 2.75, 0.375, 0.75, 0.75],
      ['silla', 4, 0.375, 0.75, 0.75],
      ['silla', 2.75, 2.125, 0.75, 0.75, 2],
      ['silla', 4, 2.125, 0.75, 0.75, 2],
      ['barril', 6.25, 0.375, 0.75, 0.75],
      ['alfombra', 1.25, 5.25, 3.25, 2.25],
      ['sofa', 1.5, 4.5, 2.5, 1],
      ['sofa', 5, 5.75, 1, 1.25, 1],
      ['estante', 0.25, 5, 0.5, 2.5, 3],
      ['jardinera', 0.5, 9, 2, 0.75],
      ['cama', 9.5, 0.25, 2, 2],
      ['armario', 7.75, 0.25, 1.25, 0.75],
      ['cofre', 10.75, 2.625, 1, 0.75],
      ['cama', 10.5, 3.75, 1.25, 2, 0, { t: '#1f4e79' }],
      ['estante', 8, 3.75, 2, 0.5],
      ['cofre', 10.625, 5.875, 1, 0.75],
      ['banera', 9.25, 7.25, 2.25, 1.25],
      ['jardinera', 9.75, 9, 2, 0.75],
      ['taburete', 8.5, 7.25, 0.5, 0.5],
    ],
  ],
  [
    'Posada',
    16,
    12,
    [
      ['pared', 10.25, 0.25, 0.25, 11.5, 1],
      ['pared', 10.375, 3.75, 5.375, 0.25],
      ['pared', 10.375, 7.75, 5.375, 0.25],
      ['puerta', 10.25, 2.25, 0.25, 1, 1],
      ['puerta', 10.25, 5.5, 0.25, 1, 1],
      ['puerta', 10.25, 9.5, 0.25, 1, 1],
      ['puerta', 4, 11.75, 1.5, 0.25],
      ['ventana', 1.5, 11.75, 1.5, 0.25],
      ['ventana', 7, 11.75, 1.5, 0.25],
      ['estante', 0.75, 0.25, 4, 0.5],
      ['mesa', 0.5, 1.75, 5, 0.75],
      ['barril', 6, 0.375, 0.75, 0.75],
      ['barril', 6.75, 0.375, 0.75, 0.75],
      ['fuego', 0.25, 5.75, 0.75, 1.5, 3],
      ...[1, 2.25, 3.5, 4.5].map((x) => ['taburete', x, 2.625, 0.5, 0.5]),
      ...[
        [2, 4.25],
        [6.25, 4.25],
        [2, 8],
        [6.25, 8],
      ].flatMap(([x, y]) => [
        ['redonda', x, y, 1.5, 1.5],
        ['taburete', x + 0.5, y - 0.625, 0.5, 0.5],
        ['taburete', x + 0.5, y + 1.625, 0.5, 0.5],
        ['taburete', x - 0.625, y + 0.5, 0.5, 0.5],
        ['taburete', x + 1.625, y + 0.5, 0.5, 0.5],
      ]),
      ['escalera', 8.5, 0.25, 1.5, 3],
      ...[0.25, 4, 8].flatMap((y, i) => [
        ['cama', 14.25, y, 1.25, 2, 0, { t: TELAS[i] }],
        ['cofre', 13, y + 0.125, 1, 0.75],
        ['armario', 11, y, 1.5, 0.75],
      ]),
    ],
  ],
];
export const PRESETS = {
  Casas: [...CASAS, 'planta', 'pared', 'puerta', 'ventana', 'escalera'],
  Tejados: ['dos', 'cuatro', 'ele', 'cruz', 'plano'],
  Muebles: ['cama', ['cama', 'Cama doble', 2, 2], 'sofa', ['sofa', 'Sillón', 1.25, 1], 'sofal', 'mesa', 'redonda',
    'silla', 'taburete', 'estante', 'armario', 'cofre', 'barril', 'alfombra', 'fuego', 'banera'],
  Jardín: ['arbol', 'arbusto', 'seto', 'jardinera', 'estanque'],
}; // prettier-ignore

const nuevo = (k, x, y, w, h, r = 0, mas) => {
  const [, W, H, c, t] = OBJETOS[k];
  return { k, x, y, w: w ?? W, h: h ?? H, r, ...(c && { c }), ...(t && { t }), ...mas };
};
/** De una entrada de PRESETS a su nombre, su tamaño y sus objetos con la esquina en 0,0. */
export function montar(e) {
  if (typeof e === 'string') e = [e, ...OBJETOS[e].slice(0, 3)];
  if (OBJETOS[e[0]]) return { name: e[1], w: e[2], h: e[3], os: [nuevo(e[0], 0, 0, e[2], e[3])] };
  const [name, w, h, os] = e;
  return { name, w, h, os: [nuevo('planta', 0, 0, w, h), ...os.map((o) => nuevo(...o))] };
}

const CAPA = { planta: 0, alfombra: 1, estanque: 1, arbol: 3, dos: 4, cuatro: 4, ele: 4, cruz: 4, plano: 4 };
export const enOrden = (os) =>
  (os || []).filter((o) => OBJETOS[o.k]).sort((a, b) => (CAPA[a.k] ?? 2) - (CAPA[b.k] ?? 2));

/** Lo que se mueve con un objeto: una casa se lleva todo lo que tiene dentro. */
export const conContenido = (os, p) =>
  p.k !== 'planta'
    ? [p]
    : [p, ...os.filter((o) => {
        const x = o.x + o.w / 2, y = o.y + o.h / 2;
        return o !== p && o.w * o.h < p.w * p.h && x > p.x && x < p.x + p.w && y > p.y && y < p.y + p.h;
      })]; // prettier-ignore

const cent = (n) => Math.round(n * 100) / 100;
const FINO = new Set(['pared', 'puerta', 'ventana']);
/** Al cambiar la casa de tamaño, las paredes se estiran y los muebles guardan su medida y su rincón. */
export function recolocar(o, A, B) {
  const r = {};
  for (const [x, w, otro] of [
    ['x', 'w', 'h'],
    ['y', 'h', 'w'],
  ]) {
    const d = o[x] - A[x],
      hueco = A[w] - o[w];
    // de una línea de la casa vieja a la nueva; los muros de fuera conservan su grosor
    const linea = (u) =>
      u <= 0.25 ? u : u >= A[w] - 0.25 ? B[w] - A[w] + u : 0.25 + ((u - 0.25) * (B[w] - 0.5)) / (A[w] - 0.5);
    let a = hueco > 0.01 ? (d * Math.max(0, B[w] - o[w])) / hueco : 0,
      l = o[w];
    if (FINO.has(o.k) && o[w] < o[otro]) a = linea(d + l / 2) - l / 2;
    else if (o.k === 'pared') {
      a = linea(d);
      l = linea(d + o[w]) - a;
    }
    r[x] = cent(B[x] + a);
    r[w] = cent(l);
  }
  return r;
}

// ------------------------------------------------------------------ pinceles
const tonos = {};
/** k de -1 (negro) a 1 (blanco). */
export const tono = (c, k) =>
  (tonos[c + k] ||= '#' + [1, 3, 5].map((i) => {
    const v = parseInt(c.slice(i, i + 2), 16);
    return Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k).toString(16).padStart(2, '0');
  }).join('')); // prettier-ignore
const azar = (a, b) => {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
const caja = (g, x, y, w, h, c, rad = 0.06, linea = 0.05) => {
  g.beginPath();
  g.roundRect(x, y, Math.max(0.01, w), Math.max(0.01, h), Math.max(0, Math.min(rad, w / 2, h / 2)));
  g.fillStyle = c;
  g.fill();
  if (linea) {
    g.lineWidth = linea;
    g.strokeStyle = TINTA;
    g.stroke();
  }
};
const oval = (g, x, y, a, b, c, linea = 0.05) => {
  g.beginPath();
  g.ellipse(x, y, Math.max(0.01, a), Math.max(0.01, b), 0, 0, 7);
  g.fillStyle = c;
  g.fill();
  if (linea) {
    g.lineWidth = linea;
    g.strokeStyle = TINTA;
    g.stroke();
  }
};
const rayas = (g, ls, c = 'rgba(20,10,4,.45)', w = 0.03) => {
  g.beginPath();
  for (const [a, b, d, e] of ls) {
    g.moveTo(a, b);
    g.lineTo(d, e);
  }
  g.lineWidth = w;
  g.strokeStyle = c;
  g.stroke();
};
/** Reparte n huecos iguales entre a y b. */
const partes = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
const nudos = (g, x, y, w, h) =>
  rayas(g, partes(0, h, Math.max(1, Math.round(h / 0.3))).slice(1, -1).map((k) => [x, y + k, x + w, y + k])); // prettier-ignore

const copas = {};
/** Copa de árbol vista desde arriba, guardada como imagen para poder pintar bosques enteros. */
function copa(c, v, mini) {
  const id = c + v + (mini ? 'mini' : '');
  if (copas[id]) return copas[id];
  if (Object.keys(copas).length > 200) for (const k in copas) delete copas[k];
  const L = mini ? 40 : 160,
    cv = document.createElement('canvas'),
    g = cv.getContext('2d');
  cv.width = cv.height = L;
  if (mini) {
    g.imageSmoothingQuality = 'high';
    g.drawImage(copa(c, v), 0, 0, L, L);
    return (copas[id] = cv);
  }
  g.translate(L / 2, L / 2);
  const corro = (n, lejos, radio, color, dx = 0, borde) => {
    g.beginPath();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + azar(v, i + n) * 0.5,
        d = lejos * (0.88 + azar(i, v + n) * 0.24),
        r = radio * (0.85 + azar(v + i, n) * 0.35);
      g.moveTo(dx + Math.cos(a) * d + r, dx + Math.sin(a) * d);
      g.arc(dx + Math.cos(a) * d, dx + Math.sin(a) * d, r, 0, 7);
    }
    if (borde) {
      g.lineWidth = borde;
      g.strokeStyle = tono(c, -0.72);
      g.stroke();
    }
    g.fillStyle = color;
    g.fill();
  };
  corro(10, 46, 20, tono(c, -0.35), 0, 7);
  corro(1, 0, 48, tono(c, -0.35));
  corro(9, 38, 18, c, -3);
  corro(1, 0, 34, c, -3);
  corro(7, 25, 13, tono(c, 0.14), -8);
  corro(4, 10, 11, tono(c, 0.28), -13);
  for (let i = 0; i < 26; i++) {
    const a = azar(i, v) * 6.283,
      d = azar(v, i * 3) * 56;
    g.beginPath();
    g.ellipse(Math.cos(a) * d, Math.sin(a) * d, 5, 2.4, a, 0, 7);
    g.fillStyle = i % 2 ? tono(c, -0.45) : tono(c, 0.34);
    g.fill();
  }
  return (copas[id] = cv);
}
export function arbol(g, x, y, w, h, c, v = 0, mini = false) {
  if (!mini) {
    g.fillStyle = 'rgba(0,0,0,.22)';
    g.beginPath();
    g.ellipse(x + w * 0.54, y + h * 0.56, w * 0.45, h * 0.45, 0, 0, 7);
    g.fill();
  }
  g.drawImage(copa(c, v, mini), x, y, w, h);
}
const follaje = (g, w, h, c) => {
  const s = Math.min(w, h) * 1.12,
    [nx, ny] = [w, h].map((k) => Math.max(1, Math.round((k - s) / (s * 0.5)) + 1));
  for (const [j, y] of partes(0, h - s, Math.max(1, ny - 1)).entries())
    for (const [i, x] of partes(0, w - s, Math.max(1, nx - 1)).entries())
      if ((i < nx || !i) && (j < ny || !j)) g.drawImage(copa(c, (i * 3 + j) % 5), x, y, s, s);
};
const cojin = (g, x, y, w, h, c) => {
  caja(g, x, y, w, h, c, 0.12, 0.035);
  rayas(g, [[x + w * 0.2, y + h * 0.3, x + w * 0.45, y + h * 0.22]], 'rgba(255,255,255,.3)', 0.04);
};
const agua = (g, w, h, n) => {
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const x = w * (0.2 + azar(i, 3) * 0.45),
      y = h * (0.25 + azar(4, i) * 0.5),
      l = Math.min(w, h) * 0.22;
    g.moveTo(x, y);
    g.quadraticCurveTo(x + l * 0.5, y - l * 0.4, x + l, y);
    g.quadraticCurveTo(x + l * 1.5, y + l * 0.4, x + l * 2, y);
  }
  g.lineWidth = 0.05;
  g.strokeStyle = 'rgba(255,255,255,.5)';
  g.stroke();
};
/** Un faldón de tejado. lado: hacia dónde cae (0 arriba, 1 derecha, 2 abajo, 3 izquierda). */
const faldon = (g, c, giro, lado, ...ps) => {
  const xs = ps.map((p) => p[0]),
    ys = ps.map((p) => p[1]),
    [a, b, d, e] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  g.save();
  g.beginPath();
  ps.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
  g.closePath();
  g.fillStyle = tono(c, [0.14, -0.2, -0.32, 0][(lado + giro) % 4]);
  g.fill();
  g.lineWidth = 0.06;
  g.strokeStyle = tono(c, -0.6);
  g.lineJoin = 'round';
  g.stroke();
  g.clip();
  const ls = [];
  if (lado % 2) for (let x = Math.ceil(a / 0.3) * 0.3; x < d; x += 0.3) ls.push([x, b, x, e]);
  else for (let y = Math.ceil(b / 0.3) * 0.3; y < e; y += 0.3) ls.push([a, y, d, y]);
  rayas(g, ls, 'rgba(0,0,0,.17)');
  g.restore();
};

// ------------------------------------------------------------------- dibujos
// (g, ancho, alto, madera, color, giro), con la esquina en 0,0 y la espalda del mueble arriba.
const PINTA = {
  planta(g, w, h, c) {
    g.fillStyle = c;
    g.fillRect(0, 0, w, h);
    const ls = [];
    for (let j = 0, y = 0; y < h; j++, y += 0.4) {
      const alto = Math.min(0.4, h - y);
      ls.push([0, y, w, y]);
      for (let i = 0, x = -azar(j, 1) * 2.5; x < w; i++) {
        const l = 1.6 + azar(i, j) * 1.8,
          x0 = Math.max(0, x),
          r = azar(j, i + 9);
        g.fillStyle = r > 0.5 ? `rgba(255,235,200,${(r - 0.5) * 0.22})` : `rgba(20,8,0,${(0.5 - r) * 0.32})`;
        g.fillRect(x0, y, Math.min(w, x + l) - x0, alto);
        if (x > 0) ls.push([x, y, x, y + alto]);
        x += l;
      }
    }
    rayas(g, ls);
    g.lineWidth = 0.35;
    g.strokeStyle = 'rgba(0,0,0,.22)';
    g.strokeRect(0.3, 0.3, w - 0.6, h - 0.6);
    const p = tono(c, -0.5);
    caja(g, 0, 0, w, 0.25, p, 0);
    caja(g, 0, h - 0.25, w, 0.25, p, 0);
    caja(g, 0, 0, 0.25, h, p, 0);
    caja(g, w - 0.25, 0, 0.25, h, p, 0);
  },
  pared(g, w, h, c) {
    caja(g, 0, 0, w, h, c, 0);
    rayas(g, partes(0, w, Math.max(1, Math.round(w / 1.2))).slice(1, -1).map((x) => [x, 0, x, h])); // prettier-ignore
  },
  puerta(g, w, h, c) {
    caja(g, 0, -0.03, w, h + 0.06, c, 0);
    rayas(g, [[0.1, h / 2, w - 0.1, h / 2]]);
    oval(g, w - 0.16, h / 2, 0.05, 0.05, '#e2c15a', 0.02);
  },
  ventana(g, w, h, c) {
    caja(g, 0, 0, w, h, c, 0);
    caja(g, 0.1, h * 0.25, w - 0.2, h * 0.5, '#a9d3dd', 0, 0.03);
    rayas(g, [[w / 2, 0, w / 2, h]], TINTA, 0.05);
  },
  dos(g, w, h, _, c, r) {
    faldon(g, c, r, 0, [0, 0], [w, 0], [w, h / 2], [0, h / 2]);
    faldon(g, c, r, 2, [0, h / 2], [w, h / 2], [w, h], [0, h]);
    rayas(g, [[0, h / 2, w, h / 2]], tono(c, -0.5), 0.12);
    if (w > 2.5 && h > 2) {
      caja(g, w * 0.72, h * 0.2, 0.7, 0.55, '#8a8580', 0);
      caja(g, w * 0.72 + 0.15, h * 0.2 + 0.13, 0.4, 0.29, '#241f1c', 0, 0.03);
    }
  },
  cuatro(g, w, h, _, c, r) {
    const d = Math.min(w, h) / 2,
      A = [d, d],
      B = [w - d, h - d];
    faldon(g, c, r, 0, [0, 0], [w, 0], w > h ? [B[0], d] : A, A);
    faldon(g, c, r, 1, [w, 0], [w, h], B, w > h ? B : A);
    faldon(g, c, r, 2, [w, h], [0, h], w > h ? A : B, B);
    faldon(g, c, r, 3, [0, h], [0, 0], A, w > h ? A : B);
  },
  ele(g, w, h, _, c, r) {
    const d = Math.min(w, h) * 0.5,
      A = [d / 2, d / 2],
      B = [d / 2, h - d / 2],
      C = [w - d / 2, h - d / 2],
      q = [d, h - d];
    faldon(g, c, r, 0, [0, 0], [d, 0], A);
    faldon(g, c, r, 3, [0, 0], A, B, [0, h]);
    faldon(g, c, r, 2, [0, h], B, C, [w, h]);
    faldon(g, c, r, 1, [w, h], C, [w, h - d]);
    faldon(g, c, r, 0, C, [w, h - d], q, B);
    faldon(g, c, r, 1, A, [d, 0], q, B);
  },
  cruz(g, w, h, _, c, r) {
    const d = Math.min(w, h) * 0.24,
      x = w / 2,
      y = h / 2,
      M = [x, y];
    faldon(g, c, r, 0, [x - d, 0], [x + d, 0], [x, d]);
    faldon(g, c, r, 3, [x - d, 0], [x, d], M, [x - d, y - d]);
    faldon(g, c, r, 1, [x + d, 0], [x, d], M, [x + d, y - d]);
    faldon(g, c, r, 2, [x - d, h], [x + d, h], [x, h - d]);
    faldon(g, c, r, 3, [x - d, h], [x, h - d], M, [x - d, y + d]);
    faldon(g, c, r, 1, [x + d, h], [x, h - d], M, [x + d, y + d]);
    faldon(g, c, r, 3, [0, y - d], [0, y + d], [d, y]);
    faldon(g, c, r, 0, [0, y - d], [d, y], M, [x - d, y - d]);
    faldon(g, c, r, 2, [0, y + d], [d, y], M, [x - d, y + d]);
    faldon(g, c, r, 1, [w, y - d], [w, y + d], [w - d, y]);
    faldon(g, c, r, 0, [w, y - d], [w - d, y], M, [x + d, y - d]);
    faldon(g, c, r, 2, [w, y + d], [w - d, y], M, [x + d, y + d]);
  },
  plano(g, w, h, _, c) {
    caja(g, 0, 0, w, h, tono(c, -0.35), 0);
    caja(g, 0.25, 0.25, w - 0.5, h - 0.5, c, 0, 0.03);
    if (w > 2.5 && h > 2)
      for (const x of [w - 1.9, w - 1.1]) {
        caja(g, x, h - 1.15, 0.65, 0.65, tono(c, 0.35), 0, 0.03);
        rayas(g, [[x, h - 1.15, x + 0.65, h - 0.5], [x + 0.65, h - 1.15, x, h - 0.5]]); // prettier-ignore
      }
  },
  cama(g, w, h, c, t) {
    caja(g, 0, 0, w, h, c);
    caja(g, 0.07, 0.1, w - 0.14, h - 0.17, '#e4d9bd', 0.08, 0.03);
    const n = w >= 1.75 ? 2 : 1,
      a = (w - 0.2) / n;
    for (let i = 0; i < n; i++) cojin(g, 0.14 + i * a, 0.16, a - 0.08, Math.min(0.42, h * 0.25), '#f4ecd6');
    const y = Math.min(0.72, h * 0.4);
    caja(g, 0.05, y, w - 0.1, h - y - 0.05, t, 0.08);
    caja(g, 0.05, y, w - 0.1, Math.min(0.24, h * 0.14), tono(t, 0.22), 0.06, 0.035);
    rayas(g, [[w * 0.3, y + (h - y) * 0.45, w * 0.22, h * 0.85], [w * 0.7, y + (h - y) * 0.55, w * 0.76, h * 0.9]]); // prettier-ignore
  },
  sofa(g, w, h, _, t) {
    const b = Math.min(0.24, w * 0.16),
      e = h * 0.3,
      n = Math.max(1, Math.round((w - 2 * b) / 0.95)),
      a = (w - 2 * b) / n;
    caja(g, 0, 0, w, h, tono(t, -0.25), 0.16);
    for (let i = 0; i < n; i++) cojin(g, b + i * a, e, a, h - e - 0.05, t);
    caja(g, 0, 0, w, e, tono(t, -0.12), 0.12);
    caja(g, 0, 0.06, b, h - 0.06, tono(t, -0.06), 0.1);
    caja(g, w - b, 0.06, b, h - 0.06, tono(t, -0.06), 0.1);
  },
  sofal(g, w, h, _, t) {
    const d = Math.min(1, w * 0.45, h * 0.45),
      e = d * 0.3,
      n = Math.max(1, Math.round((w - d) / 0.95)),
      m = Math.max(1, Math.round((h - d) / 0.95));
    caja(g, 0, 0, w, d, tono(t, -0.25), 0.14);
    caja(g, 0, 0, d, h, tono(t, -0.25), 0.14);
    cojin(g, e, e, d - e, d - e, t);
    for (let i = 0; i < n; i++) cojin(g, d + (i * (w - d - 0.2)) / n, e, (w - d - 0.2) / n, d - e - 0.05, t);
    for (let i = 0; i < m; i++) cojin(g, e, d + (i * (h - d - 0.2)) / m, d - e - 0.05, (h - d - 0.2) / m, t);
    caja(g, 0, 0, w, e, tono(t, -0.12), 0.1);
    caja(g, 0, 0, e, h, tono(t, -0.12), 0.1);
    caja(g, w - 0.2, 0.04, 0.2, d - 0.04, tono(t, -0.06), 0.08);
    caja(g, 0.04, h - 0.2, d - 0.04, 0.2, tono(t, -0.06), 0.08);
  },
  mesa(g, w, h, c) {
    caja(g, 0, 0, w, h, c);
    nudos(g, 0.04, 0, w - 0.08, h);
    rayas(g, [[0.08, 0.07, w - 0.08, 0.07]], 'rgba(255,240,210,.25)', 0.05);
  },
  redonda(g, w, h, c) {
    oval(g, w / 2, h / 2, w / 2, h / 2, tono(c, -0.25));
    oval(g, w / 2, h / 2, w * 0.43, h * 0.43, c, 0.03);
    rayas(g, [-0.18, 0.02, 0.2].map((k) => [w * 0.17, h * (0.5 + k), w * 0.83, h * (0.5 + k)])); // prettier-ignore
  },
  silla(g, w, h, c) {
    caja(g, w * 0.08, h * 0.12, w * 0.84, h * 0.84, c);
    rayas(g, [[w * 0.36, h * 0.3, w * 0.36, h * 0.9], [w * 0.64, h * 0.3, w * 0.64, h * 0.9]]); // prettier-ignore
    caja(g, 0, 0, w, h * 0.24, tono(c, -0.25));
  },
  taburete(g, w, h, c) {
    oval(g, w / 2, h / 2, w / 2, h / 2, c);
    rayas(g, [[w * 0.2, h * 0.36, w * 0.8, h * 0.36], [w * 0.2, h * 0.64, w * 0.8, h * 0.64]]); // prettier-ignore
  },
  estante(g, w, h, c) {
    caja(g, 0, 0, w, h, c, 0.03);
    caja(g, 0.06, h * 0.18, w - 0.12, h * 0.68, tono(c, -0.45), 0, 0.02);
    for (let i = 0, x = 0.1; x < w - 0.2; i++) {
      const a = 0.08 + azar(i, 2) * 0.08;
      if (azar(i, 5) > 0.14)
        caja(g, x, h * (0.24 + azar(3, i) * 0.12), a, h * 0.48, TELAS[(i * 5 + 2) % 8], 0.01, 0.018);
      x += a + 0.02;
    }
  },
  armario(g, w, h, c) {
    caja(g, 0, 0, w, h, c, 0.03);
    caja(g, 0.07, 0.07, w - 0.14, h - 0.2, tono(c, 0.08), 0.02, 0.03);
    rayas(g, [[w / 2, 0.07, w / 2, h]], TINTA, 0.04);
    for (const x of [w / 2 - 0.1, w / 2 + 0.1]) oval(g, x, h - 0.06, 0.035, 0.035, '#e2c15a', 0.015);
  },
  cofre(g, w, h, c) {
    caja(g, 0, 0, w, h, c, 0.08);
    nudos(g, 0.04, 0, w - 0.08, h);
    for (const x of [w * 0.16, w * 0.84 - 0.09]) caja(g, x, 0, 0.09, h, '#4b4a48', 0, 0.025);
    caja(g, w / 2 - 0.08, h - 0.16, 0.16, 0.16, '#e2c15a', 0.02, 0.025);
  },
  barril(g, w, h, c) {
    oval(g, w / 2, h / 2, w / 2, h / 2, '#4b4a48');
    oval(g, w / 2, h / 2, w * 0.42, h * 0.42, c, 0.03);
    rayas(g, [0.32, 0.5, 0.68].map((x) => [w * x, h * 0.16, w * x, h * 0.84])); // prettier-ignore
  },
  alfombra(g, w, h, _, t) {
    rayas(g, partes(0.05, h - 0.05, Math.max(2, Math.round(h * 5))).flatMap((y) => [[-0.1, y, 0, y], [w, y, w + 0.1, y]]), tono(t, 0.45), 0.04); // prettier-ignore
    caja(g, 0, 0, w, h, t, 0.02);
    g.lineWidth = 0.08;
    g.strokeStyle = tono(t, 0.42);
    g.strokeRect(0.18, 0.18, Math.max(0.01, w - 0.36), Math.max(0.01, h - 0.36));
    if (w > 1.2 && h > 1.2) {
      g.beginPath();
      g.moveTo(w / 2, h * 0.27);
      g.lineTo(w * 0.73, h / 2);
      g.lineTo(w / 2, h * 0.73);
      g.lineTo(w * 0.27, h / 2);
      g.closePath();
      g.fillStyle = tono(t, -0.28);
      g.fill();
      g.stroke();
    }
  },
  fuego(g, w, h) {
    caja(g, 0, 0, w, h, '#7d7a75', 0.05);
    rayas(g, partes(0, w, Math.max(2, Math.round(w / 0.4))).slice(1, -1).map((x) => [x, 0, x, h * 0.2])); // prettier-ignore
    caja(g, w * 0.16, h * 0.24, w * 0.68, h * 0.76, '#231a16', 0.03, 0.03);
    for (const [x, r, c] of [[0.36, 0.17, '#d9541e'], [0.6, 0.2, '#e8782a'], [0.48, 0.14, '#ffc24d']]) oval(g, w * x, h * 0.62, h * r, h * r, c, 0); // prettier-ignore
    rayas(g, [[w * 0.28, h * 0.82, w * 0.72, h * 0.72], [w * 0.28, h * 0.72, w * 0.72, h * 0.82]], '#5a3d29', 0.08); // prettier-ignore
  },
  banera(g, w, h, _, t) {
    const r = Math.min(w, h);
    caja(g, 0, 0, w, h, '#d5d2cb', r / 2);
    caja(g, 0.1, 0.1, w - 0.2, h - 0.2, t, r / 2, 0.035);
    agua(g, w, h, 2);
    caja(g, -0.03, h / 2 - 0.05, 0.22, 0.1, '#8f8d88', 0.03, 0.025);
  },
  escalera(g, w, h, c) {
    const n = Math.max(2, Math.round(h / 0.35));
    partes(0, h, n).slice(0, -1).forEach((y, i) => caja(g, 0, y, w, h / n, tono(c, 0.15 - (0.6 * i) / n), 0, 0.04)); // prettier-ignore
    caja(g, 0, 0, 0.1, h, tono(c, -0.4), 0, 0.03);
    caja(g, w - 0.1, 0, 0.1, h, tono(c, -0.4), 0, 0.03);
  },
  jardinera(g, w, h, c, t) {
    caja(g, 0, 0, w, h, c, 0.03);
    caja(g, 0.08, 0.08, w - 0.16, h - 0.16, '#3a2a1c', 0, 0.03);
    g.save();
    g.translate(0.06, 0.06);
    follaje(g, w - 0.12, h - 0.12, t);
    g.restore();
    for (let i = 0; i < Math.round(w * h * 3); i++)
      oval(g, w * (0.12 + azar(i, 1) * 0.76), h * (0.25 + azar(2, i) * 0.5), 0.07, 0.07, i % 2 ? '#e8554a' : '#f3c64f', 0.02); // prettier-ignore
  },
  arbol: (g, w, h, _, t) => arbol(g, 0, 0, w, h, t, 1),
  arbusto: (g, w, h, _, t) => arbol(g, 0, 0, w, h, t, 3),
  seto: (g, w, h, _, t) => follaje(g, w, h, t),
  estanque(g, w, h, _, t) {
    const forma = (k) => {
      const X = (a) => w / 2 + (a - 0.5) * (w - k),
        Y = (a) => h / 2 + (a - 0.5) * (h - k);
      g.beginPath();
      g.moveTo(X(0), Y(0.4));
      g.bezierCurveTo(X(0), Y(0), X(0.4), Y(-0.03), X(0.62), Y(0.03));
      g.bezierCurveTo(X(1.02), Y(0.1), X(1.08), Y(0.62), X(0.86), Y(0.78));
      g.bezierCurveTo(X(0.66), Y(0.92), X(0.5), Y(1.03), X(0.28), Y(1));
      g.bezierCurveTo(X(0.02), Y(0.95), X(0), Y(0.7), X(0), Y(0.4));
    };
    forma(0);
    g.fillStyle = '#9a978f';
    g.fill();
    g.lineWidth = 0.05;
    g.strokeStyle = TINTA;
    g.stroke();
    forma(0.4);
    g.fillStyle = t;
    g.fill();
    g.stroke();
    agua(g, w, h, Math.max(2, Math.round((w * h) / 3)));
  },
};
const SIN_SOMBRA = new Set([
  'planta',
  'alfombra',
  'estanque',
  'arbol',
  'arbusto',
  'puerta',
  'ventana',
  'sofal',
  'ele',
  'cruz',
]);
const REDONDO = new Set(['redonda', 'taburete', 'barril']);
const COLOR = /^#[0-9a-f]{6}$/i;
export function pintar(g, o) {
  const [, , , c, t] = OBJETOS[o.k],
    r = o.r || 0,
    [w, h] = r % 2 ? [o.h, o.w] : [o.w, o.h];
  g.save();
  g.lineJoin = 'round';
  if (!SIN_SOMBRA.has(o.k)) {
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.beginPath();
    if (REDONDO.has(o.k)) g.ellipse(o.x + o.w / 2 + 0.07, o.y + o.h / 2 + 0.09, o.w / 2, o.h / 2, 0, 0, 7);
    else g.roundRect(o.x + 0.07, o.y + 0.09, o.w, o.h, Math.min(0.15, o.w / 2, o.h / 2));
    g.fill();
  }
  g.translate(o.x + o.w / 2, o.y + o.h / 2);
  g.rotate((r * Math.PI) / 2);
  g.translate(-w / 2, -h / 2);
  PINTA[o.k](g, w, h, COLOR.test(o.c) ? o.c : c, COLOR.test(o.t) ? o.t : t, r);
  g.restore();
}
