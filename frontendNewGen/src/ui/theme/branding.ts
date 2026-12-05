// ÚNICO archivo de marca: cambia colores y tipografía aquí y toda la UI se actualiza.
// El ítem activo del sidebar usa el color de fondo de la página (bg) para fundirse con ella.
// Paleta de GID Industries: blanco, negro, rojo y azul (logo en assets/gidLogo.png, fondo transparente).
// Rojo es acento de marca; los estados semánticos (ok/alerta/pend, semáforo) conservan sus colores
// propios para no confundir "rojo de marca" con "rojo de alerta".
// Si cambias la tipografía, importa su @fontsource en app/main.tsx.
export const branding = {
  nombre: 'GID Industries',
  subtitulo: 'Cotización visual, órdenes de trabajo, inventarios y rentabilidad',
  fuentes: {
    titulo: "'Poppins', sans-serif",
    cuerpo: "'Poppins', 'Inter', sans-serif",
  },
  // rojo/rojoHover se mantienen con estos nombres porque Shell.tsx (intocable) los referencia directo; aquí guardan el rojo de marca.
  marca: { rojo: '#C8102E', rojoHover: '#D04040', negro: '#0A0A0A', blanco: '#FFFFFF' },
  temas: {
    // Claro: fondo blanco, acento rojo, secundario azul, sidebar negra.
    claro: {
      bg: '#FFFFFF', surface: '#FAFAFA', surface2: '#F0F0F0',
      text: '#161616', textMuted: '#5B5B5B', title: '#0A0A0A', border: 'rgba(0,0,0,0.12)',
      accent: '#C8102E', accentHover: '#A80E27', onAccent: '#FFFFFF',
      sidebarBg: '#0A0A0A', sidebarText: 'rgba(255,255,255,0.78)', sidebarActiveText: '#FFFFFF',
      // Paleta de gráficas: alterna rojo, azul, negro/gris, rojo oscuro, azul oscuro y gris claro.
      serie1: '#C8102E', serie2: '#1D4ED8', serie3: '#3A3A3A', serie4: '#8A0C22', serie5: '#13348F', serie6: '#B8B8B8',
    },
    // Oscuro: fondo casi negro, superficies gris muy oscuro, acento rojo más claro, sidebar negra.
    oscuro: {
      bg: '#0A0A0F', surface: '#16161D', surface2: '#1F1F28',
      text: '#F2F2F2', textMuted: 'rgba(242,242,242,0.62)', title: '#FFFFFF', border: 'rgba(255,255,255,0.14)',
      accent: '#E5384F', accentHover: '#F15C70', onAccent: '#FFFFFF',
      sidebarBg: '#000000', sidebarText: 'rgba(255,255,255,0.85)', sidebarActiveText: '#FFFFFF',
      serie1: '#E5384F', serie2: '#5B8CFF', serie3: '#C8C8C8', serie4: '#9A2436', serie5: '#3A5BC7', serie6: '#6E6E6E',
    },
  },
} as const;

const kebab = (k: string) => k.replace(/[A-Z]/g, m => `-${m.toLowerCase()}`);
const bloque = (sel: string, t: Record<string, string>) =>
  `${sel}{${Object.entries(t).map(([k, v]) => `--${kebab(k)}:${v};`).join('')}}`;

/** Inyecta la marca como variables CSS. [data-theme] en cualquier elemento fuerza ese tema localmente. */
export function aplicarBranding() {
  const { fuentes, temas } = branding;
  const css =
    `:root{--font-title:${fuentes.titulo};--font-body:${fuentes.cuerpo};}` +
    bloque(':root, [data-theme="claro"]', temas.claro) +
    bloque('[data-theme="oscuro"]', temas.oscuro);
  let el = document.getElementById('branding') as HTMLStyleElement | null;
  if (!el) { el = document.createElement('style'); el.id = 'branding'; document.head.appendChild(el); }
  el.textContent = css;
}
