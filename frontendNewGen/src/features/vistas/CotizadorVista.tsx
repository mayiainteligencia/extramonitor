import { AlertTriangle, Camera, FileText, PackageSearch } from 'lucide-react';
import type { EstatusCotizacion } from '../../domain/planeacion/types';
import { catalogoVisual, costeoPrecio, disponibilidadAlternativas, identificacionAsistida, solicitudesConDetalle, verificacionCompatibilidad } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { LABEL_AUTORIZACION, NIVEL_AUTORIZACION } from '../../domain/planeacion/metricas';
import { avanzarEstatusCotizacion, listaVersiones, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { LineaTiempo } from './compartido/LineaTiempo';
import { Kpis, type VistaProps } from './compartido/util';

const ESTATUS: EstatusCotizacion[] = ['Borrador', 'Enviada', 'Aceptada', 'Rechazada', 'Vencida'];
const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function CotizadorVista({ subId }: VistaProps) {
  const o = useOverrides();
  const cotizaciones = costeoPrecio(o);
  const catalogo = catalogoVisual();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Solicitudes en cotización', valor: fmt(solicitudesConDetalle().filter(s => s.estatus === 'En cotización').length), icono: <FileText size={20} /> },
      { etiqueta: 'Cotizaciones emitidas', valor: fmt(cotizaciones.filter(c => c.estatus !== 'Borrador').length) },
      { etiqueta: 'Valida inventario', valor: fmt(cotizaciones.filter(c => c.validaInventario).length), icono: <PackageSearch size={20} /> },
      { etiqueta: 'Sin fotografía válida', valor: fmt(identificacionAsistida().length), icono: <Camera size={20} /> },
    ]} />
  );

  if (subId === 'catalogo-visual') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Catálogo visual" flush>
          <DataTable keyOf={p => p.id} filas={catalogo} columnas={[
            { titulo: 'Código', render: p => <b>{p.codigo}</b> },
            { titulo: 'Producto', render: p => p.nombre },
            { titulo: 'Categoría', render: p => p.categoria },
            { titulo: 'Especificaciones', render: p => p.especificaciones },
            { titulo: 'Fotografía válida', render: p => <Etiqueta tono={p.fotografiaValida ? 'ok' : 'alerta'}>{p.fotografiaValida ? 'Sí' : 'No'}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'identificacion-asistida') {
    const nivel = NIVEL_AUTORIZACION.identificacion_visual;
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="alerta">La identificación por fotografía no sustituye la validación de compatibilidad por un responsable autorizado. Nivel: <Etiqueta tono={tonoNivel(nivel)}>{LABEL_AUTORIZACION[nivel]}</Etiqueta></Aviso>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Productos sin fotografía válida" flush>
            <DataTable keyOf={p => p.id} vacio="Todos los productos tienen fotografía válida." filas={identificacionAsistida()} columnas={[
              { titulo: 'Código', render: p => <b>{p.codigo}</b> },
              { titulo: 'Producto', render: p => p.nombre },
              { titulo: 'Categoría', render: p => p.categoria },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'verificacion-compatibilidad') {
    const nivel = NIVEL_AUTORIZACION.compatibilidad_critica;
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="alerta">La compatibilidad crítica requiere autorización humana. Nivel: <Etiqueta tono={tonoNivel(nivel)}>{LABEL_AUTORIZACION[nivel]}</Etiqueta></Aviso>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Verificación técnica de compatibilidad" flush>
            <DataTable keyOf={e => e.id} filas={verificacionCompatibilidad()} columnas={[
              { titulo: 'Equipo', render: e => <b>{e.marca} {e.modelo}</b> },
              { titulo: 'Cliente', render: e => e.cliente },
              { titulo: 'Productos compatibles', render: e => e.compatibles.length ? e.compatibles.map(p => p.nombre).join(', ') : '—' },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'disponibilidad-alternativas') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Disponibilidad y alternativas" flush>
          <DataTable keyOf={p => p.id} filas={disponibilidadAlternativas()} columnas={[
            { titulo: 'Producto', render: p => <b>{p.nombre}</b> },
            { titulo: 'Stock', derecha: true, render: p => fmt(p.stock) },
            { titulo: 'Semáforo', render: p => <Etiqueta tono={tonoNivel(p.semaforo)}>{p.semaforo}</Etiqueta> },
            { titulo: 'Alternativas disponibles', derecha: true, render: p => fmt(p.alternativas) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'costeo-precio') {
    const nivel = NIVEL_AUTORIZACION.precio_definitivo;
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="alerta">Precios y totales se calculan con reglas y listas autorizadas, nunca por la IA. Nivel: <Etiqueta tono={tonoNivel(nivel)}>{LABEL_AUTORIZACION[nivel]}</Etiqueta></Aviso>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Costeo y precio" flush>
            <DataTable keyOf={c => c.id} filas={cotizaciones} columnas={[
              { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
              { titulo: 'Total', derecha: true, render: c => fmtMXNCorto(c.total) },
              { titulo: 'Margen previsto', derecha: true, render: c => `${c.margenPrevistoPct}%` },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'generador-cotizacion') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Generador de cotización — mover de estatus" flush>
          <DataTable keyOf={c => c.id} filas={cotizaciones} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Total', derecha: true, render: c => fmtMXNCorto(c.total) },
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

  if (subId === 'control-versiones') {
    const versiones = listaVersiones(o).filter(v => v.contratoId?.startsWith('COT'));
    return (
      <>
        {cabecera}
        <BentoItem size="strip"><Aviso tipo="info">Toda cotización que no valida inventario antes de confirmarse queda marcada para revisión antes de convertirse en orden.</Aviso></BentoItem>
        <BentoItem size="full"><Card titulo="Control de versiones y autorizaciones"><LineaTiempo versiones={versiones} /></Card></BentoItem>
        <BentoItem size="full">
          <Card titulo="Cotizaciones sin validar inventario" flush>
            <DataTable keyOf={c => c.id} vacio="Todas las cotizaciones validaron inventario." filas={cotizaciones.filter(c => !c.validaInventario)} columnas={[
              { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
              { titulo: 'Total', derecha: true, render: c => fmtMXNCorto(c.total) },
              { titulo: 'Estatus', render: c => <Etiqueta tono="alerta">{c.estatus}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  // registro de solicitud (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Registro de solicitud" flush>
          <DataTable keyOf={s => s.id} filas={solicitudesConDetalle()} columnas={[
            { titulo: 'Cliente', render: s => <b>{s.cliente}</b> },
            { titulo: 'Tipo de operación', render: s => s.tipoOperacion },
            { titulo: 'Descripción', render: s => s.descripcion },
            { titulo: 'Estatus', render: s => <Etiqueta tono={s.estatus === 'Cerrada' ? 'ok' : 'pend'}>{s.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
