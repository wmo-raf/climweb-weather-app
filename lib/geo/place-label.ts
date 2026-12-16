export type PlaceNames = Record<string, string>;
export type PlaceLabel = { kind: 'place' | 'near' | 'current'; name?: string; names?: PlaceNames };

export function localizedPlaceName(place: { name: string; names?: PlaceNames }, language?: string): string {
  const code = language?.toLowerCase().replace(/_/g, '-');
  return (code && (place.names?.[code]?.trim() || place.names?.[code.split('-')[0]]?.trim())) || place.name;
}

export function displayLocationName(fallback: string, label: PlaceLabel | undefined, language: string | undefined, translate: (key: string, options?: { name: string }) => string): string {
  if (!label) return fallback;
  if (label.kind === 'current') return translate('places.currentLocation');
  const name = localizedPlaceName({ name: label.name ?? fallback, names: label.names }, language);
  return label.kind === 'near' ? translate('places.nearPlace', { name }) : name;
}
