import { Sparkles } from 'lucide-react';
import type { Rol } from '../../../domain/auth/types';
import { fmtMXNCorto } from '../../../domain/comun/formato';
import { alertasEjecutivo, calidadDatos, cobrosConSemaforo, seguimientosConSemaforo, ventasResumen } from '../../../application/planeacion/consultas';
import { listaVersiones, useOverrides } from '../../../infrastructure/planeacion/store';
import { Card } from '../../../ui/widgets';
import { ConNegritas } from './util';

/** "Lo que detectamos": frases por plantilla, cada una con la cifra que la respalda. */
export function InsightsCard({ rol }: { rol: Rol }) {
  const o = useOverrides();
  const { seguimientosRiesgo, entregablesRiesgo } = alertasEjecutivo(o);
  const cobros = cobrosConSemaforo();
  const calidad = calidadDatos();
  const ultima = [...listaVersiones(o)].sort((a, b) => (b.fecha + (b.hora ?? '')).localeCompare(a.fecha + (a.hora ?? '')))[0];

  const frases: Record<Rol, string[]> = {
    direccion: [
      `Ventas de propuestas aceptadas: **${fmtMXNCorto(ventasResumen().ventas)}**.`,
      seguimientosRiesgo.length ? `**${seguimientosRiesgo.length}** seguimientos requieren atención por vencimiento.` : 'Sin seguimientos vencidos.',
      entregablesRiesgo.length ? `**${entregablesRiesgo.length}** entregables están en riesgo de retraso.` : 'Sin entregables en riesgo.',
      ultima ? `Última decisión registrada: "${ultima.etiqueta}" (${ultima.estado}).` : 'Sin decisiones registradas todavía en esta sesión.',
    ],
    comercial: [
      seguimientosConSemaforo().filter(s => s.semaforo === 'rojo').length ? `**${seguimientosConSemaforo().filter(s => s.semaforo === 'rojo').length}** seguimientos están vencidos.` : 'Sin seguimientos vencidos.',
      'Las propuestas quedan como borrador hasta la aprobación de Dirección — la IA no las envía por sí sola.',
    ],
    servicio: [
      entregablesRiesgo.length ? `**${entregablesRiesgo.length}** entregables están en riesgo de retraso.` : 'Sin entregables en riesgo.',
      'Las evidencias y documentos de esta demo son ficticios, sin información real de clientes ni participantes.',
    ],
    contabilidad: [
      `Cobranza vencida: **${cobros.filter(c => c.semaforo === 'rojo').length}** cobros en riesgo.`,
      'Las cifras financieras están sujetas a validación — ninguna se presenta como confirmada sin tu revisión.',
      calidad.seguimientosVencidos || calidad.documentosSinClasificar ? `Hay **${calidad.seguimientosVencidos + calidad.documentosSinClasificar}** alertas de calidad de datos abiertas.` : 'Sin alertas de calidad de datos abiertas.',
    ],
  };

  return (
    <Card titulo="Insights automáticos" derecha={<Sparkles size={16} color="var(--accent)" />}>
      <div className="insights">{frases[rol].filter(Boolean).map((f, i) => <p key={i}><ConNegritas texto={f} /></p>)}</div>
    </Card>
  );
}
