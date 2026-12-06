import type { ReactNode } from 'react';
import fondo from '../../../assets/fondoLogin.jpeg';
import logo from '../../../assets/logo-tpx-new.svg';
import './AuthLayout.css';

/** Fondo a pantalla completa; el contenido va a la izquierda con la marca arriba.
 * El logo es un trazo negro puro (ya incluye el nombre como wordmark): se muestra dentro de
 * un contenedor blanco redondeado para leerse sobre el fondo oscuro del login. */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="auth" data-theme="oscuro" style={{ backgroundImage: `url(${fondo})` }}>
      <section className="auth__panel">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ background: '#FFFFFF', borderRadius: 12, padding: '14px 18px', width: 'fit-content' }}>
            <img src={logo} alt="TEMAPLAX" style={{ height: 34, display: 'block' }} />
          </div>
          <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--text-muted)' }}>Planeación inteligente y rentabilidad industrial</span>
        </div>
        {children}
      </section>
    </main>
  );
}
