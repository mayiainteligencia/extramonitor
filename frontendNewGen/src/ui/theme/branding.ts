// ÚNICO archivo de marca: cambia colores y tipografía aquí y toda la UI se actualiza.
// El ítem activo del sidebar usa el color de fondo de la página (bg) para fundirse con ella.
// Paleta de Empaques de Hule Anáhuac: blanco y negro, minimalista (logo en assets/AnahuacLogo.jpg, fondo blanco sólido).
// Si cambias la tipografía, importa su @fontsource en app/main.tsx.
export const branding = {
  nombre: 'Empaques de Hule Anáhuac',
  subtitulo: 'Inventarios, Consignaciones y Rentabilidad',
  fuentes: {
    titulo: "'Poppins', sans-serif",
    cuerpo: "'Poppins', 'Inter', sans-serif",
  },
  // rojo/rojoHover se mantienen con estos nombres porque Shell.tsx (intocable) los referencia directo; aquí guardan el negro/gris de marca.
  marca: { rojo: '#111111', rojoHover: '#6B6B6B', negro: '#111111', blanco: '#FFFFFF' },
  temas: {
    // Claro: fondo blanco, acento negro, secundario gris, sidebar negra.
    claro: {
      bg: '#FFFFFF', surface: '#FAFAFA', surface2: '#F0F0F0',
      text: '#161616', textMuted: '#6B6B6B', title: '#111111', border: 'rgba(0,0,0,0.12)',
      accent: '#111111', accentHover: '#2B2B2B', onAccent: '#FFFFFF',
      sidebarBg: '#111111', sidebarText: 'rgba(255,255,255,0.78)', sidebarActiveText: '#FFFFFF',
      // Paleta de gráficas: escala de grises con saltos de luminosidad bien separados.
      serie1: '#111111', serie2: '#6B6B6B', serie3: '#3C3C3C', serie4: '#9A9A9A', serie5: '#555555', serie6: '#C4C4C4',
    },
    // Oscuro: fondo negro, superficies gris muy oscuro, acento blanco, sidebar negra.
    oscuro: {
      bg: '#0B0B0B', surface: '#161616', surface2: '#202020',
      text: '#FFFFFF', textMuted: 'rgba(255,255,255,0.62)', title: '#FFFFFF', border: 'rgba(255,255,255,0.14)',
      accent: '#FFFFFF', accentHover: '#D9D9D9', onAccent: '#0B0B0B',
      sidebarBg: '#000000', sidebarText: 'rgba(255,255,255,0.85)', sidebarActiveText: '#FFFFFF',
      serie1: '#FFFFFF', serie2: '#A3A3A3', serie3: '#D9D9D9', serie4: '#707070', serie5: '#8F8F8F', serie6: '#4A4A4A',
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
