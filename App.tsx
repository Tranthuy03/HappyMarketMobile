import React from 'react';

import {
  PaperProvider,
} from 'react-native-paper';

import {
  appTheme,
} from './src/theme/theme';

import {
  CartProvider,
} from './src/context/CartContext';


import {
  CurrencyProvider,
} from './src/context/CurrencyContext';

import AppNavigator from
  './src/navigation/AppNavigator';

export default function App() {
  return (
    <PaperProvider theme={appTheme}>
      <CurrencyProvider>
        <CartProvider>
          <AppNavigator />
        </CartProvider>
      </CurrencyProvider>
    </PaperProvider>
  );
}