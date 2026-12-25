import { addDays, mondayOf, newId } from "../shared/dates.js";

export function preview(date) {
  const id = mondayOf(date);
  const titles = [
    ["Разобрать почту", "Утвердить план на неделю"],
    ["Собрать референсы", "Отправить договор"],
    ["Обновить портфолио", "Подготовить презентацию"],
    ["Проверить макеты", "Выставить счёт"],
    ["Отправить отчёт", "Согласовать сроки проекта"],
    ["Купить цветы", "Забрать заказ"],
    ["Выбрать фото для печати", "Составить меню на неделю"],
  ];
  const tasks = titles.flatMap((pair, i) => {
    const day = addDays(id, i);
    const current = day === date;
    if (current) pair.push("Забронировать корт", "Ответить на комментарии", "Заказать продукты");
    return pair.map((title, j) => {
      const done = day < date || (current && j === 0);
      return {
        id: newId(), title, day, from: day, doneOn: done ? day : "",
        status: done ? "done" : current && j === 1 ? "doing" : "todo",
        urgent: current && j === 1, pin: current && j === 2,
        notes: current && j === 2 ? "Уточнить время у Ани, взять две ракетки." : "",
      };
    });
  });
  const events = [
    [-2, "14:00", "Встреча с фотографом"], [0, "10:30", "Планёрка команды"],
    [0, "13:00", "Обед с Катей"], [0, "19:00", "Теннис"],
    [1, "11:00", "Мастер-класс по керамике"], [3, "17:30", "Стоматолог"],
    [5, "20:00", "Кино с друзьями"],
  ].map(([offset, time, title]) => ({
    id: newId(), date: addDays(date, offset), time, title, cat: "work", kind: "event",
  }));
  const tx = [
    [0, "salary", 18500, "Зарплата"], [0, "food", 245, "Обед"],
    [0, "transport", 85, "Такси"], [-1, "food", 670, "Супермаркет"],
    [-2, "bills", 1120, "Коммунальные услуги"], [-3, "business", 4200, "Дизайн лендинга"],
    [-7, "food", 540, "Продукты"], [-8, "transport", 320, "Бензин"],
  ].map(([offset, cat, amount, note]) => ({
    id: newId(), date: addDays(date, offset), cat, amount, note, cur: "MDL", fx: 1,
    type: ["salary", "business"].includes(cat) ? "in" : "out",
  }));
  return { v: 1, previewDate: date, weeks: [{ id, tasks }],
    personal: { calReset: "v1", events, shop: ["Молоко", "Кофе", "Авокадо"].map(
      (text, i) => ({ id: newId(), text, list: "shop", done: i === 0 })) },
    finance: { cur: "MDL", tx } };
}
