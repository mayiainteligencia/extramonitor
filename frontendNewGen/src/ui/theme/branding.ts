// ÚNICO archivo de marca: cambia colores y tipografía aquí y toda la UI se actualiza.
// El ítem activo del sidebar usa el color de fondo de la página (bg) para fundirse con ella.
// Paleta de DATITECH: blanco, azul claro y azul fuerte (logo en assets/datitechLogo.jpeg, fondo blanco sólido).
// Si cambias la tipografía, importa su @fontsource en app/main.tsx.
export const branding = {
  nombre: 'DATITECH',
  subtitulo: 'Gestión Comercial, Cotizaciones y Rentabilidad Industrial',
  fuentes: {
    titulo: "'Poppins', sans-serif",
    cuerpo: "'Poppins', 'Inter', sans-serif",
  },
  // rojo/rojoHover se mantienen con estos nombres porque Shell.tsx (intocable) los referencia directo; aquí guardan el azul de marca.
  marca: { rojo: '#0B3FB3', rojoHover: '#4DA3FF', negro: '#8CC4FF', blanco: '#FFFFFF' },
  temas: {
    // Claro: fondo blanco, acento azul fuerte, secundario azul claro, sidebar azul fuerte oscuro.
    claro: {
      bg: '#FFFFFF', surface: '#F5F8FF', surface2: '#E9F0FF',
      text: '#121417', textMuted: '#5B6470', title: '#0A2A7A', border: 'rgba(10,42,122,0.14)',
      accent: '#0B3FB3', accentHover: '#082E85', onAccent: '#FFFFFF',
      sidebarBg: '#0A2A7A', sidebarText: 'rgba(255,255,255,0.78)', sidebarActiveText: '#4DA3FF',
      // Paleta de gráficas: varía tono y luminosidad de azul para que las series se distingan.
      serie1: '#0B3FB3', serie2: '#4DA3FF', serie3: '#0E7CC9', serie4: '#1F2D54', serie5: '#8FA3C4', serie6: '#121417',
    },
    // Oscuro: fondo azul noche, superficies azul más claro, acento azul claro, sidebar azul muy profundo.
    oscuro: {
      bg: '#071433', surface: '#0E1F4D', surface2: '#152A5E',
      text: '#FFFFFF', textMuted: 'rgba(255,255,255,0.62)', title: '#FFFFFF', border: 'rgba(255,255,255,0.14)',
      accent: '#4DA3FF', accentHover: '#6EB6FF', onAccent: '#071433',
      sidebarBg: '#040B22', sidebarText: 'rgba(255,255,255,0.85)', sidebarActiveText: '#8CC4FF',
      serie1: '#4DA3FF', serie2: '#8CC4FF', serie3: '#FFFFFF', serie4: '#2A3B6B', serie5: '#0B3FB3', serie6: '#9AA6C4',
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
