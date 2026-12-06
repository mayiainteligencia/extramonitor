import { Database, Lock, ShieldAlert } from 'lucide-react';
import { BRECHAS_SEGURIDAD, CONTROLES_RECOMENDADOS, FORTALEZAS_SEGURIDAD, HOJA_DE_RUTA, PILOTO, SSAC_MADUREZ, fuentesDatos, integracionesDeclaradas, registrosDuplicadosOIncompletos } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

export function DatosIntegracionVista({ subId }: VistaProps) {
  const fuentes = fuentesDatos();
  const calidad = registrosDuplicadosOIncompletos();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Fuentes activas', valor: fmt(fuentes.length), icono: <Database size={20} /> },
      { etiqueta: 'Registros duplicados', valor: fmt(calidad.duplicados), icono: <ShieldAlert size={20} /> },
      { etiqueta: 'Requerimientos incompletos', valor: fmt(calidad.requerimientosIncompletos) },
      { etiqueta: 'Seguridad', valor: 'ok / pend', icono: <Lock size={20} /> },
    ]} />
  );

  if (subId === 'integraciones') return (
    <>
      {cabecera}
      <BentoItem size="strip"><Aviso tipo="info">La integración entre sistemas no es automática hoy: se modela como importaciones y cargas por adaptador.</Aviso></BentoItem>
      <BentoItem size="full">
        <Card titulo="Integraciones" flush>
          <DataTable keyOf={i => i.integracion} filas={integracionesDeclaradas()} columnas={[
            { titulo: 'Integración', render: i => <b>{i.integracion}</b> },
            { titulo: 'Estado', render: i => i.estado },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'calidad-datos') return (
    <>
      {cabecera}
      <BentoItem size="strip">
        <Aviso tipo="alerta">Captura duplicada, diferencias entre sistemas y registros incompletos se muestran como alertas, sin resolverlos automáticamente.</Aviso>
      </BentoItem>
      <BentoItem size="full">
        <Card titulo="Calidad de datos" flush>
          <DataTable keyOf={c => c} filas={['Registros duplicados', 'Requerimientos incompletos', 'Diferencias entre sistemas']} columnas={[
            { titulo: 'Alerta', render: c => <b>{c}</b> },
            { titulo: 'Casos', derecha: true, render: c => fmt(c === 'Registros duplicados' ? calidad.duplicados : c === 'Requerimientos incompletos' ? calidad.requerimientosIncompletos : calidad.diferenciasEntreSistemas) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'seguridad-continuidad') return (
    <>
      {cabecera}
      <BentoItem size="strip"><Aviso tipo="info">Estado declarado por la empresa — las brechas no se muestran como resueltas.</Aviso></BentoItem>
      <BentoItem size="lg">
        <Card titulo="Fortalezas declaradas" flush>
          <DataTable keyOf={f => f} filas={FORTALEZAS_SEGURIDAD} columnas={[{ titulo: 'Fortaleza', render: f => <Etiqueta tono="ok">{f}</Etiqueta> }]} />
        </Card>
      </BentoItem>
      <BentoItem size="lg">
        <Card titulo="Brechas declaradas" flush>
          <DataTable keyOf={b => b} filas={BRECHAS_SEGURIDAD} columnas={[{ titulo: 'Brecha', render: b => <Etiqueta tono="alerta">{b}</Etiqueta> }]} />
        </Card>
      </BentoItem>
      <BentoItem size="full">
        <Card titulo="Controles recomendados" flush>
          <DataTable keyOf={c => c} filas={CONTROLES_RECOMENDADOS} columnas={[{ titulo: 'Control', render: c => <Etiqueta tono="pend">{c}</Etiqueta> }]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'reglas-ia') return (
    <>
      {cabecera}
      <BentoItem size="strip"><Aviso tipo="alerta">La IA es apoyo a la decisión, no un sistema autónomo de control de maquinaria. No libera programas, cambios productivos, compras ni modifica parámetros críticos por su cuenta. No accede a información que exceda los permisos del usuario.</Aviso></BentoItem>
      <BentoItem size="strip"><Aviso tipo="info">Sin reglas formales de uso de IA documentadas todavía — es una de las brechas declaradas de seguridad y continuidad.</Aviso></BentoItem>
    </>
  );

  if (subId === 'hoja-ruta-piloto') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Hoja de ruta" flush>
          <DataTable keyOf={e => e.etapa} filas={HOJA_DE_RUTA} columnas={[
            { titulo: 'Etapa', render: e => <b>{e.etapa}</b> },
            { titulo: 'Nombre', render: e => e.nombre },
            { titulo: 'Detalle', render: e => e.detalle },
          ]} />
        </Card>
      </BentoItem>
      <BentoItem size="lg">
        <Card titulo="Madurez SSAC — hoy sin IA operativa en producción" flush>
          <DataTable keyOf={s => `${s.nivel}`} filas={SSAC_MADUREZ} columnas={[
            { titulo: 'Nivel', render: s => fmt(s.nivel) },
            { titulo: 'Nombre', render: s => s.nombre },
          ]} />
        </Card>
      </BentoItem>
      <BentoItem size="lg">
        <Card titulo="Piloto">
          <p className="insights"><span>{PILOTO.alcance}</span></p>
          <p className="insights"><span>Responsable: <b>{PILOTO.responsable}</b></span></p>
          <p className="insights"><span>Riesgo principal: <Etiqueta tono="alerta">{PILOTO.riesgoPrincipal}</Etiqueta></span></p>
          <p className="insights"><span>Revisión declarada: {PILOTO.fechaRevisionDeclarada} — Evidencia declarada: {PILOTO.fechaEvidenciaDeclarada} (sin que esto implique una entrega ya realizada).</span></p>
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
      <BentoItem size="strip"><Aviso tipo="info">Aspel es el ERP declarado — se modela como adaptador genérico, sin asumir módulos ni versión.</Aviso></BentoItem>
    </>
  );
}
