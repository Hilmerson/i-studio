import { boardLink, isKitchen, parseBoard, readBoard, toggleItem } from './board';
import { describe, finishes, initialKitchen, render } from './kitchen';

type Catalogue = Record<string, { title: string; thumb: string; full: string }>;

document.addEventListener('astro:page-load', () => {
  const root = document.querySelector<HTMLElement>('.studio');
  if (!root) return;
  const get = <T extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const params = new URLSearchParams(location.search);
  const shared = params.has('vyber');
  const selection = parseBoard(params.get('vyber') ?? '');
  const form = get<HTMLFormElement>('.finishes');
  const canvas = get<HTMLCanvasElement>('#kitchen');
  const save = get<HTMLButtonElement>('[data-save-kitchen]');
  const error = get('[data-editor-error]');
  const dialog = get<HTMLDialogElement>('dialog');
  const board = get('.collection');
  const share = get<HTMLButtonElement>('[data-share]');
  let design = selection.find(isKitchen) ?? initialKitchen;
  let catalogue: Catalogue | undefined;
  let items: string[] = [];

  function preview(src: string, label: string) {
    const img = get<HTMLImageElement>('dialog img');
    img.src = src;
    img.alt = label;
    dialog.showModal();
  }
  dialog.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => get('dialog img').removeAttribute('src'));
  get('.zoom').onclick = () => preview(canvas.toDataURL('image/jpeg', .96), describe(design));
  get('[data-download]').onclick = () => {
    const link = document.createElement('a');
    link.download = 'i-studio-' + design + '.jpg';
    link.href = canvas.toDataURL('image/jpeg', .96);
    link.click();
  };

  function syncSave() {
    const saved = readBoard().includes(design);
    save.setAttribute('aria-pressed', String(saved));
    save.querySelector('span')!.textContent = saved ? 'Odstrániť z nástenky' : 'Uložiť na nástenku';
  }
  async function edit(id: string) {
    design = id;
    const names = ['layout', 'tone0', 'tone1', 'tone2'];
    names.forEach((name, i) => {
      form.querySelector<HTMLInputElement>(`[name="${name}"][value="${id[i+1]}"]`)!.checked = true;
    });
    form.querySelectorAll('output').forEach((el, i) => el.value = finishes[i].options[+id[i+2]][0]);
    syncSave();
    error.textContent = '';
    const tools = [save, get<HTMLButtonElement>('.zoom'), get<HTMLButtonElement>('[data-download]')];
    tools.forEach(button => button.disabled = true);
    canvas.setAttribute('aria-busy', 'true');
    try {
      await render(canvas, id);
      if (id !== design) return;
      tools.forEach(button => button.disabled = false);
    } catch {
      if (id === design) error.textContent = 'Náhľad sa nepodarilo načítať. Skontrolujte pripojenie a skúste inú voľbu.';
    } finally {
      if (id === design) canvas.removeAttribute('aria-busy');
    }
  }
  form.onchange = () => edit('k' + [...new FormData(form).values()].join(''));
  save.onclick = () => {
    error.textContent = toggleItem(design);
    if (!error.textContent && shared) error.textContent = readBoard().includes(design)
      ? 'Návrh je na vašej nástenke.' : 'Návrh sme z vašej nástenky odstránili.';
  };
  share.onclick = async () => {
    const url = new URL(boardLink(items) + '#nastenka', location.origin).href;
    try {
      await navigator.clipboard.writeText(url);
      share.textContent = 'Odkaz skopírovaný';
      setTimeout(() => share.textContent = 'Kopírovať odkaz', 2500);
    } catch {
      window.prompt('Skopírujte odkaz na nástenku', url);
    }
  };
  if (shared) {
    get('#board-title').textContent = 'Zdieľaná nástenka';
    get('.board-jump').textContent = 'Zdieľaná nástenka ↓';
    get('[data-own]').hidden = false;
  }

  function card(id: string) {
    const article = document.createElement('article');
    const open = document.createElement('button');
    const caption = document.createElement('p');
    const remove = document.createElement('button');
    open.className = 'open-item';
    remove.className = 'round';
    remove.textContent = '×';
    remove.setAttribute('aria-label', 'Odstrániť z nástenky');
    remove.onclick = () => {
      const index = [...board.children].indexOf(article);
      const message = toggleItem(id);
      if (message) get('[data-board-error]').textContent = message;
      else (board.children[Math.min(index, board.children.length-1)]?.querySelector('button') ?? save).focus({preventScroll: true});
    };
    if (isKitchen(id)) {
      const thumb = document.createElement('canvas');
      thumb.width = 384;
      thumb.height = 256;
      open.append(thumb);
      caption.textContent = describe(id);
      open.setAttribute('aria-label', 'Upraviť návrh: ' + caption.textContent);
      open.onclick = () => {
        edit(id);
        root.scrollIntoView();
        form.querySelector<HTMLInputElement>(':checked')?.focus({ preventScroll: true });
      };
      render(thumb, id).catch(() => thumb.replaceWith('Náhľad nie je dostupný'));
    } else {
      const photo = catalogue?.[id];
      if (photo) {
        const img = new Image();
        img.alt = photo.title;
        img.src = photo.thumb;
        open.append(img);
        open.onclick = () => preview(photo.full, photo.title);
        caption.textContent = photo.title;
      } else {
        open.textContent = 'Fotografia už nie je dostupná';
        open.disabled = true;
      }
    }
    article.append(open, caption);
    if (!shared) article.append(remove);
    return article;
  }

  async function refresh() {
    syncSave();
    items = shared ? selection : readBoard();
    const note = get('[data-board-note]');
    if (!shared) get('[data-total]').textContent = String(items.length);
    get('.board-actions').hidden = !items.length && !shared;
    share.hidden = !items.length;
    const inquiry = get<HTMLAnchorElement>('[data-inquire]');
    inquiry.hidden = !items.length;
    inquiry.href = '/kontakt?vyber=' + items.join('.') +
      (items.some(isKitchen) ? '&projekt=kuchyna&oblast=kuchyne' : '');
    note.textContent = shared ? 'Tento výber nemení vašu vlastnú nástenku.' :
      items.length ? 'Kliknutím na návrh ho upravíte. Výber zostane v tomto prehliadači.'
        : 'Uložte si návrh kuchyne alebo kliknite na srdiečko pri fotografii v galérii. Výber zostane v tomto prehliadači.';
    if (!catalogue && items.some(id => !isKitchen(id))) {
      try {
        const response = await fetch('/inspiracie.json');
        if (!response.ok) throw new Error();
        catalogue = await response.json();
      } catch {
        get('[data-board-error]').textContent = 'Fotografie sa nepodarilo načítať. Skúste obnoviť stránku.';
        return;
      }
    }
    board.replaceChildren(...items.map(card));
  }
  edit(design);
  refresh();
  document.addEventListener('board:change', refresh);
  document.addEventListener('astro:before-swap', () => document.removeEventListener('board:change', refresh), { once: true });
});
