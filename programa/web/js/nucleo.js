// Puerta única a lo común: las pantallas importan de aquí; el código está en nucleo/.
export * from './nucleo/basico.js'; // Lo más básico: buscar y crear elementos, números y textos.
export * from './nucleo/iconos.js'; // Iconos (trazos SVG) y botones.
export * from './nucleo/datos.js'; // Hablar con el servidor y guardar: list, get, save, add, del.
export * from './nucleo/ventanas.js'; // Avisos, diálogos, menús, campos y archivos.
export * from './nucleo/html.js'; // Limpieza del HTML que viene de fuera.
export * from './nucleo/referencias.js'; // Enlaces entre elementos («lore:123»), buscador y relaciones.
