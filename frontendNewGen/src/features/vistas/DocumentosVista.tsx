import { AlertTriangle, FileText, FolderOpen } from 'lucide-react';
import { expedientesPorCliente, clasificacionDocumental, informacionFaltanteDocumentos, repositorioAutorizado, requisitosYActividadesPendientes } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

export function DocumentosVista({ subId }: VistaProps) {
  const o = useOverrides();
  const documentos = repositorioAutorizado();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Documentos vigentes', valor: fmt(documentos.filter(d => d.estatus === 'Vigente').length), icono: <FileText size={20} /> },
      { etiqueta: 'En revisión', valor: fmt(documentos.filter(d => d.estatus === 'En revisión').length) },
      { etiqueta: 'Incompletos', valor: fmt(informacionFaltanteDocumentos().length), icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Expedientes', valor: fmt(expedientesPorCliente().length), icono: <FolderOpen size={20} /> },
    ]} />
  );

  if (subId === 'clasificacion-documental') {
    const porCategoria = clasificacionDocumental();
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Clasificación documental" flush>
            <DataTable keyOf={c => c.categoria} filas={porCategoria} columnas={[
              { titulo: 'Categoría', render: c => <b>{c.categoria}</b> },
              { titulo: 'Documentos', derecha: true, render: c => fmt(c.cantidad) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'expedientes') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Expedientes" flush>
          <DataTable keyOf={e => e.cliente} filas={expedientesPorCliente()} columnas={[
            { titulo: 'Cliente', render: e => <b>{e.cliente}</b> },
            { titulo: 'Documentos', derecha: true, render: e => fmt(e.cantidad) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'informacion-faltante') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Información faltante" flush>
          <DataTable keyOf={d => d.id} vacio="Sin documentos incompletos." filas={informacionFaltanteDocumentos()} columnas={[
            { titulo: 'Documento', render: d => <b>{d.nombre}</b> },
            { titulo: 'Cliente', render: d => d.cliente },
            { titulo: 'Estatus', render: () => <Etiqueta tono="alerta">Incompleto</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'requisitos-pendientes') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Requisitos y actividades pendientes" flush>
          <DataTable keyOf={a => a.id} vacio="Sin actividades pendientes." filas={requisitosYActividadesPendientes(o)} columnas={[
            { titulo: 'Cliente', render: a => <b>{a.cliente}</b> },
            { titulo: 'Actividad', render: a => a.descripcion },
            { titulo: 'Responsable', render: a => a.responsable },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  // repositorio autorizado (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Repositorio autorizado" flush>
          <DataTable keyOf={d => d.id} filas={documentos} columnas={[
            { titulo: 'Documento', render: d => <b>{d.nombre}</b> },
            { titulo: 'Categoría', render: d => d.categoria },
            { titulo: 'Responsable', render: d => d.responsable },
            { titulo: 'Estatus', render: d => <Etiqueta tono={d.estatus === 'Vigente' ? 'ok' : d.estatus === 'Incompleto' ? 'alerta' : 'pend'}>{d.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
