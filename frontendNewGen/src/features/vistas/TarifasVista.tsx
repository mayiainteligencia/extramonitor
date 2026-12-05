import { Clock, Truck } from 'lucide-react';
import { tarifasVigentes } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { LABEL_AUTORIZACION, NIVEL_AUTORIZACION } from '../../domain/planeacion/metricas';
import { mock } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

/** Sección marcada "pend, fase posterior" por el encargo: se muestra el historial de tarifas y
 * proveedores disponible hoy, pero la comparación de alternativas y los escenarios de flete son
 * simulaciones — no se presentan como predicciones confiables ni como tarifas vigentes negociadas. */
export function TarifasVista({ subId }: VistaProps) {
  const tarifas = tarifasVigentes();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Proveedores', valor: fmt(mock.proveedores.length), icono: <Truck size={20} /> },
      { etiqueta: 'Tarifas registradas', valor: fmt(tarifas.length) },
      { etiqueta: 'Tarifas vigentes', valor: fmt(tarifas.filter(t => t.vigente).length) },
      { etiqueta: 'Fase', valor: 'pend', icono: <Clock size={20} /> },
    ]} />
  );

  const avisoPend = (
    <BentoItem size="strip">
      <Aviso tipo="info">Tarifas y proveedores: pend, fase posterior. Las comparaciones y escenarios de esta sección son simulaciones, no predicciones confiables.</Aviso>
    </BentoItem>
  );

  if (subId === 'proveedores-modalidades') return (
    <>
      {cabecera}
      {avisoPend}
      <BentoItem size="full">
        <Card titulo="Proveedores y modalidades" flush>
          <DataTable keyOf={p => p.id} filas={mock.proveedores} columnas={[
            { titulo: 'Proveedor', render: p => <b>{p.nombre}</b> },
            { titulo: 'Modalidades', render: p => <div className="chips">{p.modalidades.map(m => <span key={m} className="chip">{m}</span>)}</div> },
            { titulo: 'Cobertura', render: p => p.paisesCobertura.join(', ') },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'vigencias-condiciones') return (
    <>
      {cabecera}
      {avisoPend}
      <BentoItem size="full">
        <Card titulo="Vigencias y condiciones" flush>
          <DataTable keyOf={t => t.id} filas={tarifas} columnas={[
            { titulo: 'Proveedor', render: t => <b>{t.proveedor}</b> },
            { titulo: 'Ruta', render: t => `${t.origenCiudad} → ${t.destinoCiudad}` },
            { titulo: 'Vigencia', render: t => `${t.vigenciaInicio} a ${t.vigenciaFin}` },
            { titulo: 'Vigente', render: t => <Etiqueta tono={t.vigente ? 'ok' : 'alerta'}>{t.vigente ? 'Sí' : 'No'}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'comparacion-alternativas') return (
    <>
      {cabecera}
      {avisoPend}
      <BentoItem size="full">
        <Card titulo="Comparación de alternativas por ruta" flush>
          <DataTable keyOf={t => t.id} filas={tarifas} columnas={[
            { titulo: 'Ruta', render: t => `${t.origenCiudad} → ${t.destinoCiudad}` },
            { titulo: 'Modalidad', render: t => t.modalidad },
            { titulo: 'Proveedor', render: t => t.proveedor },
            { titulo: 'Monto', derecha: true, render: t => fmtMXNCorto(t.monto.importeReporte) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'escenarios') {
    const nivel = NIVEL_AUTORIZACION.tarifas_vigentes;
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="alerta">La IA no inventa fletes vigentes, tarifas, recargos ni condiciones internacionales. Nivel: <Etiqueta tono={tonoNivel(nivel)}>{LABEL_AUTORIZACION[nivel]}</Etiqueta></Aviso>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Escenarios de tarifa" flush>
            <DataTable keyOf={t => t.id} filas={tarifas} columnas={[
              { titulo: 'Ruta', render: t => `${t.origenCiudad} → ${t.destinoCiudad}` },
              { titulo: 'Escenario +10% recargo', derecha: true, render: t => fmtMXNCorto(t.monto.importeReporte * 1.1) },
              { titulo: 'Escenario -10% negociado', derecha: true, render: t => fmtMXNCorto(t.monto.importeReporte * 0.9) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  // historial de tarifas (por defecto)
  return (
    <>
      {cabecera}
      {avisoPend}
      <BentoItem size="full">
        <Card titulo="Historial de tarifas" flush>
          <DataTable keyOf={t => t.id} filas={tarifas} columnas={[
            { titulo: 'Proveedor', render: t => <b>{t.proveedor}</b> },
            { titulo: 'Modalidad', render: t => t.modalidad },
            { titulo: 'Ruta', render: t => `${t.origenCiudad} → ${t.destinoCiudad}` },
            { titulo: 'Monto', derecha: true, render: t => fmtMXNCorto(t.monto.importeReporte) },
            { titulo: 'Vigencia', render: t => `${t.vigenciaInicio} a ${t.vigenciaFin}` },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
