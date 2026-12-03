import { createContext, useCallback, useContext, useMemo, useState, type ButtonHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react';
import { AlertTriangle, ArrowDownRight, ArrowUpRight, CheckCircle, ChevronLeft, ChevronRight, Info, X } from 'lucide-react';
import './cards.css';

/** Tarjeta de dashboard: título en mayúsculas, acciones a la derecha y cuerpo que hace scroll dentro de la celda bento. */
export function Card({ titulo, derecha, children, flush }: { titulo?: string; derecha?: ReactNode; children?: ReactNode; flush?: boolean }) {
  return (
    <section className="card">
      {(titulo || derecha) && (
        <header className="card__head">
          <h3 className="card__title">{titulo}</h3>
          {derecha && <div className="card__right">{derecha}</div>}
        </header>
      )}
      <div className={`card__body ${flush ? 'is-flush' : ''}`}>{children}</div>
    </section>
  );
}

export function KpiCard({ etiqueta, valor, delta, subir, sub, icono }: { etiqueta: string; valor: string; delta?: string; subir?: boolean; sub?: string; icono?: ReactNode }) {
  return (
    <section className="kpi">
      <div className="kpi__main">
        <span className="kpi__lbl">{etiqueta}</span>
        <strong className="kpi__val">{valor}</strong>
        <span className="kpi__sub">
          {delta && <span className={`kpi__delta ${subir ? 'is-up' : ''}`}>{subir ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}{delta}</span>}
          {sub}
        </span>
      </div>
      {icono && <span className="kpi__icon">{icono}</span>}
    </section>
  );
}

export function Tabs({ items, activo, onChange }: { items: { id: string; titulo: string }[]; activo: string; onChange: (id: string) => void }) {
  return (
    <nav className="tabs" aria-label="Subsecciones">
      {items.map(i => (
        <button key={i.id} className={`tabs__item ${i.id === activo ? 'is-active' : ''}`} aria-current={i.id === activo ? 'page' : undefined} onClick={() => onChange(i.id)}>{i.titulo}</button>
      ))}
    </nav>
  );
}

export interface Columna<T> { titulo: string; render: (fila: T) => ReactNode; derecha?: boolean }

// ponytail: paginación simple (sin librería) en vez de virtualización — de sobra para
// las cientos de filas de actividades/horas de una oficina; si crece a miles, subir a
// una lista virtualizada (react-window) sin tocar la API de este componente.
const TAM_PAGINA = 15;

export function DataTable<T>({ columnas, filas, keyOf, vacio = 'Sin datos.' }: { columnas: Columna<T>[]; filas: T[]; keyOf: (f: T) => string; vacio?: string }) {
  const [pagina, setPagina] = useState(0);
  const totalPaginas = Math.max(1, Math.ceil(filas.length / TAM_PAGINA));
  const paginaActual = Math.min(pagina, totalPaginas - 1);
  const visibles = useMemo(
    () => filas.length > TAM_PAGINA ? filas.slice(paginaActual * TAM_PAGINA, paginaActual * TAM_PAGINA + TAM_PAGINA) : filas,
    [filas, paginaActual],
  );
  return (
    <div className="tbl-wrap">
      <table className="tbl">
        <thead><tr>{columnas.map((c, i) => <th key={i} className={c.derecha ? 'r' : ''}>{c.titulo}</th>)}</tr></thead>
        <tbody>
          {visibles.map(f => <tr key={keyOf(f)}>{columnas.map((c, i) => <td key={i} className={c.derecha ? 'r' : ''}>{c.render(f)}</td>)}</tr>)}
          {filas.length === 0 && <tr><td colSpan={columnas.length} className="tbl__empty">{vacio}</td></tr>}
        </tbody>
      </table>
      {filas.length > TAM_PAGINA && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 10, padding: '10px 4px 0', fontSize: 12.5, color: 'var(--text-muted)' }}>
          <span>{paginaActual * TAM_PAGINA + 1}–{Math.min(filas.length, (paginaActual + 1) * TAM_PAGINA)} de {filas.length}</span>
          <button type="button" className="btn btn--borde" style={{ padding: '4px 8px' }} disabled={paginaActual === 0} aria-label="Página anterior" onClick={() => setPagina(p => Math.max(0, p - 1))}>
            <ChevronLeft size={14} />
          </button>
          <button type="button" className="btn btn--borde" style={{ padding: '4px 8px' }} disabled={paginaActual >= totalPaginas - 1} aria-label="Página siguiente" onClick={() => setPagina(p => Math.min(totalPaginas - 1, p + 1))}>
            <ChevronRight size={14} />
          </button>
        </div>
      )}
    </div>
  );
}

export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={`sel ${p.className ?? ''}`} />;

export const Etiqueta = ({ children, tono }: { children: ReactNode; tono?: 'real' | 'importado' | 'simulado' | 'declarado' | 'ok' | 'alerta' | 'pend' }) => (
  <span className={`tag tag--${tono ?? 'simulado'}`}>{children}</span>
);

export const Aviso = ({ children, tipo = 'info' }: { children: ReactNode; tipo?: 'info' | 'alerta' | 'ok' }) => (
  <div className={`aviso aviso--${tipo}`}>{tipo === 'alerta' ? <AlertTriangle size={16} /> : tipo === 'ok' ? <CheckCircle size={16} /> : <Info size={16} />}<span>{children}</span></div>
);

export const Boton = ({ variante = 'solido', ...rest }: { variante?: 'solido' | 'borde' | 'peligro' } & ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button type="button" {...rest} className={`btn btn--${variante} ${rest.className ?? ''}`} />
);

export function Modal({ titulo, onCerrar, children }: { titulo: string; onCerrar: () => void; children: ReactNode }) {
  return (
    <div className="modal" onClick={onCerrar}>
      <div className="modal__box" role="dialog" aria-modal="true" aria-label={titulo} onClick={e => e.stopPropagation()}>
        <header><h3>{titulo}</h3><button aria-label="Cerrar" onClick={onCerrar}><X size={18} /></button></header>
        <div className="modal__body">{children}</div>
      </div>
    </div>
  );
}

// ── Toasts ──
interface ToastMsg { id: number; titulo: string; msg?: string }
const ToastCtx = createContext<(t: Omit<ToastMsg, 'id'>) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [lista, setLista] = useState<ToastMsg[]>([]);
  const push = useCallback((t: Omit<ToastMsg, 'id'>) => {
    const id = Date.now() + Math.random();
    setLista(l => [...l, { ...t, id }]);
    setTimeout(() => setLista(l => l.filter(x => x.id !== id)), 3500);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" aria-live="polite">{lista.map(t => <div key={t.id} className="toast"><b>{t.titulo}</b>{t.msg && <span>{t.msg}</span>}</div>)}</div>
    </ToastCtx.Provider>
  );
}
