import { useQuery, UseQueryResult } from '@tanstack/react-query';

import { AgrometWeek, createAgrometDataSource } from './agromet';

const agrometDataSource = createAgrometDataSource();

// Per place. The persisted query cache keeps the last week for offline use.
export const agrometQueryKey = (latitude: number | undefined, longitude: number | undefined) =>
  ['agromet-week', latitude, longitude] as const;

// Weekly figures change slowly; refetch at most hourly.
const AGROMET_STALE_TIME = 60 * 60 * 1000;

export function useAgrometWeekQuery(latitude: number | undefined, longitude: number | undefined): UseQueryResult<AgrometWeek, Error> {
  return useQuery({
    queryKey: agrometQueryKey(latitude, longitude),
    queryFn: async () => {
      try {
        return await agrometDataSource.getWeek(latitude!, longitude!);
      } catch (error) {
        console.error('Loading agromet data rejected:', error);
        throw new Error('There was a problem getting the farming conditions. Please try again later.');
      }
    },
    enabled: latitude !== undefined && longitude !== undefined,
    staleTime: AGROMET_STALE_TIME,
  });
}
