import { Sparkles } from 'lucide-react';
import type { Rol } from '../../../domain/auth/types';
import {
  actividadesVisiblesPara, alertasAtendidas, kpisHoras, kpisOperativos, rubrosConSemaforo,
} from '../../../application/planeacion/consultas';
import { listaVersiones, useOverrides } from '../../../infrastructure/planeacion/store';
import { Card } from '../../../ui/widgets';
import { ConNegritas } from './util';

/** "Lo que detectamos": frases por plantilla, cada una con la cifra que la respalda. */
export function InsightsCard({ rol }: { rol: Rol }) {
  const o = useOverrides();
  const op = kpisOperativos(o);
  const hrs = kpisHoras();
  const riesgo = rubrosConSemaforo(o).filter(r => r.semaforo === 'rojo');
  const alertas = alertasAtendidas();
  const mias = actividadesVisiblesPara(o);
  const ultima = [...listaVersiones(o)].sort((a, b) => (b.fecha + (b.hora ?? '')).localeCompare(a.fecha + (a.hora ?? '')))[0];

  const frases: Record<Rol, string[]> = {
    socia: [
      `**${op.encargosActivos}** encargos activos, **${op.encargosConcluidos}** concluidos.`,
      riesgo.length ? `**${riesgo.length}** rubros con fecha comprometida vencida o por vencer.` : 'Sin rubros en riesgo de fecha por el momento.',
      `**${op.observacionesPendientes}** observaciones pendientes de atender.`,
      ultima ? `Último movimiento: "${ultima.etiqueta}" (${ultima.estado}).` : 'Sin movimientos registrados todavía en esta sesión.',
    ],
    supervisor: [
      `**${op.actividadesRevisadas}** actividades revisadas de **${op.actividadesRegistradas}** registradas.`,
      riesgo.length ? `**${riesgo.length}** rubros requieren atención por fecha.` : 'Ningún rubro de tu equipo está en riesgo de fecha.',
      `Desviación de horas: **${hrs.desviacionPct >= 0 ? '+' : ''}${hrs.desviacionPct.toFixed(1)}%** (registradas vs. presupuestadas).`,
    ],
    auditor: [
      `Tienes **${mias.length}** actividades asignadas.`,
      `Horas de retrabajo del periodo: **${hrs.horasRetrabajo.toFixed(0)}**.`,
      'Recuerda: la conclusión técnica de un rubro siempre la aprueba tu supervisor o la socia.',
    ],
    sistemas: [
      `**${alertas.atendidas}** de **${alertas.total}** observaciones atendidas.`,
      'El SGI nacional sigue siendo el sistema oficial de horas — esta plataforma lo complementa, no lo sustituye.',
      'La comunicación externa a clientes requiere siempre autorización expresa de la firma.',
    ],
  };

  return (
    <Card titulo="Insights automáticos" derecha={<Sparkles size={16} color="var(--accent)" />}>
      <div className="insights">{frases[rol].filter(Boolean).map((f, i) => <p key={i}><ConNegritas texto={f} /></p>)}</div>
    </Card>
  );
}
