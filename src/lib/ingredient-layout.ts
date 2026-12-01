const GOLDEN_ANGLE = 2.3999632;
const INGREDIENT_RINGS = [0.18, 0.42, 0.64] as const;

export function getStableIngredientPosition(
  ingredientIndex: number,
  pieceIndex: number,
  radius: number,
  yBase: number
): [number, number, number] {
  const angle = ingredientIndex * GOLDEN_ANGLE;
  const anchorRadius =
    radius * INGREDIENT_RINGS[ingredientIndex % INGREDIENT_RINGS.length];
  const pieceAngle = angle + pieceIndex * GOLDEN_ANGLE;
  const pieceRadius =
    pieceIndex === 0 ? 0 : Math.min(0.1, 0.04 + pieceIndex * 0.015);

  return [
    Math.cos(angle) * anchorRadius + Math.cos(pieceAngle) * pieceRadius,
    yBase + (pieceIndex % 3) * 0.018,
    Math.sin(angle) * anchorRadius + Math.sin(pieceAngle) * pieceRadius,
  ];
}
