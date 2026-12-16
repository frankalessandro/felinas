/**
 * Cambio de idioma sin recargar la página.
 *
 * Las dos versiones existen como HTML estático (/show y /en/show) y salen de los mismos
 * componentes, así que su árbol es el mismo y solo difieren textos y algunos atributos. Al
 * cambiar, se trae la otra versión por fetch, se recorren los dos árboles en paralelo y se
 * reescriben los nodos de texto en el lugar. No se reemplaza ningún elemento, así que el scroll,
 * las timelines de GSAP, los pines de ScrollTrigger y los videos siguen intactos.
 *
 * Donde el árbol vivo ya no coincide (algo que un script agregó o vació), ese subárbol se deja
 * como está en vez de adivinar. Los scripts que generan texto en JS leen sus cadenas de
 * atributos `data-t-*` y escuchan LANG_CHANGE para volver a pintarlas.
 *
 * Solo depende del DOM: lo importa también la landing, que no carga ScrollTrigger.
 */
import { langFromPath, localizePath, type Lang } from "../i18n";

export const LANG_CHANGE = "felinas:lang-change";
const STORAGE_KEY = "felinas-lang";

/** Atributos con texto traducible. Clases, estilos y estado (hidden, aria-expanded…) los maneja JS. */
const TRANSLATABLE_ATTRS = new Set(["aria-label", "alt", "title", "placeholder", "href", "hreflang", "content", "data-caption"]);
const isTranslatableAttr = (name: string) => TRANSLATABLE_ATTRS.has(name) || name.startsWith("data-t-");

const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "VIDEO", "CANVAS"]);

export const currentLang = (): Lang => (document.documentElement.lang === "en" ? "en" : "es");

const docCache = new Map<string, Promise<Document>>();

const fetchDoc = (url: string): Promise<Document> => {
  let pending = docCache.get(url);
  if (!pending) {
    pending = fetch(url, { credentials: "same-origin" })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.text();
      })
      .then((html) => new DOMParser().parseFromString(html, "text/html"));
    // Si falla, se olvida: el próximo intento vuelve a pedirla.
    pending.catch(() => docCache.delete(url));
    docCache.set(url, pending);
  }
  return pending;
};

/** Precarga la otra versión (hover/foco sobre el botón) para que el cambio sea inmediato. */
export const prefetchLang = (lang: Lang): void => {
  void fetchDoc(localizePath(lang, location.pathname)).catch(() => {});
};

/** Hijos que cuentan para el emparejado: sin espacios sueltos ni comentarios, y atravesando
 *  los pin-spacer que ScrollTrigger mete alrededor de los elementos pineados. */
const meaningfulChildren = (el: Element): ChildNode[] => {
  const out: ChildNode[] = [];
  el.childNodes.forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      if (node.nodeValue?.trim()) out.push(node);
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      const child = node as Element;
      if (child.classList.contains("pin-spacer") && child.firstElementChild) out.push(child.firstElementChild);
      else out.push(child);
    }
  });
  return out;
};

const copyAttrs = (live: Element, next: Element) => {
  for (const { name, value } of Array.from(next.attributes)) {
    if (isTranslatableAttr(name) && live.getAttribute(name) !== value) live.setAttribute(name, value);
  }
};

const swapTree = (live: Element, next: Element): void => {
  if (live.tagName !== next.tagName) return;
  copyAttrs(live, next);
  if (SKIP_TAGS.has(live.tagName) || live.hasAttribute("data-i18n-skip")) return;

  const a = meaningfulChildren(live);
  const b = meaningfulChildren(next);

  // Emparejado en orden que tolera nodos de más o de menos en el árbol vivo (el loader ya se
  // quitó, extensiones que inyectan al final del body…): cada nodo nuevo busca hacia adelante el
  // primer compatible y lo que no encuentra pareja se deja tal cual. Las clases no cuentan para
  // emparejar porque JS las cambia todo el tiempo (tabs, activos); el id sí.
  let i = 0;
  for (const n of b) {
    const j = a.findIndex((l, k) => k >= i && compatible(l, n));
    if (j === -1) continue;
    const l = a[j];
    i = j + 1;
    if (l.nodeType === Node.TEXT_NODE) {
      if (l.nodeValue !== n.nodeValue) l.nodeValue = n.nodeValue;
    } else {
      swapTree(l as Element, n as Element);
    }
  }
};

const compatible = (l: ChildNode, n: ChildNode): boolean => {
  if (l.nodeType !== n.nodeType) return false;
  if (l.nodeType === Node.TEXT_NODE) return true;
  const le = l as Element;
  const ne = n as Element;
  return le.tagName === ne.tagName && le.id === ne.id;
};

const swapHead = (next: Document) => {
  document.title = next.title;
  next.head.querySelectorAll<HTMLMetaElement>("meta[name], meta[property]").forEach((meta) => {
    const key = meta.hasAttribute("name") ? `name="${meta.name}"` : `property="${meta.getAttribute("property")}"`;
    document.head.querySelector(`meta[${key}]`)?.setAttribute("content", meta.content);
  });
  const canonical = next.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (canonical) document.head.querySelector('link[rel="canonical"]')?.setAttribute("href", canonical.getAttribute("href")!);
};

let busy = false;

/**
 * Cambia la página al idioma pedido. `push` agrega una entrada al historial (botón);
 * en popstate se cambia sin tocarlo. Si algo falla, cae a la navegación normal.
 */
export const switchLang = async (lang: Lang, { push = true } = {}): Promise<void> => {
  if (busy || lang === currentLang()) return;
  busy = true;
  const path = localizePath(lang, location.pathname);
  try {
    const next = await fetchDoc(path);
    swapHead(next);
    swapTree(document.body, next.body);
    document.documentElement.lang = next.documentElement.lang || lang;
    if (push) history.pushState({ lang }, "", path + location.search + location.hash);
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      /* modo privado: no pasa nada */
    }
    window.dispatchEvent(new CustomEvent<Lang>(LANG_CHANGE, { detail: lang }));
  } catch {
    location.href = path + location.hash;
  } finally {
    busy = false;
  }
};

let wired = false;

/** Conecta los botones [data-lang-toggle] de la página. Idempotente. */
export const initLangToggle = (): void => {
  if (wired) return;
  wired = true;

  const sync = () => {
    const lang = currentLang();
    document.querySelectorAll<HTMLElement>("[data-lang-toggle]").forEach((btn) => {
      btn.dataset.lang = lang;
      btn.querySelectorAll<HTMLElement>("[data-lang-option]").forEach((opt) => {
        opt.classList.toggle("is-on", opt.dataset.langOption === lang);
      });
    });
  };

  document.querySelectorAll<HTMLAnchorElement>("[data-lang-toggle]").forEach((btn) => {
    const other = (): Lang => (currentLang() === "es" ? "en" : "es");
    btn.addEventListener("pointerenter", () => prefetchLang(other()), { passive: true });
    btn.addEventListener("focus", () => prefetchLang(other()));
    btn.addEventListener("click", (e) => {
      // Con modificadores (abrir en pestaña nueva) se respeta el link tal cual.
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      void switchLang(other());
    });
  });

  window.addEventListener(LANG_CHANGE, sync);
  window.addEventListener("popstate", () => {
    const lang = langFromPath(location.pathname);
    if (lang !== currentLang()) void switchLang(lang, { push: false });
  });
  sync();
};
