import { useEffect } from "react";
import { Link, useNavigate } from "react-router";
import { LEGACY_UTILITY_SLUGS } from "../tools/registry";

/**
 * Endereço antigo /utilities?tool=cep. Como o site é estático, o destino (que depende do ?tool=)
 * é resolvido no navegador. Os outros endereços antigos são redirecionados pelo Render (render.yaml).
 */
export function meta() {
  return [{ title: "Redirecionando... | DailyToolsHub" }, { name: "robots", content: "noindex" }];
}

export default function LegacyUtilities() {
  const navigate = useNavigate();
  useEffect(() => {
    const tool = new URLSearchParams(window.location.search).get("tool") ?? "";
    const slug = LEGACY_UTILITY_SLUGS[tool];
    navigate(slug ? `/${slug}` : "/#consultas", { replace: true });
  }, [navigate]);
  return (
    <main className="container mx-auto px-4 py-16 text-center text-gray-600">
      Redirecionando... Se nada acontecer, <Link to="/" className="text-blue-600 underline">volte para a página inicial</Link>.
    </main>
  );
}
