import { useEffect, useState } from 'react';
import { Camera, PackageSearch } from 'lucide-react';
import { buscarPiezas } from '../../application/cotizador/buscarPiezas';
import { catalogoVisual } from '../../application/planeacion/consultas';
import { fmt, fmtMXNExacto } from '../../domain/comun/formato';
import { calcularImportes } from '../../domain/planeacion/cotizacion';
import type { Producto } from '../../domain/planeacion/types';
import { clienteIA, type EstadoIA } from '../../infrastructure/ia/clienteIA';
import { crearCotizacionBorrador, mock, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Boton, Card, Select, useToast } from '../../ui/widgets';
import './IdentificacionAsistida.css';

const TIPOS = ['image/jpeg', 'image/png', 'image/webp'];
interface Busqueda { origen: 'foto' | 'descripcion'; codigos: string[]; modoBasico: boolean }

/** Foto o descripción → candidatas del catálogo → una persona elige y revisa → borrador. */
export function IdentificacionAsistida({ onNavegar }: { onNavegar: (destino: string) => void }) {
  const o = useOverrides();
  const toast = useToast();
  const catalogo = catalogoVisual(o);
  const [ia, setIa] = useState<EstadoIA | null>(null);
  const [descripcion, setDescripcion] = useState('');
  const [foto, setFoto] = useState<{ archivo: File; url: string } | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [error, setError] = useState('');
  const [busqueda, setBusqueda] = useState<Busqueda | null>(null);
  const [elegida, setElegida] = useState<string | null>(null);
  const [clienteId, setClienteId] = useState('');
  const [cantidad, setCantidad] = useState('1');
  const [revisada, setRevisada] = useState(false);

  useEffect(() => { void clienteIA.estado().then(setIa); }, []);
  useEffect(() => () => { if (foto) URL.revokeObjectURL(foto.url); }, [foto]);

  const limpiar = () => { setError(''); setBusqueda(null); setElegida(null); setRevisada(false); };
  const elegirFoto = (f?: File) => {
    if (!f) return;
    limpiar();
    if (!TIPOS.includes(f.type)) { setFoto(null); setError('Usa una foto JPG, PNG o WebP.'); return; }
    if (f.size > 8 * 1024 * 1024) { setFoto(null); setError('La foto pesa más de 8 MB.'); return; }
    setFoto({ archivo: f, url: URL.createObjectURL(f) });
  };

  const buscar = async (origen: Busqueda['origen']) => {
    limpiar();
    setBuscando(true);
    try {
      if (origen === 'foto' && foto) {
        const r = await clienteIA.identificar(foto.archivo);
        setBusqueda({ origen, codigos: r.candidatos.map(c => c.codigo), modoBasico: false });
      } else {
        const extraida = await clienteIA.extraerPieza(descripcion.trim().slice(0, 500), [...new Set(catalogo.map(p => p.familia))]);
        setBusqueda({ origen, codigos: buscarPiezas(catalogo, descripcion, extraida).map(c => c.producto.codigo), modoBasico: !extraida });
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBuscando(false);
    }
  };

  const candidatas = (busqueda?.codigos ?? []).map(c => catalogo.find(p => p.codigo === c && p.activo)).filter((p): p is Producto => !!p);
  const pieza = candidatas.find(p => p.codigo === elegida);
  const cant = Number(cantidad);
  const cantidadValida = Number.isInteger(cant) && cant >= 1;
  const importes = pieza && cantidadValida ? calcularImportes(pieza.precio, cant, mock.parametros.ivaPct) : null;

  const crear = () => {
    if (!pieza) return;
    try {
      const c = crearCotizacionBorrador({ productoId: pieza.id, clienteId, cantidad: cant, compatibilidadRevisada: revisada });
      toast({ titulo: `Borrador ${c.id} creado`, msg: 'Revísalo con un responsable antes de marcarlo como enviado.' });
      onNavegar('cotizador:generador-cotizacion');
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <>
      <BentoItem size="full">
        <Card titulo="Identificar pieza por foto o descripción">
          <div className="ident">
            <div className="ident__entrada">
              <textarea className="ident__texto" aria-label="Descripción de la pieza" maxLength={500} value={descripcion} onChange={e => setDescripcion(e.target.value)}
                placeholder="Ej.: filtro de aire para un Toyota 8FGU25" />
              <label className="ident__foto">
                {foto ? <img src={foto.url} alt="Foto por identificar" /> : <span><Camera size={20} /><br />Subir foto</span>}
                <input type="file" accept={TIPOS.join(',')} aria-label="Subir foto de la pieza" onChange={e => { elegirFoto(e.target.files?.[0]); e.target.value = ''; }} />
              </label>
            </div>
            <div className="ident__acciones">
              <Boton disabled={buscando || !descripcion.trim()} onClick={() => void buscar('descripcion')}>Buscar por descripción</Boton>
              <Boton disabled={buscando || !foto || !ia?.imagenes} onClick={() => void buscar('foto')}>Buscar por foto</Boton>
              <span aria-live="polite">
                {buscando ? 'Buscando…' : ia && !ia.imagenes ? 'Búsqueda por foto no disponible: faltan fotos indexadas o el backend.' : ia && !ia.texto ? 'Modelo de texto no disponible: la descripción se busca por palabras.' : ''}
              </span>
            </div>
            {error && <Aviso tipo="alerta">{error}</Aviso>}
            {busqueda && !candidatas.length && (
              <Aviso tipo="alerta">Sin coincidencia clara. {busqueda.origen === 'foto' ? 'Prueba otro ángulo o escribe' : 'Agrega'} la medida, el número de parte o el modelo del equipo.</Aviso>
            )}
            {candidatas.length > 0 && (
              <>
                <p style={{ fontSize: 13 }}>
                  {candidatas.length === 1 ? 'Una pieza posible' : `${candidatas.length} piezas posibles`}, de mayor a menor parecido. Elige la correcta.{busqueda?.modoBasico && ' (Modo básico: búsqueda por palabras)'}
                </p>
                <div className="ident__lista">
                  {candidatas.map(p => (
                    <button key={p.codigo} type="button" aria-pressed={elegida === p.codigo} className={`ident__pieza ${elegida === p.codigo ? 'is-on' : ''}`} onClick={() => { setElegida(p.codigo); setRevisada(false); }}>
                      {ia?.fotos[p.codigo]
                        ? <img src={`/api/ia/fotos/${ia.fotos[p.codigo].split('/').map(encodeURIComponent).join('/')}`} alt="" />
                        : <span className="ident__sinfoto"><PackageSearch size={22} /></span>}
                      <b>{p.nombre}</b>
                      <small>{p.codigo} · {p.aplicacionTecnica}</small>
                      <span>{fmt(p.disponible)} disponibles · {fmtMXNExacto(p.precio)} + IVA</span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </Card>
      </BentoItem>
      {pieza && (
        <BentoItem size="full">
          <Card titulo={`Borrador de cotización · ${pieza.codigo}`}>
            <div className="ident__borrador">
              <label>Cliente
                <Select value={clienteId} onChange={e => setClienteId(e.target.value)}>
                  <option value="">Selecciona…</option>
                  {mock.clientes.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                </Select>
              </label>
              <label>Cantidad
                <input className="sel" type="number" min={1} step={1} style={{ width: 90 }} value={cantidad} onChange={e => setCantidad(e.target.value)} />
              </label>
              {importes && (
                <div className="ident__importes">
                  <span>Subtotal {fmtMXNExacto(importes.subtotal)}</span><span>IVA {fmtMXNExacto(importes.iva)}</span><b>Total {fmtMXNExacto(importes.total)}</b>
                </div>
              )}
              <label className="ident__check">
                <input type="checkbox" checked={revisada} onChange={e => setRevisada(e.target.checked)} />
                Compatibilidad con el equipo revisada por una persona
              </label>
              {cantidadValida && cant > pieza.disponible && <Aviso tipo="alerta">Solo hay {fmt(pieza.disponible)} disponibles. El borrador quedará marcado para revisar inventario.</Aviso>}
              <Boton disabled={!clienteId || !importes || !revisada} onClick={crear}>Crear borrador</Boton>
            </div>
          </Card>
        </BentoItem>
      )}
    </>
  );
}
