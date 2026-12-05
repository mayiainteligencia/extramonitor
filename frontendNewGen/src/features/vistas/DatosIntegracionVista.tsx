import { Database, Lock, ShieldAlert } from 'lucide-react';
import { calidadDatos, fuentesDatos, prospectosDuplicados } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { NOMBRE_ROL, ROLES } from '../../domain/auth/types';
import { SECCIONES_POR_ROL } from '../../domain/navegacion/secciones';
import { useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const CONTROLES_SEGURIDAD = [
  { control: 'Accesos por rol', estado: 'ok' as const },
  { control: 'Respaldos periódicos de correo y documentos', estado: 'pend' as const },
  { control: 'Protección de datos de clientes y cotizaciones', estado: 'pend' as const },
];

export function DatosIntegracionVista({ subId }: VistaProps) {
  const o = useOverrides();
  const fuentes = fuentesDatos();
  const calidad = calidadDatos(o);

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Fuentes activas', valor: fmt(fuentes.length), icono: <Database size={20} /> },
      { etiqueta: 'Prospectos duplicados', valor: fmt(calidad.duplicados.length), icono: <ShieldAlert size={20} /> },
      { etiqueta: 'Documentos incompletos', valor: fmt(calidad.documentosIncompletos) },
      { etiqueta: 'Seguridad', valor: 'ok / pend', icono: <Lock size={20} /> },
    ]} />
  );

  if (subId === 'calidad-datos') return (
    <>
      {cabecera}
      <BentoItem size="strip">
        <Aviso tipo="alerta">Registros incompletos, prospectos duplicados y oportunidades sin responsable se muestran como alertas, sin resolverlos automáticamente.</Aviso>
      </BentoItem>
      <BentoItem size="full">
        <Card titulo="Prospectos duplicados" flush>
          <DataTable keyOf={d => d.empresa} vacio="Sin duplicados detectados por el momento." filas={prospectosDuplicados()} columnas={[
            { titulo: 'Empresa', render: d => <b>{d.empresa}</b> },
            { titulo: 'Veces encontrado', derecha: true, render: d => fmt(d.veces) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'permisos-rol') return (
    <>
      {cabecera}
      <BentoItem size="strip"><Aviso tipo="info">Clientes, cotizaciones, costos y márgenes están protegidos por rol — la IA no accede a información que exceda los permisos del usuario.</Aviso></BentoItem>
      <BentoItem size="full">
        <Card titulo="Permisos por rol" flush>
          <DataTable keyOf={r => r} filas={ROLES} columnas={[
            { titulo: 'Rol', render: r => <b>{NOMBRE_ROL[r]}</b> },
            { titulo: 'Secciones visibles', derecha: true, render: r => fmt(SECCIONES_POR_ROL[r].length) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'seguridad-respaldos') return (
    <>
      {cabecera}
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
      <BentoItem size="strip"><Aviso tipo="info">No existe CRM, ERP, sistema de almacén ni BI documentados — el CRM inteligente es la capa nueva que los reemplaza como registro único.</Aviso></BentoItem>
    </>
  );
}
