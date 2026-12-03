import { Sparkles } from 'lucide-react';
import type { Rol } from '../../../domain/auth/types';
import { fmtMXN, fmtMXNCorto } from '../../../domain/comun/formato';
import { cotizacionesConSemaforo, kpisComerciales, kpisFinancieros, pedidosConSemaforo } from '../../../application/planeacion/consultas';
import { listaVersiones, useOverrides } from '../../../infrastructure/planeacion/store';
import { Card } from '../../../ui/widgets';
import { ConNegritas } from './util';

/** "Lo que detectamos": frases por plantilla, cada una con la cifra que la respalda. */
export function InsightsCard({ rol }: { rol: Rol }) {
  const o = useOverrides();
  const com = kpisComerciales(o);
  const fin = kpisFinancieros();
  const riesgo = cotizacionesConSemaforo(o).filter(c => c.semaforo === 'rojo' && c.etapa !== 'Aceptada' && c.etapa !== 'Rechazada');
  const pedidosRiesgo = pedidosConSemaforo().filter(p => p.semaforo !== 'verde');
  const ultima = [...listaVersiones(o)].sort((a, b) => (b.fecha + (b.hora ?? '')).localeCompare(a.fecha + (a.hora ?? '')))[0];

  const frases: Record<Rol, string[]> = {
    direccion: [
      `Tasa de conversión: **${com.tasaConversion.toFixed(1)}%** (${com.cotizacionesAceptadas} de ${com.cotizacionesEmitidas} emitidas).`,
      `Valor de ventas confirmadas: **${fmtMXNCorto(com.valorVentasConfirmadas)}** de ${fmtMXNCorto(com.valorCotizaciones)} cotizado.`,
      pedidosRiesgo.length ? `**${pedidosRiesgo.length}** pedidos en riesgo de fecha.` : 'Ningún pedido está en riesgo de fecha.',
      ultima ? `Último movimiento técnico: "${ultima.etiqueta}" (${ultima.estado}).` : 'Sin movimientos registrados todavía en esta sesión.',
    ],
    comercial: [
      `**${com.oportunidadesActivas}** oportunidades activas en el pipeline.`,
      riesgo.length ? `**${riesgo.length}** cotizaciones sin contacto hace más de 15 días.` : 'Todas las cotizaciones tienen contacto reciente.',
      `Tiempo de respuesta promedio: **${com.tiempoRespuesta.toFixed(1)} días** entre solicitud y envío.`,
      `Seguimientos efectuados: **${com.seguimientosEfectuados}**.`,
    ],
    administracion: [
      `Por cobrar: **${fmtMXNCorto(fin.facturasPorCobrar)}**, de eso **${fmtMXN(fin.saldosVencidos)}** ya vencido.`,
      `Cobros recibidos: **${fmtMXNCorto(fin.cobrosRecibidos)}**.`,
      `Cuentas por pagar: **${fmtMXNCorto(fin.cuentasPorPagar)}**.`,
      'Recuerda: una cotización aceptada no es efectivo disponible — solo el cobro de la factura lo es.',
    ],
    produccion: [
      pedidosRiesgo.length ? `**${pedidosRiesgo.length}** pedidos con fecha comprometida en riesgo.` : 'Ningún pedido está en riesgo de fecha.',
      'Producción confirma capacidad, materiales y fechas antes de comprometer un trabajo nuevo.',
      ultima ? `Última revisión técnica: "${ultima.etiqueta}" (${ultima.estado}).` : 'Sin revisiones técnicas registradas todavía en esta sesión.',
    ],
  };

  return (
    <Card titulo="Insights automáticos" derecha={<Sparkles size={16} color="var(--accent)" />}>
      <div className="insights">{frases[rol].filter(Boolean).map((f, i) => <p key={i}><ConNegritas texto={f} /></p>)}</div>
    </Card>
  );
}
