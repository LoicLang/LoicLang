export type NutritionErrorCode = "validation_failed" | "food_incomplete";

export class NutritionDomainError extends Error {
  readonly code: NutritionErrorCode;
  readonly details?: Record<string, unknown>;

  constructor(
    code: NutritionErrorCode,
    message: string,
    details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "NutritionDomainError";
    this.code = code;
    this.details = details;
  }
}

export interface FoodNutrientsPer100g {
  energy_kcal_100g?: number | null;
  protein_100g: number | null;
  carbs_100g: number | null;
  fat_100g: number | null;
  fiber_100g: number | null;
  incomplete?: boolean;
  energy_derived?: boolean;
}

export interface NutrientTotals {
  energy_kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number | null;
}

export interface MealSnapshotItemInput {
  food_id: string | null;
  label: string;
  quantity_g: number;
  estimated?: boolean;
  food: FoodNutrientsPer100g;
}

export interface MealSnapshotItem {
  position: number;
  food_id: string | null;
  label: string;
  quantity_g: number;
  estimated: boolean;
  energy_kcal_100g: number;
  protein_100g: number;
  carbs_100g: number;
  fat_100g: number;
  fiber_100g: number | null;
  energy_derived: boolean;
  nutrients: NutrientTotals;
}

export interface MealSnapshotResult {
  items: MealSnapshotItem[];
  totals: NutrientTotals;
}

/**
 * Sommation compensée de Neumaier pour éviter les dérives en virgule flottante (R-NUT-05).
 */
function neumaierSum(values: Iterable<number>): number {
  let sum = 0;
  let compensation = 0;
  for (const value of values) {
    const t = sum + value;
    if (Math.abs(sum) >= Math.abs(value)) {
      compensation += sum - t + value;
    } else {
      compensation += value - t + sum;
    }
    sum = t;
  }
  return sum + compensation;
}

/**
 * R-NUT-03 : dérive l'énergie en kcal depuis les macros avec les facteurs 4 / 4 / 9.
 */
export function deriveEnergy(
  protein_g: number,
  carbs_g: number,
  fat_g: number,
): number {
  if (
    !Number.isFinite(protein_g) ||
    !Number.isFinite(carbs_g) ||
    !Number.isFinite(fat_g) ||
    protein_g < 0 ||
    carbs_g < 0 ||
    fat_g < 0
  ) {
    throw new NutritionDomainError(
      "validation_failed",
      "Les macronutriments doivent être des nombres positifs ou nuls.",
    );
  }
  return protein_g * 4 + carbs_g * 4 + fat_g * 9;
}

function validateAndResolveFood(food: FoodNutrientsPer100g): {
  energy_kcal_100g: number;
  protein_100g: number;
  carbs_100g: number;
  fat_100g: number;
  fiber_100g: number | null;
  energy_derived: boolean;
} {
  if (food.incomplete === true) {
    throw new NutritionDomainError(
      "food_incomplete",
      "L'aliment est incomplet et doit être corrigé avant d'être utilisé dans un calcul.",
    );
  }

  if (
    food.protein_100g === null ||
    food.protein_100g === undefined ||
    food.carbs_100g === null ||
    food.carbs_100g === undefined ||
    food.fat_100g === null ||
    food.fat_100g === undefined
  ) {
    throw new NutritionDomainError(
      "food_incomplete",
      "L'aliment ne possède pas toutes les macronutriments nécessaires au calcul.",
    );
  }

  if (
    !Number.isFinite(food.protein_100g) ||
    !Number.isFinite(food.carbs_100g) ||
    !Number.isFinite(food.fat_100g) ||
    food.protein_100g < 0 ||
    food.carbs_100g < 0 ||
    food.fat_100g < 0
  ) {
    throw new NutritionDomainError(
      "validation_failed",
      "Les macronutriments pour 100 g doivent être des nombres positifs ou nuls.",
    );
  }

  if (
    food.fiber_100g !== null &&
    (!Number.isFinite(food.fiber_100g) || food.fiber_100g < 0)
  ) {
    throw new NutritionDomainError(
      "validation_failed",
      "Les fibres pour 100 g doivent être un nombre positif ou nul.",
    );
  }

  let energyKcal100g: number;
  let energyDerived: boolean;

  if (food.energy_kcal_100g === null || food.energy_kcal_100g === undefined) {
    energyKcal100g = deriveEnergy(
      food.protein_100g,
      food.carbs_100g,
      food.fat_100g,
    );
    energyDerived = true;
  } else {
    if (
      !Number.isFinite(food.energy_kcal_100g) ||
      food.energy_kcal_100g < 0
    ) {
      throw new NutritionDomainError(
        "validation_failed",
        "L'énergie pour 100 g doit être un nombre positif ou nul.",
      );
    }
    energyKcal100g = food.energy_kcal_100g;
    energyDerived = Boolean(food.energy_derived);
  }

  return {
    energy_kcal_100g: energyKcal100g,
    protein_100g: food.protein_100g,
    carbs_100g: food.carbs_100g,
    fat_100g: food.fat_100g,
    fiber_100g: food.fiber_100g,
    energy_derived: energyDerived,
  };
}

/**
 * R-NUT-01, R-NUT-03, R-NUT-05 : calcule les valeurs nutritionnelles d'une quantité en grammes
 * sans arrondi interne. Conserve `fiber_g: null` si les fibres de l'aliment sont absentes.
 */
export function nutrientsFor(
  food: FoodNutrientsPer100g,
  quantity_g: number,
): NutrientTotals {
  if (!Number.isFinite(quantity_g) || quantity_g <= 0) {
    throw new NutritionDomainError(
      "validation_failed",
      "La quantité doit être strictement positive.",
      { quantity_g },
    );
  }

  const resolved = validateAndResolveFood(food);

  return {
    energy_kcal: (quantity_g * resolved.energy_kcal_100g) / 100,
    protein_g: (quantity_g * resolved.protein_100g) / 100,
    carbs_g: (quantity_g * resolved.carbs_100g) / 100,
    fat_g: (quantity_g * resolved.fat_100g) / 100,
    fiber_g:
      resolved.fiber_100g === null
        ? null
        : (quantity_g * resolved.fiber_100g) / 100,
  };
}

/**
 * R-NUT-05 : somme exacte sans dérive d'arrondi.
 * `fiber_g` vaut `null` si toutes les lignes ont `fiber_g === null`, sinon somme des valeurs connues.
 */
export function sumNutrients(lines: readonly NutrientTotals[]): NutrientTotals {
  const energyValues: number[] = [];
  const proteinValues: number[] = [];
  const carbsValues: number[] = [];
  const fatValues: number[] = [];
  const fiberValues: number[] = [];

  for (const line of lines) {
    energyValues.push(line.energy_kcal);
    proteinValues.push(line.protein_g);
    carbsValues.push(line.carbs_g);
    fatValues.push(line.fat_g);
    if (line.fiber_g !== null) {
      fiberValues.push(line.fiber_g);
    }
  }

  return {
    energy_kcal: neumaierSum(energyValues),
    protein_g: neumaierSum(proteinValues),
    carbs_g: neumaierSum(carbsValues),
    fat_g: neumaierSum(fatValues),
    fiber_g: fiberValues.length === 0 ? null : neumaierSum(fiberValues),
  };
}

/**
 * R-NUT-01, R-NUT-02, R-NUT-03 : produit l'instantané nutritionnel figé d'un repas consommé.
 */
export function snapshot(
  items: readonly MealSnapshotItemInput[],
): MealSnapshotResult {
  const resolvedItems: MealSnapshotItem[] = [];

  for (let index = 0; index < items.length; index++) {
    const item = items[index]!;
    try {
      if (!Number.isFinite(item.quantity_g) || item.quantity_g <= 0) {
        throw new NutritionDomainError(
          "validation_failed",
          "La quantité doit être strictement positive.",
          { quantity_g: item.quantity_g },
        );
      }

      const resolvedFood = validateAndResolveFood(item.food);
      const nutrients = nutrientsFor(resolvedFood, item.quantity_g);

      resolvedItems.push({
        position: index,
        food_id: item.food_id,
        label: item.label,
        quantity_g: item.quantity_g,
        estimated: Boolean(item.estimated),
        energy_kcal_100g: resolvedFood.energy_kcal_100g,
        protein_100g: resolvedFood.protein_100g,
        carbs_100g: resolvedFood.carbs_100g,
        fat_100g: resolvedFood.fat_100g,
        fiber_100g: resolvedFood.fiber_100g,
        energy_derived: resolvedFood.energy_derived,
        nutrients,
      });
    } catch (error) {
      if (error instanceof NutritionDomainError) {
        throw new NutritionDomainError(error.code, error.message, {
          ...error.details,
          index,
        });
      }
      throw error;
    }
  }

  return {
    items: resolvedItems,
    totals: sumNutrients(resolvedItems.map((item) => item.nutrients)),
  };
}

