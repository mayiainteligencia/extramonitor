import { AlertTriangle, Boxes, CheckSquare, PackageSearch } from 'lucide-react';
import { comprasConSemaforo, documentosCalidadConSemaforo, materialesCriticosEnRiesgo, noConformidadesConAntiguedad, rotacionInventario, valorInventarioResumen } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { LABEL_AUTORIZACION, LABEL_SEMAFORO, NIVEL_AUTORIZACION } from '../../domain/planeacion/metricas';
import { listaVersiones, setEstadoVersion, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { DonutChart } from '../../ui/charts/charts';
import { Aviso, Boton, Card, DataTable, Etiqueta, KpiCard, useToast } from '../../ui/widgets';
import { InsightsCard } from './compartido/InsightsCard';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function EjecutivaVista({ subId, rol }: VistaProps) {
  const o = useOverrides();
  const toast = useToast();
  const inv = valorInventarioResumen();
  const pendientes = listaVersiones(o).filter(v => v.estado === 'pendiente');

  if (subId === 'indicadores-rectores') {
    const { rotacion, diasInventario } = rotacionInventario();
    return (
      <>
        <Kpis items={[
          { etiqueta: 'Inventario disponible', valor: fmtMXNCorto(inv.disponible), icono: <Boxes size={20} /> },
          { etiqueta: 'En consignación', valor: fmtMXNCorto(inv.enConsignacion) },
          { etiqueta: 'Rotación', valor: rotacion.toFixed(2) },
          { etiqueta: 'Días de inventario', valor: fmt(Math.round(diasInventario)) },
        ]} />
        <BentoItem size="full"><Card titulo="Composición del inventario"><DonutChart datos={[{ nombre: 'Disponible', valor: inv.disponible }, { nombre: 'En cuarentena', valor: inv.enCuarentena }, { nombre: 'En consignación', valor: inv.enConsignacion }]} formato={fmtMXNCorto} /></Card></BentoItem>
      </>
    );
  }

  if (subId === 'excepciones-alertas') {
    const criticos = materialesCriticosEnRiesgo();
    const compras = comprasConSemaforo().filter(c => c.semaforo !== 'verde');
    const noConformidades = noConformidadesConAntiguedad().filter(n => n.estatus !== 'Cerrada');
    return (
      <>
        <Kpis items={[
          { etiqueta: 'Materiales críticos en riesgo', valor: fmt(criticos.length), icono: <AlertTriangle size={20} /> },
          { etiqueta: 'Compras en riesgo', valor: fmt(compras.length) },
          { etiqueta: 'No conformidades abiertas', valor: fmt(noConformidades.length) },
          { etiqueta: 'Aprobaciones pendientes', valor: fmt(pendientes.length) },
        ]} />
        <BentoItem size="lg">
          <Card titulo="Materiales críticos" flush>
            <DataTable keyOf={m => m.id} vacio="Sin materiales en riesgo." filas={criticos} columnas={[
              { titulo: 'Material', render: m => <b>{m.nombre}</b> },
              { titulo: 'Stock', derecha: true, render: m => fmt(m.stock) },
              { titulo: 'Semáforo', render: m => <Etiqueta tono={tonoNivel(m.semaforo)}>{LABEL_SEMAFORO[m.semaforo]}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
        <BentoItem size="lg">
          <Card titulo="No conformidades abiertas" flush>
            <DataTable keyOf={n => n.id} vacio="Sin no conformidades abiertas." filas={noConformidades} columnas={[
              { titulo: 'Descripción', render: n => n.descripcion },
              { titulo: 'Días abierta', derecha: true, render: n => fmt(n.diasAbierta) },
              { titulo: 'Semáforo', render: n => <Etiqueta tono={tonoNivel(n.semaforo)}>{LABEL_SEMAFORO[n.semaforo]}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'aprobaciones-pendientes') {
    const nivel = NIVEL_AUTORIZACION.aprobacion_calidad;
    return (
      <>
        <Kpis items={[
          { etiqueta: 'Pendientes', valor: fmt(pendientes.length), icono: <CheckSquare size={20} /> },
          { etiqueta: 'Autores', valor: fmt(new Set(pendientes.map(v => v.autor)).size) },
          { etiqueta: 'Nivel de autorización', valor: LABEL_AUTORIZACION[nivel] },
          { etiqueta: 'Documentos vigentes', valor: fmt(documentosCalidadConSemaforo().filter(d => d.vigente).length), icono: <PackageSearch size={20} /> },
        ]} />
        <BentoItem size="strip">
          <Aviso tipo="info">La IA no aprueba calidad ni formula por su cuenta. Nivel: <Etiqueta tono={tonoNivel(nivel)}>{LABEL_AUTORIZACION[nivel]}</Etiqueta></Aviso>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Aprobaciones pendientes" flush>
            <DataTable keyOf={v => v.id} vacio="No hay aprobaciones pendientes." filas={pendientes} columnas={[
              { titulo: 'Documento', render: v => <b>{v.etiqueta}</b> },
              { titulo: 'Motivo', render: v => v.motivo },
              { titulo: 'Autor', render: v => v.autor },
              { titulo: 'Fecha', render: v => v.fecha },
              { titulo: 'Acciones', render: v => (
                <div style={{ display: 'flex', gap: 6 }}>
                  <Boton onClick={() => { setEstadoVersion(v.id, 'aprobada'); toast({ titulo: 'Documento aprobado', msg: v.etiqueta }); }}>Aprobar</Boton>
                  <Boton variante="peligro" onClick={() => { setEstadoVersion(v.id, 'rechazada'); toast({ titulo: 'Documento rechazado', msg: v.etiqueta }); }}>Rechazar</Boton>
                </div>
              ) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  // resumen
  return (
    <>
      <BentoItem size="kpi"><KpiCard etiqueta="Inventario disponible" valor={fmtMXNCorto(inv.disponible)} icono={<Boxes size={20} />} /></BentoItem>
      <BentoItem size="kpi"><KpiCard etiqueta="En consignación" valor={fmtMXNCorto(inv.enConsignacion)} /></BentoItem>
      <BentoItem size="kpi"><KpiCard etiqueta="Materiales críticos en riesgo" valor={fmt(materialesCriticosEnRiesgo().length)} icono={<AlertTriangle size={20} />} /></BentoItem>
      <BentoItem size="kpi"><KpiCard etiqueta="Aprobaciones pendientes" valor={fmt(pendientes.length)} icono={<CheckSquare size={20} />} /></BentoItem>
      <BentoItem size="lg">
        <Card titulo="Inventario por estado"><DonutChart datos={[{ nombre: 'Disponible', valor: inv.disponible }, { nombre: 'En cuarentena', valor: inv.enCuarentena }, { nombre: 'En consignación', valor: inv.enConsignacion }]} formato={fmtMXNCorto} /></Card>
      </BentoItem>
      <BentoItem size="lg"><InsightsCard rol={rol} /></BentoItem>
    </>
  );
}
