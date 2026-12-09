import {
  authHeaders,
} from '../../services/http';

import React, {
  useCallback,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  SafeAreaView,
} from 'react-native-safe-area-context';

import {
  Icon,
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

import {
  getUserId,
} from '../../storage/authStorage';

type Props =
  NativeStackScreenProps<
    RootStackParamList,
    'MyReviews'
  >;

type TabType =
  | 'Pending'
  | 'MyReviews';

type OrderItem = {
  productId: number;

  productName: string;

  quantity: number;

  unitPrice: number;

  subtotal: number;
};

type Order = {
  orderId: number;

  orderNumber: string;

  userId: number;

  orderDate: string;

  totalAmount: number;

  orderStatus: string;

  items: OrderItem[];
};

type Review = {
  reviewId: number;

  productId: number;

  userId: number;

  orderId: number;

  rating: number;

  comment: string | null;

  createdAt: string;

  updatedAt: string | null;
};

type Product = {
  productId: number;

  productName: string;

  image: string | null;

  categoryName?: string | null;

  salePrice?: number;
};

type ReviewProduct = {
  productId: number;

  productName: string;

  image: string | null;

  categoryName: string | null;

  salePrice?: number;

  review?: Review;
};

const GREEN = '#008A57';
const DARK = '#142735';
const GRAY = '#748079';
const BORDER = '#E1E9E4';

export default function MyReviewsScreen({
  navigation,
}: Props) {
  const [
    activeTab,
    setActiveTab,
  ] =
    useState<TabType>(
      'Pending',
    );

  const [
    pendingProducts,
    setPendingProducts,
  ] =
    useState<
      ReviewProduct[]
    >([]);

  const [
    reviewedProducts,
    setReviewedProducts,
  ] =
    useState<
      ReviewProduct[]
    >([]);

  const [
    loading,
    setLoading,
  ] =
    useState(true);

  const loadData =
    useCallback(
      async (): Promise<void> => {
        try {
          setLoading(true);

          const userId =
            await getUserId();

          if (!userId) {
            navigation.reset({
              index: 0,

              routes: [
                {
                  name: 'Login',
                },
              ],
            });

            return;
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
                { headers: await authHeaders() },
              ),

              fetch(
                getReviewsApi(),
              ),
            ]);

          if (
            !orderResponse.ok
          ) {
            throw new Error(
              'Cannot load orders.',
            );
          }

          if (
            !reviewResponse.ok
          ) {
            throw new Error(
              'Cannot load reviews.',
            );
          }

          const orderJson =
            await orderResponse.json();

          const reviewJson =
            await reviewResponse.json();

          const orders: Order[] =
            Array.isArray(
              orderJson,
            )
              ? orderJson
              : orderJson.items ??
                [];

          const reviews:
            Review[] =
            Array.isArray(
              reviewJson,
            )
              ? reviewJson
              : reviewJson.items ??
                [];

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
            new Set(
              myReviews.map(
                review =>
                  Number(
                    review.productId,
                  ),
              ),
            );

          const deliveredOrders =
            orders.filter(
              order => {
                const status =
                  order.orderStatus
                    ?.trim()
                    .toLowerCase();

                return (
                  status ===
                    'delivered' ||
                  status ===
                    'completed'
                );
              },
            );

          const deliveredItems =
            deliveredOrders.flatMap(
              order =>
                order.items ??
                [],
            );

          const uniqueDelivered =
            Array.from(
              new Map(
                deliveredItems.map(
                  item => [
                    Number(
                      item.productId,
                    ),
                    item,
                  ],
                ),
              ).values(),
            );

          const productIds =
            new Set<number>();

          uniqueDelivered.forEach(
            item =>
              productIds.add(
                Number(
                  item.productId,
                ),
              ),
          );

          myReviews.forEach(
            review =>
              productIds.add(
                Number(
                  review.productId,
                ),
              ),
          );

          const productResults =
            await Promise.all(
              Array.from(
                productIds,
              ).map(
                async productId => {
                  try {
                    const response =
                      await fetch(
                        getProductDetailApi(
                          productId,
                        ),
                      );

                    if (
                      !response.ok
                    ) {
                      return null;
                    }

                    const data =
                      await response.json();

                    return {
                      productId:
                        Number(
                          data.productId ??
                            data.id ??
                            productId,
                        ),

                      productName:
                        data.productName ??
                        data.name ??
                        'Product',

                      image:
                        data.image ??
                        null,

                      categoryName:
                        data.categoryName ??
                        null,

                      salePrice:
                        data.salePrice,
                    } as Product;
                  } catch {
                    return null;
                  }
                },
              ),
            );

          const productMap =
            new Map<
              number,
              Product
            >();

          productResults.forEach(
            product => {
              if (product) {
                productMap.set(
                  Number(
                    product.productId,
                  ),
                  product,
                );
              }
            },
          );

          const pending:
            ReviewProduct[] =
            uniqueDelivered
              .filter(
                item =>
                  !reviewedIds.has(
                    Number(
                      item.productId,
                    ),
                  ),
              )
              .map(item => {
                const product =
                  productMap.get(
                    Number(
                      item.productId,
                    ),
                  );

                return {
                  productId:
                    Number(
                      item.productId,
                    ),

                  productName:
                    product
                      ?.productName ??
                    item.productName ??
                    'Product',

                  image:
                    product?.image ??
                    null,

                  categoryName:
                    product
                      ?.categoryName ??
                    null,

                  salePrice:
                    product
                      ?.salePrice,
                };
              });

          const reviewed:
            ReviewProduct[] =
            myReviews.map(
              review => {
                const product =
                  productMap.get(
                    Number(
                      review.productId,
                    ),
                  );

                return {
                  productId:
                    Number(
                      review.productId,
                    ),

                  productName:
                    product
                      ?.productName ??
                    'Product',

                  image:
                    product?.image ??
                    null,

                  categoryName:
                    product
                      ?.categoryName ??
                    null,

                  salePrice:
                    product
                      ?.salePrice,

                  review,
                };
              },
            );

          setPendingProducts(
            pending,
          );

          setReviewedProducts(
            reviewed,
          );
        } catch (error) {
          console.log(
            'My Reviews error:',
            error,
          );

          Alert.alert(
            'Error',
            error instanceof Error
              ? error.message
              : 'Cannot load reviews.',
          );
        } finally {
          setLoading(false);
        }
      },
      [navigation],
    );

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  const items =
    activeTab === 'Pending'
      ? pendingProducts
      : reviewedProducts;

  if (loading) {
    return (
      <SafeAreaView
        style={
          styles.loadingContainer
        }
      >
        <ActivityIndicator
          size="large"
          color={GREEN}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={
        styles.container
      }
    >
      <View
        style={
          styles.header
        }
      >
        <Pressable
          style={
            styles.headerSide
          }
          hitSlop={10}
          onPress={() =>
            navigation.goBack()
          }
        >
          <Icon
            source="arrow-left"
            size={22}
            color={GREEN}
          />
        </Pressable>

        <Text
          style={
            styles.headerTitle
          }
        >
          My Reviews
        </Text>

        <View
          style={
            styles.headerSide
          }
        />
      </View>

      <View
        style={
          styles.tabContainer
        }
      >
        <Pressable
          style={[
            styles.tabButton,

            activeTab ===
              'Pending' &&
              styles.tabActive,
          ]}
          onPress={() =>
            setActiveTab(
              'Pending',
            )
          }
        >
          <Text
            style={[
              styles.tabText,

              activeTab ===
                'Pending' &&
                styles.tabTextActive,
            ]}
          >
            Pending
          </Text>
        </Pressable>

        <Pressable
          style={[
            styles.tabButton,

            activeTab ===
              'MyReviews' &&
              styles.tabActive,
          ]}
          onPress={() =>
            setActiveTab(
              'MyReviews',
            )
          }
        >
          <Text
            style={[
              styles.tabText,

              activeTab ===
                'MyReviews' &&
                styles.tabTextActive,
            ]}
          >
            My Reviews
          </Text>
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={
          false
        }
        contentContainerStyle={
          styles.scrollContent
        }
      >
        <Text
          style={
            styles.description
          }
        >
          {activeTab ===
          'Pending'
            ? 'These products from your delivered orders are waiting for your review:'
            : 'These are the products you have reviewed:'}
        </Text>

        {items.length === 0 ? (
          <View
            style={
              styles.emptyContainer
            }
          >
            <View
              style={
                styles.emptyIcon
              }
            >
              <Icon
                source={
                  activeTab ===
                  'Pending'
                    ? 'check-circle-outline'
                    : 'message-text-outline'
                }
                size={38}
                color={GREEN}
              />
            </View>

            <Text
              style={
                styles.emptyTitle
              }
            >
              {activeTab ===
              'Pending'
                ? 'No pending reviews'
                : 'No reviews yet'}
            </Text>

            <Text
              style={
                styles.emptyText
              }
            >
              {activeTab ===
              'Pending'
                ? 'You have reviewed all delivered products.'
                : 'Your submitted reviews will appear here.'}
            </Text>
          </View>
        ) : (
          items.map(item => (
            <ReviewCard
              key={
                activeTab ===
                'MyReviews'
                  ? `review-${item.review?.reviewId}`
                  : `pending-${item.productId}`
              }
              item={item}
              pending={
                activeTab ===
                'Pending'
              }
              onWriteReview={() =>
                navigation.navigate(
                  'WriteReview',
                  {
                    productId:
                      item.productId,
                  },
                )
              }
            />
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function ReviewCard({
  item,
  pending,
  onWriteReview,
}: {
  item: ReviewProduct;

  pending: boolean;

  onWriteReview: () => void;
}) {
  const imageUrl =
    normalizeImageUrl(
      item.image,
    );

  return (
    <View
      style={
        styles.card
      }
    >
      <View
        style={
          styles.productRow
        }
      >
        <View
          style={
            styles.imageBox
          }
        >
          {imageUrl ? (
            <Image
              source={{
                uri: imageUrl,
              }}
              style={
                styles.image
              }
              resizeMode="contain"
            />
          ) : (
            <Icon
              source="image-outline"
              size={30}
              color="#9AA69F"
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
            numberOfLines={3}
          >
            {item.productName}
          </Text>

          {item.categoryName ? (
            <Text
              style={
                styles.category
              }
              numberOfLines={2}
            >
              {item.categoryName}
            </Text>
          ) : null}

          {!pending &&
          item.review ? (
            <View
              style={
                styles.reviewContent
              }
            >
              <View
                style={
                  styles.ratingRow
                }
              >
                {[
                  1,
                  2,
                  3,
                  4,
                  5,
                ].map(
                  star => (
                    <Icon
                      key={
                        star
                      }
                      source={
                        star <=
                        item
                          .review!
                          .rating
                          ? 'star'
                          : 'star-outline'
                      }
                      size={14}
                      color={GREEN}
                    />
                  ),
                )}
              </View>

              {item.review
                .comment ? (
                <Text
                  style={
                    styles.comment
                  }
                  numberOfLines={3}
                >
                  {
                    item
                      .review
                      .comment
                  }
                </Text>
              ) : null}
            </View>
          ) : null}
        </View>
      </View>

      {pending ? (
        <Pressable
          style={
            styles.writeButton
          }
          onPress={
            onWriteReview
          }
        >
          <Text
            style={
              styles.writeButtonText
            }
          >
            Write Review
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles =
  StyleSheet.create({
    container: {
      flex: 1,

      backgroundColor:
        '#F9FAFF',
    },

    loadingContainer: {
      flex: 1,

      alignItems: 'center',

      justifyContent:
        'center',

      backgroundColor:
        '#F9FAFF',
    },

    header: {
      height: 56,

      paddingHorizontal: 20,

      flexDirection: 'row',

      alignItems: 'center',
    },

    headerSide: {
      width: 45,

      height: 40,

      justifyContent:
        'center',
    },

    headerTitle: {
      flex: 1,

      textAlign: 'center',

      color: '#087A4B',

      fontSize: 18,

      fontWeight: '700',
    },

    tabContainer: {
      height: 48,

      marginHorizontal: 24,

      marginTop: 5,

      padding: 3,

      borderRadius: 25,

      backgroundColor:
        '#F1F5F2',

      flexDirection: 'row',

      gap: 8,
    },

    tabButton: {
      flex: 1,

      borderWidth: 1,

      borderColor:
        '#AAB8AF',

      borderRadius: 22,

      alignItems: 'center',

      justifyContent:
        'center',

      backgroundColor:
        '#FFFDF4',
    },

    tabActive: {
      borderColor:
        GREEN,

      backgroundColor:
        GREEN,
    },

    tabText: {
      color: '#637169',

      fontSize: 12,

      fontWeight: '500',
    },

    tabTextActive: {
      color: '#FFFFFF',
    },

    scrollContent: {
      paddingHorizontal: 20,

      paddingTop: 23,

      paddingBottom: 35,
    },

    description: {
      marginHorizontal: 8,

      marginBottom: 12,

      color: GRAY,

      fontSize: 11,

      lineHeight: 17,
    },

    card: {
      padding: 10,

      marginBottom: 12,

      borderWidth: 1,

      borderColor:
        BORDER,

      borderRadius: 11,

      backgroundColor:
        '#FFFFFF',

      elevation: 1,

      shadowColor:
        '#000000',

      shadowOpacity: 0.04,

      shadowRadius: 5,

      shadowOffset: {
        width: 0,
        height: 2,
      },
    },

    productRow: {
      flexDirection: 'row',
    },

    imageBox: {
      width: 64,

      height: 64,

      borderRadius: 6,

      overflow: 'hidden',

      backgroundColor:
        '#EAF2FF',

      alignItems: 'center',

      justifyContent:
        'center',
    },

    image: {
      width: '100%',

      height: '100%',
    },

    productInfo: {
      flex: 1,

      marginLeft: 11,
    },

    productName: {
      color: DARK,

      fontSize: 12,

      lineHeight: 16,

      fontWeight: '500',
    },

    category: {
      marginTop: 4,

      color: '#B4C4BA',

      fontSize: 9,

      lineHeight: 13,

      textTransform:
        'uppercase',
    },

    writeButton: {
      height: 35,

      marginTop: 13,

      borderRadius: 6,

      backgroundColor:
        GREEN,

      alignItems: 'center',

      justifyContent:
        'center',

      elevation: 2,
    },

    writeButtonText: {
      color: '#FFFFFF',

      fontSize: 10,

      fontWeight: '500',
    },

    reviewContent: {
      marginTop: 6,
    },

    ratingRow: {
      flexDirection: 'row',

      alignItems: 'center',

      gap: 1,
    },

    comment: {
      marginTop: 5,

      color: GRAY,

      fontSize: 10,

      lineHeight: 15,
    },

    emptyContainer: {
      minHeight: 350,

      alignItems: 'center',

      justifyContent:
        'center',
    },

    emptyIcon: {
      width: 72,

      height: 72,

      marginBottom: 14,

      borderRadius: 36,

      backgroundColor:
        '#E3F5EC',

      alignItems: 'center',

      justifyContent:
        'center',
    },

    emptyTitle: {
      color: DARK,

      fontSize: 16,

      fontWeight: '700',
    },

    emptyText: {
      maxWidth: 240,

      marginTop: 6,

      textAlign: 'center',

      color: GRAY,

      fontSize: 11,

      lineHeight: 17,
    },
  });