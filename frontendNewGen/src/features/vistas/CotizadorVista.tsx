import { FileText, Scale, ShieldAlert } from 'lucide-react';
import type { EstadoCotizacion } from '../../domain/planeacion/types';
import { alternativasNuevoSeminuevo, borradoresCotizacion, catalogosAutorizados, informacionFaltanteCotizador, requerimientosConDetalle } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { LABEL_AUTORIZACION, NIVEL_AUTORIZACION } from '../../domain/planeacion/metricas';
import { avanzarEstadoCotizacion, listaVersiones, setEstadoVersion, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Boton, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const ESTADOS: EstadoCotizacion[] = ['Borrador', 'En revisión', 'Autorizada', 'Enviada', 'Ganada', 'Perdida'];
const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');
const fmtMonto = (monto: number, moneda: 'MXN' | 'USD') => (moneda === 'USD' ? `US$ ${fmt(Math.round(monto))}` : fmtMXNCorto(monto));

export function CotizadorVista({ subId }: VistaProps) {
  const o = useOverrides();
  const cotizaciones = alternativasNuevoSeminuevo(o);

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Cotizaciones activas', valor: fmt(cotizaciones.filter(c => c.estado !== 'Ganada' && c.estado !== 'Perdida').length), icono: <FileText size={20} /> },
      { etiqueta: 'Borradores', valor: fmt(borradoresCotizacion(o).length) },
      { etiqueta: 'Información faltante', valor: fmt(informacionFaltanteCotizador().length), icono: <ShieldAlert size={20} /> },
      { etiqueta: 'Autorizadas', valor: fmt(cotizaciones.filter(c => c.estado === 'Autorizada' || c.estado === 'Enviada').length) },
    ]} />
  );

  if (subId === 'biblioteca-tecnica') return (
    <>
      {cabecera}
      <BentoItem size="strip"><Aviso tipo="info">La biblioteca técnica trabaja con catálogos y condiciones autorizados, con fecha de actualización visible — la IA no inventa especificaciones.</Aviso></BentoItem>
      <BentoItem size="full">
        <Card titulo="Catálogos autorizados" flush>
          <DataTable keyOf={r => r.id} filas={catalogosAutorizados()} columnas={[
            { titulo: 'Rack', render: r => <b>{r.nombre}</b> },
            { titulo: 'Tipo', render: r => r.tipo },
            { titulo: 'Condición', render: r => r.condicion },
            { titulo: 'Stock', derecha: true, render: r => fmt(r.stock) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'catalogos-autorizados') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Catálogos autorizados" flush>
          <DataTable keyOf={r => r.id} filas={catalogosAutorizados()} columnas={[
            { titulo: 'Rack', render: r => <b>{r.nombre}</b> },
            { titulo: 'Condición', render: r => r.condicion },
            { titulo: 'Ubicación', render: r => r.ubicacion },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'borradores-cotizacion') {
    const nivel = NIVEL_AUTORIZACION.borrador_cotizacion;
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="alerta">La IA no envía cotizaciones sin aprobación. Nivel: <Etiqueta tono={tonoNivel(nivel)}>{LABEL_AUTORIZACION[nivel]}</Etiqueta></Aviso>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Borradores de cotización" flush>
            <DataTable keyOf={c => c.id} vacio="Sin borradores activos." filas={borradoresCotizacion(o)} columnas={[
              { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
              { titulo: 'Monto', derecha: true, render: c => fmtMonto(c.monto, c.moneda) },
              { titulo: 'Estado', render: c => <Etiqueta tono="pend">{c.estado}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'alternativas') return (
    <>
      {cabecera}
      <BentoItem size="strip"><Aviso tipo="info"><Scale size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />Cada cotización distingue si la alternativa es equipo nuevo o seminuevo, con condiciones distintas.</Aviso></BentoItem>
      <BentoItem size="full">
        <Card titulo="Alternativas (nuevo vs seminuevo)" flush>
          <DataTable keyOf={c => c.id} filas={cotizaciones} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Condición', render: c => <Etiqueta tono={c.condicion === 'Nuevo' ? 'ok' : 'pend'}>{c.condicion}</Etiqueta> },
            { titulo: 'Monto', derecha: true, render: c => fmtMonto(c.monto, c.moneda) },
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
          <DataTable keyOf={r => r.id} vacio="Sin información faltante." filas={informacionFaltanteCotizador()} columnas={[
            { titulo: 'Cliente', render: r => <b>{r.cliente}</b> },
            { titulo: 'Requerimiento', render: r => r.descripcion },
            { titulo: 'Estatus', render: () => <Etiqueta tono="alerta">Incompleto</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'revisiones-autorizaciones') {
    const versiones = listaVersiones(o).filter(v => v.contratoId?.startsWith('COT'));
    const nivel = NIVEL_AUTORIZACION.precios_condiciones;
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="alerta">Precios y condiciones contractuales requieren validación humana especializada. Nivel: <Etiqueta tono={tonoNivel(nivel)}>{LABEL_AUTORIZACION[nivel]}</Etiqueta></Aviso>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Revisiones y autorizaciones" flush>
            <DataTable keyOf={v => v.id} vacio="Sin revisiones pendientes." filas={versiones} columnas={[
              { titulo: 'Cotización', render: v => <b>{v.etiqueta}</b> },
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

  // formulario de requerimientos (por defecto) — también permite mover de estado la cotización
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Requerimientos" flush>
          <DataTable keyOf={r => r.id} filas={requerimientosConDetalle()} columnas={[
            { titulo: 'Cliente', render: r => <b>{r.cliente}</b> },
            { titulo: 'Requerimiento', render: r => r.descripcion },
            { titulo: 'Completo', render: r => <Etiqueta tono={r.completo ? 'ok' : 'alerta'}>{r.completo ? 'Sí' : 'No'}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
      <BentoItem size="full">
        <Card titulo="Cotizaciones — mover de estado" flush>
          <DataTable keyOf={c => c.id} filas={cotizaciones} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Estado', render: c => (
              <div className="chips">
                {ESTADOS.map(e => (
                  <button key={e} className={`chip ${c.estado === e ? 'is-on' : ''}`} onClick={() => avanzarEstadoCotizacion(c.id, e)}>{e}</button>
                ))}
              </div>
            ) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
