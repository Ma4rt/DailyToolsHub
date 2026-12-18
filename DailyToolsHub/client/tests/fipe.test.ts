import { test } from "node:test";
import assert from "node:assert/strict";
import { modelHasYear, parseYearRange, pickPriceYear, yearOptions, ZERO_KM } from "../app/lib/fipe.ts";

const NOW = 2026;

test("FIPE: faixa de anos do modelo", () => {
  assert.deepEqual(parseYearRange("2011 a 2013", NOW), { from: 2011, to: 2013, zeroKm: false });
  assert.deepEqual(parseYearRange("2022 a Zero Km", NOW), { from: 2022, to: 2026, zeroKm: true });
  assert.deepEqual(parseYearRange("2027 a Zero Km", NOW), { from: 2027, to: 2027, zeroKm: true });
  assert.equal(parseYearRange("qualquer coisa", NOW), null);
});

test("FIPE: modelo vendido no ano escolhido", () => {
  assert.equal(modelHasYear("2011 a 2013", "2012", NOW), true);
  assert.equal(modelHasYear("2011 a 2013", "2014", NOW), false);
  assert.equal(modelHasYear("2011 a 2013", ZERO_KM, NOW), false);
  assert.equal(modelHasYear("2022 a Zero Km", "2025", NOW), true);
  assert.equal(modelHasYear("2022 a Zero Km", ZERO_KM, NOW), true);
  assert.equal(modelHasYear("2022 a Zero Km", "2021", NOW), false);
  assert.equal(modelHasYear("2011 a 2013", "", NOW), true, "sem ano escolhido mostra tudo");
  assert.equal(modelHasYear("???", "2012", NOW), true, "faixa ilegível não some");
});

test("FIPE: lista de anos para escolher", () => {
  assert.deepEqual(yearOptions(["2011 a 2013", "2009 a 2010"], NOW), ["2013", "2012", "2011", "2010", "2009"]);
  assert.deepEqual(yearOptions(["2024 a Zero Km", "2023 a 2024"], NOW), [ZERO_KM, "2026", "2025", "2024", "2023"]);
  assert.deepEqual(yearOptions([], NOW), []);
});

test("FIPE: ano destacado no resultado", () => {
  const years = [
    { year_id: "32000-3", model_year: "Zero Km" },
    { year_id: "2026-3", model_year: "2026" },
    { year_id: "2015-1", model_year: "2015" },
  ];
  assert.deepEqual(pickPriceYear(years, "2015"), { yearId: "2015-1", exact: true });
  assert.deepEqual(pickPriceYear(years, ZERO_KM), { yearId: "32000-3", exact: true });
  assert.deepEqual(pickPriceYear(years, ""), { yearId: "32000-3", exact: true });
  assert.deepEqual(pickPriceYear(years, "2010"), { yearId: "32000-3", exact: false }, "ano que o modelo não tem: avisa");
  assert.equal(pickPriceYear([], "2015"), null);
});
