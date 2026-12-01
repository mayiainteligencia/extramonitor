import { useState } from 'react';
import { Lightbulb, Palette, Plus, ShieldCheck } from 'lucide-react';
import { fmtMXNCorto } from '../../domain/comun/formato';
import { LABEL_AUTORIZACION, NIVEL_AUTORIZACION } from '../../domain/planeacion/metricas';
import { crearPropuesta, getBitacora, listaVersiones, mock, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { BarList } from '../../ui/charts/charts';
import { Aviso, Boton, Card, DataTable, Etiqueta, useToast } from '../../ui/widgets';
import { GuardarVersionModal } from './compartido/GuardarVersionModal';
import { LineaTiempo } from './compartido/LineaTiempo';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function LaboratorioDisenoVista({ subId }: VistaProps) {
  const o = useOverrides();
  const toast = useToast();
  const [modal, setModal] = useState(false);
  const conCosto = mock.modelos.filter(m => m.precioVenta > 0);
  const [modeloA, setModeloA] = useState(conCosto[0]?.id);
  const [modeloB, setModeloB] = useState(conCosto[1]?.id ?? conCosto[0]?.id);
  const enConcepto = mock.modelos.filter(m => m.estadoDesarrollo === 'Concepto' || m.estadoDesarrollo === 'Desarrollo');

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'En concepto/desarrollo', valor: String(enConcepto.length), icono: <Lightbulb size={20} /> },
      { etiqueta: 'En costeo/validación', valor: String(mock.modelos.filter(m => m.estadoDesarrollo === 'Costeo' || m.estadoDesarrollo === 'Validado').length) },
      { etiqueta: 'En catálogo', valor: String(mock.modelos.filter(m => m.estadoDesarrollo === 'Catálogo').length), icono: <ShieldCheck size={20} /> },
      { etiqueta: 'Colecciones activas', valor: String(mock.colecciones.length), icono: <Palette size={20} /> },
    ]} />
  );

  if (subId === 'variaciones') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Variaciones (talla / color) por modelo" flush>
          <DataTable keyOf={v => v.id} filas={mock.variantes} columnas={[
            { titulo: 'Modelo', render: v => <b>{mock.modelos.find(m => m.id === v.modeloId)?.nombre ?? v.modeloId}</b> },
            { titulo: 'Talla', render: v => v.talla },
            { titulo: 'Color', render: v => v.color },
            { titulo: 'SKU', render: v => v.sku },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'tendencias') {
    const acc: Record<string, number> = {};
    mock.modelos.forEach(m => { acc[m.categoria] = (acc[m.categoria] ?? 0) + 1; });
    const items = Object.entries(acc).sort((a, b) => b[1] - a[1]).map(([label, valor]) => ({ label, valor }));
    return (
      <>
        {cabecera}
        <BentoItem size="strip"><Aviso tipo="info">Referencias y tendencias son benchmark de mercado para inspirar diseño — nunca se copian diseños o marcas de terceros.</Aviso></BentoItem>
        <BentoItem size="full"><Card titulo="Concentración por categoría"><BarList items={items} formato={v => `${v}`} /></Card></BentoItem>
      </>
    );
  }

  if (subId === 'comparaciones') {
    const ma = mock.modelos.find(m => m.id === modeloA), mb = mock.modelos.find(m => m.id === modeloB);
    const filas = ['costoMaterial', 'costoManoObra', 'costoEmpaqueLogistica', 'precioVenta'] as const;
    const etiquetas: Record<typeof filas[number], string> = { costoMaterial: 'Costo material', costoManoObra: 'Mano de obra', costoEmpaqueLogistica: 'Empaque/logística', precioVenta: 'Precio de venta' };
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Comparador de modelos" derecha={<>
            <select className="sel" value={modeloA} onChange={e => setModeloA(e.target.value)} aria-label="Modelo A">{conCosto.map(m => <option key={m.id} value={m.id}>{m.nombre}</option>)}</select>
            <select className="sel" value={modeloB} onChange={e => setModeloB(e.target.value)} aria-label="Modelo B">{conCosto.map(m => <option key={m.id} value={m.id}>{m.nombre}</option>)}</select>
          </>} flush>
            {ma && mb && (
              <DataTable keyOf={f => f} filas={[...filas]} columnas={[
                { titulo: 'Concepto', render: f => <b>{etiquetas[f]}</b> },
                { titulo: ma.nombre, derecha: true, render: f => fmtMXNCorto(ma[f]) },
                { titulo: mb.nombre, derecha: true, render: f => fmtMXNCorto(mb[f]) },
              ]} />
            )}
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'versiones-aprobaciones') {
    const versiones = listaVersiones(o);
    const nivel = NIVEL_AUTORIZACION.aprobacion_diseno;
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="alerta">Toda versión requiere validación técnica y aprobación humana antes de pasar a catálogo. Nivel: <Etiqueta tono={tonoNivel(nivel)}>{LABEL_AUTORIZACION[nivel]}</Etiqueta></Aviso>
        </BentoItem>
        <BentoItem size="xl"><Card titulo="Historial de versiones"><LineaTiempo versiones={versiones} /></Card></BentoItem>
        <BentoItem size="wide">
          <Card titulo="Bitácora de actividad">
            <div className="insights">{getBitacora(o, 20).length === 0 ? <p>Todavía no hay cambios registrados en esta sesión.</p> : getBitacora(o, 20).map(b => <p key={b.id}>{b.mensaje}</p>)}</div>
          </Card>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Versiones" derecha={<Boton onClick={() => setModal(true)}><Plus size={14} /> Nueva versión</Boton>} flush>
            <DataTable keyOf={v => v.id} filas={versiones} columnas={[
              { titulo: 'Versión', render: v => <b>{v.etiqueta}</b> },
              { titulo: 'Motivo', render: v => v.motivo },
              { titulo: 'Autor', render: v => v.autor },
              { titulo: 'Estado', render: v => <Etiqueta tono={v.estado === 'aprobada' ? 'ok' : v.estado === 'rechazada' ? 'alerta' : 'pend'}>{v.estado}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
        {modal && <GuardarVersionModal onCerrar={() => setModal(false)} onGuardar={(etiqueta, motivo) => {
          crearPropuesta({ etiqueta, motivo, monto: 0 });
          toast({ titulo: 'Versión registrada', msg: `${etiqueta} — pendiente de revisión.` });
        }} />}
      </>
    );
  }

  if (subId === 'biblioteca') {
    const catalogo = mock.modelos.filter(m => m.estadoDesarrollo === 'Catálogo');
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Biblioteca autorizada (modelos ya aprobados)" flush>
            <DataTable keyOf={m => m.id} filas={catalogo} columnas={[
              { titulo: 'Modelo', render: m => <b>{m.nombre}</b> },
              { titulo: 'Categoría', render: m => m.categoria },
              { titulo: 'Colección', render: m => mock.colecciones.find(c => c.id === m.coleccionId)?.nombre ?? '—' },
              { titulo: 'Precio', derecha: true, render: m => fmtMXNCorto(m.precioVenta) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  // conceptos (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Conceptos en exploración" flush>
          <DataTable keyOf={m => m.id} vacio="Sin conceptos nuevos por ahora." filas={enConcepto} columnas={[
            { titulo: 'Modelo', render: m => <b>{m.nombre}</b> },
            { titulo: 'Categoría', render: m => m.categoria },
            { titulo: 'Colección', render: m => mock.colecciones.find(c => c.id === m.coleccionId)?.nombre ?? '—' },
            { titulo: 'Estado', render: m => <Etiqueta tono="pend">{m.estadoDesarrollo}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
