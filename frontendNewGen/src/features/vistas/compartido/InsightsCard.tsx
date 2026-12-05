import { Sparkles } from 'lucide-react';
import type { Rol } from '../../../domain/auth/types';
import { fmtMXNCorto } from '../../../domain/comun/formato';
import { alertasCalendario, alertasSeguimiento, cobranza, faltantes, trabajosAdicionalesConDetalle } from '../../../application/planeacion/consultas';
import { listaVersiones, useOverrides } from '../../../infrastructure/planeacion/store';
import { Card } from '../../../ui/widgets';
import { ConNegritas } from './util';

/** "Lo que detectamos": frases por plantilla, cada una con la cifra que la respalda. */
export function InsightsCard({ rol }: { rol: Rol }) {
  const o = useOverrides();
  const cartera = cobranza();
  const faltanteProductos = faltantes();
  const leadsRiesgo = alertasSeguimiento();
  const calendario = alertasCalendario().filter(a => a.semaforo !== 'verde');
  const pendientesAutorizar = trabajosAdicionalesConDetalle().filter(t => t.estatus === 'Pendiente');
  const ultima = [...listaVersiones(o)].sort((a, b) => (b.fecha + (b.hora ?? '')).localeCompare(a.fecha + (a.hora ?? '')))[0];

  const frases: Record<Rol, string[]> = {
    direccion: [
      `Cartera pendiente: **${fmtMXNCorto(cartera.reduce((s, f) => s + f.importe, 0))}**, con **${cartera.filter(f => f.semaforo === 'rojo').length}** facturas vencidas.`,
      pendientesAutorizar.length ? `**${pendientesAutorizar.length}** trabajos adicionales esperan autorización.` : 'Sin trabajos adicionales pendientes de autorizar.',
      faltanteProductos.length ? `**${faltanteProductos.length}** productos están en riesgo de faltante.` : 'Sin faltantes de inventario.',
      ultima ? `Última decisión registrada: "${ultima.etiqueta}" (${ultima.estado}).` : 'Sin decisiones registradas todavía en esta sesión.',
    ],
    comercial: [
      leadsRiesgo.length ? `**${leadsRiesgo.length}** leads están en riesgo de perderse por falta de seguimiento.` : 'Todos los leads abiertos tienen seguimiento reciente.',
      'La identificación por fotografía no sustituye la validación de compatibilidad por un responsable autorizado.',
      'Recuerda: ningún precio definitivo se confirma sin consultar la lista autorizada.',
    ],
    servicio: [
      calendario.length ? `**${calendario.length}** mantenimientos o contratos requieren atención por calendario.` : 'Sin alertas de mantenimiento por calendario.',
      'Las autorizaciones de trabajos adicionales quedan en el historial de decisiones, firmadas por quien las aprobó.',
    ],
    inventarios: [
      faltanteProductos.length ? `**${faltanteProductos.length}** productos están por debajo de su mínimo.` : 'Las existencias están dentro de rango.',
      'Los productos sin fotografía válida requieren identificación asistida antes de cotizarse con confianza.',
    ],
    administracion: [
      `Cartera vencida: **${cartera.filter(f => f.semaforo !== 'verde').length}** facturas en riesgo.`,
      'La facturación definitiva y la emisión de CFDI permanecen en el sistema fiscal autorizado.',
      'El ciclo de conversión de efectivo y el ROI quedan "pend" hasta que exista una base de costeo validada.',
    ],
  };

  return (
    <Card titulo="Insights automáticos" derecha={<Sparkles size={16} color="var(--accent)" />}>
      <div className="insights">{frases[rol].filter(Boolean).map((f, i) => <p key={i}><ConNegritas texto={f} /></p>)}</div>
    </Card>
  );
}
