// Tablas para improvisar. {x} dentro de un resultado tira en otra tabla; 2d6 se resuelve solo.
import { S } from './nucleo.js';
import { roll } from './dados.js';

const L = (s) => s.split('|');
const PARTES = {
  silaba: L('Al|Bra|Cor|Da|El|Fen|Gar|Hal|Is|Jor|Ka|Lu|Mar|Nor|Or|Per|Quin|Ro|Sa|Tor|Ul|Var|Wen|Ya|Zor'),
  fin: L('dric|la|mir|na|ric|sa|ven|wyn|dan|ra|gard|lia|thos|nor|ba|dor|mina|las|rek|via'),
  apellido: L(
    'Tresrobles|del Vado|Manoseca|Cuervonegro|de la Hoz|Piedrahíta|Salobre|Matalobos|Candil|Bajorrelieve|Quebrantahuesos|del Páramo|Sietecuerdas|Malpaso|Cardo|Aguaclara|Escarcha|Rompeyelmos|del Molino|Ceniza',
  ),
  oficio: L(
    'herrera|barquero|pastora|escriba|cazador|partera|sepulturero|tabernera|buhonero|guardia|curandera|minero|cartógrafa|molinero|contrabandista|monje|carbonera|juglar|prestamista|apicultora',
  ),
  gesto: L(
    'habla en susurros|nunca mira a los ojos|ríe a destiempo|huele a humo|cuenta monedas mientras escucha|cojea de una pierna|repite la última palabra que oye|lleva guantes en pleno verano|tararea la misma nana|se rasca una cicatriz|corrige la gramática|bosteza sin parar',
  ),
  quiere: L(
    'saldar una deuda|encontrar a su hermano|vender un mapa falso|salir del pueblo esta noche|vengarse del alcalde|que nadie abra el sótano|recuperar un anillo|un favor que no puede explicar|que alguien crea su historia|casarse antes del invierno',
  ),
  animal: L('Ganso|Jabalí|Grifo|Tejón|Lucio|Cuervo|Ciervo|Sapo|Basilisco|Gato|Oso|Zorro'),
  adj: L('Tuerto|Borracho|Dorado|Cojo|Alegre|Ahorcado|Sonámbulo|Azul|Sin Rey|Hambriento|Dormido|Valiente'),
  cosa: L(
    'un diente de plata|una llave sin cerradura|una carta sin abrir dirigida a un muerto|un dado que siempre saca 3|un mechón trenzado con hilo rojo|un silbato que no suena|medio mapa|una moneda de un reino que no existe|un ojo de cristal que sigue la luz|una lista de nombres, uno tachado|un frasco con niebla|una campanilla de barro',
  ),
};
export const TABLAS = [
  { id: 'nombre', name: 'Nombre', lore: 'PNJ', rows: ['{silaba}{fin} {apellido}'] },
  {
    id: 'pnj',
    name: 'Desconocido',
    lore: 'PNJ',
    rows: ['{silaba}{fin} {apellido}. De oficio, {oficio}; {gesto}. Quiere {quiere}.'],
  },
  {
    id: 'taberna',
    name: 'Taberna',
    lore: 'Lugar',
    rows: ['El {animal} {adj}. Fama: {fama}. Esta noche {noche}.'],
    fama: L(
      'el guiso, que nadie sabe de qué es|las camas sin pulgas|las peleas de los jueves|una bodega que no enseñan|el vino aguado|un oso disecado que parpadea',
    ),
    noche: L(
      'canta una juglar que busca a alguien|dos familias celebran una boda tensa|no queda sitio: hay feria|un forastero paga todas las rondas|la dueña no aparece|el perro no deja de ladrar a la chimenea',
    ),
  },
  {
    id: 'rumor',
    name: 'Rumor',
    lore: 'Secreto',
    rows: L(
      'El molino gira sin viento desde hace tres noches.|El nuevo sacerdote no proyecta sombra a mediodía.|Alguien compra huesos y paga en plata buena.|El puente cobra peaje, pero nadie ha visto al que cobra.|La mina cerró porque los picos golpeaban desde el otro lado.|Hay un caballo ensillado que vuelve solo cada luna.|La baronesa murió en primavera y sigue firmando cartas.|Los pescadores han dejado de comer lo que pescan.|Un niño dibuja sitios que no ha visitado y acierta.|El pozo devuelve las monedas.|Las estatuas del cementerio han cambiado de postura.|El recaudador busca a un grupo que se parece a vosotros.',
    ),
  },
  {
    id: 'gancho',
    name: 'Aventura',
    lore: 'Misión',
    rows: L(
      'Una caravana llega puntual y vacía; su dueño paga 2d6 × 10 po por saber qué pasó.|El eclipse es mañana y el reloj del templo ha empezado a ir hacia atrás.|Piden escolta para un ataúd que pesa demasiado.|Todos en la aldea despiertan con la misma palabra escrita en la mano.|Un noble quiere que roben algo de su propia casa.|El dragón ha enviado un mensajero: quiere contratarles.|Una bruja ofrece un deseo a quien le devuelva su nombre.|La cosecha crece en espiral alrededor de una puerta enterrada.|Un preso será ejecutado al alba y jura que el verdugo es el culpable.|El faro se ha encendido solo, pero apunta tierra adentro.',
    ),
  },
  {
    id: 'camino',
    name: 'En el camino',
    lore: 'Suceso',
    rows: L(
      'Un carro volcado y nadie alrededor. La sopa sigue caliente.|1d6 peregrinos piden compartir fuego; uno no come.|Niebla densa: desventaja en Percepción durante 1d4 horas.|Un mojón señala una aldea que no sale en el mapa.|Huellas grandes que terminan en mitad del barro.|Un vendedor de amuletos huye y no dice de qué.|Un puente de cuerda, y alguien ha cortado dos de cada tres nudos.|Un ciervo blanco les sigue de lejos.|Una horca vacía con la soga recién cortada.|Bandidos novatos, muertos de miedo: 2d4.|Una torre en ruinas con una luz en la ventana.|Lluvia de ranas. Una habla.',
    ),
  },
  {
    id: 'clima',
    name: 'Clima',
    rows: L(
      'Despejado y frío.|Calor pegajoso, tormenta al caer la tarde.|Llovizna que no para.|Viento fuerte: desventaja en ataques a distancia.|Niebla hasta media mañana.|Nieve fina: las huellas se ven.|Aguacero: terreno difícil fuera del camino.|Cielo verde y ni un pájaro.',
    ),
  },
  { id: 'baratija', name: 'En el bolsillo', lore: 'Objeto', rows: ['{cosa}'] },
  {
    id: 'botin1',
    name: 'Botín, VD 0 a 4',
    rows: L(
      '5d6 pc|4d6 pp|3d6 po|3d6 po y {cosa}|2d6 po y una gema de 10 po|1d6 × 10 po y una poción de curación',
    ),
  },
  {
    id: 'botin2',
    name: 'Botín, VD 5 a 10',
    rows: L(
      '4d6 × 10 pp y 2d6 × 5 po|4d6 × 10 po|2d6 × 10 po y 1d4 gemas de 50 po|3d6 × 10 po y {cosa}|2d6 × 10 po y un objeto mágico: {magico}',
    ),
  },
  {
    id: 'botin3',
    name: 'Botín, VD 11 o más',
    rows: L(
      '4d6 × 100 po|2d6 × 100 po y 1d6 gemas de 100 po|1d6 × 100 po, 1d6 × 10 ppt y {cosa}|2d6 × 100 po y dos objetos mágicos: {magico} y {magico}',
    ),
  },
  {
    id: 'estancia',
    name: 'Sala de mazmorra',
    lore: 'Lugar',
    rows: L(
      'Comedor puesto para doce; una silla está caliente.|Biblioteca inundada hasta la rodilla.|Forja encendida sin herrero.|Capilla con el dios tachado de todas las paredes.|Jaulas abiertas desde dentro.|Un espejo que va medio segundo tarde.|Escalera que baja más peldaños de los que sube.|Almacén de estatuas de gente asustada.|Una fuente seca que suena a agua.|Dormitorio infantil, impecable, a veinte metros bajo tierra.',
    ),
  },
  {
    id: 'pifia',
    name: 'Pifia',
    rows: L(
      'El arma cae a 1d6 casillas pequeñas de ti: recogerla cuesta tu interacción.|Pierdes el equilibrio: el próximo ataque contra ti tiene ventaja.|La cuerda, la correa o el mango se rompe y tarda 1 minuto en arreglarse.|Golpeas la pared; el ruido se oye en la sala contigua.|Te tapa la visión un aliado: no puedes hacer reacciones esta ronda.|Nada grave, pero todos lo han visto.',
    ),
  },
];
const any = (a) => a[Math.floor(Math.random() * a.length)];
export function rollTable(t) {
  const fill = (s, d = 0) =>
    d > 4
      ? s
      : s.replace(/\{(\w+)\}/g, (_, k) =>
          k === 'magico'
            ? any(S.srd.magic).name.toLowerCase()
            : fill(any(t[k] || PARTES[k] || TABLAS.find((x) => x.id === k)?.rows || ['…']), d + 1),
        );
  const s = fill(any(t.rows)).replace(
    /(\d+d\d+(?:\s*[+-]\s*\d+(?!d|\d))?)(?: × (\d+))?/g,
    (_, e, k) => roll(e).total * (k || 1),
  );
  return s[0].toUpperCase() + s.slice(1);
}
