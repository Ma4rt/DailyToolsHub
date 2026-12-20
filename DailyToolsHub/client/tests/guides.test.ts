import assert from "node:assert/strict";
import { test } from "node:test";
import { TOOLS } from "../app/tools/registry.ts";
import { GUIDES } from "../app/tools/guides.ts";

// O baixador fica escondido no site que pede aprovação no AdSense (VITE_HIDDEN_TOOLS), então não tem guia
const SEM_GUIA = new Set(["baixar-video"]);
const MIN_PALAVRAS = 250;

const palavras = (texto: string) => texto.split(/\s+/).filter(Boolean).length;

test("toda ferramenta visível tem guia com texto suficiente", () => {
  for (const tool of TOOLS) {
    if (SEM_GUIA.has(tool.slug)) continue;
    const guide = GUIDES[tool.slug];
    assert.ok(guide, `${tool.slug} está sem guia`);
    assert.ok(guide.length >= 2, `${tool.slug}: o guia precisa de pelo menos 2 seções`);
    const total = guide.reduce((n, s) => n + palavras([...s.p, ...(s.list ?? [])].join(" ")), 0);
    assert.ok(total >= MIN_PALAVRAS, `${tool.slug}: só ${total} palavras (mínimo ${MIN_PALAVRAS})`);
  }
});

test("guias só existem para ferramentas do catálogo", () => {
  const slugs = new Set(TOOLS.map((t) => t.slug));
  for (const slug of Object.keys(GUIDES)) assert.ok(slugs.has(slug), `guia sem ferramenta: ${slug}`);
});

test("seções, parágrafos e itens não se repetem (são usados como key no React)", () => {
  for (const [slug, guide] of Object.entries(GUIDES)) {
    const titulos = guide.map((s) => s.h);
    assert.equal(new Set(titulos).size, titulos.length, `${slug}: título de seção repetido`);
    for (const s of guide) {
      assert.ok(s.p.length > 0 || (s.list?.length ?? 0) > 0, `${slug}/${s.h}: seção vazia`);
      assert.equal(new Set(s.p).size, s.p.length, `${slug}/${s.h}: parágrafo repetido`);
      if (s.list) assert.equal(new Set(s.list).size, s.list.length, `${slug}/${s.h}: item repetido`);
    }
  }
});

test("guias não repetem os títulos fixos da página", () => {
  const fixos = new Set(["Como usar", "Perguntas frequentes", "Ferramentas relacionadas"]);
  for (const [slug, guide] of Object.entries(GUIDES)) {
    for (const s of guide) assert.ok(!fixos.has(s.h), `${slug}: título "${s.h}" já existe na página`);
  }
});
