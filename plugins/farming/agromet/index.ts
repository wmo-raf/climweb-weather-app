import { AGROMET_PROVIDER } from '../settings';
import { AgrometDataSource } from './data-source';
import { YrAgrometDataSource } from './yr';

export type { AgrometDataSource, AgrometWeek, DailyRain } from './data-source';

export function createAgrometDataSource(): AgrometDataSource {
  switch (AGROMET_PROVIDER) {
    case 'yr':
    default:
      return new YrAgrometDataSource();
  }
}
