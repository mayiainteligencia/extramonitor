// ÚNICO archivo de marca: cambia colores y tipografía aquí y toda la UI se actualiza.
// El ítem activo del sidebar usa el color de fondo de la página (bg) para fundirse con ella.
// Paleta de Básculas Precicell: azules, negros, blancos y grises (logo en
// assets/Basculas_Precicell_logo.png, fondo transparente).
// Los estados semánticos (ok/alerta/pend) conservan sus colores propios del base.
// Si cambias la tipografía, importa su @fontsource en app/main.tsx.
export const branding = {
  nombre: 'Básculas Precicell',
  subtitulo: 'Cotización industrial y gestión integral de proyectos de pesaje',
  fuentes: {
    titulo: "'Poppins', sans-serif",
    cuerpo: "'Poppins', 'Inter', sans-serif",
  },
  // rojo/rojoHover se mantienen con estos nombres porque Shell.tsx (intocable) los referencia directo; aquí guardan el azul de marca.
  marca: { rojo: '#1F5FBF', rojoHover: '#194C99', negro: '#0E1116', blanco: '#FFFFFF' },
  temas: {
    // Claro: fondo blanco, acento azul cobalto, secundario gris acero, sidebar negro grafito.
    claro: {
      bg: '#FFFFFF', surface: '#F3F5F8', surface2: '#E7EBF0',
      text: '#14181F', textMuted: '#5B6B7F', title: '#0E1116', border: 'rgba(20,24,31,0.12)',
      accent: '#1F5FBF', accentHover: '#194C99', onAccent: '#FFFFFF',
      sidebarBg: '#0E1116', sidebarText: 'rgba(255,255,255,0.78)', sidebarActiveText: '#FFFFFF',
      // Paleta de gráficas: alterna azul cobalto, gris acero, azul cielo, grafito, azul marino y gris claro.
      serie1: '#1F5FBF', serie2: '#5B6B7F', serie3: '#4C8DF0', serie4: '#0E1116', serie5: '#163B6B', serie6: '#A5B1C2',
    },
    // Oscuro: fondo negro azulado, superficies grafito, acento azul brillante, sidebar negro.
    oscuro: {
      bg: '#0A0D12', surface: '#161B23', surface2: '#1E2530',
      text: '#F1F4F8', textMuted: 'rgba(241,244,248,0.64)', title: '#FFFFFF', border: 'rgba(76,141,240,0.2)',
      accent: '#4C8DF0', accentHover: '#6FA3F5', onAccent: '#0A0D12',
      sidebarBg: '#07090C', sidebarText: 'rgba(255,255,255,0.85)', sidebarActiveText: '#FFFFFF',
      serie1: '#4C8DF0', serie2: '#A5B1C2', serie3: '#8FB2EE', serie4: '#2A3340', serie5: '#2E4F96', serie6: '#6E7B8C',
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
