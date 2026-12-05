import { Database, Lock, ShieldAlert } from 'lucide-react';
import { calidadDatos, clientesDuplicados, datosMaestrosResumen, fuentesDatos } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const CONTROLES_SEGURIDAD = [
  { control: 'Roles y permisos por función', estado: 'declarado' as const },
  { control: 'Copias y restauración', estado: 'pend' as const },
  { control: 'Auditoría de movimientos', estado: 'pend' as const },
  { control: 'Conciliación periódica', estado: 'declarado' as const },
  { control: 'Pruebas de integración entre sistemas', estado: 'pend' as const },
  { control: 'Responsabilidad de TI definida', estado: 'pend' as const },
];

export function DatosIntegracionVista({ subId }: VistaProps) {
  const fuentes = fuentesDatos();
  const calidad = calidadDatos();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Fuentes activas', valor: fmt(fuentes.length), icono: <Database size={20} /> },
      { etiqueta: 'Catálogos', valor: fmt(datosMaestrosResumen().length) },
      { etiqueta: 'Alertas de calidad', valor: fmt(calidad.movimientosSinEvidencia + calidad.devolucionesConDiferencia), icono: <ShieldAlert size={20} /> },
      { etiqueta: 'Seguridad', valor: 'declarado', icono: <Lock size={20} /> },
    ]} />
  );

  if (subId === 'datos-maestros') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Datos maestros" flush>
          <DataTable keyOf={c => c.nombre} filas={datosMaestrosResumen()} columnas={[
            { titulo: 'Catálogo', render: c => <b>{c.nombre}</b> },
            { titulo: 'Registros', derecha: true, render: c => fmt(c.registros) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'calidad-datos') return (
    <>
      {cabecera}
      <BentoItem size="strip">
        <Aviso tipo="alerta">Registros incompletos, equipos no localizados, devoluciones pendientes, diferencias entre reservas y movimientos, información duplicada entre sistemas y capturas duplicadas se muestran como alertas, sin resolverlas automáticamente.</Aviso>
      </BentoItem>
      <BentoItem size="full">
        <Card titulo="Clientes duplicados entre sistemas" flush>
          <DataTable keyOf={d => d.nombre} vacio="Sin duplicados detectados por el momento." filas={clientesDuplicados()} columnas={[
            { titulo: 'Cliente', render: d => <b>{d.nombre}</b> },
            { titulo: 'Veces encontrado', derecha: true, render: d => fmt(d.veces) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'seguridad-respaldos') return (
    <>
      {cabecera}
      <BentoItem size="strip">
        <Aviso tipo="alerta">Respaldos parciales, MFA no confirmado, sin política de IA ni responsable de TI formal — estado declarado/pendiente, sin afirmar que estén implementados.</Aviso>
      </BentoItem>
      <BentoItem size="full">
        <Card titulo="Seguridad y respaldos" flush>
          <DataTable keyOf={c => c.control} filas={CONTROLES_SEGURIDAD} columnas={[
            { titulo: 'Control recomendado', render: c => <b>{c.control}</b> },
            { titulo: 'Estado', render: c => <Etiqueta tono={c.estado}>{c.estado}</Etiqueta> },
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
      <BentoItem size="strip"><Aviso tipo="info">Odoo es la fuente operativa autorizada y no se sustituye; no se ha acreditado qué edición, módulos o licencias tiene contratadas, así que se modela como adaptador genérico. No hay integración automática entre sistemas ni responsable formal de TI.</Aviso></BentoItem>
    </>
  );
}
