// ÚNICO archivo de marca: cambia colores y tipografía aquí y toda la UI se actualiza.
// El ítem activo del sidebar usa el color de fondo de la página (bg) para fundirse con ella.
// Paleta de NEOSIS: azules oscuros, amarillo y blanco (logo en assets/neosisLogo.jpeg, fondo blanco sólido).
// El amarillo es solo acento de marca (indicadores, bordes, chips) — nunca color de texto sobre
// fondo blanco; el semáforo verde/amarillo/rojo siempre lleva etiqueta de texto además del color
// para no confundirse con el amarillo de marca.
// Si cambias la tipografía, importa su @fontsource en app/main.tsx.
export const branding = {
  nombre: 'NEOSIS',
  subtitulo: 'Asesoría patrimonial, multicotización y renovaciones',
  fuentes: {
    titulo: "'Poppins', sans-serif",
    cuerpo: "'Poppins', 'Inter', sans-serif",
  },
  // rojo/rojoHover se mantienen con estos nombres porque Shell.tsx (intocable) los referencia directo; aquí guardan el azul de marca.
  marca: { rojo: '#0B2A6B', rojoHover: '#071A44', negro: '#071A44', blanco: '#FFFFFF' },
  temas: {
    // Claro: fondo blanco, acento azul oscuro, secundario amarillo, sidebar azul muy oscuro.
    claro: {
      bg: '#FFFFFF', surface: '#F6F8FC', surface2: '#ECF1FA',
      text: '#121826', textMuted: '#5B6578', title: '#071A44', border: 'rgba(7,26,68,0.14)',
      accent: '#0B2A6B', accentHover: '#071A44', onAccent: '#FFFFFF',
      sidebarBg: '#071A44', sidebarText: 'rgba(255,255,255,0.78)', sidebarActiveText: '#FFFFFF',
      // Paleta de gráficas: alterna azul oscuro, amarillo, azul medio, ámbar oscuro, azul claro y gris azulado.
      serie1: '#0B2A6B', serie2: '#F2B705', serie3: '#3F6FD8', serie4: '#B8860B', serie5: '#8FB2EE', serie6: '#9AA7C2',
    },
    // Oscuro: fondo azul casi negro, superficies azul oscuro, acento azul medio, sidebar azul muy oscuro.
    oscuro: {
      bg: '#050B1C', surface: '#0C1A3D', surface2: '#122750',
      text: '#F1F4FB', textMuted: 'rgba(241,244,251,0.64)', title: '#FFFFFF', border: 'rgba(63,111,216,0.2)',
      accent: '#3F6FD8', accentHover: '#5C87E8', onAccent: '#FFFFFF',
      sidebarBg: '#050B1C', sidebarText: 'rgba(255,255,255,0.85)', sidebarActiveText: '#FFFFFF',
      serie1: '#3F6FD8', serie2: '#FFC933', serie3: '#8FB2EE', serie4: '#D9A526', serie5: '#2E4F96', serie6: '#6E7B9C',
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
