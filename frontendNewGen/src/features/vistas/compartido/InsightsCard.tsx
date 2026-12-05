import { Sparkles } from 'lucide-react';
import type { Rol } from '../../../domain/auth/types';
import { fmtMXNCorto } from '../../../domain/comun/formato';
import { documentosFaltantesPorSiniestro, finanzasResumen, renovacionesConSemaforo, siniestrosConDetalle } from '../../../application/planeacion/consultas';
import { listaVersiones, useOverrides } from '../../../infrastructure/planeacion/store';
import { Card } from '../../../ui/widgets';
import { ConNegritas } from './util';

/** "Lo que detectamos": frases por plantilla, cada una con la cifra que la respalda. */
export function InsightsCard({ rol }: { rol: Rol }) {
  const o = useOverrides();
  const renovaciones = renovacionesConSemaforo();
  const siniestros = siniestrosConDetalle(o);
  const { cobradas, pendientes } = finanzasResumen();
  const faltantes = documentosFaltantesPorSiniestro();
  const ultima = [...listaVersiones(o)].sort((a, b) => (b.fecha + (b.hora ?? '')).localeCompare(a.fecha + (a.hora ?? '')))[0];

  const frases: Record<Rol, string[]> = {
    direccion: [
      `**${renovaciones.filter(r => r.semaforo !== 'verde' && r.estatus !== 'Cancelada').length}** pólizas requieren atención de renovación (alertas a 60 y 30 días).`,
      `Comisiones cobradas: **${fmtMXNCorto(cobradas)}**; pendientes: **${fmtMXNCorto(pendientes)}**.`,
      siniestros.filter(s => s.estado !== 'Cerrado').length ? `**${siniestros.filter(s => s.estado !== 'Cerrado').length}** expedientes de siniestro siguen abiertos.` : 'Sin expedientes de siniestro abiertos.',
      ultima ? `Última decisión registrada: "${ultima.etiqueta}" (${ultima.estado}).` : 'Sin decisiones registradas todavía en esta sesión.',
    ],
    ejecutiva: [
      faltantes.length ? `**${faltantes.length}** expedientes tienen documentos faltantes.` : 'Todos los expedientes tienen su documentación completa.',
      'Cada dato extraído de un PDF muestra referencia al documento y página de origen — no se considera confirmado hasta pasar los controles.',
      'Recuerda: el precio más bajo no es necesariamente la mejor alternativa en un comparativo.',
    ],
  };

  return (
    <Card titulo="Insights automáticos" derecha={<Sparkles size={16} color="var(--accent)" />}>
      <div className="insights">{frases[rol].filter(Boolean).map((f, i) => <p key={i}><ConNegritas texto={f} /></p>)}</div>
    </Card>
  );
}
