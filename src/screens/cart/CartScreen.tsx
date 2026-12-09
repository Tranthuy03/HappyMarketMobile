import {
  authHeaders,
} from '../../services/http';

import React, {
  useCallback,
  useMemo,
  useState,
} from 'react';

import {
  Alert,
  Image,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  ActivityIndicator,
  Button,
  IconButton,
  Text,
} from 'react-native-paper';

import {
  useFocusEffect,
} from '@react-navigation/native';

import AsyncStorage from
  '@react-native-async-storage/async-storage';

import type {
  NativeStackScreenProps,
} from '@react-navigation/native-stack';

import type {
  RootStackParamList,
} from '../../navigation/types';

import type {
  Cart,
  CartItem,
} from '../../models/Cart';

import type {
  Product,
} from '../../models/Product';

import {
  deleteCartItemApi,
  getCartApi,
  getProductDetailApi,
  normalizeImageUrl,
  updateCartItemApi,
} from '../../services/api';

import {
  useCart,
} from '../../context/CartContext';

import CommonHeader from
  '../../components/common/CommonHeader';

import {
  formatMoney as formatPrice,
  useCurrency,
} from '../../context/CurrencyContext';

type Props = NativeStackScreenProps<
  RootStackParamList,
  'Cart'
>;

export default function CartScreen({
  navigation,
}: Props) {
  useCurrency();

  const {
    cartCount,
    refreshCartCount,
  } = useCart();

  const [cart, setCart] =
    useState<Cart | null>(null);

  const [items, setItems] =
    useState<CartItem[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [updatingId, setUpdatingId] =
    useState<number | null>(null);

  const [
    errorMessage,
    setErrorMessage,
  ] = useState('');

  const loadCart =
    useCallback(
      async (): Promise<void> => {
        try {
          setLoading(true);
          setErrorMessage('');

          const userIdString =
            await AsyncStorage.getItem(
              'userId',
            );

          console.log(
            'Stored userId:',
            userIdString,
          );

          if (!userIdString) {
            throw new Error(
              'User ID was not found. Please login again.',
            );
          }

          const userId =
            Number(userIdString);

          if (
            !Number.isInteger(
              userId,
            ) ||
            userId <= 0
          ) {
            throw new Error(
              'Invalid user ID.',
            );
          }

          console.log(
            'Current userId:',
            userId,
          );

          console.log(
            'Cart API:',
            getCartApi(userId),
          );

          const response =
            await fetch(
              getCartApi(userId),
              {
                method: 'GET',

                headers: await authHeaders(),
              },
            );

          if (!response.ok) {
            const message =
              await response.text();

            throw new Error(
              message ||
              `Cart API error: ${response.status}`,
            );
          }

          const cartData: Cart =
            await response.json();

          console.log(
            'Cart data:',
            cartData,
          );

          const enrichedItems =
            await Promise.all(
              (
                cartData.items ?? []
              ).map(
                async item => {
                  try {
                    const productResponse =
                      await fetch(
                        getProductDetailApi(
                          item.productId,
                        ),
                        {
                          method:
                            'GET',

                          headers: {
                            Accept:
                              'application/json',
                          },
                        },
                      );

                    if (
                      !productResponse.ok
                    ) {
                      return {
                        ...item,
                        isSelected:
                          true,
                      };
                    }

                    const product:
                      Product =
                      await productResponse.json();

                    return {
                      ...item,

                      productName:
                        product.productName,

                      image:
                        product.image,

                      unit:
                        product.unit,

                      quantityInStock:
                        product.quantityInStock,

                      isSelected:
                        true,
                    };
                  } catch (
                  productError
                  ) {
                    console.log(
                      'Load product error:',
                      productError,
                    );

                    return {
                      ...item,
                      isSelected:
                        true,
                    };
                  }
                },
              ),
            );

          setCart(cartData);
          setItems(enrichedItems);

          await refreshCartCount();
        } catch (error) {
          console.log(
            'Load cart error:',
            error,
          );

          setCart(null);
          setItems([]);

          setErrorMessage(
            error instanceof Error
              ? error.message
              : 'Cannot load your basket.',
          );
        } finally {
          setLoading(false);
        }
      },
      [refreshCartCount],
    );

  useFocusEffect(
    useCallback(() => {
      loadCart();
    }, [loadCart]),
  );

  const selectedItems =
    useMemo(
      () =>
        items.filter(
          item =>
            item.isSelected,
        ),
      [items],
    );

  const allSelected =
    items.length > 0 &&
    selectedItems.length ===
    items.length;

  const selectedTotal =
    useMemo(
      () =>
        selectedItems.reduce(
          (
            total,
            item,
          ) =>
            total +
            item.subtotal,
          0,
        ),
      [selectedItems],
    );

  const toggleItem = (
    cartDetailId: number,
  ): void => {
    setItems(current =>
      current.map(item =>
        item.cartDetailId ===
          cartDetailId
          ? {
            ...item,

            isSelected:
              !item.isSelected,
          }
          : item,
      ),
    );
  };

  const toggleSelectAll =
    (): void => {
      const nextValue =
        !allSelected;

      setItems(current =>
        current.map(item => ({
          ...item,

          isSelected:
            nextValue,
        })),
      );
    };

  const updateQuantity =
    async (
      item: CartItem,
      nextQuantity: number,
    ): Promise<void> => {
      if (
        nextQuantity < 1
      ) {
        return;
      }

      if (
        item.quantityInStock !==
        undefined &&
        nextQuantity >
        item.quantityInStock
      ) {
        Alert.alert(
          'Maximum quantity',
          'The requested quantity is greater than available stock.',
        );

        return;
      }

      try {
        setUpdatingId(
          item.cartDetailId,
        );

        const response =
          await fetch(
            updateCartItemApi(
              item.cartDetailId,
            ),
            {
              method: 'PUT',

              headers: await authHeaders(),

              body:
                JSON.stringify({
                  quantity:
                    nextQuantity,
                }),
            },
          );

        if (!response.ok) {
          const message =
            await response.text();

          throw new Error(
            message ||
            `Update cart error: ${response.status}`,
          );
        }

        const updatedCart:
          Cart =
          await response.json();

        const updatedItem =
          updatedCart.items.find(
            value =>
              value.cartDetailId ===
              item.cartDetailId,
          );

        setCart(updatedCart);

        setItems(current =>
          current.map(value =>
            value.cartDetailId ===
              item.cartDetailId
              ? {
                ...value,

                quantity:
                  updatedItem
                    ?.quantity ??
                  nextQuantity,

                unitPrice:
                  updatedItem
                    ?.unitPrice ??
                  value.unitPrice,

                subtotal:
                  updatedItem
                    ?.subtotal ??
                  value.unitPrice *
                  nextQuantity,
              }
              : value,
          ),
        );

        await refreshCartCount();
      } catch (error) {
        console.log(
          'Update quantity error:',
          error,
        );

        Alert.alert(
          'Cannot update quantity',

          error instanceof Error
            ? error.message
            : 'Please try again.',
        );
      } finally {
        setUpdatingId(
          null,
        );
      }
    };

  const removeItem =
    async (
      item: CartItem,
    ): Promise<void> => {
      try {
        setUpdatingId(
          item.cartDetailId,
        );

        const response =
          await fetch(
            deleteCartItemApi(
              item.cartDetailId,
            ),
            {
              method:
                'DELETE',

              headers: await authHeaders(),
            },
          );

        if (!response.ok) {
          const message =
            await response.text();

          throw new Error(
            message ||
            `Delete cart error: ${response.status}`,
          );
        }

        const updatedCart:
          Cart =
          await response.json();

        setCart(updatedCart);

        setItems(current =>
          current.filter(
            value =>
              value.cartDetailId !==
              item.cartDetailId,
          ),
        );

        await refreshCartCount();
      } catch (error) {
        console.log(
          'Remove item error:',
          error,
        );

        Alert.alert(
          'Cannot remove product',

          error instanceof Error
            ? error.message
            : 'Please try again.',
        );
      } finally {
        setUpdatingId(
          null,
        );
      }
    };

  const confirmRemove = (
    item: CartItem,
  ): void => {
    Alert.alert(
      'Remove product',

      `Remove ${item.productName ??
      'this product'
      } from your basket?`,

      [
        {
          text: 'Cancel',
          style: 'cancel',
        },

        {
          text: 'Remove',
          style:
            'destructive',

          onPress: () =>
            removeItem(item),
        },
      ],
    );
  };

  const handleCheckout =
    (): void => {
      if (
        selectedItems.length ===
        0
      ) {
        Alert.alert(
          'No products selected',
          'Please select at least one product.',
        );

        return;
      }

      navigation.navigate(
        'Checkout',
        {
          source: 'cart',

          items:
            selectedItems.map(
              item => ({
                cartDetailId:
                  item.cartDetailId,

                productId:
                  item.productId,

                quantity:
                  item.quantity,

                unitPrice:
                  item.unitPrice,

                subtotal:
                  item.subtotal,

                productName:
                  item.productName,

                image:
                  item.image,

                unit:
                  item.unit,
              }),
            ),
        },
      );
    };

  if (loading) {
    return (
      <SafeAreaView
        style={
          styles.safeArea
        }
      >
        <View
          style={
            styles.centerContainer
          }
        >
          <ActivityIndicator
            size="large"
            color="#007A4D"
          />

          <Text
            style={
              styles.loadingText
            }
          >
            Loading your basket...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (errorMessage) {
    return (
      <SafeAreaView
        style={
          styles.safeArea
        }
      >
        <View
          style={
            styles.centerContainer
          }
        >
          <IconButton
            icon="alert-circle-outline"
            size={54}
            iconColor="#B3261E"
          />

          <Text
            style={
              styles.errorTitle
            }
          >
            Basket unavailable
          </Text>

          <Text
            style={
              styles.errorText
            }
          >
            {errorMessage}
          </Text>

          <Button
            mode="contained"
            buttonColor="#007A4D"
            onPress={
              loadCart
            }
          >
            Try again
          </Button>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={
        styles.safeArea
      }
    >
      <CommonHeader
        title="Your Basket"
        cartCount={cartCount}
        onBack={() =>
          navigation.goBack()
        }
      />

      <View
        style={
          styles.selectRow
        }
      >
        <TouchableOpacity
          style={
            styles.selectLeft
          }
          activeOpacity={0.75}
          onPress={
            toggleSelectAll
          }
        >
          <SelectionBox
            selected={
              allSelected
            }
          />

          <Text
            style={
              styles.selectText
            }
          >
            Select All
          </Text>
        </TouchableOpacity>

        <Text
          style={
            styles.selectedCount
          }
        >
          {selectedItems.length}{' '}
          item
          {selectedItems.length ===
            1
            ? ''
            : 's'}{' '}
          selected
        </Text>
      </View>

      {items.length === 0 ? (
        <View
          style={
            styles.emptyContainer
          }
        >
          <IconButton
            icon="cart-outline"
            size={72}
            iconColor="#AAB8AE"
          />

          <Text
            style={
              styles.emptyTitle
            }
          >
            Your basket is empty
          </Text>

          <Text
            style={
              styles.emptyText
            }
          >
            Add some products to
            start shopping.
          </Text>

          <Button
            mode="contained"
            buttonColor="#007A4D"
            onPress={() =>
              navigation.navigate(
                'Home',
              )
            }
          >
            Continue Shopping
          </Button>
        </View>
      ) : (
        <>
          <ScrollView
            showsVerticalScrollIndicator={
              false
            }
            contentContainerStyle={
              styles.listContent
            }
          >
            {items.map(
              item => (
                <CartItemCard
                  key={
                    item.cartDetailId
                  }

                  item={item}

                  disabled={
                    updatingId ===
                    item.cartDetailId
                  }

                  onToggle={() =>
                    toggleItem(
                      item.cartDetailId,
                    )
                  }

                  onDecrease={() =>
                    updateQuantity(
                      item,
                      item.quantity -
                      1,
                    )
                  }

                  onIncrease={() =>
                    updateQuantity(
                      item,
                      item.quantity +
                      1,
                    )
                  }

                  onDelete={() =>
                    confirmRemove(
                      item,
                    )
                  }
                />
              ),
            )}
          </ScrollView>

          <View
            style={
              styles.footer
            }
          >
            <View
              style={
                styles.footerTop
              }
            >
              <TouchableOpacity
                style={
                  styles.selectLeft
                }
                activeOpacity={
                  0.75
                }
                onPress={
                  toggleSelectAll
                }
              >
                <SelectionBox
                  selected={
                    allSelected
                  }
                />

                <Text
                  style={
                    styles.footerSelectText
                  }
                >
                  Select All (
                  {items.length})
                </Text>
              </TouchableOpacity>

              <View
                style={
                  styles.totalContainer
                }
              >
                <Text
                  style={
                    styles.totalLabel
                  }
                >
                  TOTAL PRICE
                </Text>

                <Text
                  style={
                    styles.totalPrice
                  }
                >
                  {formatPrice(
                    selectedTotal,
                  )}
                </Text>
              </View>
            </View>

            <Button
              mode="contained"
              icon="arrow-right"

              contentStyle={
                styles.checkoutContent
              }

              buttonColor="#007A4D"

              disabled={
                selectedItems.length ===
                0
              }

              onPress={
                handleCheckout
              }
            >
              Checkout Now
            </Button>

            <Button
              mode="outlined"
              textColor="#007A4D"

              style={
                styles.continueButton
              }

              contentStyle={
                styles.continueContent
              }

              onPress={() =>
                navigation.navigate(
                  'Home',
                )
              }
            >
              Continue Shopping
            </Button>
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

type SelectionBoxProps = {
  selected: boolean;
};

function SelectionBox({
  selected,
}: SelectionBoxProps) {
  return (
    <View
      style={[
        styles.selectionBox,

        selected &&
        styles.selectionBoxSelected,
      ]}
    >
      {selected && (
        <Text
          style={
            styles.selectionCheck
          }
        >
          ✓
        </Text>
      )}
    </View>
  );
}

type CartItemCardProps = {
  item: CartItem;
  disabled: boolean;
  onToggle: () => void;
  onDecrease: () => void;
  onIncrease: () => void;
  onDelete: () => void;
};

function CartItemCard({
  item,
  disabled,
  onToggle,
  onDecrease,
  onIncrease,
  onDelete,
}: CartItemCardProps) {
  useCurrency();

  const [
    imageError,
    setImageError,
  ] = useState(false);

  const imageUrl =
    normalizeImageUrl(
      item.image ?? null,
    );

  return (
    <View
      style={[
        styles.itemCard,

        item.isSelected &&
        styles.itemCardSelected,

        disabled &&
        styles.disabledCard,
      ]}
    >
      <TouchableOpacity
        activeOpacity={0.75}
        onPress={onToggle}
        disabled={disabled}
      >
        <SelectionBox
          selected={
            item.isSelected ===
            true
          }
        />
      </TouchableOpacity>

      <View
        style={
          styles.imageBox
        }
      >
        {imageUrl &&
          !imageError ? (
          <Image
            source={{
              uri: imageUrl,
            }}
            style={
              styles.itemImage
            }
            resizeMode="contain"
            onError={() =>
              setImageError(
                true,
              )
            }
          />
        ) : (
          <IconButton
            icon="image-outline"
            size={30}
            iconColor="#AAB8AE"
          />
        )}
      </View>

      <View
        style={
          styles.itemInfo
        }
      >
        <View
          style={
            styles.itemTop
          }
        >
          <Text
            style={
              styles.itemName
            }
            numberOfLines={2}
          >
            {item.productName ??
              `Product ${item.productId}`}
          </Text>

          <IconButton
            icon="delete-outline"
            size={18}
            iconColor="#A8B6AC"
            style={
              styles.deleteButton
            }
            disabled={
              disabled
            }
            onPress={
              onDelete
            }
          />
        </View>

        {item.unit ? (
          <Text
            style={
              styles.itemUnit
            }
          >
            {item.unit}
          </Text>
        ) : null}

        <View
          style={
            styles.itemBottom
          }
        >
          <Text
            style={
              styles.itemPrice
            }
          >
            {formatPrice(
              item.subtotal,
            )}
          </Text>

          <View
            style={
              styles.quantitySelector
            }
          >
            <IconButton
              icon="minus"
              size={16}
              iconColor="#007A4D"

              style={
                styles.quantityButton
              }

              disabled={
                disabled ||
                item.quantity <=
                1
              }

              onPress={
                onDecrease
              }
            />

            {disabled ? (
              <ActivityIndicator
                size={14}
                color="#007A4D"
              />
            ) : (
              <Text
                style={
                  styles.quantityText
                }
              >
                {item.quantity}
              </Text>
            )}

            <IconButton
              icon="plus"
              size={16}
              iconColor="#007A4D"

              style={
                styles.quantityButton
              }

              disabled={
                disabled ||
                (
                  item.quantityInStock !==
                  undefined &&
                  item.quantity >=
                  item.quantityInStock
                )
              }

              onPress={
                onIncrease
              }
            />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles =
  StyleSheet.create({
    safeArea: {
      flex: 1,
      paddingTop: 77,
      backgroundColor:
        '#FFFFFF',
    },

    selectRow: {
      minHeight: 70,
      paddingHorizontal: 38,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent:
        'space-between',
    },

    selectLeft: {
      flexDirection: 'row',
      alignItems: 'center',
    },

    selectionBox: {
      width: 20,
      height: 20,
      borderWidth: 1.4,
      borderColor:
        '#B8C9BF',
      borderRadius: 6,
      backgroundColor:
        '#FFFFFF',
      alignItems: 'center',
      justifyContent:
        'center',
    },

    selectionBoxSelected: {
      borderColor:
        '#007A4D',
      backgroundColor:
        '#007A4D',
    },

    selectionCheck: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '800',
    },

    selectText: {
      marginLeft: 10,
      color: '#1D2D42',
      fontSize: 13,
    },

    selectedCount: {
      color: '#007A4D',
      fontSize: 12,
    },

    listContent: {
      paddingHorizontal: 24,
      paddingBottom: 245,
    },

    itemCard: {
      minHeight: 112,
      marginBottom: 16,
      padding: 12,
      borderWidth: 1,
      borderColor:
        '#EDF1EE',
      borderRadius: 15,
      backgroundColor:
        '#FFFFFF',
      flexDirection: 'row',
      alignItems: 'center',
    },

    itemCardSelected: {
      borderColor:
        '#CFEFDD',
      backgroundColor:
        '#F0FFF6',
    },

    disabledCard: {
      opacity: 0.65,
    },

    imageBox: {
      width: 72,
      height: 72,
      marginLeft: 12,
      borderRadius: 7,
      backgroundColor:
        '#F5F7F6',
      alignItems: 'center',
      justifyContent:
        'center',
      overflow: 'hidden',
    },

    itemImage: {
      width: '100%',
      height: '100%',
    },

    itemInfo: {
      flex: 1,
      minHeight: 78,
      marginLeft: 14,
      justifyContent:
        'space-between',
    },

    itemTop: {
      flexDirection: 'row',
      alignItems:
        'flex-start',
    },

    itemName: {
      flex: 1,
      paddingRight: 2,
      color: '#2B4056',
      fontSize: 14,
      lineHeight: 18,
    },

    deleteButton: {
      margin: -7,
    },

    itemUnit: {
      color: '#8B9690',
      fontSize: 11,
    },

    itemBottom: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent:
        'space-between',
    },

    itemPrice: {
      color: '#007A4D',
      fontSize: 14,
      fontWeight: '700',
    },

    quantitySelector: {
      minWidth: 96,
      height: 34,
      borderRadius: 18,
      backgroundColor:
        '#FFFFFF',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent:
        'space-between',
    },

    quantityButton: {
      width: 30,
      height: 30,
      margin: 0,
    },

    quantityText: {
      minWidth: 20,
      color: '#32495A',
      fontSize: 13,
      textAlign: 'center',
    },

    footer: {
      position: 'absolute',
      left: 24,
      right: 24,
      bottom: 12,
      padding: 18,
      borderRadius: 16,
      backgroundColor:
        '#FFFFFF',
      elevation: 8,
    },

    footerTop: {
      marginBottom: 12,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent:
        'space-between',
    },

    footerSelectText: {
      marginLeft: 10,
      color: '#1D2D42',
      fontSize: 13,
    },

    totalContainer: {
      alignItems:
        'flex-end',
    },

    totalLabel: {
      color: '#A5ADA8',
      fontSize: 9,
    },

    totalPrice: {
      color: '#007A4D',
      fontSize: 14,
      fontWeight: '700',
    },

    checkoutContent: {
      height: 48,
      flexDirection:
        'row-reverse',
        borderRadius: 10,
    },

    continueButton: {
      marginTop: 10,
      borderColor:
        '#007A4D',
    },

    continueContent: {
      height: 46,
    },

    centerContainer: {
      flex: 1,
      paddingHorizontal: 32,
      alignItems: 'center',
      justifyContent:
        'center',
    },

    loadingText: {
      marginTop: 12,
      color: '#6D7A70',
    },

    errorTitle: {
      color: '#0B1C30',
      fontSize: 18,
      fontWeight: '700',
    },

    errorText: {
      marginTop: 8,
      marginBottom: 18,
      color: '#6D7A70',
      textAlign: 'center',
    },

    emptyContainer: {
      flex: 1,
      paddingHorizontal: 30,
      alignItems: 'center',
      justifyContent:
        'center',
    },

    emptyTitle: {
      color: '#213548',
      fontSize: 18,
      fontWeight: '700',
    },

    emptyText: {
      marginTop: 6,
      marginBottom: 18,
      color: '#839087',
      textAlign: 'center',
    },
  });