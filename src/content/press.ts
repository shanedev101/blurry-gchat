/** Google opens a row on press, not only on click, so our controls inside a row keep both to themselves. */
export function stopPress(el: HTMLElement): void {
  for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'dblclick']) {
    el.addEventListener(type, (event) => event.stopPropagation());
  }
}
