import { FileText, Ruler, ShieldAlert } from 'lucide-react';
import type { EstatusCotizacion } from '../../domain/planeacion/types';
import { antecedentesYListasMateriales, borradoresTecnicos, clasificacionPorLinea, especificacionesConDetalle, estimacionCostosPorCotizacion, propuestaComercial, solicitudesConDetalle } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { LABEL_AUTORIZACION, NIVEL_AUTORIZACION } from '../../domain/planeacion/metricas';
import { avanzarEstatusCotizacion, listaVersiones, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { LineaTiempo } from './compartido/LineaTiempo';
import { Kpis, type VistaProps } from './compartido/util';

const ESTATUS: EstatusCotizacion[] = ['Borrador', 'En revisión', 'Aprobada', 'Enviada', 'Aceptada', 'Rechazada', 'Vencida'];
const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function CotizacionVista({ subId }: VistaProps) {
  const o = useOverrides();
  const estimaciones = estimacionCostosPorCotizacion();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Solicitudes abiertas', valor: fmt(solicitudesConDetalle().filter(s => s.estatus !== 'Cerrada').length), icono: <FileText size={20} /> },
      { etiqueta: 'Especificaciones incompletas', valor: fmt(especificacionesConDetalle().filter(e => !e.completa).length), icono: <ShieldAlert size={20} /> },
      { etiqueta: 'Borradores técnicos', valor: fmt(borradoresTecnicos(o).length) },
      { etiqueta: 'Propuestas enviadas', valor: fmt(propuestaComercial(o).length) },
    ]} />
  );

  if (subId === 'especificaciones') return (
    <>
      {cabecera}
      <BentoItem size="strip"><Aviso tipo="alerta"><Ruler size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />Las especificaciones incompletas se marcan automáticamente por reglas, sin completarlas por su cuenta.</Aviso></BentoItem>
      <BentoItem size="full">
        <Card titulo="Especificaciones" flush>
          <DataTable keyOf={e => e.id} filas={especificacionesConDetalle()} columnas={[
            { titulo: 'Cliente', render: e => <b>{e.cliente}</b> },
            { titulo: 'Tipo de báscula', render: e => e.tipoBascula },
            { titulo: 'Descripción', render: e => e.descripcion },
            { titulo: 'Completa', render: e => <Etiqueta tono={e.completa ? 'ok' : 'alerta'}>{e.completa ? 'Sí' : 'No'}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'clasificacion') {
    const porLinea = clasificacionPorLinea();
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Clasificación por línea de negocio" flush>
            <DataTable keyOf={l => l.lineaNegocio} filas={porLinea} columnas={[
              { titulo: 'Línea de negocio', render: l => <b>{l.lineaNegocio}</b> },
              { titulo: 'Oportunidades', derecha: true, render: l => fmt(l.cantidad) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'antecedentes-materiales') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Antecedentes y listas de materiales" flush>
          <DataTable keyOf={lm => lm.id} filas={antecedentesYListasMateriales()} columnas={[
            { titulo: 'Cotización', render: lm => lm.cotizacionId },
            { titulo: 'Material', render: lm => <b>{lm.material}</b> },
            { titulo: 'Cantidad', derecha: true, render: lm => fmt(lm.cantidad) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'borrador-tecnico') {
    const nivel = NIVEL_AUTORIZACION.borrador_tecnico;
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="info">El borrador técnico requiere revisión de Ingeniería antes de avanzar. Nivel: <Etiqueta tono={tonoNivel(nivel)}>{LABEL_AUTORIZACION[nivel]}</Etiqueta></Aviso>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Borradores técnicos" flush>
            <DataTable keyOf={c => c.id} vacio="Sin borradores activos." filas={borradoresTecnicos(o)} columnas={[
              { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
              { titulo: 'Tipo de báscula', render: c => c.tipoBascula },
              { titulo: 'Estatus', render: c => <Etiqueta tono="pend">{c.estatus}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'estimacion-costos') {
    const nivel = NIVEL_AUTORIZACION.estimacion_costos;
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="info">La estimación de costos usa reglas verificables, no la IA. Nivel: <Etiqueta tono={tonoNivel(nivel)}>{LABEL_AUTORIZACION[nivel]}</Etiqueta></Aviso>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Estimación de costos por reglas" flush>
            <DataTable keyOf={c => c.id} filas={estimaciones} columnas={[
              { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
              { titulo: 'Costo de materiales', derecha: true, render: c => fmtMXNCorto(c.costoMateriales) },
              { titulo: 'Precio cotizado', derecha: true, render: c => fmtMXNCorto(c.precio) },
              { titulo: 'Margen previsto', derecha: true, render: c => `${c.margenPrevistoPct}%` },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'versiones') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Versiones" flush>
          <DataTable keyOf={c => c.id} filas={estimaciones} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Versión', derecha: true, render: c => fmt(c.version) },
            { titulo: 'Estatus', render: c => (
              <div className="chips">
                {ESTATUS.map(e => (
                  <button key={e} className={`chip ${c.estatus === e ? 'is-on' : ''}`} onClick={() => avanzarEstatusCotizacion(c.id, e)}>{e}</button>
                ))}
              </div>
            ) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'aprobacion') {
    const versiones = listaVersiones(o).filter(v => v.contratoId?.startsWith('COT'));
    const nivel = NIVEL_AUTORIZACION.precios_descuentos;
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="alerta">Aprobación técnica, financiera y comercial: ninguna la otorga la IA. Nivel: <Etiqueta tono={tonoNivel(nivel)}>{LABEL_AUTORIZACION[nivel]}</Etiqueta></Aviso>
        </BentoItem>
        <BentoItem size="full"><Card titulo="Historial de aprobaciones"><LineaTiempo versiones={versiones} /></Card></BentoItem>
        <BentoItem size="full">
          <Card titulo="Estado de aprobación por cotización" flush>
            <DataTable keyOf={c => c.id} filas={estimaciones} columnas={[
              { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
              { titulo: 'Técnica', render: c => <Etiqueta tono={c.aprobacionTecnica ? 'ok' : 'pend'}>{c.aprobacionTecnica ? 'Sí' : 'Pendiente'}</Etiqueta> },
              { titulo: 'Financiera', render: c => <Etiqueta tono={c.aprobacionFinanciera ? 'ok' : 'pend'}>{c.aprobacionFinanciera ? 'Sí' : 'Pendiente'}</Etiqueta> },
              { titulo: 'Comercial', render: c => <Etiqueta tono={c.aprobacionComercial ? 'ok' : 'pend'}>{c.aprobacionComercial ? 'Sí' : 'Pendiente'}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'propuesta-comercial') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Propuesta comercial" flush>
          <DataTable keyOf={c => c.id} vacio="Sin propuestas enviadas." filas={propuestaComercial(o)} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Precio', derecha: true, render: c => fmtMXNCorto(c.precio) },
            { titulo: 'Estatus', render: c => <Etiqueta tono={c.estatus === 'Aceptada' ? 'ok' : 'pend'}>{c.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  // recepción estructurada de solicitudes (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Recepción estructurada de solicitudes" flush>
          <DataTable keyOf={s => s.id} filas={solicitudesConDetalle()} columnas={[
            { titulo: 'Cliente', render: s => <b>{s.cliente}</b> },
            { titulo: 'Canal', render: s => s.canal },
            { titulo: 'Fecha', render: s => s.fecha },
            { titulo: 'Estatus', render: s => <Etiqueta tono={s.estatus === 'Cerrada' ? 'ok' : 'pend'}>{s.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
