/* На телефоне прокручивается body, а не документ (см. shell.css), на компьютере наоборот. */
export function pageY() {
  return document.body.scrollTop || window.scrollY;
}
export function setPageY(y) {
  document.body.scrollTop = y;
  window.scrollTo({ top: y, behavior: "instant" });
}
