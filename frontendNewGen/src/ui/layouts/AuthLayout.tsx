import type { ReactNode } from 'react';
import fondo from '../../../assets/fondoLogin.jpeg';
import './AuthLayout.css';

/** Fondo a pantalla completa; el contenido va a la izquierda con la marca en texto arriba.
 * NGómez 4.0 no tiene logo: se usa el nombre como wordmark, con "4.0" en el color de acento. */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="auth" data-theme="oscuro" style={{ backgroundImage: `url(${fondo})` }}>
      <section className="auth__panel">
        <span style={{ fontFamily: 'var(--font-title)', fontSize: 22, fontWeight: 600, color: '#FFFFFF' }}>
          NGómez <span style={{ color: 'var(--accent)' }}>4.0</span>
        </span>
        {children}
      </section>
    </main>
  );
}
