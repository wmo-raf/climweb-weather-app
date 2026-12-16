import { useTranslation } from 'react-i18next';
import { useLocationStore } from '@/lib/store/location.store';
import { displayLocationName } from '@/lib/geo/place-label';

// Derive the display label from the current language, rather than persisting translated text alone.
export function useLocationName(): string {
  const { t, i18n } = useTranslation();
  const name = useLocationStore(s => s.name);
  const label = useLocationStore(s => s.label);
  return displayLocationName(name, label, i18n?.resolvedLanguage ?? i18n?.language, (key, options) => t(key, options));
}
