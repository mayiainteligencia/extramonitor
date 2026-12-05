import type { ReactNode } from 'react';
import fondo from '../../../assets/fondoLogin.jpeg';
import logo from '../../../assets/Basculas_Precicell_logo.png';
import './AuthLayout.css';

/** Fondo a pantalla completa; el contenido va a la izquierda con el logo centrado arriba. */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="auth" data-theme="oscuro" style={{ backgroundImage: `url(${fondo})` }}>
      <section className="auth__panel">
        {/* El logo incluye negro sobre fondo transparente — contenedor blanco redondeado para que contraste contra el fondo oscuro. */}
        <span style={{ background: '#FFFFFF', borderRadius: 16, padding: '10px 16px', display: 'inline-flex' }}>
          <img className="auth__logo" src={logo} alt="Básculas Precicell" style={{ margin: 0 }} />
        </span>
        {children}
      </section>
    </main>
  );
}
