import type { IconName } from "../shared/Icon";
export const goalIcons = [
  ["target", "Цель", "Target", 0x1f3af],
  ["car", "Автомобиль", "Car", 0x1f697],
  ["beach", "Отдых", "Vacation", 0x1f3d6],
  ["home", "Дом", "Home", 0x1f3e0],
  ["shield", "Защита", "Protection", 0x1f6e1],
  ["study", "Образование", "Education", 0x1f393],
  ["ring", "Кольцо", "Ring", 0x1f48d],
  ["laptop", "Ноутбук", "Laptop", 0x1f4bb],
  ["gift", "Подарок", "Gift", 0x1f381],
  ["plane", "Путешествие", "Travel", 0x2708],
  ["child", "Ребёнок", "Child", 0x1f476],
  ["tools", "Ремонт", "Repairs", 0x1f6e0],
] as const satisfies readonly (readonly [IconName, string, string, number])[];
// Older goals stored a Unicode symbol instead of an icon name.
export function goalIcon(value?: string): IconName {
  const code = typeof value === "string" ? value.codePointAt(0) : undefined;
  return (
    goalIcons.find(
      ([name, , , legacy]) => name === value || legacy === code,
    )?.[0] ?? "target"
  );
}
