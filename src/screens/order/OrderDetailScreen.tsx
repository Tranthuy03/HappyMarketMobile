import React, {
  useCallback,
  useState,
} from 'react';

import {
  Alert,
  Image,
  SafeAreaView,
  ScrollView,
  StyleSheet,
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

import type {
  NativeStackScreenProps,
} from '@react-navigation/native-stack';

import type {
  RootStackParamList,
} from '../../navigation/types';

import type {
  Order,
  OrderItem,
} from '../../models/Order';

import {
  getOrderDetailApi,
  getProductDetailApi,
  normalizeImageUrl,
} from '../../services/api';

import {
  authHeaders,
} from '../../services/http';

import {
  createVnPayPayment,
} from '../../services/paymentApi';

import {
  formatMoney as formatPrice,
  useCurrency,
} from '../../context/CurrencyContext';

type Props =
  NativeStackScreenProps<
    RootStackParamList,
    'OrderDetail'
  >;

const SHIPPING_FEE = 30000;

const formatDate = (
  value: string,
): string => {
  const date =
    new Date(value);

  return date.toLocaleDateString(
    'en-US',
    {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    },
  );
};

const getDisplayStatus = (
  status: unknown,
): string => {
  const value =
    String(status ?? '').toLowerCase();

  if (
    value === 'completed' ||
    value === 'delivered'
  ) {
    return 'Delivered';
  }

  if (
    value === 'shipping' ||
    value === 'shipped'
  ) {
    return 'Shipping';
  }

  if (
    value === 'cancelled' ||
    value === 'canceled'
  ) {
    return 'Cancelled';
  }

  return 'Processing';
};


// Nhãn thanh toán: phân biệt đơn đã trả / chưa trả
const getPaymentBadge = (
  paymentMethod: unknown,
  paymentStatus: unknown,
): { label: string; paid: boolean } => {
  const method =
    String(paymentMethod ?? '').toLowerCase();

  const status =
    String(paymentStatus ?? '').toLowerCase();

  if (status === 'paid') {
    return { label: 'Paid', paid: true };
  }

  if (method === 'cod') {
    return { label: 'COD', paid: false };
  }

  return { label: 'Unpaid', paid: false };
};

export default function OrderDetailScreen({
  navigation,
  route,
}: Props) {
  useCurrency();

  const {
    orderId,
  } = route.params;

  const [
    order,
    setOrder,
  ] =
    useState<Order | null>(
      null,
    );

  const [
    loading,
    setLoading,
  ] =
    useState(true);

  const [
    errorMessage,
    setErrorMessage,
  ] =
    useState('');

  const [
    paying,
    setPaying,
  ] =
    useState(false);

  const loadOrder =
    useCallback(
      async (): Promise<void> => {
        try {
          setLoading(true);
          setErrorMessage('');

          const response =
            await fetch(
              getOrderDetailApi(
                orderId,
              ),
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
                `Order API error: ${response.status}`,
            );
          }

          const data:
            Order =
            await response.json();

          const enrichedItems =
            await Promise.all(
              (
                data.items ??
                []
              ).map(
                async item => {
                  try {
                    const productResponse =
                      await fetch(
                        getProductDetailApi(
                          item.productId,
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
                      !productResponse.ok
                    ) {
                      return item;
                    }

                    const product =
                      await productResponse.json();

                    return {
                      ...item,

                      image:
                        product.image,
                    };
                  } catch (
                    productError
                  ) {
                    console.log(
                      'Load product image error:',
                      productError,
                    );

                    return item;
                  }
                },
              ),
            );

          setOrder({
            ...data,

            items:
              enrichedItems,
          });
        } catch (error) {
          console.log(
            'Load order detail error:',
            error,
          );

          setOrder(null);

          setErrorMessage(
            error instanceof
              Error
              ? error.message
              : 'Cannot load order details.',
          );
        } finally {
          setLoading(false);
        }
      },
      [orderId],
    );

  useFocusEffect(
    useCallback(() => {
      loadOrder();
    }, [loadOrder]),
  );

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
            Loading order
            details...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (
    errorMessage ||
    !order
  ) {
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
            size={52}
            iconColor="#B3261E"
          />

          <Text
            style={
              styles.errorTitle
            }
          >
            Order unavailable
          </Text>

          <Text
            style={
              styles.errorText
            }
          >
            {errorMessage ||
              'Cannot load this order.'}
          </Text>

          <Button
            mode="contained"
            buttonColor="#007A4D"
            onPress={
              loadOrder
            }
          >
            Try Again
          </Button>
        </View>
      </SafeAreaView>
    );
  }

  const status =
    getDisplayStatus(
      order.orderStatus,
    );

  const totalAmount =
    order.finalAmount;

  const firstItem =
    order.items?.[0];

  const payment =
    getPaymentBadge(
      order.paymentMethod,
      order.paymentStatus,
    );

  // Backend chỉ cho hủy khi Pending
  // Đơn đã thanh toán thì không cho khách tự hủy
  const canCancel =
    String(
      order.orderStatus ?? '',
    ).toLowerCase() ===
      'pending' &&
    !payment.paid;

  // Đơn VNPay chưa trả tiền (thoát giữa chừng) -> cho thanh toán lại
  const canPayNow =
    canCancel &&
    order.paymentMethod ===
      'VNPay' &&
    order.paymentStatus ===
      'Pending';

  const handlePayNow =
    async (): Promise<void> => {
      try {
        setPaying(true);

        const payment =
          await createVnPayPayment(
            order.orderId,
          );

        navigation.navigate(
          'PaymentWebView',
          {
            paymentUrl:
              payment.paymentUrl,

            txnRef:
              payment.txnRef,

            orderId:
              order.orderId,

            orderSuccess: {
              orderId:
                order.orderId,

              total:
                order.finalAmount,

              items:
                order.items.map(
                  item => ({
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
            },
          },
        );
      } catch (error) {
        Alert.alert(
          'VNPay',
          error instanceof Error
            ? error.message
            : 'Unable to create VNPay payment.',
        );
      } finally {
        setPaying(false);
      }
    };

  const goToCancelOrder =
    (): void => {
      navigation.navigate(
        'CancelOrder',
        {
          orderId:
            order.orderId,

          orderNumber:
            order.orderNumber,

          productName:
            firstItem
              ?.productName,

          image:
            firstItem?.image,

          itemCount:
            order.items.length,

          totalAmount:
            order.finalAmount,
        },
      );
    };

  return (
    <SafeAreaView
      style={
        styles.safeArea
      }
    >
      <View
        style={
          styles.header
        }
      >
        <IconButton
          icon="arrow-left"
          size={23}
          iconColor="#17372B"
          style={
            styles.headerButton
          }
          onPress={() =>
            navigation.goBack()
          }
        />

        <Text
          style={
            styles.headerTitle
          }
        >
          Order Details
        </Text>

        <View
          style={
            styles.headerSpace
          }
        />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={
          false
        }
        contentContainerStyle={
          styles.content
        }
      >
        <View
          style={
            styles.infoCard
          }
        >
          <View
            style={
              styles.infoTop
            }
          >
            <View>
              <Text
                style={
                  styles.smallLabel
                }
              >
                ORDER ID
              </Text>

              <Text
                style={
                  styles.orderNumber
                }
              >
                {
                  order.orderNumber
                }
              </Text>
            </View>

            <View
              style={[
                styles.statusBadge,

                status ===
                  'Cancelled' &&
                  styles.cancelledBadge,
              ]}
            >
              <IconButton
                icon={
                  status ===
                  'Cancelled'
                    ? 'close-circle'
                    : 'check-circle'
                }
                size={13}
                iconColor={
                  status ===
                  'Cancelled'
                    ? '#C62828'
                    : '#34765C'
                }
                style={
                  styles.statusIcon
                }
              />

              <Text
                style={[
                  styles.statusText,

                  status ===
                    'Cancelled' &&
                    styles.cancelledStatusText,
                ]}
              >
                {status}
              </Text>
            </View>
          </View>

          <View
            style={
              styles.infoDivider
            }
          />

          <View
            style={
              styles.metaRow
            }
          >
            <View
              style={
                styles.metaItem
              }
            >
              <Text
                style={
                  styles.metaLabel
                }
              >
                Date
              </Text>

              <Text
                style={
                  styles.metaValue
                }
              >
                {formatDate(
                  order.orderDate,
                )}
              </Text>
            </View>

            <View
              style={
                styles.metaItem
              }
            >
              <Text
                style={
                  styles.metaLabel
                }
              >
                Payment
              </Text>

              <View
                style={
                  styles.paymentRow
                }
              >
                <IconButton
                  icon="cash"
                  size={15}
                  iconColor="#007A4D"
                  style={
                    styles.paymentIcon
                  }
                />

                <Text
                  style={
                    styles.metaValue
                  }
                >
                  {
                    order.paymentMethod
                  }
                </Text>

                <Text
                  style={[
                    styles.paymentStatusText,

                    payment.paid
                      ? styles.paidText
                      : payment.label ===
                          'Unpaid' &&
                        styles.unpaidText,
                  ]}
                >
                  {' · '}
                  {payment.label}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {status !==
          'Cancelled' && (
          <View
            style={
              styles.trackingCard
            }
          >
            <Text
              style={
                styles.sectionTitle
              }
            >
              Tracking Status
            </Text>

            <View
              style={
                styles.trackingSteps
              }
            >
              <TrackingStep
                icon="clipboard-check-outline"
                label="Ordered"
                active
              />

              <TrackingLine
                active
              />

              <TrackingStep
                icon="package-variant"
                label="Processing"
                active
              />

              <TrackingLine
                active={
                  status ===
                    'Shipping' ||
                  status ===
                    'Delivered'
                }
              />

              <TrackingStep
                icon="truck-outline"
                label="Shipping"
                active={
                  status ===
                    'Shipping' ||
                  status ===
                    'Delivered'
                }
              />

              <TrackingLine
                active={
                  status ===
                  'Delivered'
                }
              />

              <TrackingStep
                icon="check-circle-outline"
                label="Delivered"
                active={
                  status ===
                  'Delivered'
                }
              />
            </View>
          </View>
        )}

        <View
          style={
            styles.addressCard
          }
        >
          <View
            style={
              styles.addressTitleRow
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
                styles.addressTitle
              }
            >
              Delivery Address
            </Text>
          </View>

          <Text
            style={
              styles.receiverName
            }
          >
            {
              order.receiverName
            }
          </Text>

          <Text
            style={
              styles.receiverPhone
            }
          >
            {
              order.receiverPhone
            }
          </Text>

          <Text
            style={
              styles.shippingAddress
            }
          >
            {
              order.shippingAddress
            }
          </Text>
        </View>

        <Text
          style={
            styles.itemsTitle
          }
        >
          Items Ordered
        </Text>

        <View
          style={
            styles.itemsCard
          }
        >
          {order.items.map(
            (
              item,
              index,
            ) => (
              <OrderItemCard
                key={`${item.productId}-${index}`}
                item={item}
              />
            ),
          )}
        </View>

        <View
          style={
            styles.summaryCard
          }
        >
          <Text
            style={
              styles.summaryTitle
            }
          >
            Order Summary
          </Text>

          <SummaryRow
            label="Subtotal"
            value={
              formatPrice(
                order.totalAmount,
              )
            }
          />

          <SummaryRow
            label="Shipping"
            value={
              formatPrice(
                order.shippingFee ??
                  SHIPPING_FEE,
              )
            }
          />

          {order.discount > 0 ? (
            <SummaryRow
              label="Discount"
              value={`-${formatPrice(
                order.discount,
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
                totalAmount,
              )
            }
            strong
          />
        </View>
      </ScrollView>

      <View
        style={
          styles.footer
        }
      >
        {canCancel && (
          <Button
            mode="outlined"
            icon="close-circle-outline"
            textColor="#C62828"
            style={
              styles.cancelButton
            }
            contentStyle={
              styles.footerButtonContent
            }
            onPress={
              goToCancelOrder
            }
          >
            Cancel Order
          </Button>
        )}

        {canPayNow ? (
          <Button
            mode="contained"
            icon="qrcode"
            buttonColor="#007A4D"
            style={
              styles.payNowButton
            }
            contentStyle={
              styles.footerButtonContent
            }
            loading={paying}
            disabled={paying}
            onPress={
              handlePayNow
            }
          >
            Pay now
          </Button>
        ) : (
          <Button
            mode="outlined"
            icon="format-list-bulleted"
            textColor="#007A4D"
            style={
              styles.reorderButton
            }
            contentStyle={
              styles.footerButtonContent
            }
            onPress={() =>
              Alert.alert(
                'Coming Soon',
                'Reorder will be available soon.',
              )
            }
          >
            Reorder
          </Button>
        )}
      </View>
    </SafeAreaView>
  );
}

type TrackingStepProps = {
  icon: string;
  label: string;
  active: boolean;
};

function TrackingStep({
  icon,
  label,
  active,
}: TrackingStepProps) {
  return (
    <View
      style={
        styles.stepContainer
      }
    >
      <View
        style={[
          styles.stepCircle,

          active &&
            styles.stepCircleActive,
        ]}
      >
        <IconButton
          icon={icon}
          size={15}
          iconColor={
            active
              ? '#FFFFFF'
              : '#9AA9A0'
          }
          style={
            styles.stepIcon
          }
        />
      </View>

      <Text
        style={[
          styles.stepLabel,

          active &&
            styles.stepLabelActive,
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

function TrackingLine({
  active,
}: {
  active: boolean;
}) {
  return (
    <View
      style={[
        styles.trackingLine,

        active &&
          styles.trackingLineActive,
      ]}
    />
  );
}

function OrderItemCard({
  item,
}: {
  item: OrderItem;
}) {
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
        styles.itemRow
      }
    >
      <View
        style={
          styles.itemImageBox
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
            onError={event => {
              console.log(
                'Order detail image error:',
                imageUrl,
                event.nativeEvent,
              );

              setImageError(
                true,
              );
            }}
          />
        ) : (
          <IconButton
            icon="image-outline"
            size={28}
            iconColor="#A7B5AC"
          />
        )}
      </View>

      <View
        style={
          styles.itemInfo
        }
      >
        <Text
          style={
            styles.itemName
          }
          numberOfLines={2}
        >
          {
            item.productName
          }
        </Text>

        <Text
          style={
            styles.itemQuantity
          }
        >
          Qty: {item.quantity}
        </Text>

        <Text
          style={
            styles.itemPrice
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

function SummaryRow({
  label,
  value,
  strong = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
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

    header: {
      minHeight: 62,
      paddingHorizontal: 16,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent:
        'space-between',
    },

    headerButton: {
      margin: 0,
    },

    headerTitle: {
      color: '#006C46',
      fontSize: 21,
      fontWeight: '800',
    },

    headerSpace: {
      width: 48,
    },

    content: {
      paddingHorizontal: 18,
      paddingBottom: 135,
    },

    infoCard: {
      padding: 16,
      borderRadius: 14,
      backgroundColor:
        '#FFFFFF',
      elevation: 1,
    },

    infoTop: {
      flexDirection: 'row',
      alignItems:
        'flex-start',
      justifyContent:
        'space-between',
    },

    smallLabel: {
      color: '#7B8780',
      fontSize: 10,
    },

    orderNumber: {
      marginTop: 4,
      color: '#253A4E',
      fontSize: 17,
      fontWeight: '600',
    },

    statusBadge: {
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 13,
      backgroundColor:
        '#DDF5E8',
      flexDirection: 'row',
      alignItems: 'center',
    },

    cancelledBadge: {
      backgroundColor:
        '#FFE5E5',
    },

    statusIcon: {
      width: 14,
      height: 14,
      margin: 0,
    },

    statusText: {
      marginLeft: 2,
      color: '#34765C',
      fontSize: 10,
      fontWeight: '600',
    },

    cancelledStatusText: {
      color: '#C62828',
    },

    infoDivider: {
      height: 1,
      marginVertical: 14,
      backgroundColor:
        '#DCE5DF',
    },

    metaRow: {
      flexDirection: 'row',
    },

    metaItem: {
      flex: 1,
    },

    metaLabel: {
      color: '#7C8881',
      fontSize: 11,
    },

    metaValue: {
      marginTop: 4,
      color: '#34465A',
      fontSize: 12,
    },

    paymentRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },

    paymentStatusText: {
      marginTop: 4,
      color: '#5B6B62',
      fontSize: 12,
      fontWeight: '700',
    },

    paidText: {
      color: '#007A4D',
    },

    unpaidText: {
      color: '#C46A00',
    },

    paymentIcon: {
      width: 18,
      height: 18,
      margin: 0,
      marginTop: 2,
    },

    trackingCard: {
      marginTop: 16,
      padding: 16,
      borderRadius: 14,
      backgroundColor:
        '#FFFFFF',
      elevation: 1,
    },

    sectionTitle: {
      color: '#62736A',
      fontSize: 12,
    },

    trackingSteps: {
      marginTop: 18,
      flexDirection: 'row',
      alignItems:
        'flex-start',
    },

    stepContainer: {
      width: 52,
      alignItems: 'center',
    },

    stepCircle: {
      width: 30,
      height: 30,
      borderRadius: 15,
      backgroundColor:
        '#E6ECE8',
      alignItems: 'center',
      justifyContent:
        'center',
    },

    stepCircleActive: {
      backgroundColor:
        '#007A4D',
    },

    stepIcon: {
      margin: 0,
    },

    stepLabel: {
      marginTop: 6,
      color: '#8A978F',
      fontSize: 8,
      textAlign: 'center',
    },

    stepLabelActive: {
      color: '#007A4D',
      fontWeight: '600',
    },

    trackingLine: {
      flex: 1,
      height: 3,
      marginTop: 14,
      backgroundColor:
        '#DDE5E0',
    },

    trackingLineActive: {
      backgroundColor:
        '#007A4D',
    },

    addressCard: {
      marginTop: 16,
      padding: 16,
      borderWidth: 1,
      borderColor:
        '#DDEBE3',
      borderRadius: 13,
      backgroundColor:
        '#F6FFF9',
    },

    addressTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },

    noMargin: {
      margin: 0,
    },

    addressTitle: {
      marginLeft: 4,
      color: '#54665C',
      fontSize: 12,
      fontWeight: '600',
    },

    receiverName: {
      marginTop: 10,
      color: '#263B50',
      fontSize: 13,
      fontWeight: '700',
    },

    receiverPhone: {
      marginTop: 4,
      color: '#66766D',
      fontSize: 11,
    },

    shippingAddress: {
      marginTop: 5,
      color: '#66766D',
      fontSize: 11,
      lineHeight: 17,
    },

    itemsTitle: {
      marginTop: 18,
      marginBottom: 10,
      color: '#4D5D54',
      fontSize: 15,
      fontWeight: '600',
    },

    itemsCard: {
      borderRadius: 13,
      backgroundColor:
        '#FFFFFF',
    },

    itemRow: {
      minHeight: 74,
      marginBottom: 10,
      flexDirection: 'row',
      alignItems: 'center',
    },

    itemImageBox: {
      width: 54,
      height: 54,
      borderRadius: 7,
      backgroundColor:
        '#F4F7F5',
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
      marginLeft: 12,
    },

    itemName: {
      color: '#263B50',
      fontSize: 13,
      lineHeight: 17,
    },

    itemQuantity: {
      marginTop: 2,
      color: '#78857E',
      fontSize: 10,
    },

    itemPrice: {
      marginTop: 2,
      color: '#007A4D',
      fontSize: 13,
      fontWeight: '700',
    },

    summaryCard: {
      marginTop: 16,
      padding: 16,
      borderWidth: 1,
      borderColor:
        '#EEE6C7',
      borderRadius: 12,
      backgroundColor:
        '#FFFDEF',
    },

    summaryTitle: {
      marginBottom: 12,
      color: '#59675F',
      fontSize: 13,
    },

    summaryRow: {
      minHeight: 30,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent:
        'space-between',
    },

    summaryLabel: {
      color: '#748078',
      fontSize: 12,
    },

    summaryValue: {
      color: '#304256',
      fontSize: 12,
    },

    summaryStrong: {
      color: '#26394B',
      fontWeight: '700',
    },

    summaryTotal: {
      color: '#007A4D',
      fontSize: 15,
      fontWeight: '800',
    },

    summaryDivider: {
      height: 1,
      marginVertical: 8,
      backgroundColor:
        '#E6DFC2',
    },

    footer: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,

      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 18,

      backgroundColor:
        '#F8FAFF',

      flexDirection: 'row',
      gap: 10,
    },

    cancelButton: {
      flex: 1,
      borderColor:
        '#E14343',
      borderRadius: 9,
    },

    reorderButton: {
      flex: 1,
      borderColor:
        '#007A4D',
      borderRadius: 9,
    },

    payNowButton: {
      flex: 1,
      borderRadius: 9,
    },

    footerButtonContent: {
      height: 48,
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
      color: '#253A4E',
      fontSize: 18,
      fontWeight: '700',
    },

    errorText: {
      marginTop: 7,
      marginBottom: 18,
      color: '#78857D',
      textAlign: 'center',
    },
  });