import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Send, X } from 'lucide-react';
import { consultasPermitidas, type ResultadoConsulta } from '../../application/asistente/catalogoConsultas';
import { consultar, explicar, proponerWidgets, type WidgetsRespuesta } from '../../application/asistente/responderPregunta';
import { sePuedeGraficar, widgetsPorDefecto, type Widget } from '../../application/asistente/widgets';
import { responder } from '../../domain/asistente/responder';
import type { Rol } from '../../domain/auth/types';
import type { Destino } from '../../domain/navegacion/secciones';
import { clienteIA, type EntradaConversacion } from '../../infrastructure/ia/clienteIA';
import { BrainCanvas } from '../../ui/widgets/BrainCanvas';
import { useDictado } from '../../ui/hooks/useDictado';
import { WidgetsDeRespuesta } from './WidgetsDeRespuesta';
import './MayiaChat.css';

/** `widgets` es null mientras el modelo los diseña. */
interface Mensaje { id: number; rol: 'user' | 'assistant'; texto: string; resultado?: ResultadoConsulta; nota?: string; widgets?: Widget[] | null; explicacion?: string }

let siguienteId = 0;
const mensaje = (m: Omit<Mensaje, 'id'>): Mensaje => ({ ...m, id: siguienteId++ });
interface Props { rol: Rol; abierto: boolean; onCerrar: () => void; secciones: Destino[]; onNavegar: (id: string) => void; acento: string; nombre?: string }

const FILAS_VISIBLES = 10;
const etiqueta = (k: string) => k.replace(/_/g, ' ');

const PALABRA_ENVIO = /\b(mayia|enviar|envía|manda)\b/gi;

/** Asistente a pantalla completa: núcleo animado al centro, hilo de texto y barra de entrada. */
export function MayiaChat({ rol, abierto, onCerrar, secciones, onNavegar, acento, nombre = 'MAYIA' }: Props) {
  const saludo = `Soy ${nombre}. Pregúntame por los datos de la demo o dime «ve a ${secciones[0]?.titulo ?? 'inicio'}».`;
  const [mensajes, setMensajes] = useState<Mensaje[]>(() => [mensaje({ rol: 'assistant', texto: saludo })]);
  const [input, setInput] = useState('');
  const [consultando, setConsultando] = useState(false);
  // Respuestas anteriores con sus widgets y tabla desplegados; la última siempre los muestra.
  const [desplegadas, setDesplegadas] = useState<Set<number>>(new Set());
  const preguntaRef = useRef<HTMLDivElement>(null);
  const [registrando, setRegistrando] = useState(false);

  const enviar = async (entrada: string) => {
    const texto = entrada.trim().slice(0, 500);
    if (!texto || consultando) return;
    const r = responder(texto, secciones);
    setInput('');
    if (r.irA) { onNavegar(r.irA); onCerrar(); return; }
    setMensajes(m => [...m, mensaje({ rol: 'user', texto })]);
    setConsultando(true);
    const inicio = performance.now();
    const seg = (desde: number) => Math.round((performance.now() - desde) / 100) / 10;
    let registro: EntradaConversacion | null = null;
    try {
      const { resultado, modoBasico, termino } = await consultar(texto, rol);
      registro = {
        rol, pregunta: texto, modo: modoBasico ? 'basico' : 'ia', consulta: resultado?.id ?? null, termino: termino.slice(0, 120),
        resumen: resultado?.resumen.slice(0, 1000) ?? null, total: resultado?.total ?? null, sinCoincidencia: resultado?.sinCoincidencia ?? false,
        comentario: null, descartados: [], segundos: { consulta: seg(inicio), widgets: null, comentario: null },
      };
      if (!resultado) {
        const ejemplos = consultasPermitidas(rol).slice(0, 3).map(c => `«${c.ejemplo}»`).join(', ');
        setMensajes(m => [...m, mensaje({ rol: 'assistant', texto: ejemplos ? `Eso no está entre las consultas que puedo hacer con tu perfil. Prueba con ${ejemplos}.` : r.texto })]);
        return;
      }
      // Primero los datos calculados; los widgets y la explicación llegan después y no los sustituyen.
      const base = mensaje({
        rol: 'assistant', texto: resultado.resumen, resultado, nota: modoBasico ? 'Modo básico: modelo de IA no disponible' : undefined,
        widgets: modoBasico ? widgetsPorDefecto(resultado) : sePuedeGraficar(resultado) ? null : [],
      });
      const completar = (cambio: Partial<Mensaje>) => setMensajes(m => m.map(x => (x.id === base.id ? { ...x, ...cambio } : x)));
      setMensajes(m => [...m, base]);
      if (modoBasico) return;
      const inicioWidgets = performance.now();
      // Un error aquí no debe dejar la respuesta esperando: se queda con su resumen y su tabla.
      const diseno = await proponerWidgets(texto, resultado).catch((e): WidgetsRespuesta => { console.error('[MAYIA] Widgets:', e); return { widgets: [], origen: 'defecto', propuestas: [] }; });
      completar({ widgets: diseno.widgets });
      registro.widgets = { origen: diseno.origen, propuestas: diseno.propuestas };
      registro.segundos.widgets = seg(inicioWidgets);
      const inicioComentario = performance.now();
      const explicacion = await explicar(texto, resultado, undefined, registro.descartados);
      registro.comentario = explicacion;
      registro.segundos.comentario = seg(inicioComentario);
      if (explicacion) completar({ explicacion });
    } finally {
      setConsultando(false);
      if (registro) void clienteIA.registrar(registro).then(guardado => { if (guardado) setRegistrando(true); });
    }
  };

  const dictado = useDictado((texto, esFinal) => {
    if (esFinal && PALABRA_ENVIO.test(texto)) {
      PALABRA_ENVIO.lastIndex = 0;
      dictado.detener();
      void enviar(texto.replace(PALABRA_ENVIO, '').trim());
      return;
    }
    PALABRA_ENVIO.lastIndex = 0;
    setInput(texto);
  });

  useEffect(() => {
    if (!abierto) { dictado.detener(); return; }
    // El micrófono no se enciende solo: el dictado del navegador puede enviar el audio a un servicio externo.
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') onCerrar(); };
    window.addEventListener('keydown', tecla);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', tecla); document.body.style.overflow = prev; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto]);

  // Se avisa en pantalla cuando las preguntas quedan guardadas en el registro local.
  useEffect(() => { if (abierto) void clienteIA.estado().then(e => setRegistrando(Boolean(e.registro))); }, [abierto]);

  // Se sube a la última pregunta, no al final: con widgets y tabla, el final dejaría fuera la respuesta.
  useEffect(() => { preguntaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, [mensajes.length]);

  if (!abierto) return null;
  const ultimaPregunta = mensajes.filter(m => m.rol === 'user').at(-1)?.id;
  const estado = dictado.escuchando ? 'Escuchando…' : consultando ? 'Consultando…' : 'Datos de muestra';

  return (
    <div className={`mayia ${mensajes.length > 1 ? 'is-activa' : ''}`} role="dialog" aria-modal="true" aria-label={`Asistente ${nombre}`} onClick={e => { if (e.target === e.currentTarget) onCerrar(); }}>
      <button className="mayia__close" aria-label="Cerrar asistente" onClick={onCerrar}><X size={20} /></button>

      <div className="mayia__core">
        <div className={`mayia__halo ${dictado.escuchando ? 'is-on' : ''}`} style={{ background: `radial-gradient(circle, ${acento}66 0%, transparent 70%)` }} />
        <div className="mayia__brain"><BrainCanvas accent={acento} height={260} nodes={300} /></div>
        <div className="mayia__name">{nombre}</div>
        <div className="mayia__state"><span className={`mayia__dot ${dictado.escuchando ? 'is-on' : ''}`} />{estado}</div>
      </div>

      <div className="mayia__thread">
        {mensajes.map((m, i) => {
          const ultimo = i === mensajes.length - 1;
          const abierta = ultimo || desplegadas.has(m.id);
          return (
            <div key={m.id} ref={m.id === ultimaPregunta ? preguntaRef : undefined} className={`mayia__msg ${m.rol === 'user' ? 'is-user' : ''} ${ultimo ? 'is-last' : ''}`}>
              {m.rol === 'user' && <small>Tú</small>}
              <p>{m.texto}</p>
              {m.nota && <span className="mayia__nota">{m.nota}</span>}
              {abierta && m.widgets === null && <div className="mayia__espera" role="status">Preparando los widgets…</div>}
              {abierta && m.widgets && m.widgets.length > 0 && <WidgetsDeRespuesta widgets={m.widgets} />}
              {m.explicacion && <p className="mayia__explica"><b>Comentario de la IA:</b> {m.explicacion}</p>}
              {m.resultado && m.resultado.filas.length > 0 && (abierta ? (
                <div className="mayia__datos">
                  <div className="mayia__tabla">
                    <table>
                      <thead><tr>{Object.keys(m.resultado.filas[0]).map(k => <th key={k}>{etiqueta(k)}</th>)}</tr></thead>
                      <tbody>
                        {m.resultado.filas.slice(0, FILAS_VISIBLES).map((f, j) => (
                          <tr key={j}>{Object.values(f).map((v, k) => <td key={k}>{v}</td>)}</tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <button type="button" onClick={() => { onNavegar(m.resultado!.destino); onCerrar(); }}>
                    {m.resultado.total > FILAS_VISIBLES ? `Mostrando ${FILAS_VISIBLES} de ${m.resultado.total} · Ver sección` : 'Ver sección'}
                  </button>
                </div>
              ) : (
                <button type="button" className="mayia__ver" onClick={() => setDesplegadas(d => new Set(d).add(m.id))}>{m.widgets?.length ? 'Ver widgets y tabla' : 'Ver tabla'} ({m.resultado.total})</button>
              ))}
            </div>
          );
        })}
      </div>

      <div className="mayia__bar">
        <button
          className={`mayia__btn ${dictado.escuchando ? 'is-rec' : ''}`}
          style={dictado.escuchando ? undefined : { background: acento }}
          aria-label={dictado.escuchando ? 'Detener dictado' : 'Hablar'}
          disabled={!dictado.soportado}
          title={dictado.soportado ? undefined : 'Tu navegador no soporta voz. Usa Chrome o Edge.'}
          onClick={() => (dictado.escuchando ? dictado.detener() : dictado.iniciar())}
        >
          {dictado.escuchando ? <MicOff size={20} /> : <Mic size={20} />}
        </button>
        <input
          autoFocus value={input} onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && void enviar(input)}
          placeholder={dictado.escuchando ? 'Escuchando… di «MAYIA» para enviar' : 'Escribe o habla…'}
        />
        <button className="mayia__btn mayia__send" style={input.trim() ? { background: acento } : undefined} disabled={!input.trim() || consultando} aria-label="Enviar" onClick={() => void enviar(input)}>
          <Send size={19} />
        </button>
      </div>
      <p className="mayia__hint">Esc para cerrar · Las cifras salen del sistema, no de la IA · El dictado por voz requiere internet{registrando ? ' · Las preguntas se guardan en esta PC' : ''}</p>
    </div>
  );
}
