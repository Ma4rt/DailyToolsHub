import {
  isRouteErrorResponse,
  Link,
  Links,
  Meta,
  NavLink,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";

import type { Route } from "./+types/root";
import "./app.css";

export const meta: Route.MetaFunction = () => [{ title: "DailyToolsHub" }];

export const links: Route.LinksFunction = () => [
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

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body className="min-h-screen flex flex-col">
        <Header />
        <div className="flex-1">{children}</div>
        <footer className="text-center text-xs text-gray-500 py-4 bg-white border-t">
          DailyToolsHub · ferramentas gratuitas e de código aberto
        </footer>
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

const NAV = [
  { to: "/converter", label: "Documentos", icon: "📄" },
  { to: "/video-converter", label: "Vídeo → Áudio", icon: "🎬" },
  { to: "/video-download", label: "Baixar vídeos", icon: "📥" },
  { to: "/utilities", label: "Utilidades", icon: "🔧" },
];

function Header() {
  return (
    <header className="bg-white border-b shadow-sm sticky top-0 z-10">
      <nav className="container mx-auto px-4 py-3 flex flex-wrap items-center gap-x-6 gap-y-2">
        <Link to="/" className="font-bold text-lg text-gray-800 flex items-center gap-2">
          <span aria-hidden>🛠️</span> DailyToolsHub
        </Link>
        <div className="flex flex-wrap gap-1 text-sm">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `px-3 py-1.5 rounded-full transition-colors ${
                  isActive ? "bg-gray-900 text-white" : "text-gray-700 hover:bg-gray-100"
                }`
              }
            >
              <span aria-hidden>{item.icon}</span> {item.label}
            </NavLink>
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
