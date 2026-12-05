import { Database, Lock, ShieldAlert } from 'lucide-react';
import { calidadDatos, catalogosResumen, clientesDuplicados, fuentesDatos } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { NOMBRE_ROL, ROLES } from '../../domain/auth/types';
import { SECCIONES_POR_ROL } from '../../domain/navegacion/secciones';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const CONTROLES_CONTINUIDAD = [
  { control: 'Respaldo periódico de la base del ERP', estado: 'declarado' as const },
  { control: 'Restauración comprobable', estado: 'pend' as const },
  { control: 'Auditoría de accesos', estado: 'pend' as const },
  { control: 'Separación de ambientes (producción / pruebas)', estado: 'pend' as const },
  { control: 'Responsabilidades de proveedores documentadas', estado: 'declarado' as const },
];

export function DatosIntegracionVista({ subId }: VistaProps) {
  const fuentes = fuentesDatos();
  const calidad = calidadDatos();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Fuentes activas', valor: fmt(fuentes.length), icono: <Database size={20} /> },
      { etiqueta: 'Catálogos', valor: fmt(catalogosResumen().length) },
      { etiqueta: 'Alertas de calidad', valor: fmt(calidad.especificacionesIncompletas + calidad.materialesDesactualizados), icono: <ShieldAlert size={20} /> },
      { etiqueta: 'Continuidad', valor: 'declarado', icono: <Lock size={20} /> },
    ]} />
  );

  if (subId === 'identificador-unico') return (
    <>
      {cabecera}
      <BentoItem size="strip"><Aviso tipo="info">Cada oportunidad y proyecto tiene un identificador único — el estado del proceso vive en el registro estructurado, aunque los documentos puedan vivir en el NAS o en Word/Excel.</Aviso></BentoItem>
    </>
  );

  if (subId === 'catalogos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Catálogos" flush>
          <DataTable keyOf={c => c.nombre} filas={catalogosResumen()} columnas={[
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
        <Aviso tipo="alerta">Registros incompletos, duplicidad entre Wintook y el ERP, especificaciones incompletas, costos desactualizados y vigencias vencidas se muestran como alertas, sin resolverlos automáticamente.</Aviso>
      </BentoItem>
      <BentoItem size="full">
        <Card titulo="Clientes duplicados entre fuentes" flush>
          <DataTable keyOf={d => d.nombre} vacio="Sin duplicados detectados por el momento." filas={clientesDuplicados()} columnas={[
            { titulo: 'Cliente', render: d => <b>{d.nombre}</b> },
            { titulo: 'Veces encontrado', derecha: true, render: d => fmt(d.veces) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'respaldos-continuidad') return (
    <>
      {cabecera}
      <BentoItem size="strip">
        <Aviso tipo="alerta">La empresa reportó una corrupción histórica de la base del ERP. Los controles de continuidad se muestran como estado declarado/pendiente, sin afirmar que estén verificados.</Aviso>
      </BentoItem>
      <BentoItem size="full">
        <Card titulo="Respaldos y continuidad" flush>
          <DataTable keyOf={c => c.control} filas={CONTROLES_CONTINUIDAD} columnas={[
            { titulo: 'Control', render: c => <b>{c.control}</b> },
            { titulo: 'Estado', render: c => <Etiqueta tono={c.estado}>{c.estado}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'accesos-auditoria') return (
    <>
      {cabecera}
      <BentoItem size="strip"><Aviso tipo="info">Roles, permisos, MFA, trazabilidad, versiones y respaldos se muestran como estado declarado, sin afirmar efectividad auditada.</Aviso></BentoItem>
      <BentoItem size="full">
        <Card titulo="Accesos por rol" flush>
          <DataTable keyOf={r => r} filas={ROLES} columnas={[
            { titulo: 'Rol', render: r => <b>{NOMBRE_ROL[r]}</b> },
            { titulo: 'Secciones visibles', derecha: true, render: r => fmt(SECCIONES_POR_ROL[r].length) },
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
      <BentoItem size="strip"><Aviso tipo="info">No se sustituye el ERP ni manufactura; la factibilidad de conexiones automáticas depende de cada plataforma, por lo que el mock modela intercambio controlado, nunca modificaciones directas al ERP.</Aviso></BentoItem>
    </>
  );
}
