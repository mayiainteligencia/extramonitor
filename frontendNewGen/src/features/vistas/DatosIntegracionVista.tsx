import { Database, ShieldAlert, ShieldCheck } from 'lucide-react';
import { calidadDatos, fuentesDatos } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { NOMBRE_ROL, ROLES } from '../../domain/auth/types';
import { SECCIONES_POR_ROL } from '../../domain/navegacion/secciones';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

export function DatosIntegracionVista({ subId }: VistaProps) {
  const fuentes = fuentesDatos();
  const calidad = calidadDatos();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Fuentes activas', valor: fmt(fuentes.length), icono: <Database size={20} /> },
      { etiqueta: 'Discrepancias detectadas', valor: fmt(calidad.duplicados.length), icono: <ShieldAlert size={20} /> },
      { etiqueta: 'Roles con acceso', valor: fmt(ROLES.length), icono: <ShieldCheck size={20} /> },
    ]} />
  );

  if (subId === 'consolidacion-normalizacion') return (
    <>
      {cabecera}
      <BentoItem size="strip">
        <Aviso tipo="info">SAP Business One es la fuente empresarial y no se sustituye. Se modela un adaptador "SAP B1" (pedidos, inventarios, fechas, estados) más adaptadores para COI/NOI y correo, sin asumir edición, versión ni servicios de integración específicos.</Aviso>
      </BentoItem>
      <BentoItem size="full">
        <Card titulo="Fuentes consolidadas" flush>
          <DataTable keyOf={f => f.nombre} filas={fuentes} columnas={[
            { titulo: 'Fuente', render: f => <b>{f.nombre}</b> },
            { titulo: 'Estado', render: f => <Etiqueta tono={f.estado.startsWith('Conectada') ? 'ok' : 'pend'}>{f.estado}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'calidad-datos') return (
    <>
      {cabecera}
      <BentoItem size="strip">
        <Aviso tipo="alerta">Completitud, consistencia, actualización, trazabilidad, integridad y confiabilidad de pedidos, fechas, inventarios y estados se muestran como alertas, sin resolverlas automáticamente.</Aviso>
      </BentoItem>
      <BentoItem size="full">
        <Card titulo="Clientes duplicados entre fuentes" flush>
          <DataTable keyOf={d => d.nombre} vacio="Sin duplicados detectados por el momento." filas={calidad.duplicados} columnas={[
            { titulo: 'Cliente', render: d => <b>{d.nombre}</b> },
            { titulo: 'Veces encontrado', derecha: true, render: d => fmt(d.veces) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'accesos-permisos') return (
    <>
      {cabecera}
      <BentoItem size="strip"><Aviso tipo="info">Protección de información de clientes, pedidos, precios, inventarios, proveedores y condiciones comerciales por rol.</Aviso></BentoItem>
      <BentoItem size="full">
        <Card titulo="Accesos y permisos por rol" flush>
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
    </>
  );
}
