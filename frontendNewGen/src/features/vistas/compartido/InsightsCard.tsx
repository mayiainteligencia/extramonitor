import { Sparkles } from 'lucide-react';
import type { Rol } from '../../../domain/auth/types';
import { fmtMXNCorto } from '../../../domain/comun/formato';
import { alertasEjecutivo, margenPorEvento, mantenimientoPreventivoProgramado, seguimientoOportunidades } from '../../../application/planeacion/consultas';
import { listaVersiones, useOverrides } from '../../../infrastructure/planeacion/store';
import { Card } from '../../../ui/widgets';
import { ConNegritas } from './util';

/** "Lo que detectamos": frases por plantilla, cada una con la cifra que la respalda. */
export function InsightsCard({ rol }: { rol: Rol }) {
  const o = useOverrides();
  const { devolucionesRiesgo, incidenciasAbiertas } = alertasEjecutivo(o);
  const margenes = margenPorEvento();
  const ultima = [...listaVersiones(o)].sort((a, b) => (b.fecha + (b.hora ?? '')).localeCompare(a.fecha + (a.hora ?? '')))[0];

  const frases: Record<Rol, string[]> = {
    direccion: [
      devolucionesRiesgo.length ? `**${devolucionesRiesgo.length}** devoluciones están en riesgo de retraso.` : 'Sin devoluciones en riesgo.',
      `Margen acumulado en eventos con ingreso registrado: **${fmtMXNCorto(margenes.reduce((s, m) => s + m.margen, 0))}**.`,
      incidenciasAbiertas.length ? `**${incidenciasAbiertas.length}** incidencias siguen abiertas.` : 'Sin incidencias abiertas.',
      ultima ? `Última decisión registrada: "${ultima.etiqueta}" (${ultima.estado}).` : 'Sin decisiones registradas todavía en esta sesión.',
    ],
    comercial: [
      seguimientoOportunidades().filter(s => s.semaforo !== 'verde').length ? `**${seguimientoOportunidades().filter(s => s.semaforo !== 'verde').length}** oportunidades requieren seguimiento.` : 'Sin oportunidades en riesgo de seguimiento.',
      'La IA no confirma disponibilidad ni precios no verificados — trabaja con tarifas y condiciones autorizadas.',
    ],
    almacen: [
      devolucionesRiesgo.length ? `**${devolucionesRiesgo.length}** devoluciones están en riesgo.` : 'Sin devoluciones en riesgo.',
      'Un equipo devuelto no pasa a Disponible automáticamente: siempre requiere inspección.',
    ],
    operaciones: [
      'Cada movimiento registra equipo, serie, fecha, evento, responsable y autorización — la trazabilidad completa está disponible en todo momento.',
    ],
    tecnicos: [
      mantenimientoPreventivoProgramado().length ? `**${mantenimientoPreventivoProgramado().length}** mantenimientos preventivos están programados.` : 'Sin mantenimiento preventivo programado.',
      'Los resultados de inspección requieren autorización humana antes de reintegrar un activo a Disponible.',
    ],
    administracion: [
      `Margen acumulado en eventos con ingreso registrado: **${fmtMXNCorto(margenes.reduce((s, m) => s + m.margen, 0))}**.`,
      'Rentabilidad por activo, ROI y capital comprometido quedan "pend" hasta tener una base de inventario verificada.',
    ],
  };

  return (
    <Card titulo="Insights automáticos" derecha={<Sparkles size={16} color="var(--accent)" />}>
      <div className="insights">{frases[rol].filter(Boolean).map((f, i) => <p key={i}><ConNegritas texto={f} /></p>)}</div>
    </Card>
  );
}
