import {
  authHeaders,
} from '../../services/http';

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  useCart,
} from '../../context/CartContext';

import CommonHeader from
  '../../components/common/CommonHeader';

import {
  useFocusEffect,
} from '@react-navigation/native';

import {
  Alert,
  Animated,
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

import AsyncStorage from
  '@react-native-async-storage/async-storage';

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
  Review,
} from '../../models/Review';

import {
  addCartItemApi,
  getCartApi,
  getProductDetailApi,
  getRelatedProductsApi,
  getReviewsByProductApi,
  normalizeImageUrl,
} from '../../services/api';

import {
  formatMoney as formatPrice,
  useCurrency,
} from '../../context/CurrencyContext';

type Props =
  NativeStackScreenProps<
    RootStackParamList,
    'ProductDetail'
  >;

type ReviewCardProps = {
  review: Review;
};

type RelatedProductCardProps = {
  product: Product;
  onPress: () => void;
  onAddToCart: () => void;
};

const formatReviewDate = (
  value: string,
): string => {
  const date =
    new Date(value);

  if (
    Number.isNaN(
      date.getTime(),
    )
  ) {
    return '';
  }

  return date.toLocaleDateString(
    'en-US',
    {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    },
  );
};

const getInitials = (
  userName: string | null,
  userId: number,
): string => {
  const name =
    userName?.trim();

  if (!name) {
    return `U${userId}`;
  }

  const parts =
    name.split(/\s+/);

  if (parts.length === 1) {
    return parts[0]
      .substring(0, 2)
      .toUpperCase();
  }

  const first =
    parts[0][0];

  const last =
    parts[
    parts.length - 1
    ][0];

  return `${first}${last}`.toUpperCase();
};

export default function ProductDetailScreen({
  navigation,
  route,
}: Props) {
  useCurrency();

  const {
    productId,
  } = route.params;

  const {
    cartCount,
    refreshCartCount,
  } = useCart();

  useFocusEffect(
    useCallback(() => {
      refreshCartCount();
    }, [refreshCartCount]),
  );

  const [
    product,
    setProduct,
  ] =
    useState<Product | null>(
      null,
    );

  const [
    relatedProducts,
    setRelatedProducts,
  ] =
    useState<Product[]>([]);

  const [
    reviews,
    setReviews,
  ] =
    useState<Review[]>([]);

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
    quantity,
    setQuantity,
  ] =
    useState(1);

  const [
    isFavorite,
    setIsFavorite,
  ] =
    useState(false);

  const [
    imageError,
    setImageError,
  ] =
    useState(false);

  const [
    addingToCart,
    setAddingToCart,
  ] =
    useState(false);

  const rootRef =
    useRef<View>(null);

  const productImageRef =
    useRef<View>(null);

  const cartIconRef =
    useRef<View>(null);

  const flyPosition =
    useRef(
      new Animated.ValueXY({
        x: 0,
        y: 0,
      }),
    ).current;

  const flyScale =
    useRef(
      new Animated.Value(1),
    ).current;

  const flyOpacity =
    useRef(
      new Animated.Value(0),
    ).current;

  const cartScale =
    useRef(
      new Animated.Value(1),
    ).current;

  const [
    flyingImage,
    setFlyingImage,
  ] =
    useState<string | null>(
      null,
    );

  const [
    flyStart,
    setFlyStart,
  ] =
    useState({
      x: 0,
      y: 0,
    });

  const getCurrentUserId =
    async (): Promise<number> => {
      const userIdString =
        await AsyncStorage.getItem(
          'userId',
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

      return userId;
    };

  const loadProductDetail =
    async (): Promise<void> => {
      try {
        setLoading(true);
        setErrorMessage('');
        setImageError(false);
        setQuantity(1);

        const [
          productResponse,
          relatedResponse,
          reviewResponse,
        ] =
          await Promise.all([
            fetch(
              getProductDetailApi(
                productId,
              ),
              {
                method: 'GET',

                headers: {
                  Accept:
                    'application/json',
                },
              },
            ),

            fetch(
              getRelatedProductsApi(
                productId,
              ),
              {
                method: 'GET',

                headers: {
                  Accept:
                    'application/json',
                },
              },
            ),

            fetch(
              getReviewsByProductApi(
                productId,
              ),
              {
                method: 'GET',

                headers: {
                  Accept:
                    'application/json',
                },
              },
            ),
          ]);

        if (
          !productResponse.ok
        ) {
          throw new Error(
            `Product API error: ${productResponse.status}`,
          );
        }

        if (
          !relatedResponse.ok
        ) {
          throw new Error(
            `Related API error: ${relatedResponse.status}`,
          );
        }

        const productData:
          Product =
          await productResponse.json();

        const relatedData:
          Product[] =
          await relatedResponse.json();

        setProduct(
          productData,
        );

        setRelatedProducts(
          Array.isArray(
            relatedData,
          )
            ? relatedData
            : [],
        );

        if (
          reviewResponse.ok
        ) {
          const reviewData =
            await reviewResponse.json();

          setReviews(
            Array.isArray(
              reviewData,
            )
              ? reviewData
              : reviewData.items ??
              [],
          );
        } else {
          console.log(
            'Review API error:',
            reviewResponse.status,
          );

          setReviews([]);
        }
      } catch (error) {
        console.log(
          'Load product detail error:',
          error,
        );

        setProduct(null);
        setRelatedProducts([]);
        setReviews([]);

        setErrorMessage(
          'Cannot load product details.',
        );
      } finally {
        setLoading(false);
      }
    };

  useEffect(() => {
    loadProductDetail();
  }, [productId]);

  const imageUrl =
    useMemo(() => {
      return normalizeImageUrl(
        product?.image ??
        null,
      );
    }, [product]);

  const averageRating =
    useMemo(() => {
      if (
        reviews.length ===
        0
      ) {
        return 0;
      }

      const total =
        reviews.reduce(
          (
            sum,
            review,
          ) =>
            sum +
            Number(
              review.rating,
            ),
          0,
        );

      return (
        total /
        reviews.length
      );
    }, [reviews]);

  const ratingCounts =
    useMemo(() => {
      return {
        5: reviews.filter(
          item =>
            Number(
              item.rating,
            ) === 5,
        ).length,

        4: reviews.filter(
          item =>
            Number(
              item.rating,
            ) === 4,
        ).length,

        3: reviews.filter(
          item =>
            Number(
              item.rating,
            ) === 3,
        ).length,

        2: reviews.filter(
          item =>
            Number(
              item.rating,
            ) === 2,
        ).length,

        1: reviews.filter(
          item =>
            Number(
              item.rating,
            ) === 1,
        ).length,
      };
    }, [reviews]);

  const getRatingPercent = (
    rating: number,
  ): number => {
    if (
      reviews.length ===
      0
    ) {
      return 0;
    }

    const count =
      ratingCounts[
      rating as
      | 1
      | 2
      | 3
      | 4
      | 5
      ];

    return (
      count /
      reviews.length
    ) * 100;
  };

  const renderStars = (
    rating: number,
  ): string => {
    const normalized =
      Math.max(
        0,
        Math.min(
          5,
          Math.round(
            rating,
          ),
        ),
      );

    return (
      '★'.repeat(
        normalized,
      ) +
      '☆'.repeat(
        5 -
        normalized,
      )
    );
  };

  const bounceCart =
    (): void => {
      cartScale.setValue(1);

      Animated.sequence([
        Animated.spring(
          cartScale,
          {
            toValue: 1.45,
            friction: 3,
            tension: 120,
            useNativeDriver:
              true,
          },
        ),

        Animated.spring(
          cartScale,
          {
            toValue: 1,
            friction: 4,
            tension: 100,
            useNativeDriver:
              true,
          },
        ),
      ]).start();
    };

  const animateToCart =
    (): void => {
      if (
        !imageUrl ||
        !rootRef.current ||
        !productImageRef.current ||
        !cartIconRef.current
      ) {
        bounceCart();

        return;
      }

      rootRef.current.measureInWindow(
        (
          rootX,
          rootY,
        ) => {
          productImageRef.current
            ?.measureInWindow(
              (
                imageX,
                imageY,
                imageWidth,
                imageHeight,
              ) => {
                cartIconRef.current
                  ?.measureInWindow(
                    (
                      cartX,
                      cartY,
                      cartWidth,
                      cartHeight,
                    ) => {
                      const startX =
                        imageX -
                        rootX +
                        imageWidth /
                        2 -
                        32;

                      const startY =
                        imageY -
                        rootY +
                        imageHeight /
                        2 -
                        32;

                      const targetX =
                        cartX -
                        rootX +
                        cartWidth /
                        2 -
                        32;

                      const targetY =
                        cartY -
                        rootY +
                        cartHeight /
                        2 -
                        32;

                      setFlyStart({
                        x: startX,
                        y: startY,
                      });

                      setFlyingImage(
                        imageUrl,
                      );

                      flyPosition.setValue({
                        x: 0,
                        y: 0,
                      });

                      flyScale.setValue(
                        1,
                      );

                      flyOpacity.setValue(
                        1,
                      );

                      Animated.parallel([
                        Animated.timing(
                          flyPosition,
                          {
                            toValue: {
                              x:
                                targetX -
                                startX,

                              y:
                                targetY -
                                startY,
                            },

                            duration:
                              600,

                            useNativeDriver:
                              true,
                          },
                        ),

                        Animated.timing(
                          flyScale,
                          {
                            toValue:
                              0.2,

                            duration:
                              600,

                            useNativeDriver:
                              true,
                          },
                        ),

                        Animated.sequence([
                          Animated.delay(
                            260,
                          ),

                          Animated.timing(
                            flyOpacity,
                            {
                              toValue:
                                0,

                              duration:
                                120,

                              useNativeDriver:
                                true,
                            },
                          ),
                        ]),
                      ]).start(
                        () => {
                          flyOpacity.setValue(
                            0,
                          );

                          setFlyingImage(
                            null,
                          );

                          bounceCart();
                        },
                      );
                    },
                  );
              },
            );
        },
      );
    };

  const increaseQuantity =
    (): void => {
      if (!product) {
        return;
      }

      if (
        quantity >=
        product.quantityInStock
      ) {
        Alert.alert(
          'Maximum quantity',
          'You cannot add more than the available stock.',
        );

        return;
      }

      setQuantity(
        current =>
          current + 1,
      );
    };

  const decreaseQuantity =
    (): void => {
      setQuantity(
        current =>
          Math.max(
            1,
            current - 1,
          ),
      );
    };

  const handleAddToCart =
    async (): Promise<boolean> => {
      if (!product) {
        return false;
      }

      if (
        product.quantityInStock <=
        0
      ) {
        Alert.alert(
          'Out of stock',
          'This product is currently unavailable.',
        );

        return false;
      }

      const addedQuantity =
        quantity;

      animateToCart();

      setAddingToCart(
        true,
      );

      setTimeout(() => {
        setAddingToCart(
          false,
        );
      }, 300);

      try {
        const userId =
          await getCurrentUserId();

        const response =
          await fetch(
            addCartItemApi(),
            {
              method: 'POST',

              headers: await authHeaders(),

              body:
                JSON.stringify({
                  userId,

                  productId:
                    product.productId,

                  quantity:
                    addedQuantity,
                }),
            },
          );

        if (
          !response.ok
        ) {
          const errorText =
            await response.text();

          throw new Error(
            errorText ||
            `Add cart API error: ${response.status}`,
          );
        }

        await refreshCartCount();

        return true;
      } catch (error) {
        console.log(
          'Add to cart error:',
          error,
        );

        Alert.alert(
          'Cannot add to cart',

          error instanceof Error
            ? error.message
            : 'Please try again.',
        );

        return false;
      }
    };

  const handleBuyNow =
    async (): Promise<void> => {
      if (!product) {
        return;
      }

      if (
        product.quantityInStock <=
        0
      ) {
        Alert.alert(
          'Out of stock',
          'This product is currently unavailable.',
        );

        return;
      }

      try {
        const userIdString =
          await AsyncStorage.getItem(
            'userId',
          );

        if (!userIdString) {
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

        const response =
          await fetch(
            addCartItemApi(),
            {
              method: 'POST',

              headers: await authHeaders(),

              body:
                JSON.stringify({
                  userId,

                  productId:
                    product.productId,

                  quantity,
                }),
            },
          );

        if (
          !response.ok
        ) {
          const message =
            await response.text();

          throw new Error(
            message ||
            'Cannot add product to cart.',
          );
        }

        await refreshCartCount();

        // Lấy dòng giỏ hàng vừa thêm để checkout đúng 1 sản phẩm này.
        // Nếu sản phẩm đã có sẵn trong giỏ, số lượng là tổng đã cộng dồn.
        const cartResponse =
          await fetch(
            getCartApi(userId),
            {
              method: 'GET',
              headers: await authHeaders(),
            },
          );

        if (!cartResponse.ok) {
          throw new Error(
            'Cannot load cart for checkout.',
          );
        }

        const cartData =
          await cartResponse.json();

        const cartLine =
          (cartData?.items ?? []).find(
            (item: any) =>
              item.productId ===
              product.productId,
          );

        if (!cartLine) {
          throw new Error(
            'Product was not found in cart.',
          );
        }

        const lineQuantity: number =
          cartLine.quantity ?? quantity;

        navigation.navigate(
          'Checkout',
          {
            source: 'cart',

            items: [
              {
                cartDetailId:
                  cartLine.cartDetailId,

                productId:
                  product.productId,

                quantity:
                  lineQuantity,

                unitPrice:
                  product.salePrice,

                subtotal:
                  product.salePrice *
                  lineQuantity,

                productName:
                  product.productName,

                image:
                  product.image,

                unit:
                  product.unit,
              },
            ],
          },
        );
      } catch (error) {
        console.log(
          'Buy now error:',
          error,
        );

        Alert.alert(
          'Buy Now failed',

          error instanceof Error
            ? error.message
            : 'Please try again.',
        );
      }
    };

  const addRelatedProductToCart =
    async (
      relatedProduct:
        Product,
    ): Promise<void> => {
      if (
        relatedProduct
          .quantityInStock <= 0
      ) {
        Alert.alert(
          'Out of stock',
          'This product is currently unavailable.',
        );

        return;
      }

      try {
        setAddingToCart(
          true,
        );

        const userId =
          await getCurrentUserId();

        const response =
          await fetch(
            addCartItemApi(),
            {
              method: 'POST',

              headers: await authHeaders(),

              body:
                JSON.stringify({
                  userId,

                  productId:
                    relatedProduct
                      .productId,

                  quantity: 1,
                }),
            },
          );

        if (
          !response.ok
        ) {
          const errorText =
            await response.text();

          throw new Error(
            errorText ||
            `Add cart API error: ${response.status}`,
          );
        }

        await refreshCartCount();

        bounceCart();
      } catch (error) {
        console.log(
          'Add related product error:',
          error,
        );

        Alert.alert(
          'Cannot add to cart',

          error instanceof Error
            ? error.message
            : 'Please try again.',
        );
      } finally {
        setAddingToCart(
          false,
        );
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
            Loading product...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (
    !product ||
    errorMessage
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
            size={56}
            iconColor="#B3261E"
          />

          <Text
            style={
              styles.errorTitle
            }
          >
            Product unavailable
          </Text>

          <Text
            style={
              styles.errorText
            }
          >
            {errorMessage ||
              'Product was not found.'}
          </Text>

          <Button
            mode="contained"
            buttonColor="#007A4D"
            onPress={
              loadProductDetail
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
      ref={rootRef}
      style={
        styles.safeArea
      }
    >
      <ScrollView
        showsVerticalScrollIndicator={
          false
        }
        contentContainerStyle={
          styles.content
        }
      >
        <CommonHeader
          cartCount={
            cartCount
          }
          cartRef={
            cartIconRef
          }
          cartScale={
            cartScale
          }
          onBack={() =>
            navigation.goBack()
          }
          onCart={() =>
            navigation.navigate(
              'Cart',
            )
          }
        />

        <View
          ref={
            productImageRef
          }
          collapsable={
            false
          }
          style={
            styles.imageCard
          }
        >
          {imageUrl &&
            !imageError ? (
            <Image
              source={{
                uri:
                  imageUrl,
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
            <View
              style={
                styles.imagePlaceholder
              }
            >
              <IconButton
                icon="image-outline"
                size={56}
                iconColor="#6D7A70"
              />

              <Text
                style={
                  styles.placeholderText
                }
              >
                No image
              </Text>
            </View>
          )}

          <IconButton
            icon={
              isFavorite
                ? 'heart'
                : 'heart-outline'
            }
            size={25}
            iconColor="#007A4D"
            containerColor="#FFFFFF"
            style={
              styles.favoriteButton
            }
            onPress={() =>
              setIsFavorite(
                current =>
                  !current,
              )
            }
          />
        </View>

        <Text
          style={
            styles.productName
          }
        >
          {
            product.productName
          }
        </Text>

        <View
          style={
            styles.ratingRow
          }
        >
          <Text
            style={
              styles.stars
            }
          >
            {reviews.length >
              0
              ? renderStars(
                averageRating,
              )
              : '☆☆☆☆☆'}
          </Text>

          <Text
            style={
              styles.reviewText
            }
          >
            {reviews.length >
              0
              ? `${averageRating.toFixed(
                1,
              )} (${reviews.length} ${reviews.length ===
                1
                ? 'review'
                : 'reviews'
              })`
              : 'No reviews yet'}
          </Text>
        </View>

        <Text
          style={
            styles.price
          }
        >
          {formatPrice(
            product.salePrice,
          )}
        </Text>

        <Text
          style={
            styles.description
          }
        >
          {
            product.description
          }
        </Text>

        <View
          style={
            styles.stockRow
          }
        >
          <Text
            style={
              styles.stockLabel
            }
          >
            Unit:{' '}
            {product.unit}
          </Text>

          <Text
            style={[
              styles.stockLabel,

              product
                .quantityInStock <=
              0 &&
              styles.outOfStockText,
            ]}
          >
            {product
              .quantityInStock >
              0
              ? `Stock: ${product.quantityInStock}`
              : 'Out of stock'}
          </Text>
        </View>

        <View
          style={
            styles.quantityCard
          }
        >
          <Text
            style={
              styles.quantityLabel
            }
          >
            Quantity
          </Text>

          <View
            style={
              styles.quantitySelector
            }
          >
            <IconButton
              icon="minus"
              size={20}
              iconColor="#007A4D"
              style={
                styles.quantityButton
              }
              disabled={
                quantity <= 1
              }
              onPress={
                decreaseQuantity
              }
            />

            <Text
              style={
                styles.quantityValue
              }
            >
              {quantity}
            </Text>

            <IconButton
              icon="plus"
              size={20}
              iconColor="#007A4D"
              style={
                styles.quantityButton
              }
              disabled={
                quantity >=
                product.quantityInStock ||
                product.quantityInStock <=
                0
              }
              onPress={
                increaseQuantity
              }
            />
          </View>
        </View>

        <View
          style={
            styles.actionRow
          }
        >
          <Button
            mode="contained"
            icon="cart-plus"
            buttonColor="#007A4D"
            style={
              styles.primaryButton
            }
            contentStyle={
              styles.actionButtonContent
            }
            labelStyle={
              styles.buttonLabel
            }
            disabled={
              product.quantityInStock <=
              0 ||
              addingToCart
            }
            onPress={
              handleAddToCart
            }
          >
            Add to Cart
          </Button>

          <Button
            mode="outlined"
            textColor="#007A4D"
            style={
              styles.secondaryButton
            }
            contentStyle={
              styles.actionButtonContent
            }
            labelStyle={
              styles.buttonLabel
            }
            disabled={
              product.quantityInStock <=
              0
            }
            onPress={
              handleBuyNow
            }
          >
            Buy Now
          </Button>
        </View>

        <View
          style={
            styles.benefitRow
          }
        >
          <BenefitItem
            icon="truck-outline"
            label="Free Delivery"
          />

          <BenefitItem
            icon="history"
            label="Easy Returns"
          />

          <BenefitItem
            icon="shield-check-outline"
            label="Secure Pay"
          />
        </View>

        <View
          style={
            styles.sectionHeader
          }
        >
          <Text
            style={
              styles.sectionTitle
            }
          >
            Customer Reviews
          </Text>
        </View>

        {reviews.length >
          0 ? (
          <>
            <View
              style={
                styles.reviewSummary
              }
            >
              <View
                style={
                  styles.ratingSummary
                }
              >
                <Text
                  style={
                    styles.bigRating
                  }
                >
                  {averageRating.toFixed(
                    1,
                  )}
                </Text>

                <Text
                  style={
                    styles.summaryStars
                  }
                >
                  {renderStars(
                    averageRating,
                  )}
                </Text>

                <Text
                  style={
                    styles.reviewCount
                  }
                >
                  {
                    reviews.length
                  }{' '}
                  {reviews.length ===
                    1
                    ? 'review'
                    : 'reviews'}
                </Text>
              </View>

              <View
                style={
                  styles.divider
                }
              />

              <View
                style={
                  styles.ratingBars
                }
              >
                {[
                  5,
                  4,
                  3,
                  2,
                  1,
                ].map(
                  rating => (
                    <View
                      key={
                        rating
                      }
                      style={
                        styles.ratingBarRow
                      }
                    >
                      <Text
                        style={
                          styles.ratingBarLabel
                        }
                      >
                        {
                          rating
                        }
                      </Text>

                      <View
                        style={
                          styles.ratingTrack
                        }
                      >
                        <View
                          style={[
                            styles.ratingFill,

                            {
                              width:
                                `${getRatingPercent(
                                  rating,
                                )}%`,
                            },
                          ]}
                        />
                      </View>
                    </View>
                  ),
                )}
              </View>
            </View>

            {reviews.map(
              review => (
                <ReviewCard
                  key={
                    review.reviewId
                  }
                  review={
                    review
                  }
                />
              ),
            )}
          </>
        ) : (
          <View
            style={
              styles.noReviewsContainer
            }
          >
            <IconButton
              icon="message-text-outline"
              size={40}
              iconColor="#8BA297"
            />

            <Text
              style={
                styles.noReviewsTitle
              }
            >
              No reviews yet
            </Text>

            <Text
              style={
                styles.noReviewsText
              }
            >
              Be the first customer
              to review this product.
            </Text>
          </View>
        )}

        {relatedProducts.length >
          0 && (
            <>
              <Text
                style={
                  styles.recommendTitle
                }
              >
                You Might Also Like
              </Text>

              <ScrollView
                horizontal
                nestedScrollEnabled
                showsHorizontalScrollIndicator={
                  false
                }
                contentContainerStyle={
                  styles.recommendRow
                }
              >
                {relatedProducts.map(
                  relatedProduct => (
                    <RelatedProductCard
                      key={
                        relatedProduct.productId
                      }
                      product={
                        relatedProduct
                      }
                      onPress={() =>
                        navigation.push(
                          'ProductDetail',
                          {
                            productId:
                              relatedProduct.productId,
                          },
                        )
                      }
                      onAddToCart={() =>
                        addRelatedProductToCart(
                          relatedProduct,
                        )
                      }
                    />
                  ),
                )}
              </ScrollView>
            </>
          )}
      </ScrollView>

      {flyingImage && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.flyingProduct,

            {
              left:
                flyStart.x,

              top:
                flyStart.y,

              opacity:
                flyOpacity,

              transform: [
                {
                  translateX:
                    flyPosition.x,
                },

                {
                  translateY:
                    flyPosition.y,
                },

                {
                  scale:
                    flyScale,
                },
              ],
            },
          ]}
        >
          <Image
            source={{
              uri:
                flyingImage,
            }}
            resizeMode="contain"
            style={
              styles.flyingImage
            }
          />
        </Animated.View>
      )}
    </SafeAreaView>
  );
}

type BenefitItemProps = {
  icon: string;
  label: string;
};

function BenefitItem({
  icon,
  label,
}: BenefitItemProps) {
  return (
    <View
      style={
        styles.benefitCard
      }
    >
      <IconButton
        icon={icon}
        iconColor="#007A4D"
        size={24}
        style={
          styles.benefitIcon
        }
      />

      <Text
        style={
          styles.benefitText
        }
      >
        {label}
      </Text>
    </View>
  );
}

function ReviewCard({
  review,
}: ReviewCardProps) {
  const initials =
    getInitials(
      review.userName,
      review.userId,
    );

  const date =
    formatReviewDate(
      review.createdAt,
    );

  const rating =
    Math.max(
      1,
      Math.min(
        5,
        Number(
          review.rating,
        ),
      ),
    );

  return (
    <View
      style={
        styles.reviewCard
      }
    >
      <View
        style={
          styles.reviewHeader
        }
      >
        <View
          style={
            styles.avatar
          }
        >
          <Text
            style={
              styles.avatarText
            }
          >
            {initials}
          </Text>
        </View>

        <View
          style={
            styles.reviewerInfo
          }
        >
          <Text
            style={
              styles.reviewerName
            }
          >
            {review.userName ||
              `Customer ${review.userId}`}
          </Text>

          <Text
            style={
              styles.smallStars
            }
          >
            {'★'.repeat(
              rating,
            )}
            {'☆'.repeat(
              5 -
              rating,
            )}
          </Text>
        </View>

        <Text
          style={
            styles.reviewDate
          }
        >
          {date}
        </Text>
      </View>

      {review.comment ? (
        <Text
          style={
            styles.reviewContent
          }
        >
          {review.comment}
        </Text>
      ) : (
        <Text
          style={
            styles.noCommentText
          }
        >
          No comment.
        </Text>
      )}
    </View>
  );
}

function RelatedProductCard({
  product,
  onPress,
  onAddToCart,
}: RelatedProductCardProps) {
  useCurrency();

  const [
    hasImageError,
    setHasImageError,
  ] =
    useState(false);

  const relatedImageUrl =
    normalizeImageUrl(
      product.image,
    );

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      style={
        styles.miniCard
      }
      onPress={
        onPress
      }
    >
      <View
        style={
          styles.miniImage
        }
      >
        {relatedImageUrl &&
          !hasImageError ? (
          <Image
            source={{
              uri:
                relatedImageUrl,
            }}
            style={
              styles.miniProductImage
            }
            resizeMode="contain"
            onError={() =>
              setHasImageError(
                true,
              )
            }
          />
        ) : (
          <IconButton
            icon="image-outline"
            size={30}
            iconColor="#6D7A70"
          />
        )}
      </View>

      <Text
        style={
          styles.miniCategory
        }
      >
        CATEGORY{' '}
        {
          product.categoryId
        }
      </Text>

      <Text
        style={
          styles.miniName
        }
        numberOfLines={2}
      >
        {
          product.productName
        }
      </Text>

      <Text
        style={
          styles.miniPrice
        }
      >
        {formatPrice(
          product.salePrice,
        )}
      </Text>

      <Button
        mode="outlined"
        textColor="#007A4D"
        compact
        disabled={
          product.quantityInStock <=
          0
        }
        style={
          styles.miniButton
        }
        onPress={
          event => {
            event.stopPropagation();

            onAddToCart();
          }
        }
      >
        {product.quantityInStock >
          0
          ? 'ADD'
          : 'OUT'}
      </Button>
    </TouchableOpacity>
  );
}

const styles =
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor:
        '#FFFFFF',
      paddingTop: 45,
    },

    content: {
      paddingHorizontal: 24,
      paddingBottom: 20,
    },

    centerContainer: {
      flex: 1,
      paddingHorizontal: 30,
      alignItems: 'center',
      justifyContent:
        'center',
    },

    loadingText: {
      marginTop: 5,
      color: '#6D7A70',
      fontSize: 14,
    },

    errorTitle: {
      marginTop: 4,
      color: '#0B1C30',
      fontSize: 18,
      fontWeight: '700',
      textAlign: 'center',
    },

    errorText: {
      marginTop: 8,
      marginBottom: 20,
      color: '#6D7A70',
      fontSize: 14,
      lineHeight: 20,
      textAlign: 'center',
    },

    imageCard: {
      height: 330,
      borderRadius: 16,
      backgroundColor:
        '#FFFFFF',
      alignItems: 'center',
      justifyContent:
        'center',
      elevation: 3,
    },

    productImage: {
      width: '72%',
      height: '80%',
    },

    imagePlaceholder: {
      alignItems: 'center',
      justifyContent:
        'center',
    },

    placeholderText: {
      color: '#6D7A70',
    },

    favoriteButton: {
      position: 'absolute',
      top: 12,
      right: 12,
    },

    categoryText: {
      color: '#287A58',
      fontSize: 13,
    },

    productName: {
      marginTop: 10,
      color: '#0B1C30',
      fontSize: 31,
      lineHeight: 36,
      fontWeight: '800',
    },

    ratingRow: {
      marginTop: 8,
      flexDirection: 'row',
      alignItems: 'center',
    },

    stars: {
      color: '#007A4D',
      fontSize: 15,
    },

    reviewText: {
      marginLeft: 8,
      color: '#6D7A70',
      fontSize: 15,
    },

    price: {
      marginTop: 16,
      color: '#007A4D',
      fontSize: 34,
      fontWeight: '700',
    },

    description: {
      marginTop: 10,
      color: '#4F5D55',
      fontSize: 16,
      lineHeight: 27,
    },

    stockRow: {
      marginTop: 12,
      flexDirection: 'row',
      justifyContent:
        'space-between',
    },

    stockLabel: {
      color: '#6D7A70',
      fontSize: 13,
    },

    outOfStockText: {
      color: '#B3261E',
      fontWeight: '700',
    },

    quantityCard: {
      marginTop: 40,
      minHeight: 60,
      paddingHorizontal: 18,
      borderRadius: 14,
      backgroundColor:
        '#FFFDF0',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent:
        'space-between',
    },

    quantityLabel: {
      color: '#0B1C30',
      fontSize: 15,
      fontWeight: '700',
    },

    quantitySelector: {
      height: 44,
      minWidth: 128,
      borderRadius: 10,
      borderWidth: 1,
      borderColor:
        '#BCCABE',
      backgroundColor:
        '#FFFFFF',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent:
        'space-between',
    },

    quantityButton: {
      margin: 0,
    },

    quantityValue: {
      fontSize: 17,
      fontWeight: '700',
    },

    actionRow: {
      marginTop: 16,
      flexDirection: 'row',
      gap: 12,
    },

    primaryButton: {
      flex: 1,
    },

    secondaryButton: {
      flex: 1,
      borderColor:
        '#007A4D',
    },

    actionButtonContent: {
      height: 58,
    },

    buttonLabel: {
      fontSize: 16,
    },

    benefitRow: {
      marginTop: 34,
      flexDirection: 'row',
      justifyContent:
        'space-between',
    },

    benefitCard: {
      width: '31%',
      minHeight: 70,
      borderRadius: 14,
      backgroundColor:
        '#FFFFFF',
      alignItems: 'center',
      justifyContent:
        'center',
      elevation: 2,
    },

    benefitIcon: {
      margin: 0,
    },

    benefitText: {
      fontSize: 12,
    },

    sectionHeader: {
      marginTop: 36,
      flexDirection: 'row',
      justifyContent:
        'space-between',
    },

    sectionTitle: {
      fontSize: 25,
      fontWeight: '800',
    },

    reviewSummary: {
      marginTop: 18,
      minHeight: 145,
      padding: 20,
      borderRadius: 18,
      backgroundColor:
        '#FFFFFF',
      flexDirection: 'row',
      alignItems: 'center',
      elevation: 2,
    },

    ratingSummary: {
      width: 100,
      alignItems: 'center',
    },

    bigRating: {
      fontSize: 46,
      fontWeight: '800',
    },

    summaryStars: {
      color: '#007A4D',
      fontSize: 13,
    },

    reviewCount: {
      color: '#6D7A70',
      fontSize: 11,
    },

    divider: {
      width: 1,
      height: 92,
      marginHorizontal: 18,
      backgroundColor:
        '#D9E3DD',
    },

    ratingBars: {
      flex: 1,
    },

    ratingBarRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginVertical: 4,
    },

    ratingBarLabel: {
      width: 18,
    },

    ratingTrack: {
      flex: 1,
      height: 7,
      borderRadius: 5,
      backgroundColor:
        '#D8E8FF',
      overflow: 'hidden',
    },

    ratingFill: {
      height: '100%',
      backgroundColor:
        '#007A4D',
    },

    reviewCard: {
      marginTop: 20,
      padding: 18,
      borderRadius: 16,
      backgroundColor:
        '#FFFFFF',
      elevation: 2,
    },

    reviewHeader: {
      flexDirection: 'row',
      alignItems: 'center',
    },

    avatar: {
      minWidth: 36,
      height: 36,
      paddingHorizontal: 7,
      borderRadius: 18,
      backgroundColor:
        '#E3F4EC',
      alignItems: 'center',
      justifyContent:
        'center',
    },

    avatarText: {
      color: '#287A58',
      fontSize: 10,
      fontWeight: '700',
    },

    reviewerInfo: {
      flex: 1,
      marginLeft: 10,
    },

    reviewerName: {
      fontWeight: '700',
    },

    smallStars: {
      marginTop: 2,
      color: '#007A4D',
    },

    reviewDate: {
      color: '#8A958F',
      fontSize: 10,
    },

    reviewContent: {
      marginTop: 12,
      color: '#4F5D55',
      fontSize: 13,
      lineHeight: 20,
    },

    noCommentText: {
      marginTop: 12,
      color: '#929D97',
      fontSize: 12,
      fontStyle: 'italic',
    },

    noReviewsContainer: {
      minHeight: 150,
      marginTop: 18,
      borderRadius: 16,
      backgroundColor:
        '#F8FBF9',
      alignItems: 'center',
      justifyContent:
        'center',
    },

    noReviewsTitle: {
      color: '#253A31',
      fontSize: 15,
      fontWeight: '700',
    },

    noReviewsText: {
      marginTop: 5,
      color: '#7A8981',
      fontSize: 11,
      textAlign: 'center',
    },

    recommendTitle: {
      marginTop: 38,
      marginBottom: 18,
      fontSize: 25,
      fontWeight: '800',
    },

    recommendRow: {
      paddingRight: 12,
      gap: 12,
    },

    miniCard: {
      width: 150,
      minHeight: 270,
      padding: 10,
      borderRadius: 14,
      backgroundColor:
        '#FFFFFF',
      elevation: 2,
    },

    miniImage: {
      width: '100%',
      height: 110,
      borderRadius: 8,
      backgroundColor:
        '#F4F7FA',
      alignItems: 'center',
      justifyContent:
        'center',
      overflow: 'hidden',
    },

    miniProductImage: {
      width: '100%',
      height: '100%',
    },

    miniCategory: {
      marginTop: 12,
      color: '#6D7A70',
      fontSize: 9,
      fontWeight: '700',
    },

    miniName: {
      minHeight: 40,
      marginTop: 6,
      fontSize: 14,
      fontWeight: '600',
    },

    miniPrice: {
      marginVertical: 8,
      color: '#007A4D',
      fontSize: 16,
      fontWeight: '700',
    },

    miniButton: {
      borderColor:
        '#007A4D',
    },

    flyingProduct: {
      position: 'absolute',
      width: 64,
      height: 64,
      borderRadius: 32,
      backgroundColor:
        '#FFFFFF',
      zIndex: 999,
      elevation: 20,
      overflow: 'hidden',
    },

    flyingImage: {
      width: '100%',
      height: '100%',
    },
  });