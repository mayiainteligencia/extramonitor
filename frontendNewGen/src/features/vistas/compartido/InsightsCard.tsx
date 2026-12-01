import { Sparkles } from 'lucide-react';
import type { Rol } from '../../../domain/auth/types';
import { fmt, fmtMXN, fmtMXNCorto } from '../../../domain/comun/formato';
import {
  alertasReposicion, cumplimientoOrdenes, kpisComerciales, kpisRentabilidad, costoRetrabajoTotal,
} from '../../../application/planeacion/consultas';
import { listaVersiones, useOverrides } from '../../../infrastructure/planeacion/store';
import { Card } from '../../../ui/widgets';
import { ConNegritas } from './util';

/** "Lo que detectamos": frases por plantilla, cada una con la cifra que la respalda. */
export function InsightsCard({ rol }: { rol: Rol }) {
  const o = useOverrides();
  const com = kpisComerciales();
  const rent = kpisRentabilidad();
  const alertas = alertasReposicion();
  const cumplimiento = cumplimientoOrdenes(o);
  const ultima = [...listaVersiones(o)].sort((a, b) => (b.fecha + (b.hora ?? '')).localeCompare(a.fecha + (a.hora ?? '')))[0];

  const frases: Record<Rol, string[]> = {
    direccion: [
      `Ingresos netos: **${fmtMXNCorto(com.ingresosNetos)}** sobre ${fmt(com.unidadesVendidas)} unidades vendidas.`,
      `Margen de contribución: **${rent.margenPct.toFixed(1)}%**.`,
      alertas.length ? `**${alertas.length}** alertas de inventario abiertas.` : 'Sin alertas de inventario por el momento.',
      ultima ? `Último movimiento de diseño: "${ultima.etiqueta}".` : 'Sin movimientos registrados todavía en esta sesión.',
    ],
    comercial: [
      `Unidades vendidas: **${fmt(com.unidadesVendidas)}**, ingreso neto ${fmtMXNCorto(com.ingresosNetos)}.`,
      `Pedido promedio: **${fmtMXN(com.pedidoPromedio)}**.`,
      `Clientes recurrentes: **${com.clientesRecurrentes}**.`,
      `Pedidos activos: **${com.pedidosActivos}**.`,
    ],
    diseno: [
      ultima ? `Último movimiento: "${ultima.etiqueta}" (${ultima.estado}).` : 'Sin movimientos de diseño todavía en esta sesión.',
      'Todo concepto requiere validación técnica (manufacturabilidad, costo, aceptación) antes de pasar a catálogo.',
      'La IA de diseño nunca usa referencias confidenciales sin autorización ni imita diseños de terceros.',
    ],
    operaciones: [
      `Cumplimiento de órdenes: **${cumplimiento.cumplimientoPct.toFixed(0)}%** (${cumplimiento.completadas} de ${cumplimiento.total}).`,
      `Costo de retrabajo acumulado: **${fmtMXNCorto(costoRetrabajoTotal())}**.`,
      alertas.length ? `**${alertas.length}** alertas de inventario que pueden frenar producción.` : 'Sin alertas de inventario que afecten producción.',
    ],
    finanzas: [
      `Margen de contribución: **${fmtMXNCorto(rent.margenContribucion)}** (${rent.margenPct.toFixed(1)}%).`,
      `Ventas netas: **${fmtMXNCorto(rent.ventasNetas)}**, costos variables ${fmtMXNCorto(rent.costosVariables)}.`,
      `Costo de retrabajo: **${fmtMXNCorto(costoRetrabajoTotal())}** — impacta el margen operativo.`,
    ],
  };

  return (
    <Card titulo="Insights automáticos" derecha={<Sparkles size={16} color="var(--accent)" />}>
      <div className="insights">{frases[rol].filter(Boolean).map((f, i) => <p key={i}><ConNegritas texto={f} /></p>)}</div>
    </Card>
  );
}
