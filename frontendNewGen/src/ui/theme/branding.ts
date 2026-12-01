// ÚNICO archivo de marca: cambia colores y tipografía aquí y toda la UI se actualiza.
// El ítem activo del sidebar usa el color de fondo de la página (bg) para fundirse con ella.
// Paleta de English Up by CAE: blanco, azul, azul fuerte y rojo.
// Si cambias la tipografía, importa su @fontsource en app/main.tsx.
export const branding = {
  nombre: 'English Up by CAE',
  subtitulo: 'Inteligencia Educativa, Comercial y Financiera',
  fuentes: {
    titulo: "'Poppins', sans-serif",
    cuerpo: "'Poppins', 'Inter', sans-serif",
  },
  // rojo/rojoHover se mantienen con estos nombres porque Shell.tsx (intocable) los referencia directo.
  marca: { rojo: '#D62828', rojoHover: '#B01E1E', negro: '#0B3D91', blanco: '#FFFFFF' },
  temas: {
    // Claro: sidebar blanca (el logo es PNG y se pierde sobre fondo de color), acentos azules, activo en rojo.
    claro: {
      bg: '#FFFFFF', surface: '#F2F5FA', surface2: '#E4ECF7',
      text: '#0E1726', textMuted: '#5B6B82', title: '#0B3D91', border: 'rgba(11,61,145,0.14)',
      accent: '#1565C0', accentHover: '#0B3D91', onAccent: '#FFFFFF',
      sidebarBg: '#FFFFFF', sidebarText: '#0E1726', sidebarActiveText: '#D62828',
      // Paleta de gráficas: azul, rojo, azul fuerte y neutros.
      serie1: '#1565C0', serie2: '#D62828', serie3: '#0B3D91', serie4: '#5B6B82', serie5: '#9FB4D8', serie6: '#0E1726',
    },
    // Oscuro: sidebar blanca también (mismo motivo del logo), resto de la UI en azul muy oscuro, letras blancas.
    oscuro: {
      bg: '#081021', surface: '#101B33', surface2: '#192A4D',
      text: '#FFFFFF', textMuted: 'rgba(255,255,255,0.62)', title: '#FFFFFF', border: 'rgba(255,255,255,0.14)',
      accent: '#3E82D6', accentHover: '#5C97E0', onAccent: '#FFFFFF',
      sidebarBg: '#FFFFFF', sidebarText: '#0E1726', sidebarActiveText: '#D62828',
      serie1: '#E63946', serie2: '#3E82D6', serie3: '#FFFFFF', serie4: '#9AA6B8', serie5: '#F2778A', serie6: '#5C6B85',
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
