import { AlertTriangle, Globe, Truck } from 'lucide-react';
import { alertasDeRetraso, cambiosRelevantesDeCostos, comparacionPreciosCondiciones, disponibilidadMaterialesCriticos, historialProveedores } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { LABEL_SEMAFORO } from '../../domain/planeacion/metricas';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function ComprasVista({ subId }: VistaProps) {
  const proveedores = historialProveedores();
  const criticos = disponibilidadMaterialesCriticos();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Proveedores activos', valor: fmt(proveedores.length), icono: <Truck size={20} /> },
      { etiqueta: 'Proveedores con retraso', valor: fmt(alertasDeRetraso().length), icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Materiales críticos', valor: fmt(criticos.length) },
      { etiqueta: 'Materiales críticos en riesgo', valor: fmt(criticos.filter(m => m.semaforo !== 'verde').length) },
    ]} />
  );

  if (subId === 'comparacion-precios') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Comparación de precios y condiciones" flush>
          <DataTable keyOf={c => c.material} filas={comparacionPreciosCondiciones()} columnas={[
            { titulo: 'Material', render: c => <b>{c.material}</b> },
            { titulo: 'Proveedor', render: c => c.proveedor },
            { titulo: 'Costo vigente', derecha: true, render: c => fmtMXNCorto(c.costoVigente) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'seguimiento-pedidos') return (
    <>
      {cabecera}
      <BentoItem size="strip"><Aviso tipo="info">El seguimiento de pedidos de compra se consolida a partir del cumplimiento declarado de cada proveedor, sin conexión directa a su sistema.</Aviso></BentoItem>
      <BentoItem size="full">
        <Card titulo="Historial de proveedores" flush>
          <DataTable keyOf={p => p.id} filas={proveedores} columnas={[
            { titulo: 'Proveedor', render: p => <b>{p.nombre}</b> },
            { titulo: 'Tiempo de entrega', derecha: true, render: p => `${fmt(p.tiempoEntregaDias)} días` },
            { titulo: 'Cumplimiento', derecha: true, render: p => `${p.cumplimientoPct}%` },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'alertas-retraso') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Alertas de retraso" flush>
          <DataTable keyOf={p => p.id} vacio="Sin proveedores en riesgo de retraso." filas={alertasDeRetraso()} columnas={[
            { titulo: 'Proveedor', render: p => <b>{p.nombre}</b> },
            { titulo: 'Cumplimiento', derecha: true, render: p => `${p.cumplimientoPct}%` },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'disponibilidad-criticos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Disponibilidad y materiales críticos" flush>
          <DataTable keyOf={m => m.id} filas={criticos} columnas={[
            { titulo: 'Material', render: m => <b>{m.nombre}</b> },
            { titulo: 'Costo vigente', derecha: true, render: m => fmtMXNCorto(m.costoVigente) },
            { titulo: 'Semáforo', render: m => <Etiqueta tono={tonoNivel(m.semaforo)}>{LABEL_SEMAFORO[m.semaforo]}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'cambios-costos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Cambios relevantes de costos" flush>
          <DataTable keyOf={m => m.id} vacio="Sin cambios relevantes de costo." filas={cambiosRelevantesDeCostos()} columnas={[
            { titulo: 'Material', render: m => <b>{m.nombre}</b> },
            { titulo: 'Costo vigente', derecha: true, render: m => fmtMXNCorto(m.costoVigente) },
            { titulo: 'Vigencia', render: m => m.fechaVigencia },
            { titulo: 'Semáforo', render: m => <Etiqueta tono={tonoNivel(m.semaforo)}>{LABEL_SEMAFORO[m.semaforo]}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'importaciones-tipo-cambio') return (
    <>
      <Kpis items={[{ etiqueta: 'Importaciones y tipo de cambio', valor: 'pend', icono: <Globe size={20} /> }]} />
      <BentoItem size="strip"><Aviso tipo="info">Sin fuente verificable de tipo de cambio conectada todavía — esta sección queda "pend" hasta integrarse con Microsip.</Aviso></BentoItem>
    </>
  );

  // historial de proveedores (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Historial de proveedores" flush>
          <DataTable keyOf={p => p.id} filas={proveedores} columnas={[
            { titulo: 'Proveedor', render: p => <b>{p.nombre}</b> },
            { titulo: 'Materiales', render: p => p.materiales.length },
            { titulo: 'Tiempo de entrega', derecha: true, render: p => `${fmt(p.tiempoEntregaDias)} días` },
            { titulo: 'Cumplimiento', derecha: true, render: p => `${p.cumplimientoPct}%` },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
