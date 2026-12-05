// ÚNICO archivo de marca: cambia colores y tipografía aquí y toda la UI se actualiza.
// El ítem activo del sidebar usa el color de fondo de la página (bg) para fundirse con ella.
// Paleta de MABLO Forwarding: blanco, azules oscuros y negro (logo en assets/logo-mablo-medio.png, fondo transparente).
// Si cambias la tipografía, importa su @fontsource en app/main.tsx.
export const branding = {
  nombre: 'MABLO Forwarding',
  subtitulo: 'Rentabilidad Logística, Facturación, Cobranza y Flujo de Efectivo',
  fuentes: {
    titulo: "'Poppins', sans-serif",
    cuerpo: "'Poppins', 'Inter', sans-serif",
  },
  // rojo/rojoHover se mantienen con estos nombres porque Shell.tsx (intocable) los referencia directo; aquí guardan el azul oscuro de marca.
  marca: { rojo: '#0B2A6B', rojoHover: '#1E3A8A', negro: '#0A0A0F', blanco: '#FFFFFF' },
  temas: {
    // Claro: fondo blanco, acento azul oscuro, secundario azul, sidebar negra.
    claro: {
      bg: '#FFFFFF', surface: '#F7F9FC', surface2: '#EEF2F9',
      text: '#121420', textMuted: '#5B6478', title: '#0A0A0F', border: 'rgba(10,20,40,0.12)',
      accent: '#0B2A6B', accentHover: '#1E3A8A', onAccent: '#FFFFFF',
      sidebarBg: '#0A0A0F', sidebarText: 'rgba(255,255,255,0.78)', sidebarActiveText: '#FFFFFF',
      // Paleta de gráficas: azules oscuros a medios, negro y grises, con saltos de luminosidad bien separados.
      serie1: '#0B2A6B', serie2: '#1E3A8A', serie3: '#3B66D6', serie4: '#0A0A0F', serie5: '#7C9BE8', serie6: '#9AA3B5',
    },
    // Oscuro: fondo casi negro azulado, superficies azul muy oscuro, acento azul claro, sidebar negra.
    oscuro: {
      bg: '#050A18', surface: '#0D1A38', surface2: '#132350',
      text: '#F2F5FB', textMuted: 'rgba(242,245,251,0.64)', title: '#FFFFFF', border: 'rgba(124,155,232,0.18)',
      accent: '#3B66D6', accentHover: '#5B82E6', onAccent: '#FFFFFF',
      sidebarBg: '#000000', sidebarText: 'rgba(255,255,255,0.85)', sidebarActiveText: '#FFFFFF',
      serie1: '#7C9BE8', serie2: '#3B66D6', serie3: '#9AA3B5', serie4: '#FFFFFF', serie5: '#5B82E6', serie6: '#4A5570',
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
