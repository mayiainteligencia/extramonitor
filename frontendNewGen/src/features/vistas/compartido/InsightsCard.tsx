import { Sparkles } from 'lucide-react';
import type { Rol } from '../../../domain/auth/types';
import { fmtMXNCorto } from '../../../domain/comun/formato';
import { brechaLiquidez, carteraConsolidada, flujoOperativoProyectado, incidenciasConAntiguedad, operacionesBajoMargenObjetivo, vencimientosYAntiguedad } from '../../../application/planeacion/consultas';
import { listaVersiones, useOverrides } from '../../../infrastructure/planeacion/store';
import { Card } from '../../../ui/widgets';
import { ConNegritas } from './util';

/** "Lo que detectamos": frases por plantilla, cada una con la cifra que la respalda. */
export function InsightsCard({ rol }: { rol: Rol }) {
  const o = useOverrides();
  const vencimientos = vencimientosYAntiguedad(o);
  const cartera = carteraConsolidada(o);
  const incidencias = incidenciasConAntiguedad().filter(i => i.estatus !== 'Resuelta');
  const bajoMargen = operacionesBajoMargenObjetivo();
  const { flujo } = flujoOperativoProyectado();
  const { enRiesgo } = brechaLiquidez();
  const ultima = [...listaVersiones(o)].sort((a, b) => (b.fecha + (b.hora ?? '')).localeCompare(a.fecha + (a.hora ?? '')))[0];

  const frases: Record<Rol, string[]> = {
    direccion: [
      `Cartera pendiente: **${fmtMXNCorto(cartera.reduce((s, f) => s + f.importe.importeReporte, 0))}**, con **${vencimientos.filter(v => v.semaforo === 'rojo').length}** facturas vencidas.`,
      bajoMargen.length ? `**${bajoMargen.length}** operaciones están por debajo del margen objetivo.` : 'Todas las operaciones están dentro del margen objetivo.',
      enRiesgo ? 'Hay una brecha de liquidez proyectada que requiere atención.' : `Flujo operativo proyectado positivo: **${fmtMXNCorto(flujo)}**.`,
      ultima ? `Última decisión registrada: "${ultima.etiqueta}" (${ultima.estado}).` : 'Sin decisiones registradas todavía en esta sesión.',
    ],
    comercial: [
      bajoMargen.length ? `**${bajoMargen.length}** operaciones bajo margen objetivo requieren revisión de cotización.` : 'Las operaciones cotizadas mantienen su margen objetivo.',
      'Las tarifas y escenarios de flete son simulaciones, no condiciones negociadas confirmadas.',
      'Recuerda: la operación no se factura hasta que la conciliación de costos quede cerrada.',
    ],
    operaciones: [
      incidencias.length ? `**${incidencias.length}** incidencias logísticas siguen abiertas.` : 'Sin incidencias logísticas abiertas.',
      'Las autorizaciones de cargos extraordinarios quedan en el historial de decisiones, firmadas por quien las aprobó.',
    ],
    administracion: [
      `Cartera vencida: **${vencimientos.filter(v => v.semaforo !== 'verde').length}** facturas en riesgo.`,
      enRiesgo ? 'La brecha de liquidez proyectada requiere seguimiento de cobranza y pagos comprometidos.' : `Flujo operativo proyectado: **${fmtMXNCorto(flujo)}**.`,
      'La predicción de retrasos de pago queda "pend" hasta que exista una etapa posterior validada.',
    ],
  };

  return (
    <Card titulo="Insights automáticos" derecha={<Sparkles size={16} color="var(--accent)" />}>
      <div className="insights">{frases[rol].filter(Boolean).map((f, i) => <p key={i}><ConNegritas texto={f} /></p>)}</div>
    </Card>
  );
}
