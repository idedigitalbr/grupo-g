import type { ReactNode } from 'react';

export const metadata = { title: 'Grupo G+ API', description: 'API, login e documentação do Grupo G+' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body style={{ fontFamily: 'system-ui, sans-serif', background: '#F7E7CC', color: '#1a1408', margin: 0, padding: '48px 24px' }}>
        <main style={{ maxWidth: 720, margin: '0 auto' }}>{children}</main>
      </body>
    </html>
  );
}
