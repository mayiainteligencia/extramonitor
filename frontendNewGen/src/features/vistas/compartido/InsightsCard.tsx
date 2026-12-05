import { Sparkles } from 'lucide-react';
import type { Rol } from '../../../domain/auth/types';
import { alertasDeActividadesPendientes, alertasDeVariaciones, indicadorRector, margenPorLineaNegocio, programacionProyectos, seguimientoOportunidades } from '../../../application/planeacion/consultas';
import { listaVersiones, useOverrides } from '../../../infrastructure/planeacion/store';
import { Card } from '../../../ui/widgets';
import { ConNegritas } from './util';

/** "Lo que detectamos": frases por plantilla, cada una con la cifra que la respalda. */
export function InsightsCard({ rol }: { rol: Rol }) {
  const o = useOverrides();
  const { pctAlDia, conversion } = indicadorRector(o);
  const margenes = margenPorLineaNegocio();
  const proyectosRiesgo = programacionProyectos(o).filter(p => p.semaforo !== 'verde');
  const ultima = [...listaVersiones(o)].sort((a, b) => (b.fecha + (b.hora ?? '')).localeCompare(a.fecha + (a.hora ?? '')))[0];

  const frases: Record<Rol, string[]> = {
    direccion: [
      `**${pctAlDia.toFixed(0)}%** de las oportunidades activas tienen responsable y siguiente actividad al día.`,
      `Conversión de oportunidades a proyectos: **${conversion.toFixed(0)}%**.`,
      proyectosRiesgo.length ? `**${proyectosRiesgo.length}** proyectos están en riesgo de retraso.` : 'Sin proyectos en riesgo de retraso.',
      ultima ? `Última decisión registrada: "${ultima.etiqueta}" (${ultima.estado}).` : 'Sin decisiones registradas todavía en esta sesión.',
    ],
    comercial: [
      seguimientoOportunidades(o).filter(s => s.semaforo !== 'verde').length ? `**${seguimientoOportunidades(o).filter(s => s.semaforo !== 'verde').length}** oportunidades requieren seguimiento.` : 'Sin oportunidades en riesgo de seguimiento.',
      alertasDeActividadesPendientes(o).length ? `**${alertasDeActividadesPendientes(o).length}** actividades comerciales están pendientes.` : 'Sin actividades comerciales pendientes.',
    ],
    ingenieria: [
      'La estimación de costos usa reglas verificables; cálculos estructurales y capacidades de carga requieren validación humana especializada.',
    ],
    operaciones: [
      proyectosRiesgo.length ? `**${proyectosRiesgo.length}** proyectos están en riesgo de retraso.` : 'Sin proyectos en riesgo de retraso.',
    ],
    finanzas: [
      `Margen promedio por línea de negocio: **${(margenes.reduce((s, m) => s + m.margenPct, 0) / Math.max(margenes.length, 1)).toFixed(1)}%**.`,
      alertasDeVariaciones().length ? `**${alertasDeVariaciones().length}** proyectos tienen variaciones de costo relevantes.` : 'Sin variaciones de costo relevantes.',
    ],
    tecnologia: [
      'Roles, permisos y respaldos se revisan en Datos y gobierno — algunos controles siguen "pend" hasta confirmarse.',
    ],
  };

  return (
    <Card titulo="Insights automáticos" derecha={<Sparkles size={16} color="var(--accent)" />}>
      <div className="insights">{frases[rol].filter(Boolean).map((f, i) => <p key={i}><ConNegritas texto={f} /></p>)}</div>
    </Card>
  );
}
