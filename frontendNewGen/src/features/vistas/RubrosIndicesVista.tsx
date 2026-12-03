import { BookOpen, FileText, Layers } from 'lucide-react';
import { fmt } from '../../domain/comun/formato';
import { mock } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Boton, Card, DataTable, Etiqueta, useToast } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const PLANTILLAS = [
  'Programa estándar de auditoría',
  'Plantilla de confirmación bancaria',
  'Plantilla de circularización de clientes/proveedores',
  'Cédula de conciliación',
  'Formato de observación técnica',
];

export function RubrosIndicesVista({ subId }: VistaProps) {
  const toast = useToast();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Rubros', valor: fmt(mock.rubros.length), icono: <Layers size={20} /> },
      { etiqueta: 'Índices', valor: fmt(mock.indices.length), icono: <BookOpen size={20} /> },
      { etiqueta: 'Actividades registradas', valor: fmt(mock.actividades.length), icono: <FileText size={20} /> },
      { etiqueta: 'Plantillas disponibles', valor: fmt(PLANTILLAS.length) },
    ]} />
  );

  if (subId === 'procedimientos') {
    const acc: Record<string, number> = {};
    mock.actividades.forEach(a => { acc[a.descripcion] = (acc[a.descripcion] ?? 0) + 1; });
    const items = Object.entries(acc).map(([descripcion, veces]) => ({ descripcion, veces }));
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Procedimientos registrados" flush>
            <DataTable keyOf={i => i.descripcion} filas={items} columnas={[
              { titulo: 'Procedimiento', render: i => <b>{i.descripcion}</b> },
              { titulo: 'Veces aplicado', derecha: true, render: i => fmt(i.veces) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'plantillas') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Plantillas estandarizadas" flush>
          <DataTable keyOf={p => p} filas={PLANTILLAS} columnas={[
            { titulo: 'Plantilla', render: p => <b>{p}</b> },
            { titulo: 'Acción', render: p => <Boton onClick={() => toast({ titulo: 'Plantilla disponible', msg: p })}>Usar plantilla</Boton> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  // estructura de auditoría (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Estructura de auditoría — rubros" flush>
          <DataTable keyOf={r => r.id} filas={mock.rubros} columnas={[
            { titulo: 'Rubro', render: r => <b>{r.nombre}</b> },
            { titulo: 'Encargo', render: r => r.encargoId },
            { titulo: 'Responsable', render: r => mock.colaboradores.find(c => c.id === r.responsableId)?.nombre ?? r.responsableId },
            { titulo: 'Estado técnico', render: r => <Etiqueta tono="pend">{r.estadoTecnico}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
      <BentoItem size="full">
        <Card titulo="Índices y subíndices" flush>
          <DataTable keyOf={i => i.id} filas={mock.indices} columnas={[
            { titulo: 'Rubro', render: i => mock.rubros.find(r => r.id === i.rubroId)?.nombre ?? i.rubroId },
            { titulo: 'Índice', render: i => <b>{i.nombre}</b> },
            { titulo: 'Estado técnico', render: i => <Etiqueta tono="pend">{i.estadoTecnico}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
