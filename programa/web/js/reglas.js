// Reglas de consulta rápida (5e, 2014) y cálculo de encuentros.
export const XP = {
  0: 10,
  '1/8': 25,
  '1/4': 50,
  '1/2': 100,
  1: 200,
  2: 450,
  3: 700,
  4: 1100,
  5: 1800,
  6: 2300,
  7: 2900,
  8: 3900,
  9: 5000,
  10: 5900,
  11: 7200,
  12: 8400,
  13: 10000,
  14: 11500,
  15: 13000,
  16: 15000,
  17: 18000,
  18: 20000,
  19: 22000,
  20: 25000,
  21: 33000,
  22: 41000,
  23: 50000,
  24: 62000,
  25: 75000,
  26: 90000,
  27: 105000,
  28: 120000,
  29: 135000,
  30: 155000,
};
export const CRS = Object.keys(XP).sort((a, b) => crNum(a) - crNum(b));
export function crNum(c) {
  const [a, b] = String(c ?? 0).split('/');
  return b ? a / b : +a || 0;
}
const UMBRAL = [
  [25, 50, 75, 100],
  [50, 100, 150, 200],
  [75, 150, 225, 400],
  [125, 250, 375, 500],
  [250, 500, 750, 1100],
  [300, 600, 900, 1400],
  [350, 750, 1100, 1700],
  [450, 900, 1400, 2100],
  [550, 1100, 1600, 2400],
  [600, 1200, 1900, 2800],
  [800, 1600, 2400, 3600],
  [1000, 2000, 3000, 4500],
  [1100, 2200, 3400, 5100],
  [1250, 2500, 3800, 5700],
  [1400, 2800, 4300, 6400],
  [1600, 3200, 4800, 7200],
  [2000, 3900, 5900, 8800],
  [2100, 4200, 6300, 9500],
  [2400, 4900, 7300, 10900],
  [2800, 5700, 8500, 12700],
];
/** Dificultad de un encuentro: {name, xp} con los umbrales por nivel y el multiplicador por número. */
export function difficulty(levels, xps) {
  if (!levels.length || !xps.length) return null;
  const lim = [0, 1, 2, 3].map((i) =>
    levels.reduce((a, l) => a + UMBRAL[Math.min(20, Math.max(1, l)) - 1][i], 0),
  );
  const steps = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5],
    n = xps.length;
  const k =
    (n === 1 ? 1 : n === 2 ? 2 : n <= 6 ? 3 : n <= 10 ? 4 : n <= 14 ? 5 : 6) +
    (levels.length < 3 ? 1 : levels.length > 5 ? -1 : 0);
  const sum = xps.reduce((a, b) => a + b, 0),
    adj = sum * steps[k];
  return {
    name:
      adj < lim[0]
        ? 'Trivial'
        : adj < lim[1]
          ? 'Fácil'
          : adj < lim[2]
            ? 'Media'
            : adj < lim[3]
              ? 'Difícil'
              : 'Mortal',
    rank: lim.filter((x) => adj >= x).length,
    xp: sum,
  };
}
export const profByCr = (cr) => 2 + Math.floor(Math.max(0, crNum(cr) - 1) / 4);

export const REGLAS = [
  [
    'Lo básico',
    [
      [
        'Resolver algo',
        [
          'El jugador dice qué intenta.',
          'Si puede fallar y fallar importa: 1d20 + modificador contra una CD.',
          'Si iguala o supera la CD, lo consigue.',
          'Tú cuentas qué cambia.',
        ],
      ],
      [
        'Dificultad',
        [
          ['Muy fácil', 5],
          ['Fácil', 10],
          ['Media', 15],
          ['Difícil', 20],
          ['Muy difícil', 25],
          ['Casi imposible', 30],
        ],
      ],
      [
        'Ventaja y desventaja',
        [
          'Tira dos d20: el mejor con ventaja, el peor con desventaja.',
          'No se acumulan.',
          'Si hay de ambas, se anulan todas.',
        ],
      ],
      [
        'Pasiva',
        [
          '10 + modificador, sin tirar.',
          'Ventaja +5, desventaja −5.',
          'Úsala para saber si alguien nota algo sin avisar a la mesa.',
        ],
      ],
      [
        'Inspiración',
        [
          'Dala por jugar bien el personaje.',
          'Se gasta para tener ventaja en una tirada.',
          'Se tiene o no se tiene.',
        ],
      ],
      ['Prueba enfrentada', ['Tiran los dos y gana el más alto.', 'En empate, todo sigue como estaba.']],
      ['Prueba de grupo', ['Tiran todos.', 'Si acierta al menos la mitad, el grupo lo logra.']],
    ],
  ],
  [
    'Combate',
    [
      [
        'Orden',
        [
          'Decide si alguien está sorprendido.',
          'Todos tiran iniciativa: 1d20 + Destreza.',
          'De mayor a menor. Una ronda son 6 segundos.',
          'Un sorprendido no se mueve ni actúa en su primer turno.',
        ],
      ],
      [
        'En tu turno',
        [
          'Movimiento, repartido como quieras.',
          'Una acción.',
          'Una acción adicional, si algo te la da.',
          'Una interacción con un objeto.',
          'Una reacción por ronda, también fuera de tu turno.',
        ],
      ],
      [
        'Atacar',
        [
          '1d20 + bonificador contra la CA.',
          '20 natural: crítico, dobla los dados de daño.',
          '1 natural: siempre falla.',
          'A distancia con un enemigo a 1,5 m: desventaja.',
          'Más allá del alcance normal: desventaja.',
        ],
      ],
      [
        'Acciones',
        [
          ['Atacar', 'Un ataque, o más con Ataque adicional'],
          ['Lanzar un conjuro', 'Según su tiempo de lanzamiento'],
          ['Correr', 'Dobla tu movimiento'],
          ['Destrabarse', 'No provocas ataques de oportunidad'],
          ['Esquivar', 'Desventaja para atacarte, ventaja en salvaciones de Destreza'],
          ['Ayudar', 'Das ventaja a un aliado'],
          ['Esconderse', 'Sigilo contra Percepción'],
          ['Preparar', 'Actúas con tu reacción cuando ocurra algo'],
          ['Buscar', 'Percepción o Investigación'],
          ['Usar un objeto', 'Beber una poción, por ejemplo'],
        ],
      ],
      [
        'Agarrar y empujar',
        [
          'Sustituyen a un ataque.',
          'Atletismo contra Atletismo o Acrobacias.',
          'Agarrar: velocidad 0.',
          'Empujar: derribado o 1,5 m atrás.',
          'Hasta un tamaño más que tú.',
        ],
      ],
      [
        'Ataque de oportunidad',
        [
          'Cuando un enemigo sale de tu alcance.',
          'Gasta tu reacción: un ataque cuerpo a cuerpo.',
          'No si se destraba o se teleporta.',
        ],
      ],
      [
        'Cobertura',
        [
          ['Media', '+2 a CA y Destreza'],
          ['Tres cuartos', '+5 a CA y Destreza'],
          ['Total', 'No se le puede apuntar'],
        ],
      ],
      [
        'Dos armas',
        [
          'Atacas con un arma ligera en una mano.',
          'Acción adicional: ataca con la otra, también ligera.',
          'Ese daño no suma el modificador.',
        ],
      ],
    ],
  ],
  [
    'Vida y muerte',
    [
      ['A 0 puntos de golpe', ['Inconsciente.', 'Si el daño sobrante iguala tu máximo, mueres.']],
      [
        'Salvación de muerte',
        [
          ['10 o más', 'Un éxito'],
          ['9 o menos', 'Un fallo'],
          ['20', 'Recuperas 1 PG'],
          ['1', 'Dos fallos'],
          ['Recibir daño', 'Un fallo; dos si es crítico'],
          ['3 éxitos', 'Estable'],
          ['3 fallos', 'Muerte'],
        ],
      ],
      ['Estabilizar', ['Medicina CD 10, o útiles de sanador sin tirar.', 'Recupera 1 PG tras 1d4 horas.']],
      ['Descanso corto', ['1 hora.', 'Gasta dados de golpe: dado + Constitución cada uno.']],
      [
        'Descanso largo',
        [
          '8 horas, uno cada 24.',
          'Todos los PG y la mitad de los dados de golpe.',
          'Vuelven los espacios de conjuro.',
        ],
      ],
      [
        'Resistencia',
        [
          'Mitad de daño, redondeando abajo.',
          'Vulnerable: el doble. Inmune: nada.',
          'Los PG temporales se pierden primero y no se suman.',
        ],
      ],
    ],
  ],
  [
    'Magia',
    [
      [
        'Concentración',
        [
          'Solo un conjuro a la vez.',
          'Al recibir daño: salvación de Constitución.',
          'CD 10 o la mitad del daño, lo que sea mayor.',
          'Se rompe si quedas incapacitado.',
        ],
      ],
      [
        'Números',
        [
          ['CD de salvación', '8 + competencia + característica'],
          ['Ataque de conjuro', 'competencia + característica'],
        ],
      ],
      [
        'Acción adicional',
        [
          'Si lanzas un conjuro como acción adicional, ese turno solo puedes lanzar además un truco de 1 acción.',
        ],
      ],
      ['Ritual', ['10 minutos más y no gasta espacio.']],
      [
        'Áreas',
        [
          'Cono: tan ancho como lejos llega.',
          'Cubo: el origen está en una cara.',
          'Esfera y cilindro: desde el centro.',
          'Con cobertura total no te alcanza.',
        ],
      ],
    ],
  ],
  [
    'Exploración',
    [
      [
        'Viaje',
        [
          ['Rápido', '6 km/h, 45 km al día, −5 a Percepción pasiva'],
          ['Normal', '4,5 km/h, 36 km al día'],
          ['Lento', '3 km/h, 27 km al día, permite sigilo'],
        ],
      ],
      [
        'Luz',
        [
          ['Tenue', 'Desventaja en Percepción por vista'],
          ['Oscuridad', 'Cegado'],
          ['Visión en la oscuridad', 'Oscuridad como tenue, tenue como brillante'],
          ['Antorcha', '6 m brillante y 6 m tenue, 1 hora'],
          ['Lámpara', '4,5 m brillante y 9 m tenue, 6 horas'],
        ],
      ],
      ['Caída', ['1d6 por cada 3 m, hasta 20d6.', 'Quedas derribado.']],
      [
        'Terreno difícil',
        [
          'Cada metro cuesta dos.',
          'Igual al trepar, nadar o arrastrarse.',
          'Ponerse en pie o llevar a alguien agarrado: la mitad de tu velocidad.',
        ],
      ],
      [
        'Saltar',
        [
          ['Largo', 'Tu Fuerza × 30 cm con carrerilla de 3 m'],
          ['Alto', '90 cm + 30 cm por modificador de Fuerza'],
          ['Parado', 'La mitad'],
        ],
      ],
      [
        'Trampas',
        [
          ['Contratiempo', 'CD 10 a 11, +3 a +5, 1d10'],
          ['Peligrosa', 'CD 12 a 15, +6 a +8, 2d10'],
          ['Mortal', 'CD 16 a 20, +9 a +12, 4d10'],
        ],
      ],
      [
        'Aguantar la respiración',
        [
          '1 minuto + modificador de Constitución.',
          'Después, tantas rondas como ese modificador (mínimo 1) y a 0 PG.',
        ],
      ],
    ],
  ],
  [
    'Dirigir',
    [
      [
        'Primera sesión',
        [
          'Pregunta qué quieren jugar y qué no quieren ver.',
          'Que los personajes ya se conozcan.',
          'Empieza con algo pasando, no en silencio.',
          'Prepara un lugar, tres personajes y un problema.',
        ],
      ],
      [
        'Preparar una sesión',
        [
          'Un comienzo fuerte.',
          'Tres escenas posibles, no un guion.',
          'Tres secretos que pueden descubrir en cualquier sitio.',
          'Dos PNJ con algo que quieren.',
          'Un encuentro y un premio.',
        ],
      ],
      [
        'En la mesa',
        [
          'Describe dos sentidos y acaba con «¿qué hacéis?».',
          'Di «sí, pero…» antes que «no».',
          'Si no recuerdas la regla, decide y mírala luego.',
          'No escondas la pista clave detrás de una sola tirada.',
          'Si se atascan, que alguien entre por la puerta.',
        ],
      ],
      [
        'Improvisar un enemigo',
        [
          ['VD 1/4', 'CA 13, 15 PG, +3, 5 de daño, CD 11'],
          ['VD 1', 'CA 13, 30 PG, +4, 10 de daño, CD 12'],
          ['VD 3', 'CA 14, 60 PG, +5, 20 de daño, CD 13'],
          ['VD 5', 'CA 15, 90 PG, +6, 30 de daño, CD 14'],
          ['VD 8', 'CA 16, 135 PG, +8, 45 de daño, CD 15'],
          ['VD 12', 'CA 17, 195 PG, +10, 65 de daño, CD 17'],
          ['VD 17', 'CA 19, 270 PG, +12, 90 de daño, CD 19'],
          ['VD 20', 'CA 20, 315 PG, +14, 105 de daño, CD 21'],
        ],
      ],
      [
        'Actitud',
        [
          ['Amistoso', 'CD 0 ayuda sin riesgo, 10 riesgo menor, 20 riesgo grande'],
          ['Indiferente', 'CD 0 no estorba, 10 ayuda sin riesgo, 20 riesgo menor'],
          ['Hostil', 'CD 0 se opone, 10 no hace daño, 20 ayuda sin riesgo'],
        ],
      ],
      [
        'Monedas',
        [
          ['1 po', '10 pp, 100 pc'],
          ['1 pp', '10 pc'],
          ['1 ppt', '10 po'],
          ['1 pe', '5 pp'],
        ],
      ],
    ],
  ],
  [
    'Personaje',
    [
      [
        'Características',
        [
          ['Fuerza', 'Atletismo'],
          ['Destreza', 'Acrobacias, Juego de Manos, Sigilo'],
          ['Constitución', 'Aguante, concentración'],
          ['Inteligencia', 'Arcanos, Historia, Investigación, Naturaleza, Religión'],
          ['Sabiduría', 'Medicina, Percepción, Perspicacia, Supervivencia, Trato con Animales'],
          ['Carisma', 'Engaño, Interpretación, Intimidación, Persuasión'],
        ],
      ],
      [
        'Subir de nivel',
        [
          ['2', '300 PX'],
          ['3', '900 PX'],
          ['4', '2700 PX'],
          ['5', '6500 PX'],
          ['6', '14 000 PX'],
          ['7', '23 000 PX'],
          ['8', '34 000 PX'],
          ['9', '48 000 PX'],
          ['10', '64 000 PX'],
          ['11', '85 000 PX'],
          ['12', '100 000 PX'],
          ['13', '120 000 PX'],
          ['14', '140 000 PX'],
          ['15', '165 000 PX'],
          ['16', '195 000 PX'],
          ['17', '225 000 PX'],
          ['18', '265 000 PX'],
          ['19', '305 000 PX'],
          ['20', '355 000 PX'],
        ],
      ],
      [
        'Competencia',
        [
          ['Nivel 1 a 4', '+2'],
          ['5 a 8', '+3'],
          ['9 a 12', '+4'],
          ['13 a 16', '+5'],
          ['17 a 20', '+6'],
        ],
      ],
      ['Sintonización', ['Un descanso corto con el objeto.', 'Tres objetos a la vez, como mucho.']],
    ],
  ],
];
