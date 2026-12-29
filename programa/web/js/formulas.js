// Fórmulas de la hoja: nombres en español o inglés, «;» o «,» entre argumentos.
import { roll } from './dados.js';
export const colName = (n) => {
  let s = '';
  for (n++; n; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
};
export const colNum = (s) => [...s].reduce((a, c) => a * 26 + c.charCodeAt(0) - 64, 0) - 1;
export const parseRef = (r) => {
  const m = r.replaceAll('$', '').match(/^([A-Z]+)(\d+)$/);
  return [+m[2] - 1, colNum(m[1])];
};
export const refName = (r, c) => colName(c) + (r + 1);
/** Número escrito a la española o a la inglesa; null si no lo es. */
export function toNum(v) {
  if (typeof v === 'number') return v;
  const s = String(v ?? '').trim();
  if (/^[+-]?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) return +s.replaceAll('.', '').replace(',', '.');
  if (/^[+-]?(\d+([.,]\d+)?|[.,]\d+)%$/.test(s)) return +s.slice(0, -1).replace(',', '.') / 100;
  return /^[+-]?(\d+([.,]\d*)?|[.,]\d+)$/.test(s) ? +s.replace(',', '.') : null;
}
class Err extends Error {}
const flat = (a) => a.flatMap((x) => (x && x.range ? x.range.flat() : [x]));
const nums = (a) =>
  flat(a)
    .filter((x) => x !== '' && x != null && typeof x !== 'boolean')
    .map(toNum)
    .filter((x) => x != null);
const N = (v) => {
  if (v === '' || v == null) return 0;
  if (typeof v === 'boolean') return +v;
  if (v?.range) return N(v.range[0][0]);
  const n = toNum(v);
  if (n == null) throw new Err('#¡VALOR!');
  return n;
};
const one = (v) => (v?.range ? v.range[0][0] : v);
const T = (v) => {
  v = one(v);
  return typeof v === 'boolean'
    ? v
      ? 'VERDADERO'
      : 'FALSO'
    : typeof v === 'number'
      ? String(v).replace('.', ',')
      : String(v ?? '');
};
const truth = (v) => {
  v = one(v);
  return typeof v === 'string' ? v !== '' && !/^(falso|false|0)$/i.test(v) : !!v;
};
const same = (a, b) => {
  const x = toNum(a),
    y = toNum(b);
  return x != null && y != null ? x === y : T(a).toLowerCase() === T(b).toLowerCase();
};
const crit = (c) => {
  c = one(c);
  const m = typeof c === 'string' && c.match(/^(<>|>=|<=|=|>|<)(.*)$/);
  if (!m)
    return typeof c === 'string' && /[*?]/.test(c)
      ? (
          (re) => (v) =>
            re.test(T(v))
        )(
          new RegExp(
            '^' +
              c
                .replace(/[.+^${}()|[\]\\]/g, '\\$&')
                .replaceAll('*', '.*')
                .replaceAll('?', '.') +
              '$',
            'i',
          ),
        )
      : (v) => same(v, c);
  const [, o, b] = m;
  return (v) =>
    o === '='
      ? same(v, b)
      : o === '<>'
        ? !same(v, b)
        : (
            (x) => (y) =>
              x != null && y != null && (o === '>' ? x > y : o === '<' ? x < y : o === '>=' ? x >= y : x <= y)
          )(toNum(v))(toNum(b));
};
const round = (v, d = 0, f = Math.round) => {
  const k = 10 ** N(d);
  return f(+(N(v) * k).toPrecision(14)) / k;
};
const F = {
  SUM: (a) => nums(a).reduce((x, y) => x + y, 0),
  AVERAGE: (a) => {
    const n = nums(a);
    if (!n.length) throw new Err('#¡DIV/0!');
    return n.reduce((x, y) => x + y, 0) / n.length;
  },
  MIN: (a) => {
    const n = nums(a);
    return n.length ? Math.min(...n) : 0;
  },
  MAX: (a) => {
    const n = nums(a);
    return n.length ? Math.max(...n) : 0;
  },
  COUNT: (a) => nums(a).length,
  COUNTA: (a) => flat(a).filter((x) => x !== '' && x != null).length,
  MEDIAN: (a) => {
    const n = nums(a).sort((x, y) => x - y),
      i = n.length >> 1;
    return n.length % 2 ? n[i] : (n[i - 1] + n[i]) / 2 || 0;
  },
  PRODUCT: (a) => nums(a).reduce((x, y) => x * y, 1),
  ROUND: ([v, d]) => round(v, d),
  ROUNDUP: ([v, d]) => (N(v) < 0 ? -round(-N(v), d, Math.ceil) : round(v, d, Math.ceil)),
  ROUNDDOWN: ([v, d]) => (N(v) < 0 ? -round(-N(v), d, Math.floor) : round(v, d, Math.floor)),
  INT: ([v]) => Math.floor(N(v)),
  ABS: ([v]) => Math.abs(N(v)),
  SQRT: ([v]) => {
    if (N(v) < 0) throw new Err('#¡NUM!');
    return Math.sqrt(N(v));
  },
  POWER: ([a, b]) => N(a) ** N(b),
  MOD: ([a, b]) => {
    if (!N(b)) throw new Err('#¡DIV/0!');
    return ((N(a) % N(b)) + N(b)) % N(b);
  },
  AND: (a) => flat(a).every(truth),
  OR: (a) => flat(a).some(truth),
  NOT: ([a]) => !truth(a),
  CONCATENATE: (a) => flat(a).map(T).join(''),
  LEN: ([a]) => T(a).length,
  UPPER: ([a]) => T(a).toUpperCase(),
  LOWER: ([a]) => T(a).toLowerCase(),
  LEFT: ([a, n]) => T(a).slice(0, n == null ? 1 : N(n)),
  RIGHT: ([a, n]) => T(a).slice(-(n == null ? 1 : N(n))),
  TRIM: ([a]) => T(a).trim().replace(/\s+/g, ' '),
  COUNTIF: ([r, c]) => flat([r]).filter(crit(c)).length,
  SUMIF: ([r, c, s]) => {
    const a = flat([r]),
      b = s ? flat([s]) : a,
      f = crit(c);
    return a.reduce((x, v, i) => x + (f(v) ? (toNum(b[i]) ?? 0) : 0), 0);
  },
  AVERAGEIF: ([r, c, s]) => {
    const a = flat([r]),
      b = s ? flat([s]) : a,
      f = crit(c),
      n = b
        .filter((_, i) => f(a[i]))
        .map(toNum)
        .filter((x) => x != null);
    if (!n.length) throw new Err('#¡DIV/0!');
    return n.reduce((x, y) => x + y, 0) / n.length;
  },
  VLOOKUP: ([v, r, c, near]) => {
    const rows = r?.range || [[r]],
      k = N(c) - 1;
    let best = null;
    const app = near == null || truth(near);
    for (const w of rows) {
      if (same(w[0], one(v))) return w[k] ?? '';
      if (app && toNum(w[0]) != null && toNum(one(v)) != null && toNum(w[0]) <= toNum(one(v))) best = w;
    }
    if (best) return best[k] ?? '';
    throw new Err('#N/D');
  },
  RAND: () => Math.random(),
  RANDBETWEEN: ([a, b]) => N(a) + Math.floor(Math.random() * (N(b) - N(a) + 1)),
  TODAY: () => new Date().toLocaleDateString('es-ES'),
  DICE: ([e]) => {
    try {
      return roll(T(e)).total;
    } catch {
      throw new Err('#¡VALOR!');
    }
  },
  ABILITYMOD: ([v]) => Math.floor((N(v) - 10) / 2),
};
export const ES = {
  SUMA: 'SUM',
  PROMEDIO: 'AVERAGE',
  MIN: 'MIN',
  MAX: 'MAX',
  CONTAR: 'COUNT',
  CONTARA: 'COUNTA',
  MEDIANA: 'MEDIAN',
  PRODUCTO: 'PRODUCT',
  REDONDEAR: 'ROUND',
  'REDONDEAR.MAS': 'ROUNDUP',
  'REDONDEAR.MENOS': 'ROUNDDOWN',
  ENTERO: 'INT',
  ABS: 'ABS',
  RAIZ: 'SQRT',
  RCUAD: 'SQRT',
  POTENCIA: 'POWER',
  RESIDUO: 'MOD',
  SI: 'IF',
  'SI.ERROR': 'IFERROR',
  Y: 'AND',
  O: 'OR',
  NO: 'NOT',
  CONCATENAR: 'CONCATENATE',
  CONCAT: 'CONCATENATE',
  LARGO: 'LEN',
  MAYUSC: 'UPPER',
  MINUSC: 'LOWER',
  IZQUIERDA: 'LEFT',
  DERECHA: 'RIGHT',
  ESPACIOS: 'TRIM',
  'CONTAR.SI': 'COUNTIF',
  'SUMAR.SI': 'SUMIF',
  'PROMEDIO.SI': 'AVERAGEIF',
  BUSCARV: 'VLOOKUP',
  ALEATORIO: 'RAND',
  'ALEATORIO.ENTRE': 'RANDBETWEEN',
  HOY: 'TODAY',
  DADOS: 'DICE',
  MODIFICADOR: 'ABILITYMOD',
};
export const NAMES = Object.keys(ES)
  .filter((k) => k !== 'RCUAD' && k !== 'CONCAT')
  .sort();

function lex(src) {
  const bare = src.replace(/"[^"]*"/g, ''),
    semi = bare.includes(';') || !/[\wÁÉÍÓÚÑáéíóúñ]\s*\(/.test(bare),
    out = [];
  const re = new RegExp(
    `\\s+|"((?:[^"]|"")*)"|(\\d+(?:[.${semi ? ',' : ''}]\\d+)?%?)|(?:'([^']+)'|([\\wÁÉÍÓÚÑáéíóúñ]+))!(\\$?[A-Za-z]{1,2}\\$?\\d+(?::\\$?[A-Za-z]{1,2}\\$?\\d+)?)|(\\$?[A-Za-z]{1,2}\\$?\\d+(?::\\$?[A-Za-z]{1,2}\\$?\\d+)?)(?![\\w(])|([A-Za-zÁÉÍÓÚÑáéíóúñ][\\wÁÉÍÓÚÑáéíóúñ.]*)|(<>|>=|<=|[-+*/^&=<>();,])`,
    'y',
  );
  while (re.lastIndex < src.length) {
    const at = re.lastIndex,
      m = re.exec(src);
    if (!m) throw new Err('#¿FÓRMULA?');
    if (m[1] != null) out.push({ k: 's', v: m[1].replaceAll('""', '"') });
    else if (m[2])
      out.push({ k: 'n', v: parseFloat(m[2].replace(',', '.')) / (m[2].endsWith('%') ? 100 : 1) });
    else if (m[5]) out.push({ k: 'r', v: m[5].toUpperCase(), tab: m[3] || m[4] });
    else if (m[6]) out.push({ k: 'r', v: m[6].toUpperCase() });
    else if (m[7])
      out.push({
        k: 'f',
        v: m[7]
          .toUpperCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, ''),
      });
    else if (m[8]) out.push({ k: 'o', v: m[8] === ',' && !semi ? ';' : m[8] });
    if (re.lastIndex === at) throw new Err('#¿FÓRMULA?');
  }
  return out;
}
function parse(src) {
  const t = lex(src);
  let i = 0;
  const is = (v) => t[i]?.k === 'o' && t[i].v === v,
    eat = (v) => {
      if (!is(v)) throw new Err('#¿FÓRMULA?');
      i++;
    };
  const bin = (next, ops) => () => {
    let a = next();
    while (t[i]?.k === 'o' && ops.includes(t[i].v)) {
      const o = t[i++].v;
      a = { o, a, b: next() };
    }
    return a;
  };
  const atom = () => {
    const x = t[i++];
    if (!x) throw new Err('#¿FÓRMULA?');
    if (x.k === 'n' || x.k === 's') return { v: x.v };
    if (x.k === 'r') return { ref: x.v, tab: x.tab };
    if (x.k === 'f') {
      if (!is('(')) {
        if (/^(VERDADERO|TRUE)$/.test(x.v)) return { v: true };
        if (/^(FALSO|FALSE)$/.test(x.v)) return { v: false };
        throw new Err('#¿NOMBRE?');
      }
      i++;
      const args = [];
      if (!is(')'))
        for (;;) {
          args.push(is(';') || is(')') ? { v: null } : cmp());
          if (!is(';')) break;
          i++;
        }
      eat(')');
      return { f: ES[x.v] || x.v, args };
    }
    if (x.v === '(') {
      const a = cmp();
      eat(')');
      return a;
    }
    if (x.v === '-') return { neg: pow() };
    if (x.v === '+') return pow();
    throw new Err('#¿FÓRMULA?');
  };
  const pow = () => {
    const a = atom();
    if (is('^')) {
      i++;
      return { o: '^', a, b: pow() };
    }
    return a;
  };
  const cmp = bin(bin(bin(bin(pow, ['*', '/']), ['+', '-']), ['&']), ['=', '<>', '<', '>', '<=', '>=']);
  const r = cmp();
  if (i < t.length) throw new Err('#¿FÓRMULA?');
  return r;
}
/** get(ref, pestaña) devuelve el valor ya calculado de una celda. */
export function evaluate(src, get) {
  const ev = (n) => {
    if (!n) return ''; // argumento que falta
    if ('v' in n) return n.v;
    if (n.ref) {
      if (!n.ref.includes(':')) return get(n.ref.replaceAll('$', ''), n.tab);
      const [a, b] = n.ref.split(':').map(parseRef),
        range = [];
      for (let r = Math.min(a[0], b[0]); r <= Math.max(a[0], b[0]); r++) {
        const w = [];
        for (let c = Math.min(a[1], b[1]); c <= Math.max(a[1], b[1]); c++) w.push(get(refName(r, c), n.tab));
        range.push(w);
      }
      return { range };
    }
    if ('neg' in n) return -N(ev(n.neg));
    if (n.f) {
      if (n.f === 'IF')
        return truth(ev(n.args[0])) ? (n.args[1] ? ev(n.args[1]) : true) : n.args[2] ? ev(n.args[2]) : false;
      if (n.f === 'IFERROR') {
        try {
          return one(ev(n.args[0]));
        } catch (e) {
          if (e instanceof Err) return ev(n.args[1]);
          throw e;
        }
      }
      if (!Object.hasOwn(F, n.f)) throw new Err('#¿NOMBRE?');
      return F[n.f](n.args.map(ev));
    }
    const a = one(ev(n.a)),
      b = one(ev(n.b));
    switch (n.o) {
      case '+':
        return N(a) + N(b);
      case '-':
        return N(a) - N(b);
      case '*':
        return N(a) * N(b);
      case '/':
        if (!N(b)) throw new Err('#¡DIV/0!');
        return N(a) / N(b);
      case '^':
        return N(a) ** N(b);
      case '&':
        return T(a) + T(b);
      case '=':
        return same(a, b);
      case '<>':
        return !same(a, b);
    }
    const x = toNum(a),
      y = toNum(b),
      c = x != null && y != null ? x - y : T(a).localeCompare(T(b), 'es');
    return n.o === '<' ? c < 0 : n.o === '>' ? c > 0 : n.o === '<=' ? c <= 0 : c >= 0;
  };
  const v = one(ev(parse(src)));
  return v == null ? '' : typeof v === 'number' ? +v.toPrecision(14) : v;
}
export const isErr = (e) => e instanceof Err;
export const cycle = () => new Err('#¡CICLO!');
export const noRef = () => new Err('#¡REF!');
const cells = /("(?:[^"]|"")*")|((?:'[^']+'|[\wÁÉÍÓÚÑáéíóúñ]+)!)?(\$?)([A-Za-z]{1,2})(\$?)(\d+)(?![\w(])/g;
/** Reescribe las referencias al copiar (dr, dc) o al meter o quitar filas y columnas. */
export const shift = (f, dr, dc) =>
  f.replace(cells, (m, s, t, a, c, b, r, i) => {
    if (s || /[\w.]/.test(f[i - 1] || '')) return m;
    const nc = a ? colNum(c.toUpperCase()) : colNum(c.toUpperCase()) + dc,
      nr = b ? +r : +r + dr;
    return nc < 0 || nr < 1 ? '#¡REF!' : (t || '') + a + colName(nc) + b + nr;
  });
const spans =
  /("(?:[^"]|"")*")|((?:'[^']+'|[\wÁÉÍÓÚÑáéíóúñ]+)!)?(\$?[A-Za-z]{1,2}\$?\d+)(?::(\$?[A-Za-z]{1,2}\$?\d+))?(?![\w(])/g;
/** mine(pestaña o null): si esa referencia mira a la pestaña que cambia. Un rango recortado encoge; si desaparece entero, #¡REF!. */
export const moveRefs = (f, axis, at, n, mine = (t) => t == null) =>
  f.replace(spans, (m, s, t, x, y, i) => {
    if (s || /[\w.]/.test(f[i - 1] || '') || !mine(t ? t.slice(0, -1).replace(/^'|'$/g, '') : null)) return m;
    const mv = (ref, end) => {
      const [, a, c, b, r] = ref.match(/(\$?)([A-Za-z]+)(\$?)(\d+)/);
      let R = +r - 1,
        C = colNum(c.toUpperCase()),
        k = axis === 'r' ? R : C,
        gone = n < 0 && k >= at && k < at - n;
      if (gone) k = end ? at - 1 : at;
      else if (k >= at) k += n;
      axis === 'r' ? (R = k) : (C = k);
      return { gone, ref: a + colName(C) + b + (R + 1) };
    };
    const p = mv(x, false),
      q = y && mv(y, true);
    return p.gone && (!q || q.gone) ? '#¡REF!' : (t || '') + p.ref + (q ? ':' + q.ref : '');
  });
export const renameTab = (f, old, name) =>
  f.replace(spans, (m, s, t) =>
    !s && t && t.slice(0, -1).replace(/^'|'$/g, '').toLowerCase() === old.toLowerCase()
      ? `'${name}'!` + m.slice(t.length)
      : m,
  );
/** Para Excel: nombres en inglés, comas y punto decimal. */
export function toExcel(src) {
  return lex(src)
    .map((t) =>
      t.k === 's'
        ? `"${t.v.replaceAll('"', '""')}"`
        : t.k === 'n'
          ? t.v
          : t.k === 'r'
            ? (t.tab ? `'${t.tab}'!` : '') + t.v
            : t.k === 'f'
              ? { VERDADERO: 'TRUE', FALSO: 'FALSE' }[t.v] || ES[t.v] || t.v
              : t.v === ';'
                ? ','
                : t.v,
    )
    .join('');
}
