import { Sparkles } from 'lucide-react';
import type { Rol } from '../../../domain/auth/types';
import { fmtMXN, fmtMXNCorto } from '../../../domain/comun/formato';
import { kpisAcademicos, kpisComerciales, kpisFinancieros, renovacionesProximas, seguimientosVencidos } from '../../../application/planeacion/consultas';
import { listaVersiones, useOverrides } from '../../../infrastructure/planeacion/store';
import { Card } from '../../../ui/widgets';
import { ConNegritas } from './util';

/** "Lo que detectamos": frases por plantilla, cada una con la cifra que la respalda. */
export function InsightsCard({ rol }: { rol: Rol }) {
  const o = useOverrides();
  const com = kpisComerciales(o);
  const fin = kpisFinancieros(o);
  const renovaciones = renovacionesProximas();
  const riesgo = renovaciones.filter(r => r.semaforo === 'rojo');
  const vencidos = seguimientosVencidos(o);
  const ultima = [...listaVersiones(o)].sort((a, b) => (b.fecha + (b.hora ?? '')).localeCompare(a.fecha + (a.hora ?? '')))[0];

  const frases: Record<Rol, string[]> = {
    comercial: [
      `Hay **${com.propuestas}** prospectos en propuesta o contratación, de **${com.prospectos}** en el pipeline.`,
      vencidos.length ? `**${vencidos.length}** prospectos llevan más de 14 días sin seguimiento.` : 'Todos los prospectos tienen seguimiento reciente.',
      riesgo.length ? `**${riesgo.length}** renovaciones están en riesgo (vencen en menos de 30 días).` : 'Ninguna renovación está en riesgo inmediato.',
      ultima ? `El último movimiento ("${ultima.etiqueta}") fue por ${fmtMXNCorto(Math.abs(ultima.delta_inversion ?? 0))}.` : 'Sin movimientos registrados todavía en esta sesión.',
    ],
    direccion: [
      `Ventas contratadas: **${fmtMXNCorto(com.ventasB2B + com.ventasB2C + com.ventasB2B2C)}** entre B2B, B2C y B2B2C.`,
      `Cobranza realizada: **${fmtMXNCorto(fin.cobranzaRealizada)}** de ${fmtMXNCorto(fin.cobranzaProgramada)} programada.`,
      fin.carteraVencida > 0 ? `**${fmtMXN(fin.carteraVencida)}** en cartera vencida.` : 'Sin cartera vencida por el momento.',
      riesgo.length ? `**${riesgo.length}** renovaciones por atender este mes.` : 'Las renovaciones del mes están bajo control.',
    ],
    academica: [
      `**${kpisAcademicos().alumnos}** alumnos activos en **${kpisAcademicos().grupos}** grupos.`,
      `Asistencia promedio: **${kpisAcademicos().asistenciaProm.toFixed(0)}%**.`,
      `**${kpisAcademicos().horasImpartidas.toFixed(1)}** horas impartidas hasta hoy.`,
      `Tasa de finalización: **${kpisAcademicos().finalizacionPct.toFixed(0)}%**.`,
    ],
    finanzas: [
      `Facturado: **${fmtMXNCorto(fin.facturado)}** de ${fmtMXNCorto(fin.ingresosContratados)} contratado.`,
      fin.carteraVencida > 0 ? `**${fmtMXN(fin.carteraVencida)}** en cartera vencida — revisar en Finanzas.` : 'Sin cartera vencida.',
      `Cobranza realizada: **${fmtMXNCorto(fin.cobranzaRealizada)}**.`,
      riesgo.length ? `**${riesgo.length}** contratos por vencer sin renovación confirmada.` : 'Los contratos por vencer ya tienen renovación en gestión.',
    ],
  };

  return (
    <Card titulo="Insights automáticos" derecha={<Sparkles size={16} color="var(--accent)" />}>
      <div className="insights">{frases[rol].filter(Boolean).map((f, i) => <p key={i}><ConNegritas texto={f} /></p>)}</div>
    </Card>
  );
}
