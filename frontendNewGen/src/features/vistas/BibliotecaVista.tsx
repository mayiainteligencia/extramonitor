import { BookLock, Search } from 'lucide-react';
import { documentosPorCategoria, gobiernoDocumental } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Kpis, type VistaProps } from './compartido/util';

const columnasDoc = [
  { titulo: 'Documento', render: (d: { nombre: string }) => <b>{d.nombre}</b> },
  { titulo: 'Versión', derecha: true, render: (d: { version: number }) => fmt(d.version) },
  { titulo: 'Estado', render: (d: { estado: string }) => <Etiqueta tono={d.estado === 'Vigente' ? 'ok' as const : 'pend' as const}>{d.estado}</Etiqueta> },
];

export function BibliotecaVista({ subId }: VistaProps) {
  const documentos = gobiernoDocumental();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Documentos totales', valor: fmt(documentos.length) },
      { etiqueta: 'Metodologías', valor: fmt(documentosPorCategoria('Metodología').length) },
      { etiqueta: 'Plantillas', valor: fmt(documentosPorCategoria('Plantilla').length) },
      { etiqueta: 'Casos autorizados', valor: fmt(documentosPorCategoria('Caso autorizado').length) },
    ]} />
  );

  if (subId === 'presentaciones') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Presentaciones" flush>
          <DataTable keyOf={d => d.id} filas={documentosPorCategoria('Presentación')} columnas={columnasDoc} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'materiales') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Materiales" flush>
          <DataTable keyOf={d => d.id} filas={documentosPorCategoria('Material')} columnas={columnasDoc} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'casos-autorizados') return (
    <>
      {cabecera}
      <BentoItem size="strip"><Aviso tipo="info"><BookLock size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />Casos reales anonimizados, mostrados solo con autorización de uso vigente.</Aviso></BentoItem>
      <BentoItem size="full">
        <Card titulo="Casos autorizados" flush>
          <DataTable keyOf={d => d.id} filas={documentosPorCategoria('Caso autorizado').filter(d => d.autorizacionUso)} columnas={columnasDoc} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'plantillas') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Plantillas" flush>
          <DataTable keyOf={d => d.id} filas={documentosPorCategoria('Plantilla')} columnas={columnasDoc} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'documentacion') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Documentación" flush>
          <DataTable keyOf={d => d.id} filas={documentosPorCategoria('Documentación')} columnas={columnasDoc} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'busqueda-inteligente') return (
    <>
      <Kpis items={[{ etiqueta: 'Búsqueda y consulta inteligente', valor: 'pend', icono: <Search size={20} /> }]} />
      <BentoItem size="strip"><Aviso tipo="info">Etapa posterior: la búsqueda inteligente sobre la biblioteca de conocimiento todavía no está disponible en esta demo.</Aviso></BentoItem>
    </>
  );

  // metodologías (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Metodologías" flush>
          <DataTable keyOf={d => d.id} filas={documentosPorCategoria('Metodología')} columnas={columnasDoc} />
        </Card>
      </BentoItem>
    </>
  );
}
