// Release notes shown in the "Novedades" window after an update.
// Add a new entry AT THE TOP on every deploy that changes something visible; the newest version is CHANGELOG[0].
// type: 'nuevo' | 'mejora' | 'arreglo'
export const CHANGELOG = [
  {
    version: '1.3.0',
    date: '2026-12-11',
    title: 'Cuotas de mantenimiento',
    changes: [
      { type: 'nuevo', area: 'Proyectos', text: 'El mantenimiento genera sus cuotas: elegís el primer vencimiento, la cantidad y si se cobran en dólares o en pesos. El monto sale del porcentaje.' },
      { type: 'nuevo', area: 'Cobros', text: 'Cada cuota tiene su botón Cobrar. Se registra el método de pago, si entró en pesos o dólares y a qué cuenta.' },
      { type: 'mejora', area: 'Cobros', text: 'Las cuotas en dólares se pasan a pesos con el dólar del día del cobro.' },
      { type: 'arreglo', area: 'Proyectos', text: 'Pagar una cuota ya no marca como cobrado otro hito anterior.' },
    ],
  },
  {
    version: '1.2.0',
    date: '2026-12-10',
    title: 'Modo claro y mejor en celular y tablet',
    changes: [
      { type: 'nuevo', area: 'General', text: 'Modo claro. Se cambia con el botón de sol/luna o en Configuración › Apariencia (Sistema, Claro u Oscuro).' },
      { type: 'mejora', area: 'Tablet', text: 'En tablet el menú pasa a una barra lateral con íconos.' },
      { type: 'mejora', area: 'Celulares', text: 'Pagos y Bóveda se ven como lista, las tareas se recorren deslizando entre columnas y los botones son más fáciles de tocar.' },
      { type: 'mejora', area: 'Proyectos', text: 'La ventana para crear o editar un proyecto está rediseñada.' },
      { type: 'mejora', area: 'General', text: 'Las ventanas de cobro, movimiento y la configuración tienen el diseño nuevo.' },
    ],
  },
  {
    version: '1.1.0',
    date: '2026-12-10',
    title: 'Nuevo diseño y actualizaciones automáticas',
    changes: [
      { type: 'nuevo', area: 'General', text: 'La app se actualiza sola: cuando se publica una versión nueva, se aplica en la PC, el navegador y los celulares sin reinstalar nada.' },
      { type: 'nuevo', area: 'General', text: 'Después de cada actualización aparece esta ventana con el detalle de lo que cambió.' },
      { type: 'nuevo', area: 'Inicio', text: 'Pantalla de inicio con el resumen del equipo.' },
      { type: 'nuevo', area: 'Tareas', text: 'Sección de tareas con responsable y estado.' },
      { type: 'nuevo', area: 'Pagos', text: 'Sección de pagos y reparto.' },
      { type: 'nuevo', area: 'Bóveda', text: 'Bóveda de accesos cifrada, que se bloquea sola tras 5 minutos sin uso.' },
      { type: 'mejora', area: 'Proyectos', text: 'Vista de proyectos rediseñada.' },
      { type: 'mejora', area: 'Celulares', text: 'Se puede instalar en Android e iPhone desde el navegador y abre sin conexión.' },
    ],
  },
];

export const CURRENT_VERSION = CHANGELOG[0].version;

// Releases the user has not seen yet: everything above the last seen version (only the latest if unknown).
export function unseenReleases(seen, log = CHANGELOG) {
  if (seen === log[0].version) return [];
  const idx = log.findIndex((r) => r.version === seen);
  return idx === -1 ? [log[0]] : log.slice(0, idx);
}
