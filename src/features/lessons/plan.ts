export function lessonPlan(day: number) {
  const level = Math.min(3, Math.floor((day - 1) / 7));
  const material = day % 7 === 0 ? 2 : day % 2;
  const minutes = [10, 5, 15][material];
  return {
    level,
    material,
    minutes,
    label: ["Easy", "Medium", "Hard", "Expert"][level],
    kind: ["Passage", "Words", "Mock"][material],
  };
}
