import { CheckCircle2, Clock, FileText, XCircle } from 'lucide-react';
import { rentabilidadPorProveedor, viajesProximos } from '../../application/planeacion/consultas';
import { fmtMXNCorto } from '../../domain/comun/formato';
import { LABEL_SEMAFORO } from '../../domain/planeacion/metricas';
import { mock } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { DonutChart } from '../../ui/charts/charts';
import { Boton, Card, DataTable, Etiqueta, useToast } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoReserva = (e: string) => (e === 'Confirmada' || e === 'Completada' ? 'ok' : e === 'Cancelada' ? 'alerta' : 'pend');
const DOCS_GENERICOS = ['Itinerario', 'Voucher de servicios', 'Confirmación de reserva'];

export function ReservasVista({ subId }: VistaProps) {
  const toast = useToast();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Confirmadas', valor: String(mock.reservas.filter(r => r.estatus === 'Confirmada').length), icono: <CheckCircle2 size={20} /> },
      { etiqueta: 'Por confirmar', valor: String(mock.reservas.filter(r => r.estatus === 'Por confirmar').length), icono: <Clock size={20} /> },
      { etiqueta: 'Completadas', valor: String(mock.reservas.filter(r => r.estatus === 'Completada').length) },
      { etiqueta: 'Canceladas', valor: String(mock.reservas.filter(r => r.estatus === 'Cancelada').length), icono: <XCircle size={20} /> },
    ]} />
  );

  if (subId === 'servicios') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Servicios por reserva" flush>
          <DataTable keyOf={s => s.id} filas={mock.servicios} columnas={[
            { titulo: 'Reserva', render: s => <b>{s.reservaId}</b> },
            { titulo: 'Cliente', render: s => mock.clientes.find(c => c.id === mock.reservas.find(r => r.id === s.reservaId)?.clienteId)?.nombre ?? '—' },
            { titulo: 'Tipo', render: s => s.tipo },
            { titulo: 'Proveedor', render: s => mock.proveedores.find(p => p.id === s.proveedorId)?.nombre ?? '—' },
            { titulo: 'Costo', derecha: true, render: s => fmtMXNCorto(s.costo) },
            { titulo: 'Estatus', render: s => <Etiqueta tono={s.estatus === 'Confirmado' ? 'ok' : s.estatus === 'Cancelado' ? 'alerta' : 'pend'}>{s.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'proveedores') {
    const rentabilidad = rentabilidadPorProveedor();
    return (
      <>
        {cabecera}
        <BentoItem size="lg"><Card titulo="Costo total por proveedor"><DonutChart datos={rentabilidad.map(r => ({ nombre: r.proveedor, valor: r.costoTotal }))} formato={fmtMXNCorto} /></Card></BentoItem>
        <BentoItem size="lg">
          <Card titulo="Proveedores" flush>
            <DataTable keyOf={p => p.id} filas={mock.proveedores} columnas={[
              { titulo: 'Proveedor', render: p => <b>{p.nombre}</b> },
              { titulo: 'Tipo', render: p => p.tipo },
              { titulo: 'Ciudad', render: p => p.ciudad },
              { titulo: 'Calificación', derecha: true, render: p => `${p.calificacion.toFixed(1)}/5` },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'fechas-condiciones') {
    const proximos = viajesProximos();
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Fechas y condiciones — ordenado por días restantes" flush>
            <DataTable keyOf={r => r.id} filas={proximos} columnas={[
              { titulo: 'Cliente', render: r => <b>{mock.clientes.find(c => c.id === r.clienteId)?.nombre ?? r.clienteId}</b> },
              { titulo: 'Destinos', render: r => r.destinos.join(', ') },
              { titulo: 'Salida', render: r => r.fechaSalida },
              { titulo: 'Regreso', render: r => r.fechaRegreso },
              { titulo: 'Días para salir', derecha: true, render: r => String(r.dias) },
              { titulo: 'Semáforo', render: r => <Etiqueta tono={r.semaforo === 'rojo' ? 'alerta' : r.semaforo === 'amarillo' ? 'pend' : 'ok'}>{LABEL_SEMAFORO[r.semaforo]}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'documentos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Documentos generados por reserva" flush>
          <DataTable keyOf={r => r.id} filas={mock.reservas} columnas={[
            { titulo: 'Cliente', render: r => <b>{mock.clientes.find(c => c.id === r.clienteId)?.nombre ?? r.clienteId}</b> },
            { titulo: 'Documentos', render: () => (
              <div className="chips">{DOCS_GENERICOS.map(d => <span key={d} className="chip">{d}</span>)}</div>
            ) },
            { titulo: 'Acción', render: r => <Boton onClick={() => toast({ titulo: 'Documento generado', msg: `Itinerario de ${r.id} listo para enviar.` })}><FileText size={13} /> Generar</Boton> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  // reservas confirmadas (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Reservas" flush>
          <DataTable keyOf={r => r.id} filas={mock.reservas} columnas={[
            { titulo: 'Cliente', render: r => <b>{mock.clientes.find(c => c.id === r.clienteId)?.nombre ?? r.clienteId}</b> },
            { titulo: 'Destinos', render: r => r.destinos.join(', ') },
            { titulo: 'Salida → Regreso', render: r => `${r.fechaSalida} → ${r.fechaRegreso}` },
            { titulo: 'Valor total', derecha: true, render: r => fmtMXNCorto(r.valorTotal) },
            { titulo: 'Estatus', render: r => <Etiqueta tono={tonoReserva(r.estatus)}>{r.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
