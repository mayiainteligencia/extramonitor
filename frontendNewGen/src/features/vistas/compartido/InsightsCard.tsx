import { Sparkles } from 'lucide-react';
import type { Rol } from '../../../domain/auth/types';
import { fmtMXNCorto } from '../../../domain/comun/formato';
import { alertasYCausas, facturacionYCobranza, faltantes, incidenciasConDetalle, pedidosConRiesgo } from '../../../application/planeacion/consultas';
import { listaVersiones, useOverrides } from '../../../infrastructure/planeacion/store';
import { Card } from '../../../ui/widgets';
import { ConNegritas } from './util';

/** "Lo que detectamos": frases por plantilla, cada una con la cifra que la respalda. */
export function InsightsCard({ rol }: { rol: Rol }) {
  const o = useOverrides();
  const pedidos = pedidosConRiesgo(o);
  const alertas = alertasYCausas(o);
  const cartera = facturacionYCobranza();
  const faltanteProductos = faltantes();
  const incidenciasAbiertas = incidenciasConDetalle().filter(i => i.estatus !== 'Resuelta');
  const ultima = [...listaVersiones(o)].sort((a, b) => (b.fecha + (b.hora ?? '')).localeCompare(a.fecha + (a.hora ?? '')))[0];

  const frases: Record<Rol, string[]> = {
    direccion: [
      `**${alertas.length}** pedidos requieren atención por riesgo o vencimiento.`,
      `Cartera pendiente: **${fmtMXNCorto(cartera.filter(f => f.estatus !== 'Pagada').reduce((s, f) => s + f.importe, 0))}**.`,
      faltanteProductos.length ? `**${faltanteProductos.length}** productos están en riesgo de faltante.` : 'Sin faltantes de inventario.',
      ultima ? `Última decisión registrada: "${ultima.etiqueta}" (${ultima.estado}).` : 'Sin decisiones registradas todavía en esta sesión.',
    ],
    comercial: [
      pedidos.filter(p => p.riesgo === 'vencido').length ? `**${pedidos.filter(p => p.riesgo === 'vencido').length}** pedidos están vencidos frente a su fecha prometida.` : 'Ningún pedido está vencido frente a su fecha prometida.',
      'Las comunicaciones a clientes B2B son borradores sujetos a revisión humana.',
      'Recuerda: la plataforma nunca modifica la fecha prometida automáticamente para ocultar un incumplimiento.',
    ],
    almacen: [
      faltanteProductos.length ? `**${faltanteProductos.length}** productos están por debajo de su mínimo.` : 'Las existencias están dentro de rango.',
      'Las recomendaciones de reposición y abastecimiento son borradores, no decisiones automáticas.',
    ],
    logistica: [
      incidenciasAbiertas.length ? `**${incidenciasAbiertas.length}** incidencias logísticas siguen abiertas.` : 'Sin incidencias logísticas abiertas.',
      'Cada alerta permite revisar el motivo, consultar evidencia y registrar la decisión antes de actuar.',
    ],
    administracion: [
      `Cartera vencida: **${cartera.filter(f => f.semaforo === 'rojo').length}** facturas en riesgo.`,
      'El ciclo de conversión de efectivo y el capital de trabajo quedan "pend" hasta que exista una base validada.',
      'La revisión con el cliente piloto del 8 de diciembre de 2026 es un compromiso **declarado**, no ejecutado.',
    ],
  };

  return (
    <Card titulo="Insights automáticos" derecha={<Sparkles size={16} color="var(--accent)" />}>
      <div className="insights">{frases[rol].filter(Boolean).map((f, i) => <p key={i}><ConNegritas texto={f} /></p>)}</div>
    </Card>
  );
}
