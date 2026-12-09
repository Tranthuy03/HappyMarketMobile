import {
  authHeaders,
} from '../services/http';

import React, {
  createContext,
  useContext,
  useState,
} from 'react';

import AsyncStorage from
  '@react-native-async-storage/async-storage';

import {
  getCartApi,
} from '../services/api';

type CartContextType = {
  cartCount: number;
  refreshCartCount: () => Promise<void>;
};

const CartContext =
  createContext<CartContextType>({
    cartCount: 0,

    refreshCartCount:
      async (): Promise<void> => {},
  });

export function CartProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [
    cartCount,
    setCartCount,
  ] = useState(0);

  const refreshCartCount =
    async (): Promise<void> => {
      try {
        const userIdString =
          await AsyncStorage.getItem(
            'userId',
          );

        if (!userIdString) {
          setCartCount(0);
          return;
        }

        const userId =
          Number(userIdString);

        if (
          !Number.isInteger(userId) ||
          userId <= 0
        ) {
          setCartCount(0);
          return;
        }

        const response =
          await fetch(
            getCartApi(userId),
            { headers: await authHeaders() },
          );

        if (!response.ok) {
          return;
        }

        const data =
          await response.json();

        // Đếm số loại sản phẩm,
        // không cộng quantity
        const total =
          (data.items ?? []).length;

        setCartCount(total);
      } catch (error) {
        console.log(
          'Cart count error:',
          error,
        );
      }
    };

  return (
    <CartContext.Provider
      value={{
        cartCount,
        refreshCartCount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart =
  (): CartContextType => {
    return useContext(
      CartContext,
    );
  };