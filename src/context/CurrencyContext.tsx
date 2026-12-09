import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import AsyncStorage from
  '@react-native-async-storage/async-storage';

/**
 * Prices are stored in the database in VND.
 * This context only changes how prices are DISPLAYED.
 * Payments (COD, VNPay) are always charged in VND.
 */

export type Currency = 'VND' | 'USD';

const CURRENCY_KEY = 'hm-currency';

// Fixed exchange rate: 1 USD = 25,000 VND (change here if needed)
export const USD_TO_VND = 25000;

// Module-level values so plain helper functions can format prices
let currentCurrency: Currency = 'VND';
let currentRate = USD_TO_VND;

const formatVnd = (vnd: number): string =>
  Math.round(vnd)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' đ';

const formatUsd = (vnd: number): string => {
  const usd = vnd / currentRate;
  const [intPart, decPart] = usd.toFixed(2).split('.');
  return (
    '$' +
    intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',') +
    '.' +
    decPart
  );
};

/** Format a VND amount in the currency the user selected. */
export const formatMoney = (
  value: number | string | null | undefined,
): string => {
  const vnd = Number(value ?? 0) || 0;
  return currentCurrency === 'USD'
    ? formatUsd(vnd)
    : formatVnd(vnd);
};

/** Always format in VND (e.g. the amount actually charged). */
export const formatMoneyVnd = (
  value: number | string | null | undefined,
): string => formatVnd(Number(value ?? 0) || 0);

type CurrencyContextType = {
  currency: Currency;
  rate: number;
  setCurrency: (c: Currency) => void;
  toggleCurrency: () => void;
  formatPrice: (
    value: number | string | null | undefined,
  ) => string;
};

const CurrencyContext =
  createContext<CurrencyContextType>({
    currency: 'VND',
    rate: USD_TO_VND,
    setCurrency: () => {},
    toggleCurrency: () => {},
    formatPrice: formatMoney,
  });

export function CurrencyProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [currency, setCurrencyState] =
    useState<Currency>('VND');
  const rate = USD_TO_VND;

  // keep module-level values in sync before children render
  currentCurrency = currency;
  currentRate = rate;

  useEffect(() => {
    const load = async () => {
      try {
        const saved =
          await AsyncStorage.getItem(CURRENCY_KEY);
        if (saved === 'USD' || saved === 'VND') {
          setCurrencyState(saved);
        }

      } catch {
        // ignore
      }
    };
    load();
  }, []);

  const setCurrency = useCallback((c: Currency) => {
    setCurrencyState(c);
    AsyncStorage.setItem(CURRENCY_KEY, c).catch(() => {});
  }, []);

  const toggleCurrency = useCallback(() => {
    setCurrency(currency === 'VND' ? 'USD' : 'VND');
  }, [currency, setCurrency]);

  const value = useMemo(
    () => ({
      currency,
      rate,
      setCurrency,
      toggleCurrency,
      formatPrice: formatMoney,
    }),
    [currency, rate, setCurrency, toggleCurrency],
  );

  return (
    <CurrencyContext.Provider value={value}>
      {children}
    </CurrencyContext.Provider>
  );
}

export const useCurrency = () =>
  useContext(CurrencyContext);