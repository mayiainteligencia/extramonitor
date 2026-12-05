import { Database, Lock, Search, ShieldAlert } from 'lucide-react';
import { catalogoClientesPolizas, clientesDuplicados, documentosTodos } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { NOMBRE_ROL, ROLES } from '../../domain/auth/types';
import { SECCIONES_POR_ROL } from '../../domain/navegacion/secciones';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const CONTROLES_SEGURIDAD = [
  { control: 'Permisos por función', estado: 'declarado' as const },
  { control: 'Autenticación de doble factor (MFA)', estado: 'pend' as const },
  { control: 'Respaldos periódicos', estado: 'declarado' as const },
  { control: 'Bitácoras de actividad', estado: 'declarado' as const },
  { control: 'Exportación de información (sin dependencia de proveedor)', estado: 'pend' as const },
];

export function DatosIntegracionVista({ subId }: VistaProps) {
  const clientes = catalogoClientesPolizas();
  const duplicados = clientesDuplicados();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Clientes', valor: fmt(clientes.length), icono: <Database size={20} /> },
      { etiqueta: 'Documentos', valor: fmt(documentosTodos().length) },
      { etiqueta: 'Discrepancias detectadas', valor: fmt(duplicados.length), icono: <ShieldAlert size={20} /> },
      { etiqueta: 'Confiabilidad de datos', valor: '~90%', icono: <Lock size={20} /> },
    ]} />
  );

  if (subId === 'documentos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Documentos" flush>
          <DataTable keyOf={d => d.id} filas={documentosTodos()} columnas={[
            { titulo: 'Documento', render: d => <b>{d.nombre}</b> },
            { titulo: 'Tipo', render: d => d.tipo },
            { titulo: 'Validación', render: d => <Etiqueta tono={d.estadoValidacion === 'validado' ? 'ok' : 'pend'}>{d.estadoValidacion}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'permisos') return (
    <>
      {cabecera}
      <BentoItem size="strip"><Aviso tipo="info">Protección de información de clientes, pólizas, siniestros y condiciones comerciales por rol — equipo pequeño: solo Dirección y Ejecutiva.</Aviso></BentoItem>
      <BentoItem size="full">
        <Card titulo="Permisos por rol" flush>
          <DataTable keyOf={r => r} filas={ROLES} columnas={[
            { titulo: 'Rol', render: r => <b>{NOMBRE_ROL[r]}</b> },
            { titulo: 'Secciones visibles', derecha: true, render: r => fmt(SECCIONES_POR_ROL[r].length) },
          ]} />
        </Card>
      </BentoItem>
      <BentoItem size="full">
        <Card titulo="Seguridad y portabilidad" flush>
          <DataTable keyOf={c => c.control} filas={CONTROLES_SEGURIDAD} columnas={[
            { titulo: 'Control', render: c => <b>{c.control}</b> },
            { titulo: 'Estado', render: c => <Etiqueta tono={c.estado}>{c.estado}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'busqueda-inteligente') return (
    <>
      <Kpis items={[{ etiqueta: 'Búsqueda inteligente', valor: 'pend', icono: <Search size={20} /> }]} />
      <BentoItem size="strip"><Aviso tipo="info">La búsqueda inteligente sobre el catálogo único de clientes y pólizas es etapa posterior, sin promesas de cobertura ni certeza de resultados.</Aviso></BentoItem>
    </>
  );

  if (subId === 'calidad-datos') return (
    <>
      {cabecera}
      <BentoItem size="strip">
        <Aviso tipo="alerta">La confiabilidad "~90%" es declarada por Dirección, no auditada. Los catálogos sin unificar (clientes identificados por nombre y póliza) y los duplicados se muestran como alertas, sin resolverlos automáticamente.</Aviso>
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

  // catálogo único de clientes y pólizas (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Catálogo único de clientes y pólizas" flush>
          <DataTable keyOf={c => c.id} filas={clientes} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.nombre}</b> },
            { titulo: 'Tipo', render: c => c.tipo },
            { titulo: 'Pólizas', derecha: true, render: c => fmt(c.polizas) },
            { titulo: 'Estatus', render: c => <Etiqueta tono={c.estatus === 'Activo' ? 'ok' : 'pend'}>{c.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
