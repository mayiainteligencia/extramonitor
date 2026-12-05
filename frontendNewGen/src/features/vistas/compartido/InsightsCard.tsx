import { Sparkles } from 'lucide-react';
import type { Rol } from '../../../domain/auth/types';
import { fmtMXNCorto } from '../../../domain/comun/formato';
import { alertasDeMargen, alertasDeRetraso, cuentasPorCobrarConSemaforo, materialesCriticosEnRiesgo, seguimientoYAlertasComerciales } from '../../../application/planeacion/consultas';
import { listaVersiones, useOverrides } from '../../../infrastructure/planeacion/store';
import { Card } from '../../../ui/widgets';
import { ConNegritas } from './util';

/** "Lo que detectamos": frases por plantilla, cada una con la cifra que la respalda. */
export function InsightsCard({ rol }: { rol: Rol }) {
  const o = useOverrides();
  const cxc = cuentasPorCobrarConSemaforo();
  const margenRiesgo = alertasDeMargen();
  const criticos = materialesCriticosEnRiesgo();
  const seguimiento = seguimientoYAlertasComerciales();
  const ultima = [...listaVersiones(o)].sort((a, b) => (b.fecha + (b.hora ?? '')).localeCompare(a.fecha + (a.hora ?? '')))[0];

  const frases: Record<Rol, string[]> = {
    direccion: [
      margenRiesgo.length ? `**${margenRiesgo.length}** proyectos tienen el margen real por debajo de lo previsto.` : 'Todos los proyectos mantienen su margen previsto.',
      `Cuentas por cobrar vencidas: **${cxc.filter(c => c.semaforo === 'rojo').length}**.`,
      criticos.length ? `**${criticos.length}** materiales críticos están en riesgo de desabasto.` : 'Sin materiales críticos en riesgo.',
      ultima ? `Última decisión registrada: "${ultima.etiqueta}" (${ultima.estado}).` : 'Sin decisiones registradas todavía en esta sesión.',
    ],
    comercial: [
      seguimiento.filter(s => s.semaforo !== 'verde').length ? `**${seguimiento.filter(s => s.semaforo !== 'verde').length}** oportunidades requieren seguimiento.` : 'Sin oportunidades en riesgo de seguimiento.',
      'Cada cotización muestra velocidad, margen y autorización juntos — cotizar rápido sin controlar costos no mejora la rentabilidad.',
    ],
    ingenieria: [
      criticos.length ? `**${criticos.length}** materiales críticos están en riesgo.` : 'Sin materiales críticos en riesgo.',
      'La estimación de costos usa reglas verificables, no la IA.',
    ],
    compras: [
      `**${alertasDeRetraso().length}** proveedores están por debajo del cumplimiento esperado.`,
      'Los cambios relevantes de costo se muestran como alerta, sin ajustar cotizaciones automáticamente.',
    ],
    finanzas: [
      `Cuentas por cobrar vencidas: **${cxc.filter(c => c.semaforo === 'rojo').length}**.`,
      'Las decisiones de crédito y pagos no se automatizan — la Dirección las conserva.',
    ],
    calidad: [
      'Los resultados de calibración y conformidad metrológica requieren autorización humana explícita.',
      'El registro digital apoya el control documental; no certifica por sí solo condiciones conformes.',
    ],
  };

  return (
    <Card titulo="Insights automáticos" derecha={<Sparkles size={16} color="var(--accent)" />}>
      <div className="insights">{frases[rol].filter(Boolean).map((f, i) => <p key={i}><ConNegritas texto={f} /></p>)}</div>
    </Card>
  );
}
