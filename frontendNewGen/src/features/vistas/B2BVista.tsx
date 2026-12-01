import { Briefcase, Target, TrendingUp } from 'lucide-react';
import { conversionB2B, margenPorPrograma } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { listaVersiones, mock, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { BarChart, DonutChart } from '../../ui/charts/charts';
import { Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

export function B2BVista({ subId }: VistaProps) {
  const o = useOverrides();
  const sectores = conversionB2B();
  const b2b = mock.prospectos.filter(p => p.modelo !== 'B2C');

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Sectores activos', valor: fmt(sectores.length), icono: <Briefcase size={20} /> },
      { etiqueta: 'Cuentas objetivo', valor: fmt(mock.cuentasObjetivo.length), icono: <Target size={20} /> },
      { etiqueta: 'Prospectos B2B/B2B2C', valor: fmt(b2b.length) },
      { etiqueta: 'Conversión promedio', valor: `${(sectores.reduce((s, x) => s + x.conversionPct, 0) / (sectores.length || 1)).toFixed(0)}%`, icono: <TrendingUp size={20} /> },
    ]} />
  );

  if (subId === 'cuentas-objetivo') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Cuentas objetivo" flush>
          <DataTable keyOf={c => c.nombre} filas={mock.cuentasObjetivo} columnas={[
            { titulo: 'Cuenta', render: c => <b>{c.nombre}</b> },
            { titulo: 'Sector', render: c => c.sector },
            { titulo: 'Potencial', derecha: true, render: c => fmtMXNCorto(c.potencial) },
            { titulo: 'Etapa', render: c => <Etiqueta tono="pend">{c.etapa}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'propuestas') {
    const versiones = listaVersiones(o).filter(v => {
      const p = mock.prospectos.find(x => x.id === v.prospectoId);
      return p ? p.modelo !== 'B2C' : true;
    });
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Propuestas B2B / B2B2C" flush>
            <DataTable keyOf={v => v.id} filas={versiones} columnas={[
              { titulo: 'Propuesta', render: v => <b>{v.etiqueta}</b> },
              { titulo: 'Monto', derecha: true, render: v => fmtMXNCorto(v.delta_inversion ?? 0) },
              { titulo: 'Estado', render: v => <Etiqueta tono={v.estado === 'aprobada' ? 'ok' : v.estado === 'rechazada' ? 'alerta' : 'pend'}>{v.estado}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'conversion-b2b') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Conversión por sector"><BarChart data={sectores.map(s => ({ label: s.nombre, valores: [s.conversionPct] }))} formato={v => `${v.toFixed(0)}%`} /></Card>
      </BentoItem>
    </>
  );

  if (subId === 'resultados-programa') {
    const margen = margenPorPrograma();
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Resultados por programa" flush>
            <DataTable keyOf={m => m.programa} filas={margen} columnas={[
              { titulo: 'Programa', render: m => <b>{m.programa}</b> },
              { titulo: 'Ingreso', derecha: true, render: m => fmtMXNCorto(m.ingreso) },
              { titulo: 'Margen', derecha: true, render: m => fmtMXNCorto(m.margen) },
              { titulo: 'Alumnos activos', derecha: true, render: m => String(mock.participantes.filter(p => mock.programas.find(x => x.nombre === m.programa)?.id === p.programaId && p.estatus === 'Activo').length) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  // sectores (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="lg"><Card titulo="Empresas por sector"><DonutChart datos={sectores.map(s => ({ nombre: s.nombre, valor: s.empresas }))} formato={v => `${v}`} /></Card></BentoItem>
      <BentoItem size="lg">
        <Card titulo="Sectores" flush>
          <DataTable keyOf={s => s.nombre} filas={sectores} columnas={[
            { titulo: 'Sector', render: s => <b>{s.nombre}</b> },
            { titulo: 'Empresas', derecha: true, render: s => String(s.empresas) },
            { titulo: 'Conversión', derecha: true, render: s => `${s.conversionPct}%` },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
