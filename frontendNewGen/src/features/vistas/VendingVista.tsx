import { Clock } from 'lucide-react';
import { Kpis, type VistaProps } from './compartido/util';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card } from '../../ui/widgets';

/** Sección marcada "pend, etapa posterior" por el encargo: el suministro automatizado tipo
 * vending no tiene datos ni reglas definidas todavía — se muestra la aclaración en cada
 * subsección en vez de inventar consumo, reposición o pedidos recurrentes. */
export function VendingVista({ subId }: VistaProps) {
  const cabecera = (
    <Kpis items={[{ etiqueta: 'Suministro automatizado', valor: 'pend', icono: <Clock size={20} /> }]} />
  );

  const titulos: Record<string, string> = {
    'consumo-historico': 'Consumo histórico',
    reposicion: 'Reposición',
    alertas: 'Alertas',
    'pedidos-recurrentes': 'Pedidos recurrentes',
  };
  const titulo = titulos[subId] ?? 'Consumo histórico';

  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo={titulo}>
          <Aviso tipo="info">Suministro automatizado (vending): pend, etapa posterior. No hay datos de consumo ni reglas de reposición automática definidas todavía para esta demo.</Aviso>
        </Card>
      </BentoItem>
    </>
  );
}
