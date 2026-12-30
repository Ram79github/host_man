export function getInternalReturnPath(value?: string | string[]): string {
  const candidate = Array.isArray(value) ? value[0] : value;
  if (!candidate?.startsWith("/")) return "/";

  try {
    const base = "http://hostman.invalid";
    const destination = new URL(candidate, base);
    if (destination.origin !== base) return "/";
    return `${destination.pathname}${destination.search}${destination.hash}`;
  } catch {
    return "/";
  }
}
