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
  Badge,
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

import {
  getOrdersByUserApi,
  getProductDetailApi,
  getReviewsApi,
  normalizeImageUrl,
} from '../../services/api';

import type {
  Order,
} from '../../models/Order';

import {
  useCart,
} from '../../context/CartContext';

import {
  getUserId,
} from '../../storage/authStorage';

import {
  authHeaders,
} from '../../services/http';

import BottomNavigation from
  '../../components/common/BottomNavigation';

type Props =
  NativeStackScreenProps<
    RootStackParamList,
    'Orders'
  >;

type FilterType =
  | 'all'
  | 'processing'
  | 'shipping'
  | 'delivered';

type Review = {
  reviewId: number;
  productId: number;
  userId: number;
  orderId: number;
  rating: number;
  comment: string | null;
  createdAt?: string;
  updatedAt?: string | null;
};

const formatPrice = (
  value: number,
): string => {
  return `${Number(
    value,
  ).toLocaleString(
    'vi-VN',
  )} đ`;
};

const formatDate = (
  value: string,
): string => {
  const date =
    new Date(value);

  return date.toLocaleDateString(
    'en-US',
    {
      month: 'short',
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

export default function OrderHistoryScreen({
  navigation,
}: Props) {
  const {
    cartCount,
    refreshCartCount,
  } = useCart();

  const [
    orders,
    setOrders,
  ] = useState<Order[]>([]);

  const [
    reviewedProductIds,
    setReviewedProductIds,
  ] = useState<number[]>([]);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    errorMessage,
    setErrorMessage,
  ] = useState('');

  const [
    selectedFilter,
    setSelectedFilter,
  ] = useState<FilterType>(
    'all',
  );

  const loadOrders =
    useCallback(
      async (): Promise<void> => {
        try {
          setLoading(true);
          setErrorMessage('');

          const userIdString =
            await getUserId();

          if (!userIdString) {
            throw new Error(
              'User ID was not found.',
            );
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
            throw new Error(
              'Invalid user ID.',
            );
          }

          const [
            orderResponse,
            reviewResponse,
          ] =
            await Promise.all([
              fetch(
                getOrdersByUserApi(
                  userId,
                ),
                {
                  method: 'GET',

                  headers: await authHeaders(),
                },
              ),

              fetch(
                getReviewsApi(),
                {
                  method: 'GET',

                  headers: await authHeaders(),
                },
              ),
            ]);

          if (
            !orderResponse.ok
          ) {
            const message =
              await orderResponse.text();

            throw new Error(
              message ||
                `Order API error: ${orderResponse.status}`,
            );
          }

          const data:
            Order[] =
            await orderResponse.json();

          /*
           * Review chỉ là phần phụ:
           * lỗi thì bỏ qua, không chặn màn Orders.
           */
          let reviews: Review[] = [];

          if (reviewResponse.ok) {
            reviews =
              await reviewResponse.json();
          } else {
            console.log(
              'Review API error:',
              reviewResponse.status,
            );
          }

          const myReviews =
            reviews.filter(
              review =>
                Number(
                  review.userId,
                ) ===
                Number(
                  userId,
                ),
            );

          const reviewedIds =
            Array.from(
              new Set(
                myReviews.map(
                  review =>
                    Number(
                      review.productId,
                    ),
                ),
              ),
            );

          setReviewedProductIds(
            reviewedIds,
          );

          /*
           * Order Service chỉ có productId.
           * Lấy Product Detail từ Catalog Service
           * để bổ sung image cho item đầu tiên.
           */
          const enrichedOrders =
            await Promise.all(
              data.map(
                async order => {
                  const firstItem =
                    order.items?.[0];

                  if (!firstItem) {
                    return order;
                  }

                  try {
                    const productResponse =
                      await fetch(
                        getProductDetailApi(
                          firstItem.productId,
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
                      return order;
                    }

                    const product =
                      await productResponse.json();

                    return {
                      ...order,

                      items:
                        order.items.map(
                          (
                            item,
                            index,
                          ) =>
                            index === 0
                              ? {
                                  ...item,

                                  image:
                                    product.image,
                                }
                              : item,
                        ),
                    };
                  } catch (
                    productError
                  ) {
                    console.log(
                      'Load product image error:',
                      productError,
                    );

                    return order;
                  }
                },
              ),
            );

          setOrders(
            enrichedOrders,
          );
        } catch (error) {
          console.log(
            'Load orders error:',
            error,
          );

          setOrders([]);

          setReviewedProductIds(
            [],
          );

          setErrorMessage(
            error instanceof Error
              ? error.message
              : 'Cannot load orders.',
          );
        } finally {
          setLoading(false);
        }
      },
      [],
    );

  useFocusEffect(
    useCallback(() => {
      loadOrders();
      refreshCartCount();
    }, [
      loadOrders,
      refreshCartCount,
    ]),
  );

  const filteredOrders =
    useMemo(
      () => {
        if (
          selectedFilter ===
          'all'
        ) {
          return orders;
        }

        return orders.filter(
          order => {
            const status =
              getDisplayStatus(
                order.orderStatus,
              ).toLowerCase();

            return (
              status ===
              selectedFilter
            );
          },
        );
      },
      [
        orders,
        selectedFilter,
      ],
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
            Loading orders...
          </Text>
        </View>

        <BottomNavigation
          active="Orders"
        />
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
            size={52}
            iconColor="#B3261E"
          />

          <Text
            style={
              styles.errorTitle
            }
          >
            Orders unavailable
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
              loadOrders
            }
          >
            Try Again
          </Button>
        </View>

        <BottomNavigation
          active="Orders"
        />
      </SafeAreaView>
    );
  }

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
          iconColor="#18372A"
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
          Order History
        </Text>

        <View
          style={
            styles.headerCartWrapper
          }
        >
          <IconButton
            icon="cart-outline"
            size={25}
            iconColor="#007A4D"
            style={
              styles.headerButton
            }
            onPress={() =>
              navigation.navigate(
                'Cart',
              )
            }
          />

          {cartCount > 0 && (
            <Badge
              style={
                styles.headerCartBadge
              }
            >
              {cartCount > 99
                ? '99+'
                : cartCount}
            </Badge>
          )}
        </View>
      </View>

      <ScrollView
        style={
          styles.scrollView
        }
        showsVerticalScrollIndicator={
          false
        }
        contentContainerStyle={
          styles.content
        }
      >
        <Text
          style={
            styles.subtitle
          }
        >
          Track and manage all
          your past orders
        </Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={
            false
          }
          contentContainerStyle={
            styles.filterRow
          }
        >
          <FilterButton
            title="All Orders"
            selected={
              selectedFilter ===
              'all'
            }
            onPress={() =>
              setSelectedFilter(
                'all',
              )
            }
          />

          <FilterButton
            title="Processing"
            selected={
              selectedFilter ===
              'processing'
            }
            onPress={() =>
              setSelectedFilter(
                'processing',
              )
            }
          />

          <FilterButton
            title="Shipping"
            selected={
              selectedFilter ===
              'shipping'
            }
            onPress={() =>
              setSelectedFilter(
                'shipping',
              )
            }
          />

          <FilterButton
            title="Delivered"
            selected={
              selectedFilter ===
              'delivered'
            }
            onPress={() =>
              setSelectedFilter(
                'delivered',
              )
            }
          />
        </ScrollView>

        {filteredOrders.length ===
        0 ? (
          <View
            style={
              styles.emptyContainer
            }
          >
            <IconButton
              icon="package-variant-closed"
              size={62}
              iconColor="#A7B5AC"
            />

            <Text
              style={
                styles.emptyTitle
              }
            >
              No orders found
            </Text>

            <Text
              style={
                styles.emptyText
              }
            >
              Your orders will
              appear here.
            </Text>
          </View>
        ) : (
          filteredOrders.map(
            order => {
              const firstItem =
                order.items?.[0];

              const hasReviewed =
                firstItem
                  ? reviewedProductIds.includes(
                      Number(
                        firstItem.productId,
                      ),
                    )
                  : false;

              return (
                <OrderCard
                  key={
                    order.orderId
                  }
                  order={
                    order
                  }
                  hasReviewed={
                    hasReviewed
                  }
                  onDetails={() =>
                    navigation.navigate(
                      'OrderDetail',
                      {
                        orderId:
                          order.orderId,
                      },
                    )
                  }
                  onCancel={() =>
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
                          firstItem
                            ?.image,

                        itemCount:
                          order
                            .items
                            .length,

                        totalAmount:
                          order.finalAmount,
                      },
                    )
                  }
                  onWriteReview={() => {
                    if (!firstItem) {
                      return;
                    }

                    navigation.navigate(
                      'WriteReview',
                      {
                        productId:
                          firstItem.productId,
                      },
                    );
                  }}
                />
              );
            },
          )
        )}
      </ScrollView>

      <BottomNavigation
        active="Orders"
      />
    </SafeAreaView>
  );
}

type FilterButtonProps = {
  title: string;
  selected: boolean;
  onPress: () => void;
};

function FilterButton({
  title,
  selected,
  onPress,
}: FilterButtonProps) {
  return (
    <TouchableOpacity
      activeOpacity={
        0.8
      }
      onPress={
        onPress
      }
      style={[
        styles.filterButton,

        selected &&
          styles.filterButtonSelected,
      ]}
    >
      <Text
        style={[
          styles.filterText,

          selected &&
            styles.filterTextSelected,
        ]}
      >
        {title}
      </Text>
    </TouchableOpacity>
  );
}

type OrderCardProps = {
  order: Order;
  hasReviewed: boolean;
  onDetails: () => void;
  onCancel: () => void;
  onWriteReview: () => void;
};

function OrderCard({
  order,
  hasReviewed,
  onDetails,
  onCancel,
  onWriteReview,
}: OrderCardProps) {
  const firstItem =
    order.items?.[0];

  /*
   * Dùng chung normalizeImageUrl
   * với Product/Home/ProductDetail.
   */
  const imageUrl =
    normalizeImageUrl(
      firstItem?.image ??
        null,
    );

  const status =
    getDisplayStatus(
      order.orderStatus,
    );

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

  const isDelivered =
    status ===
    'Delivered';

  const isShipping =
    status ===
    'Shipping';

  const isCancelled =
    status ===
    'Cancelled';

  return (
    <View
      style={
        styles.orderCard
      }
    >
      <View
        style={
          styles.orderTop
        }
      >
        <View>
          <Text
            style={
              styles.orderNumber
            }
          >
            {order.orderNumber}
          </Text>

          <View
            style={
              styles.dateRow
            }
          >
            <IconButton
              icon="calendar-outline"
              size={14}
              iconColor="#64746A"
              style={
                styles.smallIcon
              }
            />

            <Text
              style={
                styles.orderDate
              }
            >
              {formatDate(
                order.orderDate,
              )}
            </Text>
          </View>
        </View>

        <View
          style={
            styles.orderTopRight
          }
        >
          <View
            style={[
              styles.statusBadge,

              isDelivered &&
                styles.deliveredBadge,

              isCancelled &&
                styles.cancelledBadge,
            ]}
          >
            <Text
              style={[
                styles.statusText,

                isCancelled &&
                  styles.cancelledStatusText,
              ]}
            >
              {status}
            </Text>
          </View>

          <View
            style={[
              styles.paymentBadge,

              payment.paid
                ? styles.paidBadge
                : payment.label ===
                    'Unpaid' &&
                  styles.unpaidBadge,
            ]}
          >
            <Text
              style={[
                styles.paymentBadgeText,

                payment.paid
                  ? styles.paidText
                  : payment.label ===
                      'Unpaid' &&
                    styles.unpaidText,
              ]}
            >
              {payment.label}
            </Text>
          </View>

          <Text
            style={
              styles.orderPrice
            }
          >
            {formatPrice(
              order.finalAmount,
            )}
          </Text>
        </View>
      </View>

      <View
        style={
          styles.divider
        }
      />

      {firstItem ? (
        <View
          style={
            styles.productRow
          }
        >
          <View
            style={
              styles.productImageBox
            }
          >
            {imageUrl ? (
              <Image
                source={{
                  uri: imageUrl,
                }}
                style={
                  styles.productImage
                }
                resizeMode="contain"
              />
            ) : (
              <IconButton
                icon="image-outline"
                size={26}
                iconColor="#A7B5AC"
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
              numberOfLines={
                2
              }
            >
              {
                firstItem.productName
              }

              {order.items.length >
              1
                ? ` +${order.items.length - 1} more`
                : ''}
            </Text>

            <Text
              style={
                styles.itemCount
              }
            >
              {order.items.length}{' '}

              {order.items.length ===
              1
                ? 'item'
                : 'items'}
            </Text>
          </View>
        </View>
      ) : null}

      {isShipping && (
        <View
          style={
            styles.shippingArea
          }
        >
          <View
            style={
              styles.shippingLabels
            }
          >
            <Text
              style={
                styles.shippingLabel
              }
            >
              Ordered
            </Text>

            <Text
              style={
                styles.shippingLabel
              }
            >
              Packed
            </Text>

            <Text
              style={
                styles.shippingActive
              }
            >
              In Transit
            </Text>

            <Text
              style={
                styles.shippingLabel
              }
            >
              Delivered
            </Text>
          </View>

          <View
            style={
              styles.progressTrack
            }
          >
            <View
              style={
                styles.progressFill
              }
            />
          </View>
        </View>
      )}

      <View
        style={
          styles.divider
        }
      />

      <View
        style={
          styles.actionRow
        }
      >
        <Button
          mode="outlined"
          textColor="#007A4D"
          style={
            styles.detailButton
          }
          contentStyle={
            styles.actionContent
          }
          onPress={
            onDetails
          }
        >
          View Details
        </Button>

        {canCancel ? (
          <Button
            mode="outlined"
            textColor="#C62828"
            style={
              styles.cancelButton
            }
            contentStyle={
              styles.actionContent
            }
            onPress={
              onCancel
            }
          >
            Cancel Order
          </Button>
        ) : isDelivered ? (
          <Button
            mode="contained"
            buttonColor={
              hasReviewed
                ? '#D6DBD8'
                : '#007A4D'
            }
            textColor={
              hasReviewed
                ? '#7A8580'
                : '#FFFFFF'
            }
            disabled={
              hasReviewed
            }
            style={
              styles.secondButton
            }
            contentStyle={
              styles.actionContent
            }
            onPress={
              hasReviewed
                ? undefined
                : onWriteReview
            }
          >
            {hasReviewed
              ? 'Reviewed'
              : 'Write Review'}
          </Button>
        ) : isShipping ? (
          <Button
            mode="contained"
            buttonColor="#347C5D"
            style={
              styles.secondButton
            }
            contentStyle={
              styles.actionContent
            }
            onPress={() =>
              Alert.alert(
                'Tracking',
                'Order tracking will be available soon.',
              )
            }
          >
            Track Order
          </Button>
        ) : null}
      </View>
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

    scrollView: {
      flex: 1,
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

    headerCartWrapper: {
      position: 'relative',
    },

    headerCartBadge: {
      position: 'absolute',
      top: -1,
      right: -2,
      minWidth: 17,
      height: 17,
      paddingHorizontal: 3,
      borderRadius: 9,
      backgroundColor:
        '#E94343',
      color: '#FFFFFF',
      fontSize: 9,
      lineHeight: 17,
    },

    headerTitle: {
      color: '#006C46',
      fontSize: 21,
      fontWeight: '800',
    },

    content: {
      flexGrow: 1,
      paddingHorizontal: 18,
      paddingBottom: 24,
    },

    subtitle: {
      marginTop: 5,
      color: '#68776E',
      fontSize: 12,
    },

    filterRow: {
      gap: 8,
      paddingTop: 18,
      paddingBottom: 18,
    },

    filterButton: {
      height: 38,
      paddingHorizontal: 17,
      borderRadius: 20,
      backgroundColor:
        '#FFFBEF',
      alignItems: 'center',
      justifyContent:
        'center',
    },

    filterButtonSelected: {
      backgroundColor:
        '#007A4D',
    },

    filterText: {
      color: '#48584F',
      fontSize: 12,
      fontWeight: '600',
    },

    filterTextSelected: {
      color: '#FFFFFF',
    },

    orderCard: {
      marginBottom: 14,
      padding: 14,
      borderWidth: 1,
      borderColor:
        '#E2EAE5',
      borderRadius: 13,
      backgroundColor:
        '#FFFFFF',
      elevation: 1,
    },

    orderTop: {
      flexDirection: 'row',
      alignItems:
        'flex-start',
      justifyContent:
        'space-between',
    },

    orderNumber: {
      color: '#203347',
      fontSize: 14,
      fontWeight: '500',
    },

    dateRow: {
      marginTop: 5,
      flexDirection: 'row',
      alignItems: 'center',
    },

    smallIcon: {
      width: 16,
      height: 16,
      margin: 0,
    },

    orderDate: {
      marginLeft: 3,
      color: '#65756C',
      fontSize: 11,
    },

    orderTopRight: {
      alignItems:
        'flex-end',
    },

    statusBadge: {
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 5,
      backgroundColor:
        '#E3EEE8',
    },

    deliveredBadge: {
      backgroundColor:
        '#A9F0D2',
    },

    cancelledBadge: {
      backgroundColor:
        '#FFE5E5',
    },

    statusText: {
      color: '#325646',
      fontSize: 9,
      fontWeight: '600',
    },

    cancelledStatusText: {
      color: '#C62828',
    },

    paymentBadge: {
      marginTop: 5,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 5,
      backgroundColor:
        '#EEF1EF',
    },

    paidBadge: {
      backgroundColor:
        '#D7F5E5',
    },

    unpaidBadge: {
      backgroundColor:
        '#FFF1DC',
    },

    paymentBadgeText: {
      color: '#5B6B62',
      fontSize: 9,
      fontWeight: '700',
    },

    paidText: {
      color: '#007A4D',
    },

    unpaidText: {
      color: '#C46A00',
    },

    orderPrice: {
      marginTop: 7,
      color: '#007A4D',
      fontSize: 13,
    },

    divider: {
      height: 1,
      marginVertical: 11,
      backgroundColor:
        '#EDF1EE',
    },

    productRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },

    productImageBox: {
      width: 46,
      height: 46,
      borderRadius: 6,
      backgroundColor:
        '#F4F7F5',
      alignItems: 'center',
      justifyContent:
        'center',
      overflow: 'hidden',
    },

    productImage: {
      width: '100%',
      height: '100%',
    },

    productInfo: {
      flex: 1,
      marginLeft: 10,
    },

    productName: {
      color: '#24394F',
      fontSize: 12,
      lineHeight: 16,
    },

    itemCount: {
      marginTop: 2,
      color: '#738078',
      fontSize: 10,
    },

    actionRow: {
      flexDirection: 'row',
      gap: 8,
    },

    detailButton: {
      flex: 1,
      borderColor:
        '#007A4D',
      borderRadius: 7,
    },

    cancelButton: {
      flex: 1,
      borderColor:
        '#E14343',
      borderRadius: 7,
    },

    secondButton: {
      flex: 1,
      borderRadius: 7,
    },

    actionContent: {
      height: 38,
    },

    shippingArea: {
      marginTop: 12,
    },

    shippingLabels: {
      flexDirection: 'row',
      justifyContent:
        'space-between',
    },

    shippingLabel: {
      color: '#77857C',
      fontSize: 7,
    },

    shippingActive: {
      color: '#007A4D',
      fontSize: 7,
      fontWeight: '700',
    },

    progressTrack: {
      height: 4,
      marginTop: 6,
      borderRadius: 4,
      backgroundColor:
        '#E1E8E4',
      overflow: 'hidden',
    },

    progressFill: {
      width: '67%',
      height: '100%',
      borderRadius: 4,
      backgroundColor:
        '#007A4D',
    },

    emptyContainer: {
      minHeight: 320,
      alignItems: 'center',
      justifyContent:
        'center',
    },

    emptyTitle: {
      color: '#24394F',
      fontSize: 17,
      fontWeight: '700',
    },

    emptyText: {
      marginTop: 5,
      color: '#849087',
      fontSize: 12,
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
      color: '#24394F',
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