import { Database, Lock, ShieldAlert } from 'lucide-react';
import { calidadDatos, fuentesDatos, gobiernoDocumental } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const REGLAS_RECOMENDADAS = [
  'Respetar la confidencialidad de clientes y participantes.',
  'Evitar compartir información sensible innecesaria.',
  'Mantener versiones de documentos, nunca sobrescribir sin registro.',
  'Verificar fuentes antes de usar un documento como referencia.',
  'Proteger credenciales de acceso a Drive, correo y WhatsApp.',
  'Mantener respaldos periódicos.',
  'Registrar decisiones relevantes en la bitácora de actividad.',
];

const CONTROLES_SEGURIDAD = [
  { control: 'Autenticación de doble factor (MFA)', estado: 'declarado' as const },
  { control: 'Respaldos periódicos', estado: 'declarado' as const },
  { control: 'Exportación de registros en formatos accesibles', estado: 'pend' as const },
];

export function DatosIntegracionVista({ subId }: VistaProps) {
  const fuentes = fuentesDatos();
  const documentos = gobiernoDocumental();
  const calidad = calidadDatos();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Fuentes activas', valor: fmt(fuentes.length), icono: <Database size={20} /> },
      { etiqueta: 'Documentos', valor: fmt(documentos.length) },
      { etiqueta: 'Alertas de calidad', valor: fmt(calidad.seguimientosVencidos + calidad.documentosSinClasificar), icono: <ShieldAlert size={20} /> },
      { etiqueta: 'Seguridad y respaldos', valor: 'declarado', icono: <Lock size={20} /> },
    ]} />
  );

  if (subId === 'gobierno-documental') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Gobierno documental" flush>
          <DataTable keyOf={d => d.id} filas={documentos} columnas={[
            { titulo: 'Documento', render: d => <b>{d.nombre}</b> },
            { titulo: 'Categoría', render: d => d.categoria },
            { titulo: 'Responsable', render: d => d.responsable },
            { titulo: 'Confidencialidad', render: d => d.nivelConfidencialidad },
            { titulo: 'Autorizado', render: d => <Etiqueta tono={d.autorizacionUso ? 'ok' : 'alerta'}>{d.autorizacionUso ? 'Sí' : 'No'}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'calidad-datos') return (
    <>
      {cabecera}
      <BentoItem size="strip">
        <Aviso tipo="alerta">Registros con campos mínimos faltantes, seguimientos vencidos y documentos sin clasificar se muestran como alertas, sin resolverlos automáticamente.</Aviso>
      </BentoItem>
      <BentoItem size="full">
        <Card titulo="Documentos sin clasificar o sin autorización de uso" flush>
          <DataTable keyOf={d => d.id} vacio="Sin documentos pendientes de clasificar." filas={documentos.filter(d => d.estado === 'Borrador' || !d.autorizacionUso)} columnas={[
            { titulo: 'Documento', render: d => <b>{d.nombre}</b> },
            { titulo: 'Estado', render: d => <Etiqueta tono="pend">{d.estado}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'seguridad-respaldos') return (
    <>
      {cabecera}
      <BentoItem size="strip"><Aviso tipo="info">MFA y respaldos como estado declarado, sin afirmar que estén verificados. La exportación de registros evita dependencia de una sola herramienta.</Aviso></BentoItem>
      <BentoItem size="lg">
        <Card titulo="Seguridad y respaldos" flush>
          <DataTable keyOf={c => c.control} filas={CONTROLES_SEGURIDAD} columnas={[
            { titulo: 'Control', render: c => <b>{c.control}</b> },
            { titulo: 'Estado', render: c => <Etiqueta tono={c.estado}>{c.estado}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
      <BentoItem size="lg">
        <Card titulo="Reglas recomendadas" flush>
          <DataTable keyOf={r => r} filas={REGLAS_RECOMENDADAS} columnas={[{ titulo: 'Regla', render: r => r }]} />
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
      <BentoItem size="strip"><Aviso tipo="info">No hay CRM, ERP ni integración contable: la contabilidad la lleva una contadora externa. No se asumen licencias ni capacidades de Google Workspace contratadas.</Aviso></BentoItem>
    </>
  );
}
