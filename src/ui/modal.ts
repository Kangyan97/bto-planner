/** Minimal dialog built on <dialog>. Returns the dialog so callers can close it. */
export function openModal(title: string, body: HTMLElement, actions: { label: string; onClick?: () => void; primary?: boolean }[] = []): HTMLDialogElement {
  const dlg = document.createElement('dialog');
  dlg.className = 'modal';
  const h = document.createElement('h3');
  h.textContent = title;
  const close = document.createElement('button');
  close.className = 'btn modal-x';
  close.textContent = '✕';
  close.setAttribute('aria-label', 'Close');
  close.onclick = () => dlg.close();
  const head = document.createElement('div');
  head.className = 'modal-head';
  head.append(h, close);
  const foot = document.createElement('div');
  foot.className = 'modal-foot';
  for (const a of actions) {
    const b = document.createElement('button');
    b.className = 'btn' + (a.primary ? ' on' : '');
    b.textContent = a.label;
    b.onclick = () => (a.onClick ? a.onClick() : dlg.close());
    foot.appendChild(b);
  }
  body.classList.add('modal-body');
  dlg.append(head, body, foot);
  dlg.addEventListener('close', () => dlg.remove());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); }); // click backdrop to close
  document.body.appendChild(dlg);
  dlg.showModal();
  return dlg;
}

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...kids: (Node | string)[]): HTMLElementTagNameMap[K] {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
}
