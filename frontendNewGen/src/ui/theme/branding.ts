// ÚNICO archivo de marca: cambia colores y tipografía aquí y toda la UI se actualiza.
// El ítem activo del sidebar usa el color de fondo de la página (bg) para fundirse con ella.
// Paleta de MUNSEG: blanco, azul y amarillo/ámbar (logo en assets/munseg.webp, fondo transparente).
// El amarillo de marca es ámbar/naranja (ajustado al logo) y NO comparte hex con el amarillo del
// semáforo de riesgo (#F59E0B en metricas.ts) — si se confunden visualmente, las vistas distinguen
// el semáforo con texto/ícono además del color.
// Si cambias la tipografía, importa su @fontsource en app/main.tsx.
export const branding = {
  nombre: 'MUNSEG',
  subtitulo: 'Cumplimiento de pedidos, logística y rentabilidad',
  fuentes: {
    titulo: "'Poppins', sans-serif",
    cuerpo: "'Poppins', 'Inter', sans-serif",
  },
  // rojo/rojoHover se mantienen con estos nombres porque Shell.tsx (intocable) los referencia directo; aquí guardan el azul de marca.
  marca: { rojo: '#1747A6', rojoHover: '#0B1F4B', negro: '#0B1F4B', blanco: '#FFFFFF' },
  temas: {
    // Claro: fondo blanco, acento azul, secundario ámbar, sidebar azul muy oscuro.
    claro: {
      bg: '#FFFFFF', surface: '#F6F8FC', surface2: '#ECF1FA',
      text: '#121826', textMuted: '#5B6578', title: '#0B1F4B', border: 'rgba(11,31,75,0.14)',
      accent: '#1747A6', accentHover: '#123578', onAccent: '#FFFFFF',
      sidebarBg: '#0B1F4B', sidebarText: 'rgba(255,255,255,0.78)', sidebarActiveText: '#FFFFFF',
      // Paleta de gráficas: alterna azul oscuro, ámbar, azul medio, ámbar oscuro, azul claro y gris azulado.
      serie1: '#1747A6', serie2: '#F2900C', serie3: '#4C86F0', serie4: '#B86B00', serie5: '#8FB2EE', serie6: '#9AA7C2',
    },
    // Oscuro: fondo azul casi negro, superficies azul muy oscuro, acento azul claro, sidebar azul muy oscuro.
    oscuro: {
      bg: '#060D1F', surface: '#0E1B3D', surface2: '#142750',
      text: '#F1F4FB', textMuted: 'rgba(241,244,251,0.64)', title: '#FFFFFF', border: 'rgba(76,134,240,0.2)',
      accent: '#4C86F0', accentHover: '#6B9BF5', onAccent: '#FFFFFF',
      sidebarBg: '#060D1F', sidebarText: 'rgba(255,255,255,0.85)', sidebarActiveText: '#FFFFFF',
      serie1: '#4C86F0', serie2: '#FFB23D', serie3: '#8FB2EE', serie4: '#D98A2B', serie5: '#2E4F96', serie6: '#6E7B9C',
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
