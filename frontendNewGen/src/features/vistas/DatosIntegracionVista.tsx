import { Database, ShieldAlert } from 'lucide-react';
import { catalogosCompartidos, clientesDuplicados, conciliacionDiferencias, fuentesDatos } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { mock } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

export function DatosIntegracionVista({ subId }: VistaProps) {
  const fuentes = fuentesDatos();
  const duplicados = clientesDuplicados();
  const diferencias = conciliacionDiferencias();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Fuentes activas', valor: fmt(fuentes.length), icono: <Database size={20} /> },
      { etiqueta: 'Catálogos compartidos', valor: fmt(catalogosCompartidos().length) },
      { etiqueta: 'Discrepancias detectadas', valor: fmt(diferencias.length + duplicados.length), icono: <ShieldAlert size={20} /> },
      { etiqueta: 'Calidad de datos declarada', valor: '2/4' },
    ]} />
  );

  if (subId === 'catalogos-compartidos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Catálogos compartidos" flush>
          <DataTable keyOf={c => c.nombre} filas={catalogosCompartidos()} columnas={[
            { titulo: 'Catálogo', render: c => <b>{c.nombre}</b> },
            { titulo: 'Registros', derecha: true, render: c => fmt(c.registros) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'conciliacion') return (
    <>
      {cabecera}
      <BentoItem size="strip">
        <Aviso tipo="alerta">Las diferencias entre costos previstos y reales se muestran como alertas, sin resolverlas automáticamente.</Aviso>
      </BentoItem>
      <BentoItem size="full">
        <Card titulo="Conciliación de costos por operación" flush>
          <DataTable keyOf={d => d.operacionId} vacio="Sin diferencias detectadas." filas={diferencias} columnas={[
            { titulo: 'Operación', render: d => <b>{d.operacionId}</b> },
            { titulo: 'Cliente', render: d => d.cliente },
            { titulo: 'Previsto', derecha: true, render: d => fmtMXNCorto(d.previsto) },
            { titulo: 'Real', derecha: true, render: d => fmtMXNCorto(d.real) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'calidad-datos') return (
    <>
      {cabecera}
      <BentoItem size="strip">
        <Aviso tipo="info">Calidad de datos declarada: 2 de 4 fuentes conectadas de forma automática. Oorder se conserva como sistema operativo — la integración puede ser por intercambio controlado de archivos, no se asume que tenga API.</Aviso>
      </BentoItem>
      <BentoItem size="full">
        <Card titulo="Clientes duplicados entre fuentes" flush>
          <DataTable keyOf={d => d.nombre} vacio="Sin duplicados detectados por el momento." filas={duplicados} columnas={[
            { titulo: 'Cliente', render: d => <b>{d.nombre}</b> },
            { titulo: 'Veces encontrado', derecha: true, render: d => fmt(d.veces) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  // fuentes (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Fuentes" flush>
          <DataTable keyOf={f => f.nombre} filas={fuentes} columnas={[
            { titulo: 'Fuente', render: f => <b>{f.nombre}</b> },
            { titulo: 'Estado', render: f => <Etiqueta tono={f.estado.startsWith('Conectada') ? 'ok' : 'pend'}>{f.estado}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
      <BentoItem size="strip">
        <Aviso tipo="info">Clientes registrados: {fmt(mock.clientes.length)}. Toda cifra que no venga de Oorder, Office o facturación electrónica se marca "simulado" o "declarado", nunca como dato real.</Aviso>
      </BentoItem>
    </>
  );
}
