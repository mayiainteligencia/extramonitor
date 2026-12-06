import { Sparkles } from 'lucide-react';
import type { Rol } from '../../../domain/auth/types';
import { alertasDeVariacionesCostos, faltantesAnticipados, indicadoresRectores, rentabilidadPorProductoOPedido, seguimientoComercial, seguimientoPlanEjecutado } from '../../../application/planeacion/consultas';
import { listaVersiones, useOverrides } from '../../../infrastructure/planeacion/store';
import { Card } from '../../../ui/widgets';
import { ConNegritas } from './util';

/** "Lo que detectamos": frases por plantilla, cada una con la cifra que la respalda. */
export function InsightsCard({ rol }: { rol: Rol }) {
  const o = useOverrides();
  const rectores = indicadoresRectores(o);
  const margenes = rentabilidadPorProductoOPedido();
  const ordenesRiesgo = seguimientoPlanEjecutado(o).filter(x => x.semaforo !== 'verde');
  const ultima = [...listaVersiones(o)].sort((a, b) => (b.fecha + (b.hora ?? '')).localeCompare(a.fecha + (a.hora ?? '')))[0];

  const frases: Record<Rol, string[]> = {
    direccion: [
      `**${rectores[0].valor}** cambios no programados en el último mes — indicador rector principal.`,
      `**${ordenesRiesgo.length}** órdenes en riesgo de fecha comprometida.`,
      `Margen promedio por producto: **${(margenes.reduce((s, m) => s + m.margenPct, 0) / Math.max(margenes.length, 1)).toFixed(1)}%**.`,
      ultima ? `Última decisión registrada: "${ultima.etiqueta}" (${ultima.estado}).` : 'Sin decisiones registradas todavía en esta sesión.',
    ],
    produccion: [
      `**${ordenesRiesgo.length}** órdenes están en riesgo de retraso frente a la fecha comprometida.`,
      `Cambios no programados (mes actual): **${rectores[0].valor}**.`,
    ],
    operaciones: [
      ordenesRiesgo.length ? `**${ordenesRiesgo.length}** órdenes necesitan atención de capacidad o programación.` : 'Sin órdenes en riesgo de retraso.',
    ],
    compras: [
      `**${faltantesAnticipados().length}** materiales con faltante proyectado — revisar en Inventarios y compras.`,
    ],
    ventas: [
      `**${seguimientoComercial(o).filter(c => c.diasDesdeEmision > 10).length}** cotizaciones llevan más de 10 días sin cierre.`,
    ],
    finanzas: [
      `Margen promedio por producto: **${(margenes.reduce((s, m) => s + m.margenPct, 0) / Math.max(margenes.length, 1)).toFixed(1)}%**.`,
      alertasDeVariacionesCostos().length ? `**${alertasDeVariacionesCostos().length}** órdenes tienen variaciones de costo relevantes.` : 'Sin variaciones de costo relevantes.',
    ],
    calidad: [
      'El scrap y sus causas se revisan en Calidad y scrap — las recomendaciones automáticas requieren revisión antes de aplicarse.',
    ],
    tecnologia: [
      'Fuentes, integraciones y seguridad se revisan en Datos y gobierno — varios controles siguen "pend" hasta confirmarse.',
    ],
  };

  return (
    <Card titulo="Insights automáticos" derecha={<Sparkles size={16} color="var(--accent)" />}>
      <div className="insights">{frases[rol].filter(Boolean).map((f, i) => <p key={i}><ConNegritas texto={f} /></p>)}</div>
    </Card>
  );
}
