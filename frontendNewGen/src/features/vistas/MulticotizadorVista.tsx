import { CheckCircle2, FileText, Scale, ShieldAlert } from 'lucide-react';
import { comparativosConDetalle, cotizacionesAseguradoraConDetalle, diferenciasCoberturaYExclusiones, documentosConDetalle, documentosPendientesValidacion, solicitudesConDetalle } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { LABEL_AUTORIZACION, NIVEL_AUTORIZACION } from '../../domain/planeacion/metricas';
import { listaVersiones, setEstadoVersion, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Boton, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');
const tonoValidacion = (e: string) => (e === 'validado' ? 'ok' : e === 'extraido_ia' ? 'pend' : 'alerta');

export function MulticotizadorVista({ subId }: VistaProps) {
  const o = useOverrides();
  const cotizaciones = cotizacionesAseguradoraConDetalle();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Solicitudes activas', valor: fmt(solicitudesConDetalle().filter(s => s.estatus !== 'Cerrada').length), icono: <FileText size={20} /> },
      { etiqueta: 'Cotizaciones recibidas', valor: fmt(cotizaciones.length) },
      { etiqueta: 'Pendientes de validar', valor: fmt(documentosPendientesValidacion().length), icono: <ShieldAlert size={20} /> },
      { etiqueta: 'Comparativos aprobados', valor: fmt(comparativosConDetalle().filter(c => c.aprobadoPorDireccion).length), icono: <CheckCircle2 size={20} /> },
    ]} />
  );

  if (subId === 'extraccion-inteligente') {
    const nivel = NIVEL_AUTORIZACION.extraccion_poliza;
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="alerta">Una cifra extraída de un PDF no se considera confirmada hasta pasar los controles. Nivel: <Etiqueta tono={tonoNivel(nivel)}>{LABEL_AUTORIZACION[nivel]}</Etiqueta></Aviso>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Extracción inteligente" flush>
            <DataTable keyOf={c => c.id} filas={cotizaciones} columnas={[
              { titulo: 'Aseguradora', render: c => <b>{c.aseguradora}</b> },
              { titulo: 'Prima', derecha: true, render: c => fmtMXNCorto(c.prima) },
              { titulo: 'Deducible', derecha: true, render: c => fmtMXNCorto(c.deducible) },
              { titulo: 'Coaseguro', derecha: true, render: c => `${c.coaseguroPct}%` },
              { titulo: 'Validación', render: c => <Etiqueta tono={tonoValidacion(c.estadoValidacion)}>{c.estadoValidacion}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'normalizacion') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Normalización" flush>
          <DataTable keyOf={c => c.id} filas={cotizaciones} columnas={[
            { titulo: 'Aseguradora', render: c => <b>{c.aseguradora}</b> },
            { titulo: 'Suma asegurada', derecha: true, render: c => fmtMXNCorto(c.sumaAsegurada) },
            { titulo: 'Vigencia', derecha: true, render: c => `${c.vigenciaMeses} meses` },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'comparador') return (
    <>
      {cabecera}
      <BentoItem size="strip"><Aviso tipo="info"><Scale size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />El precio más bajo no es necesariamente la mejor alternativa: compara prima, deducible, coaseguro, suma asegurada y coberturas en conjunto.</Aviso></BentoItem>
      <BentoItem size="full">
        <Card titulo="Comparador lado a lado" flush>
          <DataTable keyOf={c => c.id} filas={cotizaciones} columnas={[
            { titulo: 'Aseguradora', render: c => <b>{c.aseguradora}</b> },
            { titulo: 'Prima', derecha: true, render: c => fmtMXNCorto(c.prima) },
            { titulo: 'Deducible', derecha: true, render: c => fmtMXNCorto(c.deducible) },
            { titulo: 'Coaseguro', derecha: true, render: c => `${c.coaseguroPct}%` },
            { titulo: 'Suma asegurada', derecha: true, render: c => fmtMXNCorto(c.sumaAsegurada) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'diferencias-coberturas') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Diferencias de cobertura y exclusiones" flush>
          <DataTable keyOf={c => c.id} filas={diferenciasCoberturaYExclusiones()} columnas={[
            { titulo: 'Cobertura', render: c => <b>{c.nombre}</b> },
            { titulo: 'Incluida', render: c => <Etiqueta tono={c.incluida ? 'ok' : 'alerta'}>{c.incluida ? 'Sí' : 'No'}</Etiqueta> },
            { titulo: 'Exclusión', render: c => c.exclusion ?? '—' },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'evidencia-documental') {
    const documentos = documentosConDetalle();
    return (
      <>
        {cabecera}
        <BentoItem size="strip"><Aviso tipo="info">Cada dato extraído muestra referencia al documento y página de origen. Documentos y expedientes son ficticios y anonimizados.</Aviso></BentoItem>
        <BentoItem size="full">
          <Card titulo="Evidencia documental" flush>
            <DataTable keyOf={d => d.id} filas={documentos} columnas={[
              { titulo: 'Documento', render: d => <b>{d.nombre}</b> },
              { titulo: 'Tipo', render: d => d.tipo },
              { titulo: 'Página de origen', render: d => d.paginaOrigen ?? '—' },
              { titulo: 'Validación', render: d => <Etiqueta tono={tonoValidacion(d.estadoValidacion)}>{d.estadoValidacion}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'generacion-excel-pdf') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Generación de Excel y PDF" flush>
          <DataTable keyOf={c => c.id} filas={comparativosConDetalle()} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Generado', render: c => c.generadoEn },
            { titulo: 'Aprobado por Dirección', render: c => <Etiqueta tono={c.aprobadoPorDireccion ? 'ok' : 'pend'}>{c.aprobadoPorDireccion ? 'Sí' : 'Pendiente'}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'validacion-profesional') {
    const versiones = listaVersiones(o).filter(v => v.contratoId?.startsWith('CMP'));
    const nivel = NIVEL_AUTORIZACION.comparativo;
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="alerta">Comparativos y envíos requieren aprobación de Dirección antes de enviarse. Nivel: <Etiqueta tono={tonoNivel(nivel)}>{LABEL_AUTORIZACION[nivel]}</Etiqueta></Aviso>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Validación profesional" flush>
            <DataTable keyOf={v => v.id} filas={versiones} columnas={[
              { titulo: 'Comparativo', render: v => <b>{v.etiqueta}</b> },
              { titulo: 'Autor', render: v => v.autor },
              { titulo: 'Estado', render: v => <Etiqueta tono={v.estado === 'aprobada' ? 'ok' : v.estado === 'rechazada' ? 'alerta' : 'pend'}>{v.estado}</Etiqueta> },
              { titulo: 'Acción', render: v => v.estado === 'pendiente' ? (
                <div style={{ display: 'flex', gap: 6 }}>
                  <Boton onClick={() => setEstadoVersion(v.id, 'aprobada')}>Aprobar</Boton>
                  <Boton variante="borde" onClick={() => setEstadoVersion(v.id, 'rechazada')}>Rechazar</Boton>
                </div>
              ) : '—' },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  // recepción de documentos (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Recepción de documentos" flush>
          <DataTable keyOf={d => d.id} filas={documentosConDetalle().filter(d => d.tipo === 'PDF de aseguradora')} columnas={[
            { titulo: 'Documento', render: d => <b>{d.nombre}</b> },
            { titulo: 'Solicitud', render: d => d.solicitud ?? '—' },
            { titulo: 'Validación', render: d => <Etiqueta tono={tonoValidacion(d.estadoValidacion)}>{d.estadoValidacion}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
