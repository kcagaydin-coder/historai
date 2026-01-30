// ./components/Layout modülü
declare module './components/Layout' {
  import React from 'react';
  const Layout: React.FC;
  export default Layout;
}

// ./components/ProtectedRoute modülü
declare module './components/ProtectedRoute' {
  import React from 'react';
  interface ProtectedRouteProps {
    children: React.ReactNode;
  }
  const ProtectedRoute: React.FC<ProtectedRouteProps>;
  export default ProtectedRoute;
}

// Diğer sayfa bileşenleri için tanımlar
declare module './pages/*' {
  import React from 'react';
  const Component: React.FC;
  export default Component;
} 