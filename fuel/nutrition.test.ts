import test from "node:test";
import assert from "node:assert/strict";
import { snapshot } from "./nutrition.ts";

// Fictional label values. The test only checks the logic.
function serving() {
  return {
    food_id: null, label: "Example", quantity_g: 150, estimated: true,
    food: { energy_kcal_100g: 140, protein_100g: 10, carbs_100g: 12, fat_100g: 5, fiber_100g: null },
  };
}

test("keep the portion estimate visible and prefer the label", () => {
  const meal = snapshot([serving()]);
  assert.equal(meal.totals.energy_kcal, 210);
  assert.equal(meal.items[0].estimated, true);
  assert.equal(meal.items[0].energy_derived, false);
  assert.equal(meal.totals.fiber_g, null);
});

test("changing the source later leaves the recorded meal alone", () => {
  const portion = serving();
  const first = snapshot([portion]);
  portion.food.energy_kcal_100g = 160;
  assert.equal(snapshot([portion]).totals.energy_kcal, 240);
  assert.equal(first.items[0].energy_kcal_100g, 140);
  assert.equal(first.totals.energy_kcal, 210);
});

test("derive energy when missing and flag the fallback", () => {
  const item = serving();
  const meal = snapshot([{...item, food: {...item.food, energy_kcal_100g: null}}]);
  assert.equal(meal.items[0].energy_derived, true);
  assert.equal(meal.totals.energy_kcal, 199.5);
});

test("reject a missing macronutrient and identify the affected item", () => {
  const item = serving();
  assert.throws(() => snapshot([item, {...item, food: {...item.food, protein_100g: null}}]),
    {code: "food_incomplete", details: {index: 1}});
});

test("reject invalid portions", () => {
  for (const quantity_g of [0, -50, NaN, Infinity]) {
    assert.throws(() => snapshot([{...serving(), quantity_g}]), {code: "validation_failed"});
  }
});
