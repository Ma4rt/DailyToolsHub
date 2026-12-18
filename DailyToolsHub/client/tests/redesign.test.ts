import { test } from "node:test";
import assert from "node:assert/strict";
import { normalize, searchTerms, searchTools } from "../app/lib/search.ts";
import { parseSlugList, pushRecent, toggleSlug, MAX_RECENTS } from "../app/lib/user-tools.ts";
import { parseThemePref, resolveTheme, THEME_KEY, THEME_SCRIPT } from "../app/lib/theme.ts";
import { CATEGORY_ICONS, TOOL_ICONS } from "../app/tools/icons.ts";
import { CATEGORIES, TOOLS } from "../app/tools/registry.ts";

const names = (q: string) => searchTools(q, TOOLS).map((t) => t.name);

test("busca: sem acento, pelo começo da palavra e com palavras soltas", () => {
  assert.equal(normalize("Conversão"), "conversao");
  assert.deepEqual(searchTerms("quanto vou receber de férias"), ["quanto", "vou", "recebe", "ferias"]);
  assert.ok(names("conversao moeda").includes("Conversor de moedas"));
  assert.ok(names("juntar fotos pdf").includes("Imagens para PDF"));
  const fipe = [{ name: "Tabela FIPE", title: "Tabela FIPE", description: "Preço de carros", keywords: "" }];
  assert.deepEqual(searchTools("ip", fipe), [], "'ip' não acha o 'ip' do meio de FIPE");
  assert.equal(names("ip")[0], "Meu IP / Consulta IP", "nome primeiro, antes de iPhone e IPVA");
  assert.ok(names("quanto vou receber de férias").includes("Férias"));
  assert.equal(searchTools("", TOOLS).length, TOOLS.length);
  assert.deepEqual(searchTools("xyzw qwerty", TOOLS), []);
});

test("busca: quem tem a palavra no nome vem primeiro", () => {
  assert.equal(names("comprimir")[0].startsWith("Comprimir"), true);
  assert.equal(names("cep")[0], "Consulta CEP");
});

test("favoritas e recentes", () => {
  assert.deepEqual(parseSlugList(null), []);
  assert.deepEqual(parseSlugList("{quebrado"), []);
  assert.deepEqual(parseSlugList('{"a":1}'), []);
  assert.deepEqual(parseSlugList('["juntar-pdf", 3, "juntar-pdf", "<script>", "consulta-cep"]'), ["juntar-pdf", "consulta-cep"]);

  let rec: string[] = [];
  for (const s of ["a", "b", "c", "a"]) rec = pushRecent(rec, s);
  assert.deepEqual(rec, ["a", "c", "b"], "a mais recente primeiro, sem repetir");
  for (let i = 0; i < 20; i++) rec = pushRecent(rec, `t${i}`);
  assert.equal(rec.length, MAX_RECENTS);

  assert.deepEqual(toggleSlug(["a"], "b"), ["a", "b"]);
  assert.deepEqual(toggleSlug(["a", "b"], "a"), ["b"]);
  assert.deepEqual(toggleSlug(["a", "b"], "c", 2), ["b", "c"]);
});

test("tema: preferência e script do <head>", () => {
  assert.equal(parseThemePref("dark"), "dark");
  assert.equal(parseThemePref("light"), "light");
  assert.equal(parseThemePref(null), "system");
  assert.equal(parseThemePref("roxo"), "system");
  assert.equal(resolveTheme("system", true), "dark");
  assert.equal(resolveTheme("system", false), "light");
  assert.equal(resolveTheme("light", true), "light");

  // O script roda antes do React: confere que ele segue as mesmas regras
  const run = (saved: string | null, systemDark: boolean) => {
    const classes = new Set<string>();
    const el = {
      classList: { toggle: (c: string, on: boolean) => (on ? classes.add(c) : classes.delete(c)) },
      style: { colorScheme: "" },
    };
    const g = {
      localStorage: { getItem: (k: string) => (k === THEME_KEY ? saved : null) },
      matchMedia: () => ({ matches: systemDark }),
      document: { documentElement: el },
    };
    new Function("localStorage", "matchMedia", "document", THEME_SCRIPT)(g.localStorage, g.matchMedia, g.document);
    return { dark: classes.has("dark"), scheme: el.style.colorScheme };
  };
  assert.deepEqual(run(null, true), { dark: true, scheme: "dark" });
  assert.deepEqual(run(null, false), { dark: false, scheme: "light" });
  assert.deepEqual(run("light", true), { dark: false, scheme: "light" });
  assert.deepEqual(run("dark", false), { dark: true, scheme: "dark" });
});

test("toda ferramenta e categoria tem ícone", () => {
  for (const t of TOOLS) assert.ok(TOOL_ICONS[t.slug], `sem ícone: ${t.slug}`);
  for (const c of CATEGORIES) assert.ok(CATEGORY_ICONS[c.key], `sem ícone: ${c.key}`);
  for (const slug of Object.keys(TOOL_ICONS)) assert.ok(TOOLS.some((t) => t.slug === slug) || slug === "baixar-video", `ícone sobrando: ${slug}`);
});
