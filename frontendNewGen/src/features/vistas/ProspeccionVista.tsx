import { AlertTriangle, Globe2, Search, Target } from 'lucide-react';
import { cuentasObjetivoConDetalle, fichasComerciales, mercadosRegionales, pipelinePorEtapa, referentesDeMercado, segmentosPorIndustria, seguimientoProspeccion } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { DonutChart } from '../../ui/charts/charts';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function ProspeccionVista({ subId }: VistaProps) {
  const o = useOverrides();
  const cuentas = cuentasObjetivoConDetalle();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Cuentas objetivo', valor: fmt(cuentas.length), icono: <Target size={20} /> },
      { etiqueta: 'Prioridad alta', valor: fmt(cuentas.filter(c => c.prioridad === 'Alta').length), icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Segmentos activos', valor: fmt(segmentosPorIndustria().length) },
      { etiqueta: 'Mercados cubiertos', valor: fmt(mercadosRegionales().length), icono: <Globe2 size={20} /> },
    ]} />
  );

  if (subId === 'cuentas-objetivo') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Cuentas objetivo" flush>
          <DataTable keyOf={c => c.id} filas={cuentas} columnas={[
            { titulo: 'Cuenta', render: c => <b>{c.nombre}</b> },
            { titulo: 'Segmento', render: c => c.segmento },
            { titulo: 'Mercado', render: c => c.mercado },
            { titulo: 'Prioridad', render: c => <Etiqueta tono={c.prioridad === 'Alta' ? 'alerta' : c.prioridad === 'Media' ? 'pend' : 'ok'}>{c.prioridad}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'mercados-regionales') {
    const mercados = mercadosRegionales();
    return (
      <>
        {cabecera}
        <BentoItem size="lg"><Card titulo="Mercados regionales"><DonutChart datos={mercados.map(m => ({ nombre: m.mercado, valor: m.cantidad }))} formato={v => `${v}`} /></Card></BentoItem>
        <BentoItem size="lg">
          <Card titulo="Detalle" flush>
            <DataTable keyOf={m => m.mercado} filas={mercados} columnas={[
              { titulo: 'Mercado', render: m => <b>{m.mercado}</b> },
              { titulo: 'Prospectos', derecha: true, render: m => fmt(m.cantidad) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'clasificacion-oportunidades') {
    const porEtapa = pipelinePorEtapa(o);
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Clasificación de oportunidades por etapa" flush>
            <DataTable keyOf={e => e.etapa} filas={porEtapa} columnas={[
              { titulo: 'Etapa', render: e => <b>{e.etapa}</b> },
              { titulo: 'Oportunidades', derecha: true, render: e => fmt(e.cantidad) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'fichas-comerciales') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Fichas comerciales" flush>
          <DataTable keyOf={p => p.id} filas={fichasComerciales()} columnas={[
            { titulo: 'Contacto', render: p => <b>{p.nombre}</b> },
            { titulo: 'Empresa', render: p => p.empresa },
            { titulo: 'Segmento', render: p => p.segmento },
            { titulo: 'Canal', render: p => p.canal },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'seguimiento-prospeccion') {
    const seguimiento = seguimientoProspeccion();
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Seguimiento de prospección" flush>
            <DataTable keyOf={p => p.id} filas={seguimiento} columnas={[
              { titulo: 'Empresa', render: p => <b>{p.empresa}</b> },
              { titulo: 'Días sin contacto', derecha: true, render: p => fmt(p.diasSinContacto) },
              { titulo: 'Semáforo', render: p => <Etiqueta tono={tonoNivel(p.semaforo)}>{p.semaforo}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'referentes-mercado') return (
    <>
      {cabecera}
      <BentoItem size="strip"><Aviso tipo="info">Solo oferta publicada — sin participaciones de mercado ni "competidor principal".</Aviso></BentoItem>
      <BentoItem size="full">
        <Card titulo="Referentes de mercado" flush>
          <DataTable keyOf={r => r.nombre} filas={referentesDeMercado()} columnas={[
            { titulo: 'Referente', render: r => <b>{r.nombre}</b> },
            { titulo: 'Oferta publicada', render: r => r.oferta },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  // segmentos por industria (por defecto)
  const segmentos = segmentosPorIndustria();
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Segmentos por industria" flush>
          <DataTable keyOf={s => s.segmento} filas={segmentos} columnas={[
            { titulo: 'Segmento', render: s => <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Search size={14} />{s.segmento}</div> },
            { titulo: 'Prospectos', derecha: true, render: s => fmt(s.cantidad) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
