import { Sparkles } from 'lucide-react';
import type { Rol } from '../../../domain/auth/types';
import { fmtMXN, fmtMXNCorto } from '../../../domain/comun/formato';
import { kpisComerciales, kpisFinancieros, satisfaccionPromedio, seguimientosVencidos, viajesProximos } from '../../../application/planeacion/consultas';
import { listaVersiones, useOverrides } from '../../../infrastructure/planeacion/store';
import { Card } from '../../../ui/widgets';
import { ConNegritas } from './util';

/** "Lo que detectamos": frases por plantilla, cada una con la cifra que la respalda. */
export function InsightsCard({ rol }: { rol: Rol }) {
  const o = useOverrides();
  const com = kpisComerciales(o);
  const fin = kpisFinancieros();
  const proximos = viajesProximos();
  const riesgo = proximos.filter(v => v.semaforo === 'rojo');
  const vencidos = seguimientosVencidos(o);
  const ultima = [...listaVersiones(o)].sort((a, b) => (b.fecha + (b.hora ?? '')).localeCompare(a.fecha + (a.hora ?? '')))[0];

  const frases: Record<Rol, string[]> = {
    asesor: [
      `Hay **${com.prospectosCalificados}** prospectos calificados, de **${com.prospectosNuevos}** en el pipeline.`,
      vencidos.length ? `**${vencidos.length}** prospectos llevan más de 14 días sin seguimiento.` : 'Todos los prospectos tienen seguimiento reciente.',
      riesgo.length ? `**${riesgo.length}** viajes salen en menos de 30 días con pendientes.` : 'Ningún viaje próximo tiene pendientes urgentes.',
      ultima ? `El último movimiento ("${ultima.etiqueta}") fue por ${fmtMXNCorto(Math.abs(ultima.delta_inversion ?? 0))}.` : 'Sin movimientos registrados todavía en esta sesión.',
    ],
    direccion: [
      `Ingreso neto de la agencia: **${fmtMXNCorto(fin.ingresoNetoTotal)}** sobre ${fmtMXNCorto(fin.valorTotalVendido)} vendidos en total.`,
      `Conversión de prospectos a reserva: **${com.tasaConversion.toFixed(1)}%**.`,
      fin.saldosPendientes > 0 ? `**${fmtMXN(fin.saldosPendientes)}** en saldos pendientes de clientes.` : 'Sin saldos pendientes por el momento.',
      riesgo.length ? `**${riesgo.length}** viajes próximos con pendientes.` : 'Los viajes próximos están bajo control.',
    ],
    administracion: [
      `Anticipos recibidos: **${fmtMXNCorto(fin.anticipos)}**, saldos por cobrar: ${fmtMXNCorto(fin.saldosPendientes)}.`,
      `Compromisos con proveedores: **${fmtMXNCorto(fin.costoProveedores)}** en costos de servicios.`,
      riesgo.length ? `**${riesgo.length}** viajes próximos requieren confirmar servicios antes de salir.` : 'Todos los viajes próximos tienen sus servicios confirmados.',
      `Satisfacción promedio de viajes concluidos: **${satisfaccionPromedio().toFixed(1)}/5**.`,
    ],
  };

  return (
    <Card titulo="Insights automáticos" derecha={<Sparkles size={16} color="var(--accent)" />}>
      <div className="insights">{frases[rol].filter(Boolean).map((f, i) => <p key={i}><ConNegritas texto={f} /></p>)}</div>
    </Card>
  );
}
