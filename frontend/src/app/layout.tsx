import type { Metadata } from 'next';
import { Manrope, Syne } from 'next/font/google';
import './globals.css';

const body = Manrope({
  variable: '--font-body',
  subsets: ['latin'],
  display: 'swap',
});

const display = Syne({
  variable: '--font-display',
  subsets: ['latin'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'LugarCerto',
    template: '%s | LugarCerto',
  },
  description:
    'Plataforma de eventos e ingressos: o lugar certo, na hora certa.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className={`${body.variable} ${display.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}
