import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

import { locationErrorKey, placeByCurrentLocation } from '@/lib/geo/location';
import { jsonStorage } from '@/lib/storage';
import type { PlaceLabel } from '@/lib/geo/place-label';

type LocationState = {
  name: string;
  label?: PlaceLabel;
  lat?: number;
  lon?: number;
  loading: boolean;
  error?: string;
};

type LocationActions = {
  setName: (name: string) => void;
  setLat: (lat: number) => void;
  setLon: (lon: number) => void;
  setLocation: (location: { name: string; lat: number; lon: number; label?: PlaceLabel }) => void;
  resetError: () => void;
  // Resolves the device's GPS position to the nearest known place (see
  // lib/geo/location.ts) — an offline lookup, not a network call.
  getPreciseLocation: () => Promise<void>;
};

export const useLocationStore = create<LocationState & LocationActions>()(
  persist(
    (set, get) => ({
      name: '',
      lat: undefined,
      lon: undefined,
      loading: false,
      error: undefined,

      setName: (name) => set({ name, label: undefined }),
      setLat: (lat) => set({ lat }),
      setLon: (lon) => set({ lon }),
      setLocation: ({ name, lat, lon, label }) => set({ name, lat, lon, label, loading: false, error: undefined }),
      resetError: () => set({ error: undefined }),

      getPreciseLocation: async () => {
        if (get().loading) return;
        set({ loading: true, error: undefined });
        try {
          const place = await placeByCurrentLocation();
          if (!get().loading) return;
          set({ loading: false, name: place.name, lat: place.latitude, lon: place.longitude, label: place.label });
        } catch (error) {
          if (__DEV__) console.info('Loading location rejected:', locationErrorKey(error));
          if (get().loading) set({ loading: false, error: locationErrorKey(error) });
        }
      },
    }),
    {
      name: 'location-store',
      storage: createJSONStorage(() => jsonStorage),
      // loading/error are per-session, not something a restart should
      // resurrect — only the resolved location itself is worth persisting,
      // so the app can render a last-known place instantly on cold start
      // instead of waiting on GPS.
      partialize: (state) => ({ name: state.name, lat: state.lat, lon: state.lon, label: state.label }),
    }
  )
);
