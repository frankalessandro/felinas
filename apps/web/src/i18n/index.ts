/**
 * Idiomas del sitio. Cada componente declara sus textos al lado de su markup:
 *
 *   const es = { title: "Hola" };
 *   const en: typeof es = { title: "Hello" };   // el tipo obliga a traducir todas las claves
 *   const t = getLang(Astro) === "en" ? en : es;
 *
 * Regla para que el cambio sin recarga funcione: el MARKUP tiene que ser idéntico en los dos
 * idiomas (mismos elementos, mismo orden); solo cambian textos y atributos. langSwap.ts recorre
 * los dos árboles en paralelo y copia texto nodo por nodo.
 */
export type Lang = "es" | "en";

export const LANGS: readonly Lang[] = ["es", "en"];

export const getLang = (astro: { currentLocale?: string | undefined }): Lang =>
  astro.currentLocale === "en" ? "en" : "es";

/**
 * Ruta → la misma ruta en el idioma pedido ("/academia" → "/en/academia/").
 * Siempre termina en "/": el build genera carpetas (academia/index.html) y Cloudflare redirige
 * "/academia" a "/academia/". Enlazar directo a la URL final evita esa redirección y coincide
 * con la canónica que ve Google.
 */
export const localizePath = (lang: Lang, path: string): string => {
  const stripped = stripLangPrefix(path);
  const clean = stripped.endsWith("/") ? stripped : stripped + "/";
  return lang === "es" ? clean : "/en" + clean;
};

/** "/en/academia" → "/academia"; "/en" o "/en/" → "/". */
export const stripLangPrefix = (path: string): string => {
  const stripped = path.replace(/^\/en(?=\/|$)/, "");
  return stripped === "" ? "/" : stripped;
};

export const langFromPath = (path: string): Lang => (/^\/en(\/|$)/.test(path) ? "en" : "es");
