import {
  isRouteErrorResponse,
  Link,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";

import type { Route } from "./+types/root";
import "./app.css";
import { CATEGORIES } from "./tools/registry";
import { ADSENSE_CLIENT, ADSENSE_ENABLED } from "./monetization/config";

export const meta: Route.MetaFunction = () => [{ title: "DailyToolsHub" }];

export const links: Route.LinksFunction = () => [
  // Ícone do site (aba do navegador e resultados do Google; o Google pede no mínimo 48x48)
  { rel: "icon", href: "/favicon.ico", sizes: "48x48" },
  { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
  { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
  { rel: "manifest", href: "/site.webmanifest" },
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  {
    rel: "preconnect",
    href: "https://fonts.gstatic.com",
    crossOrigin: "anonymous",
  },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&display=swap",
  },
];

/** Exibido só se uma página não tiver sido gerada no build (não deve acontecer). */
export function HydrateFallback() {
  return <main className="container mx-auto px-4 py-16 text-center text-gray-500">Carregando...</main>;
}

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
        {ADSENSE_ENABLED && (
          <>
            <meta name="google-adsense-account" content={ADSENSE_CLIENT} />
            <script
              async
              src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
              crossOrigin="anonymous"
            />
          </>
        )}
      </head>
      <body className="min-h-screen flex flex-col">
        <Header />
        <div className="flex-1">{children}</div>
        <footer className="text-center text-sm text-gray-500 py-6 px-4 bg-white border-t flex flex-wrap justify-center gap-x-4 gap-y-2">
          <span>© {new Date().getFullYear()} DailyToolsHub · ferramentas gratuitas</span>
          <Link to="/sobre" className="hover:underline">Sobre</Link>
          <Link to="/contato" className="hover:underline">Contato</Link>
          <Link to="/privacidade" className="hover:underline">Privacidade</Link>
          <Link to="/termos" className="hover:underline">Termos de uso</Link>
        </footer>
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}


function Header() {
  return (
    <header className="bg-white border-b shadow-sm sm:sticky top-0 z-10">
      <nav className="container mx-auto px-4 py-3 flex flex-wrap items-center gap-x-6 gap-y-2">
        <Link to="/" className="font-bold text-lg text-gray-800 flex items-center gap-2">
          <img src="/favicon.svg" alt="" width={28} height={28} className="w-7 h-7" /> DailyToolsHub
        </Link>
        <div className="flex gap-1 text-sm overflow-x-auto whitespace-nowrap w-full sm:w-auto pb-1 sm:pb-0">
          {CATEGORIES.map((c) => (
            <Link
              key={c.key}
              to={`/#${c.key}`}
              className="px-3 py-1.5 rounded-full text-gray-700 hover:bg-gray-100 transition-colors"
            >
              <span aria-hidden>{c.icon}</span> {c.label}
            </Link>
          ))}
        </div>
      </nav>
    </header>
  );
}

export default function App() {
  return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let message = "Ops!";
  let details = "Ocorreu um erro inesperado.";
  let stack: string | undefined;

  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? "404" : "Erro";
    details =
      error.status === 404
        ? "A página que você procura não existe."
        : error.statusText || details;
  } else if (import.meta.env.DEV && error && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  return (
    <main className="pt-16 p-4 container mx-auto">
      <h1 className="text-3xl font-bold mb-2">{message}</h1>
      <p className="mb-4">{details}</p>
      <Link to="/" className="text-blue-600 underline">Voltar para o início</Link>
      {stack && (
        <pre className="w-full p-4 overflow-x-auto">
          <code>{stack}</code>
        </pre>
      )}
    </main>
  );
}
