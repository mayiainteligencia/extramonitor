// ÚNICO archivo de marca: cambia colores y tipografía aquí y toda la UI se actualiza.
// El ítem activo del sidebar usa el color de fondo de la página (bg) para fundirse con ella.
// Paleta de Bisa's Turismo Inteligente: dorado, morado oscuro y blanco (logo en assets/bisasLogo.jpeg).
// Si cambias la tipografía, importa su @fontsource en app/main.tsx.
export const branding = {
  nombre: "Bisa's Turismo Inteligente",
  subtitulo: 'Inteligencia Comercial y Experiencias Turísticas',
  fuentes: {
    titulo: "'Poppins', sans-serif",
    cuerpo: "'Poppins', 'Inter', sans-serif",
  },
  // rojo/rojoHover se mantienen con estos nombres porque Shell.tsx (intocable) los referencia directo; aquí guardan el dorado de marca.
  marca: { rojo: '#C6952E', rojoHover: '#E0B94A', negro: '#3D1B3A', blanco: '#FFFFFF' },
  temas: {
    // Claro: sidebar blanca (el logo se pierde sobre fondo de color), acentos dorados, título en morado oscuro.
    claro: {
      bg: '#FFFFFF', surface: '#F7F3EC', surface2: '#EFE6D3',
      text: '#241427', textMuted: '#6B5B6A', title: '#3D1B3A', border: 'rgba(61,27,58,0.14)',
      accent: '#C6952E', accentHover: '#3D1B3A', onAccent: '#241427',
      sidebarBg: '#FFFFFF', sidebarText: '#3D1B3A', sidebarActiveText: '#C6952E',
      // Paleta de gráficas: dorado, morado oscuro, dorado claro y neutros.
      serie1: '#C6952E', serie2: '#3D1B3A', serie3: '#E0B94A', serie4: '#6B5B6A', serie5: '#C9A9C4', serie6: '#241427',
    },
    // Oscuro: sidebar blanca también (mismo motivo del logo), resto de la UI en morado casi negro, letras blancas.
    oscuro: {
      bg: '#1A0E1A', surface: '#241627', surface2: '#30203A',
      text: '#FFFFFF', textMuted: 'rgba(255,255,255,0.62)', title: '#FFFFFF', border: 'rgba(255,255,255,0.14)',
      accent: '#D9AE4E', accentHover: '#E8C878', onAccent: '#1A0E1A',
      sidebarBg: '#FFFFFF', sidebarText: '#3D1B3A', sidebarActiveText: '#C6952E',
      serie1: '#D9AE4E', serie2: '#9C6FA0', serie3: '#FFFFFF', serie4: '#9AA0A6', serie5: '#E8C878', serie6: '#5C5068',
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
