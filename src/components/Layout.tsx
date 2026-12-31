import { Outlet } from 'react-router-dom';
import { Header } from './Header';
import { Footer } from './Footer';
import { QuickViewHost } from './QuickViewModal';

export function Layout() {
  return (
    <div className="site">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <Header />
      <main id="main-content" className="site__main">
        <Outlet />
      </main>
      <Footer />
      <QuickViewHost />
    </div>
  );
}
