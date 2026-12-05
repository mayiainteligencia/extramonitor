import type { ReactNode } from 'react';
import fondo from '../../../assets/fondoLogin.jpeg';
import logo from '../../../assets/proaviGuanajuatoLogo.png';
import './AuthLayout.css';

/** Fondo a pantalla completa; el contenido va a la izquierda con el logo centrado arriba. */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="auth" data-theme="oscuro" style={{ backgroundImage: `url(${fondo})` }}>
      <section className="auth__panel">
        {/* El logo está diseñado para fondo negro — contenedor negro redondeado, sin recolorear ni deformar. */}
        <span style={{ background: '#000000', borderRadius: 16, padding: '10px 16px', display: 'inline-flex' }}>
          <img className="auth__logo" src={logo} alt="PROAVI" style={{ margin: 0, objectFit: 'contain' }} />
        </span>
        {children}
      </section>
    </main>
  );
}
