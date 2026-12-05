import type { Rol } from '../auth/types';
import { norm } from '../comun/texto';

export interface SubSeccion { id: string; titulo: string }
export type IconoSeccion = 'inicio' | 'plan' | 'flow' | 'check' | 'dinero' | 'grafica' | 'widgets';
export interface Seccion { id: string; titulo: string; alias: string[]; icono: IconoSeccion; subsecciones: SubSeccion[] }
/** Cualquier lugar al que se puede navegar: una sección ('cartera') o una subsección ('cartera:polizas'). */
export interface Destino { id: string; titulo: string; alias: string[] }

const sub = (id: string, titulo: string): SubSeccion => ({ id, titulo });

const S: Record<string, Seccion> = {
  ejecutivo: { id: 'ejecutivo', titulo: 'Dashboard ejecutivo', alias: ['direccion', 'resumen', 'inicio'], icono: 'inicio',
    subsecciones: [sub('resumen', 'Resumen'), sub('indicadores-rectores', 'Indicadores rectores'), sub('crecimiento-comercial', 'Crecimiento comercial'), sub('renovaciones', 'Renovaciones'), sub('siniestros', 'Siniestros'), sub('finanzas', 'Finanzas'), sub('productividad', 'Productividad'), sub('alertas', 'Alertas')] },
  multicotizador: { id: 'multicotizador', titulo: 'Multicotizador inteligente', alias: ['cotizar', 'comparar', 'pdf aseguradoras'], icono: 'plan',
    subsecciones: [sub('recepcion-documentos', 'Recepción de documentos'), sub('extraccion-inteligente', 'Extracción inteligente'), sub('normalizacion', 'Normalización'), sub('comparador', 'Comparador lado a lado'), sub('diferencias-coberturas', 'Diferencias de cobertura y exclusiones'), sub('evidencia-documental', 'Evidencia documental'), sub('generacion-excel-pdf', 'Generación de Excel y PDF'), sub('validacion-profesional', 'Validación profesional')] },
  cartera: { id: 'cartera', titulo: 'Cartera y renovaciones', alias: ['polizas', 'vencimientos', 'clientes'], icono: 'flow',
    subsecciones: [sub('clientes', 'Clientes'), sub('polizas', 'Pólizas'), sub('aseguradoras-ramos', 'Aseguradoras y ramos'), sub('calendario-vencimientos', 'Calendario de vencimientos'), sub('estado-renovacion', 'Estado de renovación y responsable'), sub('historial-contacto', 'Historial de contacto'), sub('oportunidades-venta-cruzada', 'Oportunidades complementarias y venta cruzada'), sub('retencion', 'Retención')] },
  siniestros: { id: 'siniestros', titulo: 'Siniestros y expedientes', alias: ['reclamacion', 'expedientes', 'requisitos'], icono: 'check',
    subsecciones: [sub('registro-siniestro', 'Registro de siniestro'), sub('documentos-evidencias', 'Documentos y evidencias'), sub('tipo-reclamacion', 'Tipo de reclamación'), sub('lista-requisitos', 'Lista de requisitos'), sub('documentos-faltantes', 'Documentos faltantes'), sub('condiciones-contractuales', 'Condiciones contractuales'), sub('borradores-comunicacion', 'Borradores de comunicación'), sub('revision-autorizacion', 'Revisión y autorización humana')] },
  comercial: { id: 'comercial', titulo: 'Comercial y seguimiento', alias: ['prospectos', 'oportunidades', 'cotizaciones'], icono: 'grafica',
    subsecciones: [sub('prospectos', 'Prospectos'), sub('cotizaciones-solicitadas-entregadas', 'Cotizaciones solicitadas y entregadas'), sub('seguimiento', 'Seguimiento'), sub('oportunidades', 'Oportunidades'), sub('historial-ramo', 'Historial por ramo'), sub('continuidad-comercial', 'Continuidad comercial'), sub('indicadores-comerciales', 'Indicadores comerciales')] },
  finanzas: { id: 'finanzas', titulo: 'Finanzas y comisiones', alias: ['comisiones', 'flujo', 'cobranza'], icono: 'dinero',
    subsecciones: [sub('comisiones', 'Comisiones previstas, cobradas y pendientes'), sub('conciliacion', 'Conciliación'), sub('vencimientos-cobranza', 'Vencimientos y cobranza por aseguradora y ramo'), sub('ingresos-ramo', 'Ingresos por ramo'), sub('gastos-operativos', 'Gastos operativos y obligaciones mensuales'), sub('capital-trabajo', 'Capital de trabajo'), sub('flujo-proyectado', 'Flujo proyectado')] },
  datos: { id: 'datos', titulo: 'Base de clientes y conocimiento', alias: ['catalogo', 'documentos', 'permisos'], icono: 'grafica',
    subsecciones: [sub('catalogo-clientes-polizas', 'Catálogo único de clientes y pólizas'), sub('documentos', 'Documentos'), sub('permisos', 'Permisos'), sub('busqueda-inteligente', 'Búsqueda inteligente'), sub('calidad-datos', 'Calidad de datos')] },
  asesoria: { id: 'asesoria', titulo: 'Asesoría comparativa', alias: ['perfil de necesidad', 'escenarios', 'informe'], icono: 'plan',
    subsecciones: [sub('perfil-necesidad', 'Perfil de necesidad'), sub('escenarios-proteccion', 'Escenarios de protección'), sub('informe-personalizado', 'Informe personalizado'), sub('recomendacion-aprobada', 'Recomendación profesional aprobada')] },
  widgets: { id: 'widgets', titulo: 'Widgets', alias: ['galeria', 'graficas'], icono: 'widgets', subsecciones: [] },
};

/** Visibilidad de cada sección por rol, igual a la notación [Rol, Rol] del encargo. Equipo
 * pequeño: solo Dirección y Ejecutiva. */
export const SECCIONES_POR_ROL: Record<Rol, Seccion[]> = {
  direccion: ['ejecutivo', 'multicotizador', 'cartera', 'siniestros', 'comercial', 'finanzas', 'datos', 'asesoria', 'widgets'].map(k => S[k]),
  ejecutiva: ['multicotizador', 'cartera', 'siniestros', 'comercial', 'datos', 'widgets'].map(k => S[k]),
};

/** Secciones + subsecciones aplanadas, para el buscador y el asistente. */
export const destinosDe = (secciones: Seccion[]): Destino[] =>
  secciones.flatMap(s => [
    { id: s.id, titulo: s.titulo, alias: s.alias },
    ...s.subsecciones.map(x => ({ id: `${s.id}:${x.id}`, titulo: `${x.titulo} · ${s.titulo}`, alias: [] as string[] })),
  ]);

/** Coincidencia por título o alias, sin acentos ni mayúsculas. */
export function buscarDestino(destinos: Destino[], q: string): Destino[] {
  const t = norm(q).trim();
  if (!t) return [];
  return destinos.filter(s => [s.titulo, ...s.alias].some(a => norm(a).includes(t)));
}
