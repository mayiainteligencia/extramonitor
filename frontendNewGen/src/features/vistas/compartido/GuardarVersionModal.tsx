import { useState } from 'react';
import { Boton, Modal, useToast } from '../../../ui/widgets';

/** Modal genérico para registrar un borrador de autorización/decisión — lo usan Cotizador
 * técnico-comercial (revisiones y autorizaciones) y Proyectos e instalación (seguimiento por
 * etapa). La IA no inventa precios ni condiciones contractuales: toda autorización la conserva
 * una persona bajo validación humana especializada. */
export function GuardarVersionModal({ onCerrar, onGuardar }: { onCerrar: () => void; onGuardar: (etiqueta: string, motivo: string) => void }) {
  const [etiqueta, setEtiqueta] = useState('');
  const [motivo, setMotivo] = useState('');
  const toast = useToast();
  const valido = etiqueta.trim() && motivo.trim();
  const guardar = () => {
    if (!valido) return;
    onGuardar(etiqueta.trim(), motivo.trim());
    toast({ titulo: 'Versión guardada', msg: `${etiqueta} quedó pendiente de revisión.` });
    onCerrar();
  };
  return (
    <Modal titulo="Nueva versión" onCerrar={onCerrar}>
      <label className="fld">Etiqueta<input value={etiqueta} onChange={e => setEtiqueta(e.target.value)} placeholder="Autorización de cotización — COT3" autoFocus /></label>
      <label className="fld">Motivo<textarea value={motivo} onChange={e => setMotivo(e.target.value)} placeholder="¿Por qué se hace esta versión?" /></label>
      <Boton onClick={guardar} disabled={!valido}>Guardar versión pendiente</Boton>
    </Modal>
  );
}
