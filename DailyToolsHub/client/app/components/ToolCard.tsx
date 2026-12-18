import { Star } from "lucide-react";
import { Link } from "react-router";
import { toolIcon } from "../tools/icons";
import type { ToolInfo } from "../tools/registry";

/** Quadrado com o ícone da ferramenta, na cor de destaque. */
export function ToolIconTile({ slug, className = "size-11 rounded-xl", iconClass = "size-5" }: { slug: string; className?: string; iconClass?: string }) {
  const Icon = toolIcon(slug);
  return (
    <span
      className={`grid shrink-0 place-items-center bg-accent-soft text-accent-text transition-colors duration-200 group-hover:bg-accent group-hover:text-accent-fg ${className}`}
    >
      <Icon className={iconClass} aria-hidden strokeWidth={1.75} />
    </span>
  );
}

export function FavoriteButton({
  tool,
  favorite,
  onToggle,
  className = "",
}: {
  tool: ToolInfo;
  favorite: boolean;
  onToggle: (slug: string) => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onToggle(tool.slug)}
      aria-pressed={favorite}
      aria-label={favorite ? `Tirar ${tool.name} das favoritas` : `Marcar ${tool.name} como favorita`}
      title={favorite ? "Tirar das favoritas" : "Marcar como favorita"}
      className={`grid size-8 place-items-center rounded-lg text-subtle transition hover:bg-surface-2 hover:text-amber-500 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-accent aria-pressed:text-amber-500 ${className}`}
    >
      <Star className={`size-4 ${favorite ? "animate-pop fill-current" : ""}`} aria-hidden />
    </button>
  );
}

/** Cartão de ferramenta da página inicial. O cartão inteiro é o link; a estrela fica por cima. */
export function ToolCard({ tool, favorite, onToggleFavorite }: { tool: ToolInfo; favorite: boolean; onToggleFavorite: (slug: string) => void }) {
  return (
    <div
      className="group relative flex gap-4 rounded-2xl border border-line bg-surface p-4 transition duration-200 hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-lg hover:shadow-accent/5 has-[a:focus-visible]:border-accent has-[a:focus-visible]:ring-4 has-[a:focus-visible]:ring-accent/15"
      data-testid="tool-card"
    >
      <ToolIconTile slug={tool.slug} />
      <div className="min-w-0 flex-1 pr-6">
        <Link
          to={`/${tool.slug}`}
          className="font-semibold text-fg outline-none after:absolute after:inset-0 after:rounded-2xl after:content-['']"
        >
          {tool.name}
        </Link>
        <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted">{tool.description}</p>
      </div>
      <FavoriteButton
        tool={tool}
        favorite={favorite}
        onToggle={onToggleFavorite}
        className={`absolute right-2 top-2 z-10 ${favorite ? "" : "[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100"}`}
      />
    </div>
  );
}
