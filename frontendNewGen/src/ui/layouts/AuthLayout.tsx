import type { ReactNode } from 'react';
import fondo from '../../../assets/fondoLogin.jpeg';
import './AuthLayout.css';

/** Fondo a pantalla completa; el contenido va a la izquierda con la marca arriba.
 * RACKINSA no tiene logo: el nombre se renderiza como texto, más grande que en el sidebar, con el subtítulo debajo. */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="auth" data-theme="oscuro" style={{ backgroundImage: `url(${fondo})` }}>
      <section className="auth__panel">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span style={{ fontFamily: 'var(--font-title)', fontSize: 30, fontWeight: 800, letterSpacing: '0.08em', color: '#FFFFFF' }}>RACKINSA</span>
          <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--text-muted)' }}>Soluciones de almacenamiento industrial</span>
        </div>
        {children}
      </section>
    </main>
  );
}
