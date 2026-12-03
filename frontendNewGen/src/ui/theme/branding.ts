// ÚNICO archivo de marca: cambia colores y tipografía aquí y toda la UI se actualiza.
// El ítem activo del sidebar usa el color de fondo de la página (bg) para fundirse con ella.
// Paleta de Crowe Gossler: azul rey oscuro, amarillo y blanco (logo en assets/croweLogo.png).
// Texto sobre amarillo siempre oscuro (contraste) — el amarillo no se usa como fondo sólido de botones.
// Si cambias la tipografía, importa su @fontsource en app/main.tsx.
export const branding = {
  nombre: "Crowe Gossler · Irapuato",
  subtitulo: 'Gestión, Supervisión y Rentabilidad de Auditorías',
  fuentes: {
    titulo: "'Poppins', sans-serif",
    cuerpo: "'Poppins', 'Inter', sans-serif",
  },
  // rojo/rojoHover se mantienen con estos nombres porque Shell.tsx (intocable) los referencia directo; aquí guardan el azul de marca.
  marca: { rojo: '#12358F', rojoHover: '#4C7DFF', negro: '#FFC20E', blanco: '#FFFFFF' },
  temas: {
    // Claro: fondo blanco, acento azul rey oscuro, secundario amarillo, sidebar azul rey muy oscuro.
    claro: {
      bg: '#FFFFFF', surface: '#F7F8FA', surface2: '#EDEFF3',
      text: '#121417', textMuted: '#5B6470', title: '#0A1F5C', border: 'rgba(10,31,92,0.14)',
      accent: '#12358F', accentHover: '#0A2570', onAccent: '#FFFFFF',
      sidebarBg: '#0A1F5C', sidebarText: 'rgba(255,255,255,0.78)', sidebarActiveText: '#FFC20E',
      // Paleta de gráficas: alterna azules, amarillos y neutros/grises.
      serie1: '#12358F', serie2: '#FFC20E', serie3: '#4C7DFF', serie4: '#5B6470', serie5: '#8FA8E0', serie6: '#121417',
    },
    // Oscuro: fondo azul noche, superficies azul más claro, acento azul brillante, sidebar azul muy profundo.
    oscuro: {
      bg: '#07123A', surface: '#0E1C4A', surface2: '#152656',
      text: '#FFFFFF', textMuted: 'rgba(255,255,255,0.62)', title: '#FFFFFF', border: 'rgba(255,255,255,0.14)',
      accent: '#4C7DFF', accentHover: '#6E96FF', onAccent: '#FFFFFF',
      sidebarBg: '#040B22', sidebarText: 'rgba(255,255,255,0.85)', sidebarActiveText: '#FFD23F',
      serie1: '#4C7DFF', serie2: '#FFD23F', serie3: '#FFFFFF', serie4: '#9AA6C4', serie5: '#8FB0F5', serie6: '#2A3B6B',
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
