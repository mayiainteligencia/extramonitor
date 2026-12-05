// ÚNICO archivo de marca: cambia colores y tipografía aquí y toda la UI se actualiza.
// El ítem activo del sidebar usa el color de fondo de la página (bg) para fundirse con ella.
// Paleta de RACKINSA: violeta + naranja sobre grafito. SIN logo — logo queda null; donde el base
// pinta el logo, se renderiza el nombre "RACKINSA" como texto (ver AuthLayout.tsx y
// DashboardLayout.tsx). El naranja se parece al ámbar de alerta — el semáforo y las alertas
// siempre llevan etiqueta de texto además del color para no confundirse.
// Si cambias la tipografía, importa su @fontsource en app/main.tsx.
export const branding = {
  nombre: 'RACKINSA',
  subtitulo: 'Soluciones de almacenamiento industrial',
  logo: null,
  fuentes: {
    titulo: "'Poppins', sans-serif",
    cuerpo: "'Poppins', 'Inter', sans-serif",
  },
  // rojo/rojoHover se mantienen con estos nombres porque Shell.tsx (intocable) los referencia directo; aquí guardan el naranja secundario de marca.
  marca: { rojo: '#D45A0E', rojoHover: '#B84C0C', negro: '#17142B', blanco: '#FFFFFF' },
  temas: {
    // Claro: fondo blanco, primario violeta, secundario naranja, sidebar grafito violáceo.
    claro: {
      bg: '#FFFFFF', surface: '#F5F4FA', surface2: '#EBE9F5',
      text: '#16141F', textMuted: '#5B5770', title: '#17142B', border: 'rgba(22,20,31,0.12)',
      accent: '#5B3FD1', accentHover: '#4A32B0', onAccent: '#FFFFFF',
      sidebarBg: '#17142B', sidebarText: 'rgba(255,255,255,0.78)', sidebarActiveText: '#FFFFFF',
      // Paleta de gráficas: luminosidades bien separadas para distinguir series sin depender solo del tono.
      serie1: '#5B3FD1', serie2: '#D45A0E', serie3: '#0E8FB5', serie4: '#C2338A', serie5: '#5E6B85', serie6: '#7A9A1E',
    },
    // Oscuro: fondo casi negro violáceo, superficies oscuras, primario violeta claro, secundario naranja claro.
    oscuro: {
      bg: '#0E0C1A', surface: '#1A1730', surface2: '#232040',
      text: '#F2F1F8', textMuted: 'rgba(242,241,248,0.64)', title: '#FFFFFF', border: 'rgba(142,123,255,0.22)',
      accent: '#8E7BFF', accentHover: '#A596FF', onAccent: '#0E0C1A',
      sidebarBg: '#090717', sidebarText: 'rgba(255,255,255,0.85)', sidebarActiveText: '#FFFFFF',
      serie1: '#8E7BFF', serie2: '#FF8A4C', serie3: '#4CC3E6', serie4: '#F06BB3', serie5: '#9AA7C2', serie6: '#B5D84A',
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
