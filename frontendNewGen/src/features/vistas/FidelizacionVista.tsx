import { Heart, Repeat, Star, Users } from 'lucide-react';
import { clientesAnteriores, satisfaccionPromedio } from '../../application/planeacion/consultas';
import { fmtMXNCorto } from '../../domain/comun/formato';
import { listaVersiones, mock, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { DonutChart, Gauge } from '../../ui/charts/charts';
import { Card, DataTable } from '../../ui/widgets';
import { LineaTiempo } from './compartido/LineaTiempo';
import { Kpis, type VistaProps } from './compartido/util';

export function FidelizacionVista({ subId }: VistaProps) {
  const o = useOverrides();
  const anteriores = clientesAnteriores();
  const recurrentes = mock.clientes.filter(c => mock.reservas.filter(r => r.clienteId === c.id).length > 1);

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Clientes con viajes previos', valor: String(anteriores.length), icono: <Users size={20} /> },
      { etiqueta: 'Satisfacción promedio', valor: `${satisfaccionPromedio().toFixed(1)}/5`, icono: <Star size={20} /> },
      { etiqueta: 'Clientes recurrentes', valor: String(recurrentes.length), icono: <Repeat size={20} /> },
      { etiqueta: 'Referidos (prospectos)', valor: String(mock.prospectos.filter(p => p.canal === 'Referido').length), icono: <Heart size={20} /> },
    ]} />
  );

  if (subId === 'satisfaccion') {
    const ventas = mock.resultados.filter(r => r.tipo === 'Venta' && r.satisfaccion != null);
    const porEstrellas = [1, 2, 3, 4, 5].map(n => ({ nombre: `${n} ★`, valor: ventas.filter(v => v.satisfaccion === n).length }));
    return (
      <>
        {cabecera}
        <BentoItem size="third"><Card titulo="Satisfacción"><Gauge valor={satisfaccionPromedio()} max={5} etiqueta="de 5" formato={v => v.toFixed(1)} /></Card></BentoItem>
        <BentoItem size="twothirds"><Card titulo="Distribución de calificaciones"><DonutChart datos={porEstrellas.filter(e => e.valor > 0)} formato={v => `${v}`} /></Card></BentoItem>
      </>
    );
  }

  if (subId === 'recompra') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Clientes recurrentes" flush>
          <DataTable keyOf={c => c.id} vacio="Todavía no hay clientes con más de un viaje." filas={recurrentes} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.nombre}</b> },
            { titulo: 'Segmento', render: c => c.segmento },
            { titulo: 'Viajes realizados', derecha: true, render: c => String(mock.reservas.filter(r => r.clienteId === c.id).length) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'referidos') {
    const referidos = mock.prospectos.filter(p => p.canal === 'Referido');
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Prospectos referidos" flush>
            <DataTable keyOf={p => p.id} vacio="Sin referidos registrados." filas={referidos} columnas={[
              { titulo: 'Prospecto', render: p => <b>{p.nombre}</b> },
              { titulo: 'Segmento', render: p => p.segmento },
              { titulo: 'Etapa', render: p => p.etapa },
              { titulo: 'Valor estimado', derecha: true, render: p => fmtMXNCorto(p.valorEstimado) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'historial-experiencias') return (
    <>
      {cabecera}
      <BentoItem size="xl"><Card titulo="Historial de propuestas y aprobaciones"><LineaTiempo versiones={listaVersiones(o)} /></Card></BentoItem>
      <BentoItem size="wide">
        <Card titulo="Viajes concluidos" flush>
          <DataTable keyOf={r => r.id} filas={mock.reservas.filter(r => r.estatus === 'Completada')} columnas={[
            { titulo: 'Cliente', render: r => <b>{mock.clientes.find(c => c.id === r.clienteId)?.nombre ?? r.clienteId}</b> },
            { titulo: 'Destinos', render: r => r.destinos.join(', ') },
            { titulo: 'Fecha', render: r => r.fechaSalida },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  // clientes anteriores (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Clientes con viajes anteriores" flush>
          <DataTable keyOf={a => a.cliente.id} filas={anteriores} columnas={[
            { titulo: 'Cliente', render: a => <b>{a.cliente.nombre}</b> },
            { titulo: 'Segmento', render: a => a.cliente.segmento },
            { titulo: 'Viajes completados', derecha: true, render: a => String(a.reservas.length) },
            { titulo: 'Último destino', render: a => a.reservas[0]?.destinos.join(', ') ?? '—' },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
