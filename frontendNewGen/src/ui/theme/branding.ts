// ÚNICO archivo de marca: cambia colores y tipografía aquí y toda la UI se actualiza.
// El ítem activo del sidebar usa el color de fondo de la página (bg) para fundirse con ella.
// Paleta de TEMAPLAX: blancos y negros, con azul solo como acento (no hay colores de marca
// secundarios de sobra — casi todo es neutro). El logo (logo-tpx-new.svg) es un trazo negro
// puro, ya incluye el nombre como wordmark: se usa como <img> sin recolorear, dentro de un
// contenedor blanco redondeado donde el fondo es oscuro (sidebar, login) para que se lea.
// Si cambias la tipografía, importa su @fontsource en app/main.tsx.
export const branding = {
  nombre: 'TEMAPLAX',
  subtitulo: 'Planeación inteligente y rentabilidad industrial',
  logo: null,
  fuentes: {
    titulo: "'Poppins', sans-serif",
    cuerpo: "'Poppins', 'Inter', sans-serif",
  },
  // rojo/rojoHover se mantienen con estos nombres porque Shell.tsx (intocable) los referencia
  // directo; aquí guardan el azul de marca (no hay segundo color de acento aparte del negro).
  marca: { rojo: '#1E4FD6', rojoHover: '#173FAD', negro: '#0B0D12', blanco: '#FFFFFF' },
  temas: {
    // Claro: fondo blanco, superficies gris muy claro, acento azul, sidebar negro.
    claro: {
      bg: '#FFFFFF', surface: '#F3F5F9', surface2: '#E7EAF1',
      text: '#0B0D12', textMuted: '#5B6372', title: '#0B0D12', border: '#D9DEE8',
      accent: '#1E4FD6', accentHover: '#173FAD', onAccent: '#FFFFFF',
      sidebarBg: '#0B0D12', sidebarText: 'rgba(255,255,255,0.78)', sidebarActiveText: '#FFFFFF',
      // Paleta de gráficas: casi neutra a propósito — se distingue por luminosidad bien
      // separada, no solo por tono, y los widgets ya llevan leyenda/marcador.
      serie1: '#0B0D12', serie2: '#1E4FD6', serie3: '#7C8596', serie4: '#6C9CFF', serie5: '#3C4558', serie6: '#B8C1D3',
    },
    // Oscuro: fondo casi negro, superficies oscuras, acento azul claro, sidebar negro puro.
    oscuro: {
      bg: '#0B0D12', surface: '#151922', surface2: '#1C212C',
      text: '#F5F7FA', textMuted: 'rgba(245,247,250,0.64)', title: '#FFFFFF', border: 'rgba(245,247,250,0.14)',
      accent: '#5C8DFF', accentHover: '#7CA2FF', onAccent: '#0B0D12',
      sidebarBg: '#000000', sidebarText: 'rgba(255,255,255,0.85)', sidebarActiveText: '#FFFFFF',
      serie1: '#F5F7FA', serie2: '#5C8DFF', serie3: '#8D96A8', serie4: '#2F5FE0', serie5: '#C3CBDA', serie6: '#5A6478',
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
