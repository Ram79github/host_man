import type { EnvironmentValues } from "./types";

const VARIABLE_PATTERN = /\{\{\s*([A-Za-z_][A-Za-z0-9_.-]*)\s*\}\}/g;

export function interpolateEnvironmentVariables(
  template: string,
  values?: EnvironmentValues,
) {
  if (!values) return { value: template, missing: [] as string[] };

  const missing = new Set<string>();
  const value = template.replace(VARIABLE_PATTERN, (placeholder, name: string) => {
    if (!Object.hasOwn(values, name)) {
      missing.add(name);
      return placeholder;
    }
    return values[name];
  });

  return { value, missing: [...missing] };
}
