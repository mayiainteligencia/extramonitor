// ÚNICO archivo de marca: cambia colores y tipografía aquí y toda la UI se actualiza.
// El ítem activo del sidebar usa el color de fondo de la página (bg) para fundirse con ella.
// Paleta de NGómez 4.0: verde azulado + coral + arena (sin logo — el nombre se muestra como texto,
// con "4.0" en el color de acento, ver AuthLayout.tsx y DashboardLayout.tsx).
// Los estados semánticos (ok/alerta/pend, semáforo) conservan sus colores propios — el semáforo
// siempre lleva etiqueta de texto además del color para no confundirse con el coral/verde de marca.
// Si cambias la tipografía, importa su @fontsource en app/main.tsx.
export const branding = {
  nombre: 'NGómez 4.0',
  subtitulo: 'Consultoría, clientes y productividad',
  fuentes: {
    titulo: "'Poppins', sans-serif",
    cuerpo: "'Poppins', 'Inter', sans-serif",
  },
  // rojo/rojoHover se mantienen con estos nombres porque Shell.tsx (intocable) los referencia directo; aquí guardan el coral de marca.
  marca: { rojo: '#E8634A', rojoHover: '#D4543C', negro: '#0A2B29', blanco: '#FFFDF9' },
  temas: {
    // Claro: fondo blanco cálido, acento verde azulado profundo, secundario coral, sidebar verde azulado casi negro.
    claro: {
      bg: '#FFFDF9', surface: '#F6F1E7', surface2: '#EFE7D6',
      text: '#1B1F1E', textMuted: '#5C6360', title: '#0A2B29', border: 'rgba(10,43,41,0.14)',
      accent: '#0F6B63', accentHover: '#0B5450', onAccent: '#FFFFFF',
      sidebarBg: '#0A2B29', sidebarText: 'rgba(255,255,255,0.78)', sidebarActiveText: '#FFFFFF',
      // Paleta de gráficas: verde azulado, coral, arena/dorado apagado, verde azulado claro, ciruela y gris verdoso.
      serie1: '#0F6B63', serie2: '#E8634A', serie3: '#C9A96A', serie4: '#3FB8AA', serie5: '#7A3E65', serie6: '#8A9A94',
    },
    // Oscuro: fondo verde azulado casi negro, superficies oscuras, acento verde azulado claro, secundario coral claro.
    oscuro: {
      bg: '#07191A', surface: '#0F2C2D', surface2: '#163B3C',
      text: '#F2F6F4', textMuted: 'rgba(242,246,244,0.64)', title: '#FFFFFF', border: 'rgba(63,184,170,0.2)',
      accent: '#3FB8AA', accentHover: '#5CC9BC', onAccent: '#07191A',
      sidebarBg: '#051211', sidebarText: 'rgba(255,255,255,0.85)', sidebarActiveText: '#FFFFFF',
      serie1: '#3FB8AA', serie2: '#FF8A70', serie3: '#D9BF8C', serie4: '#0F6B63', serie5: '#9C6A8C', serie6: '#6E7E78',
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
