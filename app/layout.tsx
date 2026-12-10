/* Feito por Michel Brotherhood */
import '@fontsource/exo-2/400.css';
import '@fontsource/cabin/400.css';
import './globals.css';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Assessor de propostas · Behood',
  description: 'Cole o briefing e receba a proposta comercial montada.',
  authors: [{ name: 'Michel Brotherhood' }],
  creator: 'Michel Brotherhood',
  // ferramenta interna e propostas com dados de cliente: nada disso deve ser indexado
  robots: { index: false, follow: false },
  icons: { icon: '/assets/logo-128.webp' },
};

export const viewport: Viewport = { themeColor: '#02060b', colorScheme: 'dark' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
