import { useState } from 'react';
import { AlertTriangle, CalendarClock, History, Truck, Wrench } from 'lucide-react';
import { alertasCalendario, catalogoMontacargas, contratosConSemaforo, disponibilidadReservaciones, entregasDevoluciones, historialCronologicoEquipo, historialServicio, mantenimientoPreventivoProgramado, rentabilidadPorEquipo, tarifariosRentaYPrensado } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { mock, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card, DataTable, Etiqueta, Select } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function RentaVista({ subId }: VistaProps) {
  const o = useOverrides();
  const contratos = contratosConSemaforo();
  const [unidadId, setUnidadId] = useState(mock.montacargasRenta[0]?.id ?? 'RT-01');

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Equipos disponibles', valor: fmt(disponibilidadReservaciones().length), icono: <Truck size={20} /> },
      { etiqueta: 'Equipos rentados', valor: fmt(mock.montacargasRenta.filter(m => m.estado === 'Rentado').length) },
      { etiqueta: 'Contratos activos', valor: fmt(contratos.filter(c => c.estatus === 'Activo').length) },
      { etiqueta: 'Mantenimiento programado', valor: fmt(mantenimientoPreventivoProgramado().length), icono: <Wrench size={20} /> },
    ]} />
  );

  if (subId === 'tarifarios') {
    const { renta, prensado } = tarifariosRentaYPrensado();
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="info">Precios expresados en MXN más IVA (16%) en caso de requerir factura; mercancía pesada fuera de zona metropolitana cotiza flete por separado.</Aviso>
        </BentoItem>
        <BentoItem size="lg">
          <Card titulo="Tarifario de renta de montacargas (s/IVA)" flush>
            <DataTable keyOf={t => t.id} filas={renta} columnas={[
              { titulo: 'Modelo', render: t => <><b>{t.modelo}</b><div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{t.capacidadLb} · {t.combustible}</div></> },
              { titulo: 'Día', derecha: true, render: t => fmtMXNCorto(t.tarifaDia) },
              { titulo: 'Semana', derecha: true, render: t => fmtMXNCorto(t.tarifaSemana) },
              { titulo: 'Mes', derecha: true, render: t => <b>{fmtMXNCorto(t.tarifaMes)}</b> },
            ]} />
          </Card>
        </BentoItem>
        <BentoItem size="lg">
          <Card titulo="Tarifario de prensado hidráulico de llantas" flush>
            <DataTable keyOf={t => t.id} filas={prensado} columnas={[
              { titulo: 'Medida', render: t => <><b>{t.medida}</b><div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{t.tipoLlanta}</div></> },
              { titulo: 'Precio s/IVA', derecha: true, render: t => fmtMXNCorto(t.precioSinIva) },
              { titulo: 'Precio c/IVA', derecha: true, render: t => <b>{fmtMXNCorto(Math.round(t.precioSinIva * 1.16))}</b> },
              { titulo: 'Notas', render: t => t.notas },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'disponibilidad-reservaciones') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Disponibilidad y reservaciones" flush>
          <DataTable keyOf={m => m.id} vacio="Sin equipos disponibles." filas={disponibilidadReservaciones()} columnas={[
            { titulo: 'Marca', render: m => <b>{m.marca}</b> },
            { titulo: 'Modelo', render: m => m.modelo },
            { titulo: 'Serie', render: m => m.serie },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'contratos-periodos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Contratos y periodos de renta" flush>
          <DataTable keyOf={c => c.id} filas={contratos} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Equipo', render: c => c.montacargas },
            { titulo: 'Periodo', render: c => `${c.fechaInicio} a ${c.fechaFin}` },
            { titulo: 'Monto mensual', derecha: true, render: c => fmtMXNCorto(c.montoMensual) },
            { titulo: 'Estatus', render: c => <Etiqueta tono={tonoNivel(c.semaforo)}>{c.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'entregas-devoluciones') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Entregas y devoluciones" flush>
          <DataTable keyOf={c => c.id} vacio="Sin entregas o devoluciones registradas." filas={entregasDevoluciones()} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Equipo', render: c => c.montacargas },
            { titulo: 'Fecha fin', render: c => c.fechaFin },
            { titulo: 'Estatus', render: c => <Etiqueta tono={c.estatus === 'Cerrado' ? 'ok' : 'alerta'}>{c.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'mantenimiento-preventivo') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Mantenimiento preventivo" flush>
          <DataTable keyOf={m => m.id} vacio="Sin mantenimiento preventivo programado." filas={mantenimientoPreventivoProgramado()} columnas={[
            { titulo: 'Equipo / montacargas', render: m => m.equipoId ?? m.montacargasId },
            { titulo: 'Fecha programada', render: m => m.fechaProgramada },
            { titulo: 'Responsable', render: m => m.responsable },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'historial-servicio') {
    const eventos = historialCronologicoEquipo(unidadId, o);
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card
            titulo="Trazabilidad cronológica por equipo / montacargas"
            derecha={
              <Select value={unidadId} onChange={e => setUnidadId(e.target.value)} aria-label="Seleccionar equipo">
                {mock.montacargasRenta.map(m => <option key={m.id} value={m.id}>{m.id} · {m.marca} {m.modelo} ({m.serie})</option>)}
                {mock.equipos.map(e => <option key={e.id} value={e.id}>{e.id} · {e.marca} {e.modelo} ({e.serie})</option>)}
              </Select>
            }
          >
            {eventos.length > 0 ? (
              <ol className="timeline">
                {eventos.map(ev => (
                  <li key={ev.id}>
                    <span className="timeline__av"><History size={14} /></span>
                    <div>
                      <div className="timeline__top">
                        <b>{ev.titulo}</b>
                        <small>{ev.fecha} · {ev.tipo}</small>
                        <Etiqueta tono={ev.tono}>{ev.estado}</Etiqueta>
                      </div>
                      <p>{ev.detalle} · <i>Responsable: {ev.actor}</i></p>
                    </div>
                  </li>
                ))}
              </ol>
            ) : <Aviso tipo="info">Sin eventos registrados para esta unidad.</Aviso>}
          </Card>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Historial de servicio" flush>
            <DataTable keyOf={m => m.id} filas={historialServicio()} columnas={[
              { titulo: 'Equipo', render: m => <b>{m.equipo}</b> },
              { titulo: 'Tipo', render: m => m.tipo },
              { titulo: 'Fecha programada', render: m => m.fechaProgramada },
              { titulo: 'Estatus', render: m => <Etiqueta tono={m.estatus === 'Realizado' ? 'ok' : m.estatus === 'Vencido' ? 'alerta' : 'pend'}>{m.estatus}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
        <BentoItem size="strip"><Aviso tipo="info">El historial apoya el control documental; no sustituye procedimientos, inspecciones u obligaciones aplicables (NOM-006-STPS-2023).</Aviso></BentoItem>
      </>
    );
  }

  if (subId === 'alertas-calendario') {
    const alertas = alertasCalendario();
    return (
      <>
        <Kpis items={[{ etiqueta: 'Alertas por calendario', valor: fmt(alertas.filter(a => a.semaforo !== 'verde').length), icono: <AlertTriangle size={20} /> }]} />
        <BentoItem size="full">
          <Card titulo="Alertas por calendario" flush>
            <DataTable keyOf={m => m.id} vacio="Sin alertas por calendario." filas={alertas.filter(a => a.semaforo !== 'verde')} columnas={[
              { titulo: 'Tipo', render: m => m.tipo },
              { titulo: 'Fecha programada', render: m => m.fechaProgramada },
              { titulo: 'Semáforo', render: m => <Etiqueta tono={tonoNivel(m.semaforo)}>{m.semaforo}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'rentabilidad-equipo') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Rentabilidad por equipo" flush>
          <DataTable keyOf={r => r.montacargas} filas={rentabilidadPorEquipo()} columnas={[
            { titulo: 'Equipo', render: r => <b>{r.montacargas}</b> },
            { titulo: 'Ingresos', derecha: true, render: r => fmtMXNCorto(r.ingresos) },
            { titulo: 'Costos', derecha: true, render: r => fmtMXNCorto(r.costos) },
            { titulo: 'Margen', derecha: true, render: r => fmtMXNCorto(r.margen) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  // catálogo de montacargas (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Catálogo de montacargas y estado del equipo" flush>
          <DataTable keyOf={m => m.id} filas={catalogoMontacargas()} columnas={[
            { titulo: 'Marca', render: m => <b>{m.marca}</b> },
            { titulo: 'Modelo', render: m => m.modelo },
            { titulo: 'Serie', render: m => m.serie },
            { titulo: 'Estado', render: m => <Etiqueta tono={m.estado === 'Disponible' ? 'ok' : m.estado === 'En mantenimiento' ? 'pend' : 'alerta'}>{m.estado}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
      <BentoItem size="strip"><Aviso tipo="info"><CalendarClock size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />Las alertas de mantenimiento por calendario u horas de uso se resuelven por reglas, no por juicio de IA.</Aviso></BentoItem>
    </>
  );
}
