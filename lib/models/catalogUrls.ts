// /models is immutable in production. Version only the network requests,
// keeping model identifiers in saved projects and uploads unchanged.
const revision = 'toy-2';
const catalog = /^\/models\/(?:(?:starters|props)\/[a-z-]+|red-metal-dragon|minion\/minion)\.glb$/;

export function catalogModelUrl(url: string) {
  return catalog.test(url) ? `${url}?v=${revision}` : url;
}

export function catalogCoverUrl(url: string) {
  if (!catalog.test(url)) return null;
  const cover = url.replace('/models/', '/models/previews/').replace(/\.glb$/, '.webp');
  return `${cover}?v=${revision}`;
}
