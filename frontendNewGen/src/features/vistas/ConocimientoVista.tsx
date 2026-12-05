import { Clock } from 'lucide-react';
import { Kpis, type VistaProps } from './compartido/util';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card } from '../../ui/widgets';

/** Sección marcada "pend, etapa posterior" por el encargo: todavía no hay procedimientos,
 * especificaciones autorizadas ni instructivos cargados — se muestra la aclaración en cada
 * subsección en vez de inventar contenido técnico. */
export function ConocimientoVista({ subId }: VistaProps) {
  const cabecera = (
    <Kpis items={[{ etiqueta: 'Conocimiento industrial', valor: 'pend', icono: <Clock size={20} /> }]} />
  );

  const titulos: Record<string, string> = {
    procedimientos: 'Procedimientos',
    'especificaciones-autorizadas': 'Especificaciones autorizadas',
    instructivos: 'Instructivos',
    'busqueda-antecedentes': 'Búsqueda de antecedentes',
  };
  const titulo = titulos[subId] ?? 'Procedimientos';

  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo={titulo}>
          <Aviso tipo="info">Conocimiento industrial: pend, etapa posterior. Sin procedimientos, especificaciones autorizadas ni instructivos cargados todavía para esta demo.</Aviso>
        </Card>
      </BentoItem>
    </>
  );
}
