// Aventura de ejemplo, original, para 3 a 5 personajes de nivel 1. También enseña cómo encajan las piezas.
import { S, uid, mod } from './nucleo.js';

export function valdehueso() {
  const L = {},
    lore = (k, type, name, f, body, extra = {}) => {
      L[k] = { id: uid(), type, name, f, body, ...extra };
    };
  const names = {
    brena: 'Brena Tresrobles',
    osric: 'Osric Candil',
    tilo: 'Tilo',
    pueblo: 'Valdehueso',
    cripta: 'Cripta de San Ador',
    posada: 'El Ganso Tuerto',
    campana: 'La campana muda',
    orden: 'Orden del Badajo',
    mision: 'Callar la campana',
    deuda: 'Quién fundió la campana',
    ador: 'San Ador',
  };
  for (const k in names) L[k] = { id: uid() };
  const ids = Object.fromEntries(Object.entries(L).map(([k, v]) => [k, v.id]));
  const a = (k, t = names[k]) => `<a class="wl" data-ref="lore:${ids[k]}">${t}</a>`;
  const put = (k, type, f, body, extra) => {
    lore(k, type, names[k], f, body, extra);
    L[k].id = ids[k];
  };
  const mon = (n) => S.srd.monsters.find((m) => m.name === n);
  put(
    'brena',
    'PNJ',
    {
      Raza: 'Humana',
      Oficio: 'Alcaldesa',
      Actitud: 'Amistoso',
      Quiere: 'Que nadie más desaparezca',
      Esconde: 'Su abuelo pagó la campana',
      Voz: 'Frases cortas, manos quietas',
    },
    `<p>Recibe al grupo en ${a('posada')} con una bolsa de 50 po y ojeras de tres noches.</p>`,
    { stat: mon('Plebeyo')?.id },
  );
  put(
    'osric',
    'PNJ',
    {
      Raza: 'Humano',
      Oficio: 'Sacristán',
      Actitud: 'Indiferente',
      Quiere: 'Devolver la vida a su hija',
      Esconde: 'Es él quien toca la campana',
      Voz: 'Susurra y mira al techo',
    },
    `<p>Cada toque levanta a un muerto de ${a('cripta')}. Cree que el séptimo será el de su hija.</p><p>Si le hablan de ella con respeto, puede rendirse: Persuasión CD 13.</p>`,
    { stat: mon('Acólito')?.id },
  );
  put(
    'tilo',
    'PNJ',
    {
      Raza: 'Mediano',
      Oficio: 'Pastor',
      Actitud: 'Amistoso',
      Quiere: 'Recuperar sus ovejas',
      Voz: 'Habla a las ovejas antes que a la gente',
    },
    `<p>Vio luz en ${a('cripta')} la noche del último toque. Conoce la entrada trasera, tapada por zarzas.</p>`,
  );
  put(
    'pueblo',
    'Lugar',
    { Tipo: 'Aldea', Región: 'Páramo de Hueso', Gobierna: names.brena },
    `<p>Cuarenta casas de pizarra alrededor de una iglesia sin campana. O eso dicen.</p>`,
  );
  put(
    'posada',
    'Lugar',
    { Tipo: 'Posada', Gobierna: 'La viuda Malpaso' },
    `<p>Noche modesta, 5 pp. El ganso disecado de la barra mira siempre hacia la iglesia.</p>`,
  );
  put(
    'cripta',
    'Lugar',
    { Tipo: 'Mazmorra' },
    `<blockquote class="leer"><p>La losa está corrida un palmo. Sube un aire frío que huele a cera y a tierra removida. Abajo, algo metálico se balancea sin llegar a sonar.</p></blockquote><p>Tres salas: osario, capilla y campanario hundido.</p>`,
  );
  put(
    'campana',
    'Objeto',
    { Rareza: 'Artefacto menor', Dueño: names.osric },
    `<p>CA 15, 30 PG. Romperla acaba con los toques. Quien la hace sonar pierde un año de vida y un muerto se levanta.</p>`,
  );
  put(
    'orden',
    'Facción',
    { Líder: 'Desconocido', Meta: 'Reunir las siete campanas', Símbolo: 'Un badajo partido' },
    `<p>Si la aventura gusta, aquí empieza la campaña: quedan seis campanas.</p>`,
  );
  put('ador', 'Dios', { Dominio: 'Los que mueren sin despedirse', Símbolo: 'Una vela al revés' }, '');
  put(
    'mision',
    'Misión',
    { Estado: 'Activa', Encarga: names.brena, Recompensa: '50 po y techo de por vida' },
    `<p>Tres vecinos han desaparecido tras tres toques. Hay que averiguar quién toca ${a('campana')} y pararlo antes del amanecer.</p>`,
  );
  put(
    'deuda',
    'Secreto',
    { 'Lo saben': names.brena },
    `<p>La encargó el abuelo de ${a('brena')} a la ${a('orden')}, para no perder a su mujer.</p>`,
  );
  const F = 34,
    H = 22,
    g = Array.from({ length: H }, () => Array(F).fill(' '));
  const room = (x, y, w, h, c = 's') => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) g[j][i] = c;
  };
  room(2, 8, 8, 7);
  room(13, 3, 9, 8);
  room(24, 11, 8, 9);
  room(10, 11, 7, 1, 't');
  room(16, 11, 1, 1, 't');
  room(22, 7, 5, 1, 't');
  room(26, 7, 1, 4, 't');
  room(5, 15, 1, 6, 't');
  room(26, 14, 4, 3, 'a');
  for (let y = 0; y < H; y++)
    for (let x = 0; x < F; x++)
      if (
        g[y][x] === ' ' &&
        [-1, 0, 1].some((j) => [-1, 0, 1].some((i) => /[sta]/.test(g[y + j]?.[x + i] || '')))
      )
        g[y][x] = 'x';
  g[11][10] = 'p';
  g[7][22] = 'p';
  g[10][26] = 'p';
  g[21][5] = 'p';
  const seen = Array.from({ length: H }, (_, y) =>
    Array.from({ length: F }, (_, x) =>
      x >= 1 && x <= 10 && y >= 7 && y <= 21 && !(y > 15 && x > 7) ? '1' : '0',
    ).join(''),
  ).join('');
  const foe = (n, name, x, y, hidden) => {
    const c = mon(n),
      m = {
        id: uid(),
        ref: c.id,
        name: name || n,
        hp: c.hp,
        max: c.hp,
        temp: 0,
        ac: c.ac,
        bonus: mod(c.ab[1]),
        conds: [],
        hidden,
      };
    return [m, { id: uid(), cs: m.id, s: 1, x, y }];
  };
  const e1 = [
      foe('Esqueleto', 'Esqueleto 1', 15, 5),
      foe('Esqueleto', 'Esqueleto 2', 19, 5),
      foe('Zombi', 'Zombi', 17, 8),
    ],
    e2 = [
      foe('Acólito', names.osric, 28, 12),
      foe('Zombi', 'Vecino 1', 25, 13, true),
      foe('Zombi', 'Vecino 2', 30, 13, true),
    ];
  const E = [
    { id: uid(), name: 'Capilla', round: 0, cs: e1.map((x) => x[0]) },
    { id: uid(), name: 'Campanario', round: 0, cs: e2.map((x) => x[0]) },
  ];
  const map = {
    id: uid(),
    name: 'Plano de la cripta',
    w: F,
    h: H,
    cells: g.map((r) => r.join('')).join(''),
    fog: true,
    seen,
    draws: [
      ['Osario', 4, 9],
      ['Capilla', 15.5, 4],
      ['Campanario', 25.5, 18.5],
    ].map(([t, x, y]) => ({ id: uid(), k: 'texto', c: '#f4f1ea', t, g: 0.7, p: [{ x, y }] })),
    tokens: [...e1.map((x) => ({ ...x[1], enc: E[0].id })), ...e2.map((x) => ({ ...x[1], enc: E[1].id }))],
  };
  const guion = {
    id: uid(),
    name: 'Guion',
    body: `<h2>Comienzo</h2><blockquote class="leer"><p>Es de noche en ${names.pueblo}. Lleváis medio cuenco de guiso cuando suena una campana, una sola vez. Nadie en la posada respira. «No tenemos campana», dice la alcaldesa.</p></blockquote><p>${a('brena')} pide ayuda: ${a('mision')}. ${a('tilo')} escucha desde la chimenea.</p><h2>El pueblo</h2><ul><li>${a('posada')}: el posadero vio a ${a('osric')} comprar siete velas.</li><li>Iglesia: huellas de arrastre hasta una losa. Investigación CD 12.</li><li>Cementerio: tres tumbas abiertas desde dentro. Medicina CD 10: llevan décadas muertos.</li></ul><h2>${names.cripta}</h2><ol><li>Osario. Vacío y tenso. Un hueso rueda solo.</li><li>Capilla. Combate con esqueletos y un zombi.</li><li>Campanario. ${a('osric')} alza la mano. ${a('campana')} cuelga sobre el agua. Los vecinos aún pueden salvarse si la rompen.</li></ol><h2>Secretos</h2><ul class="tareas"><li><input type="checkbox">&nbsp;Osric tiene una hija enterrada aquí.</li><li><input type="checkbox">&nbsp;El abuelo de Brena pagó la campana.</li><li><input type="checkbox">&nbsp;Hay otras seis.</li></ul><h2>Final</h2><p>Si la campana suena por séptima vez, algo que no es su hija responde.</p>`,
  };
  const ref = (k) => 'lore:' + ids[k],
    link = (x, y, label) => ({ id: uid(), a: ref(x), b: ref(y), label });
  return {
    campaign: { name: 'La campana de Valdehueso', kind: 'One-shot' },
    data: {
      lore: Object.values(L),
      docs: [guion],
      enc: E,
      maps: [map],
      state: [{ id: 'mesa', enc: E[0].id, map: map.id }],
      links: [
        link('brena', 'pueblo', 'gobierna'),
        link('osric', 'brena', 'le debe la casa'),
        link('osric', 'campana', 'la toca'),
        link('campana', 'cripta', 'cuelga en'),
        link('orden', 'campana', 'la fundió'),
        link('ador', 'cripta', 'enterrado en'),
        link('posada', 'pueblo', 'está en'),
        link('tilo', 'posada', 'duerme en'),
      ],
      sheets: [
        {
          id: uid(),
          name: 'Botín',
          tabs: [
            {
              name: 'Reparto',
              cols: { 0: 220 },
              cells: {
                A1: { v: 'Tesoro', b: true },
                B1: { v: 'Valor', b: true },
                A2: { v: 'Paga de la alcaldesa' },
                B2: { v: '50', f: 'po' },
                A3: { v: 'Cáliz de plata' },
                B3: { v: '25', f: 'po' },
                A4: { v: 'Anillo de Osric' },
                B4: { v: '10', f: 'po' },
                A6: { v: 'Total', b: true },
                B6: { v: '=SUMA(B2:B4)', f: 'po', b: true },
                A7: { v: 'Personajes' },
                B7: { v: '4' },
                A8: { v: 'Por personaje', b: true },
                B8: { v: '=B6/B7', f: 'po', b: true },
              },
            },
          ],
        },
      ],
    },
  };
}
