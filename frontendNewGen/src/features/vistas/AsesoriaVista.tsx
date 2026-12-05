import { Clock } from 'lucide-react';
import { Kpis, type VistaProps } from './compartido/util';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card } from '../../ui/widgets';

/** Sección marcada "pend, etapa posterior" por el encargo: la asesoría comparativa todavía no
 * tiene perfiles de necesidad ni escenarios definidos — se muestra la aclaración en cada
 * subsección en vez de inventar un informe o una recomendación. La conveniencia patrimonial final
 * siempre la determina la persona profesional autorizada, nunca la IA. */
export function AsesoriaVista({ subId }: VistaProps) {
  const cabecera = (
    <Kpis items={[{ etiqueta: 'Asesoría comparativa', valor: 'pend', icono: <Clock size={20} /> }]} />
  );

  const titulos: Record<string, string> = {
    'perfil-necesidad': 'Perfil de necesidad',
    'escenarios-proteccion': 'Escenarios de protección',
    'informe-personalizado': 'Informe personalizado',
    'recomendacion-aprobada': 'Recomendación profesional aprobada',
  };
  const titulo = titulos[subId] ?? 'Perfil de necesidad';

  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo={titulo}>
          <Aviso tipo="info">Asesoría comparativa: pend, etapa posterior. Sin promesas de cobertura — la determinación final siempre corresponde a la persona profesional autorizada, no a la IA.</Aviso>
        </Card>
      </BentoItem>
    </>
  );
}
