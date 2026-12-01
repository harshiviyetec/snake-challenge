// Owner: Person B. Code editor (plain textarea for now; syntax colours are Tier 4).

export function setupEditor(el: HTMLTextAreaElement, initial: string): void {
  el.value = initial;
  // Tab inserts two spaces instead of leaving the editor.
  el.addEventListener("keydown", (e) => {
    if (e.key !== "Tab") return;
    e.preventDefault();
    const { selectionStart: s, selectionEnd: t, value } = el;
    el.value = value.slice(0, s) + "  " + value.slice(t);
    el.selectionStart = el.selectionEnd = s + 2;
  });
}
