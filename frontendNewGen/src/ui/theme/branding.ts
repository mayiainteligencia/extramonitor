// ÚNICO archivo de marca: cambia colores y tipografía aquí y toda la UI se actualiza.
// El ítem activo del sidebar usa el color de fondo de la página (bg) para fundirse con ella.
// Paleta de Calzado Scandalo: blanco, rojo y azul (logo en assets/scandaloLogo.png, fondo transparente).
// Si cambias la tipografía, importa su @fontsource en app/main.tsx.
export const branding = {
  nombre: 'Calzado Scandalo',
  subtitulo: 'Inteligencia de Diseño, Comercialización y Manufactura',
  fuentes: {
    titulo: "'Poppins', sans-serif",
    cuerpo: "'Poppins', 'Inter', sans-serif",
  },
  // rojo/rojoHover se mantienen con estos nombres porque Shell.tsx (intocable) los referencia directo; aquí guardan el rojo de marca.
  marca: { rojo: '#D7263D', rojoHover: '#FF4D5E', negro: '#1D4ED8', blanco: '#FFFFFF' },
  temas: {
    // Claro: fondo blanco, acento rojo, secundario azul, sidebar azul marino oscuro.
    claro: {
      bg: '#FFFFFF', surface: '#F7F8FA', surface2: '#EDEFF3',
      text: '#121417', textMuted: '#5B6470', title: '#0B1F4D', border: 'rgba(11,31,77,0.14)',
      accent: '#D7263D', accentHover: '#B01E30', onAccent: '#FFFFFF',
      sidebarBg: '#0B1F4D', sidebarText: 'rgba(255,255,255,0.78)', sidebarActiveText: '#D7263D',
      // Paleta de gráficas: alterna rojos, azules y neutros/grises.
      serie1: '#D7263D', serie2: '#1D4ED8', serie3: '#FF8A93', serie4: '#5B6470', serie5: '#8FB0F5', serie6: '#121417',
    },
    // Oscuro: fondo azul noche, superficies azul más claro, acento rojo, sidebar azul muy profundo.
    oscuro: {
      bg: '#0A1330', surface: '#101B3D', surface2: '#16224D',
      text: '#FFFFFF', textMuted: 'rgba(255,255,255,0.62)', title: '#FFFFFF', border: 'rgba(255,255,255,0.14)',
      accent: '#FF4D5E', accentHover: '#FF7A86', onAccent: '#0A1330',
      sidebarBg: '#050A1C', sidebarText: 'rgba(255,255,255,0.85)', sidebarActiveText: '#FF4D5E',
      serie1: '#FF4D5E', serie2: '#5B8DEF', serie3: '#FFFFFF', serie4: '#9AA6C4', serie5: '#FF99A3', serie6: '#2A3B6B',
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
