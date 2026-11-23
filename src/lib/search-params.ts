export type SearchParams = Promise<
  Record<string, string | string[] | undefined>
>;

/** Primer valor de un parámetro de query (los repetidos se ignoran). */
export function firstParam(
  value: string | string[] | undefined,
): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}
