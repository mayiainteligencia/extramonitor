import { fmt, fmtMXNCorto, fmtMXNExacto } from '../../domain/comun/formato';
import type { Widget } from '../../application/asistente/widgets';
import { BarChart, BarList, DonutChart, LineChart } from '../../ui/charts/charts';
import { Card, KpiCard } from '../../ui/widgets';

/** En los ejes el importe va corto, y un conteo no lleva marcas con decimales. */
const eje = (u: Widget['unidad']) => (v: number) =>
  u === 'dinero' ? fmtMXNCorto(Math.round(v)) : u === 'porcentaje' ? `${fmt(v)}%` : Number.isInteger(v) ? fmt(v) : '';
const exacto = (u: Widget['unidad']) => (v: number) => (u === 'dinero' ? fmtMXNExacto(v) : u === 'porcentaje' ? `${fmt(v)}%` : fmt(v));

function Grafica({ w }: { w: Widget }) {
  switch (w.tipo) {
    case 'lista': return <BarList items={w.puntos} />;
    case 'barras': return <BarChart data={w.puntos.map(p => ({ label: p.label, valores: [p.valor], texto: p.texto }))} formato={eje(w.unidad)} />;
    case 'linea': return <LineChart labels={w.puntos.map(p => p.label)} series={[{ nombre: w.titulo, valores: w.puntos.map(p => p.valor) }]} formato={eje(w.unidad)} detalle={exacto(w.unidad)} />;
    case 'dona': {
      const total = w.puntos.reduce((s, p) => s + Math.round(p.valor * 100), 0) / 100;
      return <DonutChart datos={w.puntos.map(p => ({ nombre: p.label, valor: p.valor, texto: p.texto }))} formato={exacto(w.unidad)} centro={{ etiqueta: 'Total', valor: total >= 1e6 ? eje(w.unidad)(total) : exacto(w.unidad)(total) }} />;
    }
    case 'indicador': return null;
  }
}

/** Widgets de una respuesta. El asistente siempre es oscuro, así que se fuerza ese tema para las gráficas. */
export function WidgetsDeRespuesta({ widgets }: { widgets: Widget[] }) {
  const indicadores = widgets.filter(w => w.tipo === 'indicador');
  const graficas = widgets.filter(w => w.tipo !== 'indicador');
  return (
    <div className="mayia__widgets" data-theme="oscuro">
      {indicadores.length > 0 && (
        <div className="mayia__kpis">{indicadores.map(w => <KpiCard key={w.titulo} etiqueta={w.titulo} valor={w.puntos[0].texto} sub={w.nota} />)}</div>
      )}
      {graficas.length > 0 && (
        <div className="mayia__graficas">
          {graficas.map(w => (
            <div key={w.titulo} className={`mayia__widget is-${w.tipo}`}><Card titulo={w.titulo} derecha={<small>{w.nota}</small>}><Grafica w={w} /></Card></div>
          ))}
        </div>
      )}
    </div>
  );
}
