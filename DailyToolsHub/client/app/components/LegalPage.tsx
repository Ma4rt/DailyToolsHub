import type { ReactNode } from "react";

export const CONTACT_EMAIL: string | undefined =
  (import.meta.env.VITE_CONTACT_EMAIL as string | undefined) || "dailytoolshubcontato@gmail.com";
export const CONTACT_FALLBACK_URL = "https://github.com/Ma4rt/DailyToolsHub/issues";
export const LEGAL_UPDATED_AT = "17 de dezembro de 2026";

export function Contact() {
  return CONTACT_EMAIL ? (
    <a href={`mailto:${CONTACT_EMAIL}`} className="text-accent-text underline underline-offset-2">{CONTACT_EMAIL}</a>
  ) : (
    <a href={CONTACT_FALLBACK_URL} className="text-accent-text underline underline-offset-2" target="_blank" rel="noreferrer">
      nossa página de contato no GitHub
    </a>
  );
}

export function LegalPage({ title, children, showUpdated = true }: { title: string; children: ReactNode; showUpdated?: boolean }) {
  return (
    <main className="container mx-auto max-w-3xl px-4 py-10">
      <h1 className="mb-2 text-3xl font-bold tracking-tight text-fg sm:text-4xl">{title}</h1>
      {showUpdated ? <p className="mb-8 text-sm text-subtle">Última atualização: {LEGAL_UPDATED_AT}</p> : <div className="mb-6" />}
      <div className="space-y-6 leading-relaxed text-muted [&_a]:text-accent-text [&_a]:underline [&_a]:underline-offset-2 [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-fg [&_strong]:text-fg [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6">
        {children}
      </div>
    </main>
  );
}
