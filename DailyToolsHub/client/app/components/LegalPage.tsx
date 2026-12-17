import type { ReactNode } from "react";

export const CONTACT_EMAIL: string | undefined =
  (import.meta.env.VITE_CONTACT_EMAIL as string | undefined) || "dailytoolshubcontato@gmail.com";
export const CONTACT_FALLBACK_URL = "https://github.com/Ma4rt/DailyToolsHub/issues";
export const LEGAL_UPDATED_AT = "17 de dezembro de 2026";

export function Contact() {
  return CONTACT_EMAIL ? (
    <a href={`mailto:${CONTACT_EMAIL}`} className="text-blue-600 underline">{CONTACT_EMAIL}</a>
  ) : (
    <a href={CONTACT_FALLBACK_URL} className="text-blue-600 underline" target="_blank" rel="noreferrer">
      nossa página de contato no GitHub
    </a>
  );
}

export function LegalPage({ title, children, showUpdated = true }: { title: string; children: ReactNode; showUpdated?: boolean }) {
  return (
    <main className="container mx-auto px-4 py-10 max-w-3xl">
      <h1 className="text-3xl font-bold text-gray-800 mb-2">{title}</h1>
      {showUpdated ? <p className="text-sm text-gray-500 mb-8">Última atualização: {LEGAL_UPDATED_AT}</p> : <div className="mb-6" />}
      <div className="space-y-6 text-gray-700 leading-relaxed [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-gray-800 [&_h2]:mb-2 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-1 [&_a]:text-blue-600 [&_a]:underline">
        {children}
      </div>
    </main>
  );
}
