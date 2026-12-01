import { Award, BookOpen, Clock, GraduationCap } from 'lucide-react';
import { asistenciaPorGrupo, kpisAcademicos } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { LABEL_SEMAFORO, semaforoAsistencia } from '../../domain/planeacion/metricas';
import { mock } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { BarChart, Gauge } from '../../ui/charts/charts';
import { Card, DataTable, Etiqueta } from '../../ui/widgets';
import { InsightsCard } from './compartido/InsightsCard';
import { Kpis, type VistaProps } from './compartido/util';

const tonoAsistencia = (pct: number) => { const n = semaforoAsistencia(pct); return n === 'verde' ? 'ok' : n === 'ambar' ? 'pend' : 'alerta'; };

export function AcademicaVista({ subId, rol }: VistaProps) {
  const aca = kpisAcademicos();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Alumnos activos', valor: fmt(aca.alumnos), icono: <GraduationCap size={20} /> },
      { etiqueta: 'Grupos', valor: fmt(aca.grupos), icono: <BookOpen size={20} /> },
      { etiqueta: 'Horas impartidas', valor: aca.horasImpartidas.toFixed(1), icono: <Clock size={20} /> },
      { etiqueta: 'Asistencia promedio', valor: `${aca.asistenciaProm.toFixed(0)}%` },
    ]} />
  );

  if (subId === 'grupos') {
    const asistencia = asistenciaPorGrupo();
    return (
      <>
        {cabecera}
        <BentoItem size="lg"><Card titulo="Asistencia promedio por grupo"><BarChart data={asistencia.map(a => ({ label: a.grupo, valores: [a.asistencia] }))} formato={v => `${v.toFixed(0)}%`} /></Card></BentoItem>
        <BentoItem size="lg">
          <Card titulo="Grupos" flush>
            <DataTable keyOf={g => g.id} filas={mock.grupos} columnas={[
              { titulo: 'Grupo', render: g => <b>{g.nombre}</b> },
              { titulo: 'Programa', render: g => mock.programas.find(p => p.id === g.programaId)?.nombre ?? '—' },
              { titulo: 'Instructor', render: g => mock.instructores.find(i => i.id === g.instructorId)?.nombre ?? '—' },
              { titulo: 'Horario', render: g => g.horario },
              { titulo: 'Cupo', derecha: true, render: g => `${g.inscritos}/${g.cupo}` },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'instructores') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Instructores" flush>
          <DataTable keyOf={i => i.id} filas={mock.instructores} columnas={[
            { titulo: 'Instructor', render: i => <b>{i.nombre}</b> },
            { titulo: 'Especialidad', render: i => i.especialidad },
            { titulo: 'Certificación', render: i => i.certificacion },
            { titulo: 'Grupos activos', derecha: true, render: i => String(mock.grupos.filter(g => g.instructorId === i.id).length) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'sesiones') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Sesiones" flush>
          <DataTable keyOf={s => s.id} filas={[...mock.sesiones].sort((a, b) => a.fecha.localeCompare(b.fecha))} columnas={[
            { titulo: 'Grupo', render: s => <b>{mock.grupos.find(g => g.id === s.grupoId)?.nombre ?? '—'}</b> },
            { titulo: 'Fecha', render: s => `${s.fecha} ${s.hora}` },
            { titulo: 'Tema', render: s => s.tema },
            { titulo: 'Estatus', render: s => <Etiqueta tono={s.estatus === 'Impartida' ? 'ok' : s.estatus === 'Cancelada' ? 'alerta' : 'pend'}>{s.estatus}</Etiqueta> },
            { titulo: 'Horas', derecha: true, render: s => String(s.horasImpartidas) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'asistencia-evaluaciones') return (
    <>
      {cabecera}
      <BentoItem size="lg">
        <Card titulo="Participantes y asistencia" flush>
          <DataTable keyOf={p => p.id} filas={mock.participantes} columnas={[
            { titulo: 'Participante', render: p => <b>{p.nombre}</b> },
            { titulo: 'Grupo', render: p => mock.grupos.find(g => g.id === p.grupoId)?.nombre ?? '—' },
            { titulo: 'Asistencia', derecha: true, render: p => `${p.asistenciaPct}%` },
            { titulo: 'Semáforo', render: p => <Etiqueta tono={tonoAsistencia(p.asistenciaPct)}>{LABEL_SEMAFORO[semaforoAsistencia(p.asistenciaPct)]}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
      <BentoItem size="lg">
        <Card titulo="Evaluaciones" flush>
          <DataTable keyOf={e => e.id} filas={mock.evaluaciones} columnas={[
            { titulo: 'Participante', render: e => mock.participantes.find(p => p.id === e.participanteId)?.nombre ?? '—' },
            { titulo: 'Tipo', render: e => e.tipo },
            { titulo: 'Calificación', derecha: true, render: e => String(e.calificacion) },
            { titulo: 'Nivel alcanzado', render: e => e.nivelAlcanzado },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'avance') {
    const egresados = mock.participantes.filter(p => p.estatus === 'Egresado').length;
    return (
      <>
        {cabecera}
        <BentoItem size="third"><Card titulo="Finalización"><Gauge valor={aca.finalizacionPct} etiqueta="de los alumnos" formato={v => `${v.toFixed(0)}%`} /></Card></BentoItem>
        <BentoItem size="twothirds">
          <Card titulo="Avance por programa">
            <BarChart data={mock.programas.map(p => ({ label: p.nombre, valores: [mock.participantes.filter(x => x.programaId === p.id && x.estatus === 'Activo').length] }))} formato={v => `${v}`} />
          </Card>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Alumnos egresados" flush>
            <DataTable keyOf={p => p.id} vacio="Todavía no hay egresados." filas={mock.participantes.filter(p => p.estatus === 'Egresado')} columnas={[
              { titulo: 'Alumno', render: p => <b>{p.nombre}</b> },
              { titulo: 'Programa', render: p => mock.programas.find(x => x.id === p.programaId)?.nombre ?? '—' },
              { titulo: 'Nivel final', render: p => p.nivel },
            ]} />
          </Card>
        </BentoItem>
        <small style={{ opacity: 0.6 }}>{egresados} de {mock.participantes.length} alumnos han egresado hasta hoy.</small>
      </>
    );
  }

  // alumnos (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="lg"><InsightsCard rol={rol} /></BentoItem>
      <BentoItem size="lg">
        <Card titulo="Reconocimientos recientes" flush>
          <DataTable keyOf={e => e.id} vacio="Sin evaluaciones destacadas." filas={mock.evaluaciones.filter(e => e.calificacion >= 90)} columnas={[
            { titulo: 'Alumno', render: e => <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Award size={14} /><b>{mock.participantes.find(p => p.id === e.participanteId)?.nombre}</b></div> },
            { titulo: 'Calificación', derecha: true, render: e => String(e.calificacion) },
          ]} />
        </Card>
      </BentoItem>
      <BentoItem size="full">
        <Card titulo="Alumnos" flush>
          <DataTable keyOf={p => p.id} filas={mock.participantes} columnas={[
            { titulo: 'Alumno', render: p => <b>{p.nombre}</b> },
            { titulo: 'Cliente', render: p => mock.clientes.find(c => c.id === p.clienteId)?.nombre ?? '—' },
            { titulo: 'Programa', render: p => mock.programas.find(x => x.id === p.programaId)?.nombre ?? '—' },
            { titulo: 'Nivel', render: p => p.nivel },
            { titulo: 'Asistencia', derecha: true, render: p => `${p.asistenciaPct}%` },
            { titulo: 'Estatus', render: p => <Etiqueta tono={p.estatus === 'Activo' ? 'ok' : p.estatus === 'Baja' ? 'alerta' : 'pend'}>{p.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
