// ÚNICO archivo de marca: cambia colores y tipografía aquí y toda la UI se actualiza.
// El ítem activo del sidebar usa el color de fondo de la página (bg) para fundirse con ella.
// Paleta de PROAVI (Audiovisuales de León): azul eléctrico, magenta, naranja y amarillo sobre
// negro (logo en assets/proaviGuanajuatoLogo.png, pensado para fondo negro — ver AuthLayout.tsx y
// DashboardLayout.tsx, siempre dentro de un contenedor negro, sin recolorear ni deformar).
// Naranja y amarillo son solo acentos pequeños — nunca color de texto sobre fondo blanco. El
// semáforo (verde/amarillo/rojo) siempre lleva etiqueta de texto además del color para no
// confundirse con el rojo/amarillo de marca.
// Si cambias la tipografía, importa su @fontsource en app/main.tsx.
export const branding = {
  nombre: 'PROAVI',
  subtitulo: 'Activos, eventos y rentabilidad audiovisual',
  fuentes: {
    titulo: "'Poppins', sans-serif",
    cuerpo: "'Poppins', 'Inter', sans-serif",
  },
  // rojo/rojoHover se mantienen con estos nombres porque Shell.tsx (intocable) los referencia directo; aquí guardan el magenta/rojo de marca.
  marca: { rojo: '#E5265A', rojoHover: '#C01E49', negro: '#0A0A0F', blanco: '#FFFFFF' },
  temas: {
    // Claro: fondo blanco, acento azul eléctrico, secundario magenta, sidebar negro.
    claro: {
      bg: '#FFFFFF', surface: '#F4F5F8', surface2: '#E8EAF0',
      text: '#14151A', textMuted: '#5B6270', title: '#0A0A0F', border: 'rgba(20,21,26,0.12)',
      accent: '#1677E0', accentHover: '#1260B8', onAccent: '#FFFFFF',
      sidebarBg: '#0A0A0F', sidebarText: 'rgba(255,255,255,0.78)', sidebarActiveText: '#FFFFFF',
      // Paleta de gráficas: azul, magenta, naranja, amarillo, cian y rojo, con luminosidad separada.
      serie1: '#1677E0', serie2: '#E5265A', serie3: '#FF7A1A', serie4: '#C9A400', serie5: '#0EA5C4', serie6: '#A8102E',
    },
    // Oscuro: fondo negro, superficies oscuras, acento azul brillante, sidebar negro puro.
    oscuro: {
      bg: '#07070B', surface: '#14141C', surface2: '#1C1C27',
      text: '#F2F3F7', textMuted: 'rgba(242,243,247,0.64)', title: '#FFFFFF', border: 'rgba(77,163,255,0.2)',
      accent: '#4DA3FF', accentHover: '#6FB5FF', onAccent: '#07070B',
      sidebarBg: '#000000', sidebarText: 'rgba(255,255,255,0.85)', sidebarActiveText: '#FFFFFF',
      serie1: '#4DA3FF', serie2: '#FF4D8D', serie3: '#FF8F3D', serie4: '#FFD84A', serie5: '#3FD0E8', serie6: '#E0486A',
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
