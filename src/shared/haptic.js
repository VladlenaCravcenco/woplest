/** Лёгкий щелчок под пальцем. Safari не умеет vibrate, там щёлкает системный переключатель. */
export function tap() {
  try {
    if (navigator.vibrate) {
      navigator.vibrate(8);
      return;
    }
    if (!matchMedia("(pointer: coarse)").matches) return;
    const label = document.createElement("label"),
      box = document.createElement("input");
    box.type = "checkbox";
    box.setAttribute("switch", "");
    label.style.display = "none";
    label.append(box);
    document.head.append(label);
    label.click();
    label.remove();
  } catch {}
}
