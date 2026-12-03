export type PublicResult<T> = Readonly<{
  data: T;
  unavailable: boolean;
  confirmedAt?: number;
  priceUncertain?: boolean;
  source?: string;
}>;
