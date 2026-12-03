import { Sparkles } from 'lucide-react';
import type { Rol } from '../../../domain/auth/types';
import { fmtMXNCorto } from '../../../domain/comun/formato';
import { comprasConSemaforo, materialesCriticosEnRiesgo, noConformidadesConAntiguedad, rotacionInventario, valorInventarioResumen, ventasPorCliente } from '../../../application/planeacion/consultas';
import { listaVersiones, useOverrides } from '../../../infrastructure/planeacion/store';
import { Card } from '../../../ui/widgets';
import { ConNegritas } from './util';

/** "Lo que detectamos": frases por plantilla, cada una con la cifra que la respalda. */
export function InsightsCard({ rol }: { rol: Rol }) {
  const o = useOverrides();
  const inv = valorInventarioResumen();
  const { diasInventario } = rotacionInventario();
  const criticos = materialesCriticosEnRiesgo();
  const comprasRiesgo = comprasConSemaforo().filter(c => c.semaforo !== 'verde');
  const noConformidades = noConformidadesConAntiguedad().filter(n => n.estatus !== 'Cerrada');
  const ventasTop = [...ventasPorCliente()].sort((a, b) => b.importe - a.importe)[0];
  const ultima = [...listaVersiones(o)].sort((a, b) => (b.fecha + (b.hora ?? '')).localeCompare(a.fecha + (a.hora ?? '')))[0];

  const frases: Record<Rol, string[]> = {
    direccion: [
      `Inventario disponible: **${fmtMXNCorto(inv.disponible)}**, con **${fmtMXNCorto(inv.enConsignacion)}** en consignación con clientes.`,
      criticos.length ? `**${criticos.length}** materiales críticos en riesgo de desabasto.` : 'Ningún material crítico está en riesgo.',
      noConformidades.length ? `**${noConformidades.length}** no conformidades abiertas en calidad.` : 'Sin no conformidades abiertas.',
      ultima ? `Último documento técnico: "${ultima.etiqueta}" (${ultima.estado}).` : 'Sin documentos técnicos registrados todavía en esta sesión.',
    ],
    ventas: [
      ventasTop ? `Cliente con mayor venta acumulada: **${ventasTop.cliente}** (${fmtMXNCorto(ventasTop.importe)}).` : 'Sin ventas registradas todavía.',
      'Las solicitudes especiales y urgentes requieren validación de disponibilidad antes de cotizar.',
      'Recuerda: el material en consignación no es venta definitiva hasta la conciliación y facturación.',
    ],
    operaciones: [
      `Días de inventario estimados: **${diasInventario.toFixed(0)}**.`,
      criticos.length ? `**${criticos.length}** materiales críticos por debajo o cerca del mínimo.` : 'Los materiales críticos están en nivel adecuado.',
      comprasRiesgo.length ? `**${comprasRiesgo.length}** compras con fecha de entrega en riesgo.` : 'Ninguna compra está en riesgo de fecha.',
    ],
    administracion: [
      `Valor de inventario disponible: **${fmtMXNCorto(inv.disponible)}**; en cuarentena: **${fmtMXNCorto(inv.enCuarentena)}**.`,
      `Material en consignación con clientes: **${fmtMXNCorto(inv.enConsignacion)}** (titularidad jurídica propia, no es venta).`,
      'El margen por proyecto queda "pend" hasta que exista costeo aprobado por Dirección.',
    ],
  };

  return (
    <Card titulo="Insights automáticos" derecha={<Sparkles size={16} color="var(--accent)" />}>
      <div className="insights">{frases[rol].filter(Boolean).map((f, i) => <p key={i}><ConNegritas texto={f} /></p>)}</div>
    </Card>
  );
}
