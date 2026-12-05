import { Database, ShieldAlert, ShieldCheck } from 'lucide-react';
import { calidadDatos, catalogosDatosMaestros, fuentesDatos } from '../../application/planeacion/consultas';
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
      { etiqueta: 'Catálogos maestros', valor: fmt(catalogosDatosMaestros().length) },
      { etiqueta: 'Discrepancias detectadas', valor: fmt(calidad.duplicados.length + calidad.sinFotografiaValida.length), icono: <ShieldAlert size={20} /> },
      { etiqueta: 'Roles con acceso', valor: fmt(ROLES.length), icono: <ShieldCheck size={20} /> },
    ]} />
  );

  if (subId === 'catalogos-datos-maestros') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Catálogos y datos maestros" flush>
          <DataTable keyOf={c => c.nombre} filas={catalogosDatosMaestros()} columnas={[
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
        <Aviso tipo="alerta">Identificadores únicos, catálogos, fotografías válidas, productos activos, precios autorizados y registros completos se muestran como alertas, sin resolverlos automáticamente.</Aviso>
      </BentoItem>
      <BentoItem size="lg">
        <Card titulo="Productos sin fotografía válida" flush>
          <DataTable keyOf={p => p.id} vacio="Todos los productos tienen fotografía válida." filas={calidad.sinFotografiaValida} columnas={[
            { titulo: 'Código', render: p => <b>{p.codigo}</b> },
            { titulo: 'Producto', render: p => p.nombre },
          ]} />
        </Card>
      </BentoItem>
      <BentoItem size="lg">
        <Card titulo="Clientes duplicados entre fuentes" flush>
          <DataTable keyOf={d => d.nombre} vacio="Sin duplicados detectados por el momento." filas={calidad.duplicados} columnas={[
            { titulo: 'Cliente', render: d => <b>{d.nombre}</b> },
            { titulo: 'Veces encontrado', derecha: true, render: d => fmt(d.veces) },
          ]} />
        </Card>
      </BentoItem>
      <BentoItem size="full">
        <Card titulo="Productos inactivos en catálogo" flush>
          <DataTable keyOf={p => p.id} vacio="Sin productos inactivos." filas={calidad.productosInactivos} columnas={[
            { titulo: 'Código', render: p => <b>{p.codigo}</b> },
            { titulo: 'Producto', render: p => p.nombre },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'seguridad-accesos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Seguridad y accesos por rol" flush>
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
      <BentoItem size="strip">
        <Aviso tipo="info">Se modelan como adaptadores genéricos (CRM, Contabilidad, Inventarios, WhatsApp/correo/documentos), sin asumir funcionalidades específicas de OOS u Odoo ni sustituir el software existente.</Aviso>
      </BentoItem>
    </>
  );
}
