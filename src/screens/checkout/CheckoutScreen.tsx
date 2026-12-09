import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';

import {
  Alert,
  Image,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  TextInput,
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

import {
  authHeaders,
} from '../../services/http';

import type {
  NativeStackScreenProps,
} from '@react-navigation/native-stack';

import type {
  RootStackParamList,
} from '../../navigation/types';

import type {
  Product,
} from '../../models/Product';

import type {
  UserProfile,
} from '../../models/UserProfile';

import type {
  CheckoutItem,
} from '../../models/Checkout';

import {
  CHECKOUT_API,
  getProductDetailApi,
  getUserByIdApi,
  normalizeImageUrl,
} from '../../services/api';

import {
  createVnPayPayment,
} from '../../services/paymentApi';

import {
  validatePromotion,
} from '../../services/promotionApi';

import type {
  PromotionApplyResult,
} from '../../services/promotionApi';

import CommonHeader from
  '../../components/common/CommonHeader';

import {
  useCart,
} from '../../context/CartContext';

import {
  clearAuth,
  getToken,
  getUserId,
} from '../../storage/authStorage';

import {
  formatMoney as formatPrice,
  formatMoneyVnd,
  useCurrency,
} from '../../context/CurrencyContext';

type Props =
  NativeStackScreenProps<
    RootStackParamList,
    'Checkout'
  >;

const DELIVERY_FEE = 30000;

export default function CheckoutScreen({
  navigation,
  route,
}: Props) {
  const {
    currency,
  } = useCurrency();

  const params =
    route.params;

  const {
    refreshCartCount,
  } = useCart();

  const [
    buyNowProduct,
    setBuyNowProduct,
  ] =
    useState<Product | null>(
      null,
    );

  const [
    loading,
    setLoading,
  ] =
    useState(
      params.source ===
        'buyNow',
    );

  const [
    addressLoading,
    setAddressLoading,
  ] =
    useState(true);

  const [
    errorMessage,
    setErrorMessage,
  ] =
    useState('');

  const [
    userProfile,
    setUserProfile,
  ] =
    useState<
      UserProfile | null
    >(null);

  const [
    paymentMethod,
    setPaymentMethod,
  ] =
    useState<
      'cod' | 'vnpay'
    >('cod');

  const [
    placingOrder,
    setPlacingOrder,
  ] =
    useState(false);

  // ===== PROMOTION =====
  const [
    promoInput,
    setPromoInput,
  ] = useState('');

  const [
    appliedPromo,
    setAppliedPromo,
  ] =
    useState<PromotionApplyResult | null>(
      null,
    );

  const [
    applyingPromo,
    setApplyingPromo,
  ] = useState(false);

  const [
    promoError,
    setPromoError,
  ] = useState('');

  const loadAddress =
    useCallback(
      async (): Promise<void> => {
        try {
          setAddressLoading(
            true,
          );

          const [
            userId,
            token,
          ] =
            await Promise.all([
              getUserId(),
              getToken(),
            ]);

          if (
            !userId ||
            !token
          ) {
            setUserProfile(null);

            await clearAuth();

            navigation.reset({
              index: 0,

              routes: [
                {
                  name:
                    'Login',
                },
              ],
            });

            return;
          }

          const response =
            await fetch(
              getUserByIdApi(
                userId,
              ),
              {
                method:
                  'GET',

                headers: await authHeaders(),
              },
            );

          if (
            response.status ===
            401
          ) {
            setUserProfile(null);

            await clearAuth();

            navigation.reset({
              index: 0,

              routes: [
                {
                  name:
                    'Login',
                },
              ],
            });

            return;
          }

          if (
            !response.ok
          ) {
            const message =
              await response.text();

            throw new Error(
              message ||
                'Cannot load delivery address.',
            );
          }

          const data:
            UserProfile =
            await response.json();

          const addressValue =
            data.address
              ?.trim() ??
            '';

          if (!addressValue) {
            setUserProfile(null);

            return;
          }

          setUserProfile(data);
        } catch (error) {
          console.log(
            'Load checkout address error:',
            error,
          );

          setUserProfile(null);
        } finally {
          setAddressLoading(
            false,
          );
        }
      },
      [navigation],
    );

  useFocusEffect(
    useCallback(() => {
      loadAddress();
    }, [loadAddress]),
  );

  const loadBuyNowProduct =
    async (): Promise<void> => {
      if (
        params.source !==
        'buyNow'
      ) {
        return;
      }

      try {
        setLoading(true);

        setErrorMessage('');

        const response =
          await fetch(
            getProductDetailApi(
              params.productId,
            ),
            {
              method: 'GET',

              headers: {
                Accept:
                  'application/json',
              },
            },
          );

        if (
          !response.ok
        ) {
          throw new Error(
            `Product API error: ${response.status}`,
          );
        }

        const data:
          Product =
          await response.json();

        setBuyNowProduct(
          data,
        );
      } catch (error) {
        console.log(
          'Checkout product error:',
          error,
        );

        setBuyNowProduct(
          null,
        );

        setErrorMessage(
          'Cannot load checkout information.',
        );
      } finally {
        setLoading(false);
      }
    };

  useEffect(() => {
    if (
      params.source ===
      'buyNow'
    ) {
      loadBuyNowProduct();
    } else {
      setLoading(false);

      setErrorMessage('');
    }
  }, [
    params.source,

    params.source ===
    'buyNow'
      ? params.productId
      : null,
  ]);

  const checkoutItems =
    useMemo<
      CheckoutItem[]
    >(
      () => {
        if (
          params.source ===
          'cart'
        ) {
          return params.items;
        }

        if (
          !buyNowProduct
        ) {
          return [];
        }

        return [
          {
            productId:
              buyNowProduct
                .productId,

            quantity:
              params.quantity,

            unitPrice:
              buyNowProduct
                .salePrice,

            subtotal:
              buyNowProduct
                .salePrice *
              params.quantity,

            productName:
              buyNowProduct
                .productName,

            image:
              buyNowProduct
                .image,

            unit:
              buyNowProduct
                .unit,
          },
        ];
      },
      [
        params,
        buyNowProduct,
      ],
    );

  const subtotal =
    useMemo(
      () =>
        checkoutItems.reduce(
          (
            total,
            item,
          ) =>
            total +
            item.subtotal,
          0,
        ),
      [checkoutItems],
    );

  const deliveryFee =
    checkoutItems.length >
    0
      ? DELIVERY_FEE
      : 0;

  // Chỉ để hiển thị trước; server tự kiểm tra + tính lại khi checkout
  const discount =
    appliedPromo?.discount ?? 0;

  const total =
    subtotal -
    discount +
    deliveryFee;

  // Tiền hàng thay đổi -> mã đã áp không còn chắc đúng, bỏ để áp lại
  useEffect(() => {
    setAppliedPromo(null);
  }, [subtotal]);

  const applyPromo =
    async (
      rawCode: string,
    ): Promise<void> => {
      const code =
        rawCode.trim();

      if (!code) {
        setPromoError(
          'Please enter a promo code.',
        );

        return;
      }

      try {
        setApplyingPromo(true);
        setPromoError('');

        const result =
          await validatePromotion(
            code,
            subtotal,
          );

        setAppliedPromo(result);
        setPromoInput(result.code);
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : 'Invalid promotion code.';

        setAppliedPromo(null);
        setPromoError(message);

        Alert.alert(
          'Cannot apply code',
          message,
        );
      } finally {
        setApplyingPromo(false);
      }
    };

  const removePromo =
    (): void => {
      setAppliedPromo(null);
      setPromoInput('');
      setPromoError('');
    };

  const openAddressPage =
    (): void => {
      navigation.navigate(
        'AddAddress',
      );
    };

  const handleSelectVNPay =
    (): void => {
      setPaymentMethod(
        'vnpay',
      );
    };

  const handleSelectCOD =
    (): void => {
      setPaymentMethod(
        'cod',
      );
    };

  const handlePlaceOrder =
    async (): Promise<void> => {
      if (
        addressLoading ||
        placingOrder
      ) {
        return;
      }

      if (!userProfile) {
        Alert.alert(
          'Delivery address required',
          'Please add a delivery address before placing your order.',
        );

        return;
      }

      if (
        checkoutItems.length ===
        0
      ) {
        Alert.alert(
          'Empty order',
          'There are no products to checkout.',
        );

        return;
      }

      try {
        setPlacingOrder(true);

        const userIdString =
          await getUserId();

        if (
          !userIdString
        ) {
          Alert.alert(
            'Login required',
            'Please login again.',
          );

          return;
        }

        const userId =
          Number(
            userIdString,
          );

        if (
          !Number.isInteger(
            userId,
          ) ||
          userId <= 0
        ) {
          Alert.alert(
            'Invalid user',
            'User ID is invalid.',
          );

          return;
        }

        const response =
          await fetch(
            CHECKOUT_API,
            {
              method: 'POST',

              headers: await authHeaders(),

              body:
                JSON.stringify({
                  userId,

                  receiverName:
                    userProfile.fullName
                      ?.trim() ?? '',

                  receiverPhone:
                    userProfile.phone
                      ?.trim() ?? '',

                  shippingAddress:
                    userProfile.address
                      ?.trim() ?? '',

                  paymentMethod:
                    paymentMethod ===
                    'cod'
                      ? 'COD'
                      : 'VNPay',
                  // Chỉ checkout các dòng giỏ hàng đang hiển thị
                  // (thay vì toàn bộ giỏ)
                  // Server kiểm tra lại mã và tự tính tiền giảm
                  promotionCode:
                    appliedPromo?.code ??
                    null,

                  cartDetailIds:
                    checkoutItems
                      .map(item => item.cartDetailId)
                      .filter(
                        (id): id is number =>
                          typeof id === 'number',
                      ),
                }),
            },
          );

        if (
          !response.ok
        ) {
          const text =
            await response.text();

          // Backend trả { message: "..." } -> lấy đúng câu thông báo
          let message = text;

          try {
            const data =
              JSON.parse(text);

            message =
              data.message ||
              data.title ||
              text;
          } catch {
            // text thường, giữ nguyên
          }

          throw new Error(
            message ||
              `Checkout error: ${response.status}`,
          );
        }

        const order =
          await response.json();

        await refreshCartCount();

        const orderSuccess = {
          orderId:
            order.orderId,

          total:
            order.finalAmount,

          items:
            order.items.map(
              (item: {
                productId: number;
                productName?: string;
                quantity: number;
                subtotal: number;
              }) => ({
                productId:
                  item.productId,

                productName:
                  item.productName,

                quantity:
                  item.quantity,

                subtotal:
                  item.subtotal,
              }),
            ),
        };

        if (
          paymentMethod ===
          'cod'
        ) {
          navigation.replace(
            'OrderSuccess',
            orderSuccess,
          );

          return;
        }

        // ===== VNPAY =====
        // Order đã tạo -> xin link thanh toán VNPay rồi mở WebView
        try {
          const payment =
            await createVnPayPayment(
              order.orderId,
            );

          navigation.replace(
            'PaymentWebView',
            {
              paymentUrl:
                payment.paymentUrl,

              txnRef:
                payment.txnRef,

              orderId:
                order.orderId,

              orderSuccess,
            },
          );
        } catch (paymentError) {
          console.log(
            'Create VNPay payment error:',
            paymentError,
          );

          navigation.replace(
            'PaymentFailed',
            {
              orderId:
                order.orderId,

              orderSuccess,

              message:
                paymentError instanceof Error
                  ? paymentError.message
                  : 'Unable to connect to VNPay.',
            },
          );
        }
      } catch (error) {
        console.log(
          'Place order error:',
          error,
        );

        Alert.alert(
          'Order failed',

          error instanceof Error
            ? error.message
            : 'Cannot place your order. Please try again.',
        );
      } finally {
        setPlacingOrder(false);
      }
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
            Loading checkout...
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
            Checkout unavailable
          </Text>

          <Text
            style={
              styles.errorText
            }
          >
            {errorMessage}
          </Text>

          {params.source ===
            'buyNow' && (
            <Button
              mode="contained"
              buttonColor="#007A4D"
              onPress={
                loadBuyNowProduct
              }
            >
              Try again
            </Button>
          )}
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
        title="Checkout"
        showCart={false}
        onBack={() =>
          navigation.goBack()
        }
      />

      <ScrollView
        showsVerticalScrollIndicator={
          false
        }
        contentContainerStyle={
          styles.content
        }
      >
        {addressLoading ? (
          <View
            style={
              styles.addressLoadingCard
            }
          >
            <ActivityIndicator
              size="small"
              color="#007A4D"
            />

            <Text
              style={
                styles.addressLoadingText
              }
            >
              Loading delivery address...
            </Text>
          </View>
        ) : userProfile ? (
          <View
            style={
              styles.addressCard
            }
          >
            <View
              style={
                styles.addressHeader
              }
            >
              <View
                style={
                  styles.addressHeaderLeft
                }
              >
                <IconButton
                  icon="map-marker"
                  size={19}
                  iconColor="#007A4D"
                  style={
                    styles.noMargin
                  }
                />

                <Text
                  style={
                    styles.addressHeaderText
                  }
                >
                  DELIVERY ADDRESS
                </Text>
              </View>

              <TouchableOpacity
                activeOpacity={
                  0.7
                }
                onPress={
                  openAddressPage
                }
              >
                <Text
                  style={
                    styles.changeText
                  }
                >
                  Change
                </Text>
              </TouchableOpacity>
            </View>

            <Text
              style={
                styles.addressName
              }
            >
              {
                userProfile.fullName
              }

              {userProfile.phone
                ? '  |  '
                : ''}

              {userProfile.phone ? (
                <Text
                  style={
                    styles.addressPhone
                  }
                >
                  {
                    userProfile.phone
                  }
                </Text>
              ) : null}
            </Text>

            <Text
              style={
                styles.addressText
              }
            >
              {
                userProfile.address
              }
            </Text>
          </View>
        ) : (
          <TouchableOpacity
            activeOpacity={0.8}
            style={
              styles.emptyAddressCard
            }
            onPress={
              openAddressPage
            }
          >
            <View
              style={
                styles.emptyAddressHeader
              }
            >
              <View
                style={
                  styles.addressHeaderLeft
                }
              >
                <IconButton
                  icon="map-marker-outline"
                  size={19}
                  iconColor="#007A4D"
                  style={
                    styles.noMargin
                  }
                />

                <Text
                  style={
                    styles.addressHeaderText
                  }
                >
                  DELIVERY ADDRESS
                </Text>
              </View>
            </View>

            <View
              style={
                styles.emptyAddressContent
              }
            >
              <View
                style={
                  styles.addAddressIcon
                }
              >
                <IconButton
                  icon="plus"
                  size={24}
                  iconColor="#007A4D"
                  style={
                    styles.noMargin
                  }
                />
              </View>

              <View
                style={
                  styles.emptyAddressInfo
                }
              >
                <Text
                  style={
                    styles.addAddressTitle
                  }
                >
                  No shipping address
                </Text>

                <Text
                  style={
                    styles.addAddressText
                  }
                >
                  Tap here to add your delivery address.
                </Text>
              </View>

              <View
                style={
                  styles.addAddressButton
                }
              >
                <Text
                  style={
                    styles.addAddressButtonText
                  }
                >
                  Add
                </Text>
              </View>
            </View>
          </TouchableOpacity>
        )}

        <View
          style={
            styles.orderCard
          }
        >
          <View
            style={
              styles.cardHeader
            }
          >
            <IconButton
              icon="shopping-outline"
              size={19}
              iconColor="#007A4D"
              style={
                styles.noMargin
              }
            />

            <Text
              style={
                styles.cardHeaderText
              }
            >
              ORDER SUMMARY
            </Text>
          </View>

          {checkoutItems.map(
            item => (
              <CheckoutProductCard
                key={
                  item.productId
                }
                item={item}
              />
            ),
          )}

          <View
            style={
              styles.summarySpacing
            }
          />

          <SummaryRow
            label="Subtotal"
            value={
              formatPrice(
                subtotal,
              )
            }
          />

          <SummaryRow
            label="Shipping"
            value={
              formatPrice(
                deliveryFee,
              )
            }
          />

          {discount > 0 ? (
            <SummaryRow
              label={`Discount (${appliedPromo?.code})`}
              value={`-${formatPrice(
                discount,
              )}`}
            />
          ) : null}

          <View
            style={
              styles.summaryDivider
            }
          />

          <SummaryRow
            label="Total"
            value={
              formatPrice(
                total,
              )
            }
            strong
          />

          {currency === 'USD' && (
            <Text
              style={{
                marginTop: 6,
                fontSize: 12,
                color: '#6B7C72',
                textAlign: 'right',
              }}
            >
              Charged in VND: {formatMoneyVnd(total)}
            </Text>
          )}
        </View>

        {/* PROMO CODE */}

        <View
          style={
            styles.promoSection
          }
        >
          <View
            style={
              styles.promoHeader
            }
          >
            <View
              style={
                styles.addressHeaderLeft
              }
            >
              <IconButton
                icon="ticket-percent-outline"
                size={19}
                iconColor="#007A4D"
                style={
                  styles.noMargin
                }
              />

              <Text
                style={
                  styles.cardHeaderText
                }
              >
                PROMO CODE
              </Text>
            </View>
          </View>

          {appliedPromo ? (
            <View
              style={
                styles.appliedPromo
              }
            >
              <View
                style={
                  styles.flexOne
                }
              >
                <Text
                  style={
                    styles.appliedCode
                  }
                >
                  {appliedPromo.code}
                </Text>

                <Text
                  style={
                    styles.appliedText
                  }
                >
                  You save{' '}
                  {formatPrice(
                    appliedPromo.discount,
                  )}
                </Text>
              </View>

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={
                  removePromo
                }
              >
                <Text
                  style={
                    styles.removeText
                  }
                >
                  Remove
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View
              style={
                styles.promoInputRow
              }
            >
              <TextInput
                value={promoInput}
                onChangeText={text => {
                  setPromoInput(
                    text.toUpperCase(),
                  );

                  setPromoError('');
                }}
                placeholder="Enter promo code"
                placeholderTextColor="#9AA79F"
                autoCapitalize="characters"
                autoCorrect={false}
                style={
                  styles.promoInput
                }
              />

              <Button
                mode="contained"
                buttonColor="#007A4D"
                compact
                loading={
                  applyingPromo
                }
                disabled={
                  applyingPromo ||
                  !promoInput.trim() ||
                  checkoutItems.length ===
                    0
                }
                style={
                  styles.applyButton
                }
                onPress={() =>
                  applyPromo(
                    promoInput,
                  )
                }
              >
                Apply
              </Button>
            </View>
          )}

          {promoError ? (
            <Text
              style={
                styles.promoErrorText
              }
            >
              {promoError}
            </Text>
          ) : null}
        </View>

        <View
          style={
            styles.paymentSection
          }
        >
          <View
            style={
              styles.cardHeader
            }
          >
            <IconButton
              icon="cash-multiple"
              size={19}
              iconColor="#007A4D"
              style={
                styles.noMargin
              }
            />

            <Text
              style={
                styles.cardHeaderText
              }
            >
              PAYMENT METHOD
            </Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.8}
            style={[
              styles.paymentCard,

              paymentMethod ===
                'vnpay' &&
                styles.paymentCardSelected,
            ]}
            onPress={
              handleSelectVNPay
            }
          >
            <View
              style={
                styles.paymentIcon
              }
            >
              <IconButton
                icon="qrcode"
                size={24}
                iconColor="#007A4D"
                style={
                  styles.noMargin
                }
              />
            </View>

            <View
              style={
                styles.paymentInfo
              }
            >
              <View
                style={
                  styles.paymentNameRow
                }
              >
                <Text
                  style={
                    styles.paymentName
                  }
                >
                  VNPAY
                </Text>

              </View>

              <Text
                style={
                  styles.paymentText
                }
              >
                ATM card, Visa/Master or VNPay QR
              </Text>
            </View>

            <IconButton
              icon={
                paymentMethod ===
                'vnpay'
                  ? 'radiobox-marked'
                  : 'radiobox-blank'
              }
              size={22}
              iconColor={
                paymentMethod ===
                'vnpay'
                  ? '#007A4D'
                  : '#AFC6B8'
              }
              style={
                styles.noMargin
              }
            />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            style={[
              styles.paymentCard,

              paymentMethod ===
                'cod' &&
                styles.paymentCardSelected,
            ]}
            onPress={
              handleSelectCOD
            }
          >
            <View
              style={
                styles.paymentIcon
              }
            >
              <IconButton
                icon="cash"
                size={23}
                iconColor="#007A4D"
                style={
                  styles.noMargin
                }
              />
            </View>

            <View
              style={
                styles.paymentInfo
              }
            >
              <Text
                style={
                  styles.paymentName
                }
              >
                Cash on Delivery
              </Text>

              <Text
                style={
                  styles.paymentText
                }
              >
                Pay when you receive
              </Text>
            </View>

            <IconButton
              icon={
                paymentMethod ===
                'cod'
                  ? 'radiobox-marked'
                  : 'radiobox-blank'
              }
              size={22}
              iconColor={
                paymentMethod ===
                'cod'
                  ? '#007A4D'
                  : '#AFC6B8'
              }
              style={
                styles.noMargin
              }
            />
          </TouchableOpacity>
        </View>
      </ScrollView>

      <View
        style={
          styles.footer
        }
      >
        <Button
          mode="contained"
          icon="arrow-right"
          buttonColor="#007A4D"
          contentStyle={
            styles.placeOrderContent
          }
          style={
            styles.placeOrderButton
          }
          loading={
            placingOrder
          }
          disabled={
            placingOrder ||
            addressLoading ||
            !userProfile ||
            checkoutItems.length ===
              0
          }
          onPress={
            handlePlaceOrder
          }
        >
          {paymentMethod ===
          'vnpay'
            ? 'Pay with VNPay'
            : 'Place Order'}{' '}
          •{' '}
          {formatPrice(total)}
        </Button>
      </View>
    </SafeAreaView>
  );
}

type CheckoutProductCardProps = {
  item: CheckoutItem;
};

function CheckoutProductCard({
  item,
}: CheckoutProductCardProps) {
  useCurrency();

  const [
    imageError,
    setImageError,
  ] =
    useState(false);

  const imageUrl =
    normalizeImageUrl(
      item.image ?? null,
    );

  return (
    <View
      style={
        styles.productCard
      }
    >
      <View
        style={
          styles.productImageBox
        }
      >
        {imageUrl &&
        !imageError ? (
          <Image
            source={{
              uri: imageUrl,
            }}
            style={
              styles.productImage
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
            size={28}
            iconColor="#AAB8AE"
          />
        )}
      </View>

      <View
        style={
          styles.productInfo
        }
      >
        <Text
          style={
            styles.productName
          }
          numberOfLines={2}
        >
          {item.productName ??
            `Product ${item.productId}`}
        </Text>

        {item.unit ? (
          <Text
            style={
              styles.productUnit
            }
          >
            {item.unit}
          </Text>
        ) : null}

        <Text
          style={
            styles.productQuantity
          }
        >
          Qty: {item.quantity}
        </Text>

        <Text
          style={
            styles.productPrice
          }
        >
          {formatPrice(
            item.subtotal,
          )}
        </Text>
      </View>
    </View>
  );
}

type SummaryRowProps = {
  label: string;
  value: string;
  strong?: boolean;
};

function SummaryRow({
  label,
  value,
  strong = false,
}: SummaryRowProps) {
  return (
    <View
      style={
        styles.summaryRow
      }
    >
      <Text
        style={[
          styles.summaryLabel,

          strong &&
            styles.summaryStrong,
        ]}
      >
        {label}
      </Text>

      <Text
        style={[
          styles.summaryValue,

          strong &&
            styles.summaryTotal,
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

const styles =
  StyleSheet.create({
    safeArea: {
      flex: 1,

      paddingTop: 42,

      backgroundColor:
        '#FFFFFF',
    },

    content: {
      paddingHorizontal: 24,

      paddingTop: 8,

      paddingBottom: 130,
    },

    centerContainer: {
      flex: 1,

      paddingHorizontal: 32,

      alignItems:
        'center',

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

      textAlign:
        'center',
    },

    addressLoadingCard: {
      minHeight: 100,

      borderWidth: 1,

      borderColor:
        '#D7E5DC',

      borderRadius: 14,

      backgroundColor:
        '#FFFFFF',

      alignItems:
        'center',

      justifyContent:
        'center',
    },

    addressLoadingText: {
      marginTop: 8,

      color: '#6D7A70',

      fontSize: 11,
    },

    emptyAddressCard: {
      minHeight: 118,

      padding: 14,

      borderWidth: 1,

      borderColor:
        '#D7E5DC',

      borderRadius: 14,

      backgroundColor:
        '#FFFFFF',
    },

    emptyAddressHeader: {
      marginBottom: 10,

      flexDirection:
        'row',

      alignItems:
        'center',
    },

    emptyAddressContent: {
      minHeight: 62,

      flexDirection:
        'row',

      alignItems:
        'center',
    },

    emptyAddressInfo: {
      flex: 1,

      marginLeft: 10,

      marginRight: 8,
    },

    addAddressIcon: {
      width: 42,

      height: 42,

      borderRadius: 21,

      backgroundColor:
        '#E2F6EB',

      alignItems:
        'center',

      justifyContent:
        'center',
    },

    addAddressTitle: {
      color: '#0B1C30',

      fontSize: 13,

      fontWeight: '700',
    },

    addAddressText: {
      marginTop: 3,

      color: '#6D7A70',

      fontSize: 10,

      lineHeight: 14,
    },

    addAddressButton: {
      minWidth: 52,

      height: 32,

      paddingHorizontal: 10,

      borderRadius: 8,

      backgroundColor:
        '#007A4D',

      alignItems:
        'center',

      justifyContent:
        'center',
    },

    addAddressButtonText: {
      color: '#FFFFFF',

      fontSize: 11,

      fontWeight: '700',
    },

    addressCard: {
      padding: 16,

      borderWidth: 1,

      borderColor:
        '#CBEBD8',

      borderRadius: 14,

      backgroundColor:
        '#F1FFF5',
    },

    addressHeader: {
      marginBottom: 12,

      flexDirection:
        'row',

      alignItems:
        'center',

      justifyContent:
        'space-between',
    },

    addressHeaderLeft: {
      flexDirection:
        'row',

      alignItems:
        'center',
    },

    addressHeaderText: {
      marginLeft: 4,

      color: '#68766E',

      fontSize: 11,

      fontWeight: '600',
    },

    changeText: {
      color: '#007A4D',

      fontSize: 12,

      fontWeight: '600',
    },

    addressName: {
      color: '#0B1C30',

      fontSize: 13,

      fontWeight: '800',
    },

    addressPhone: {
      color: '#45594E',

      fontWeight: '400',
    },

    addressText: {
      marginTop: 7,

      color: '#53645A',

      fontSize: 12,

      lineHeight: 18,
    },

    orderCard: {
      marginTop: 18,

      padding: 16,

      borderWidth: 1,

      borderColor:
        '#E2EAE5',

      borderRadius: 14,

      backgroundColor:
        '#FFFFFF',

      elevation: 1,
    },

    cardHeader: {
      marginBottom: 12,

      flexDirection:
        'row',

      alignItems:
        'center',
    },

    cardHeaderText: {
      marginLeft: 5,

      color: '#6D7A70',

      fontSize: 11,

      fontWeight: '600',
    },

    productCard: {
      minHeight: 76,

      flexDirection:
        'row',

      alignItems:
        'center',
    },

    productImageBox: {
      width: 58,

      height: 58,

      borderRadius: 7,

      backgroundColor:
        '#F5F7F6',

      alignItems:
        'center',

      justifyContent:
        'center',

      overflow:
        'hidden',
    },

    productImage: {
      width: '100%',

      height: '100%',
    },

    productInfo: {
      flex: 1,

      marginLeft: 12,
    },

    productName: {
      color: '#203347',

      fontSize: 13,

      lineHeight: 17,
    },

    productUnit: {
      marginTop: 2,

      color: '#829088',

      fontSize: 10,
    },

    productQuantity: {
      marginTop: 2,

      color: '#53645A',

      fontSize: 10,
    },

    productPrice: {
      marginTop: 2,

      color: '#007A4D',

      fontSize: 14,

      fontWeight: '700',
    },

    summarySpacing: {
      height: 12,
    },

    summaryRow: {
      minHeight: 28,

      flexDirection:
        'row',

      alignItems:
        'center',

      justifyContent:
        'space-between',
    },

    summaryLabel: {
      color: '#65736B',

      fontSize: 12,
    },

    summaryValue: {
      color: '#2A3B4D',

      fontSize: 12,
    },

    summaryStrong: {
      color: '#0B1C30',

      fontSize: 13,

      fontWeight: '800',
    },

    summaryTotal: {
      color: '#007A4D',

      fontSize: 17,

      fontWeight: '800',
    },

    summaryDivider: {
      height: 1,

      marginVertical: 10,

      backgroundColor:
        '#E1E8E3',
    },

    paymentSection: {
      marginTop: 18,

      padding: 14,

      borderWidth: 1,

      borderColor:
        '#E2EAE5',

      borderRadius: 14,

      backgroundColor:
        '#FFFFFF',

      elevation: 1,
    },

    paymentCard: {
      minHeight: 66,

      marginBottom: 9,

      paddingHorizontal: 12,

      borderWidth: 1,

      borderColor:
        '#D5E0DA',

      borderRadius: 11,

      backgroundColor:
        '#FFFFFF',

      flexDirection:
        'row',

      alignItems:
        'center',
    },

    paymentCardSelected: {
      borderColor:
        '#007A4D',

      backgroundColor:
        '#F2FFF7',
    },

    paymentIcon: {
      width: 38,

      height: 38,

      borderRadius: 8,

      backgroundColor:
        '#F2FFF7',

      alignItems:
        'center',

      justifyContent:
        'center',
    },

    paymentInfo: {
      flex: 1,

      marginLeft: 10,
    },

    paymentNameRow: {
      flexDirection:
        'row',

      alignItems:
        'center',
    },

    paymentName: {
      color: '#0B1C30',

      fontSize: 12,

      fontWeight: '700',
    },

    paymentText: {
      marginTop: 3,

      color: '#6D7A70',

      fontSize: 10,
    },

    comingSoonBadge: {
      marginLeft: 8,

      paddingHorizontal: 6,

      paddingVertical: 2,

      borderRadius: 7,

      backgroundColor:
        '#B9F0D1',
    },

    comingSoonText: {
      color: '#007A4D',

      fontSize: 7,

      fontWeight: '800',
    },

    footer: {
      position:
        'absolute',
      left: 24,
      right: 24,
      bottom: 14,
      padding: 12,
      borderRadius: 14,
      backgroundColor:
        '#F7FFFA',
      elevation: 8,
    },
    placeOrderButton: {
      borderRadius: 9,
    },

    placeOrderContent: {
      height: 50,
      flexDirection:
        'row-reverse',
    },
    noMargin: {
      margin: 0,
    },

    flexOne: {
      flex: 1,
    },

    // ===== PROMO =====
    promoSection: {
      marginTop: 18,
      padding: 14,
      borderWidth: 1,
      borderColor:
        '#E2EAE5',
      borderRadius: 14,
      backgroundColor:
        '#FFFFFF',
      elevation: 1,
    },

    promoHeader: {
      marginBottom: 10,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent:
        'space-between',
    },

    promoInputRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },

    promoInput: {
      flex: 1,
      height: 42,
      paddingHorizontal: 12,
      borderWidth: 1,
      borderColor:
        '#D5E0DA',
      borderRadius: 10,
      color: '#0B1C30',
      fontSize: 13,
      fontWeight: '600',
    },

    applyButton: {
      borderRadius: 10,
    },

    appliedPromo: {
      minHeight: 50,
      paddingHorizontal: 12,
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor:
        '#007A4D',
      borderRadius: 10,
      backgroundColor:
        '#F2FFF7',
      flexDirection: 'row',
      alignItems: 'center',
    },

    appliedCode: {
      color: '#007A4D',
      fontSize: 13,
      fontWeight: '800',
    },

    appliedText: {
      marginTop: 2,
      color: '#53645A',
      fontSize: 11,
    },

    removeText: {
      color: '#C62828',
      fontSize: 12,
      fontWeight: '600',
    },

    promoErrorText: {
      marginTop: 8,
      color: '#C62828',
      fontSize: 11,
    },
  });