import React, {
  useCallback,
  useEffect,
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
  TextInput,
  View,
} from 'react-native';

import {
  SafeAreaView,
} from 'react-native-safe-area-context';

import {
  Icon,
} from 'react-native-paper';

import type {
  NativeStackScreenProps,
} from '@react-navigation/native-stack';

import type {
  RootStackParamList,
} from '../../navigation/types';

import {
  createReviewApi,
  getProductDetailApi,
  normalizeImageUrl,
} from '../../services/api';

import {
  getToken,
} from '../../storage/authStorage';

type Props =
  NativeStackScreenProps<
    RootStackParamList,
    'WriteReview'
  >;

type ProductData = {
  productId: number;

  productName: string;

  image: string | null;

  categoryName?: string | null;
};

const GREEN = '#008A57';
const DARK = '#142735';
const GRAY = '#69746F';
const BORDER = '#D5DDD7';
const ERROR = '#E53935';

export default function WriteReviewScreen({
  navigation,
  route,
}: Props) {
  const {
    productId,
  } = route.params;

  const [
    product,
    setProduct,
  ] =
    useState<ProductData | null>(
      null,
    );

  const [
    rating,
    setRating,
  ] =
    useState(0);

  const [
    comment,
    setComment,
  ] =
    useState('');

  const [
    loading,
    setLoading,
  ] =
    useState(true);

  const [
    submitting,
    setSubmitting,
  ] =
    useState(false);

  const loadProduct =
    useCallback(
      async (): Promise<void> => {
        try {
          setLoading(true);

          const response =
            await fetch(
              getProductDetailApi(
                productId,
              ),
            );

          if (!response.ok) {
            throw new Error(
              'Cannot load product.',
            );
          }

          const data:
            ProductData =
            await response.json();

          setProduct(data);
        } catch (error) {
          console.log(
            'Load product error:',
            error,
          );

          Alert.alert(
            'Error',
            'Cannot load product information.',
            [
              {
                text: 'Back',

                onPress: () =>
                  navigation.goBack(),
              },
            ],
          );
        } finally {
          setLoading(false);
        }
      },
      [
        navigation,
        productId,
      ],
    );

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  const handleSubmit =
    async (): Promise<void> => {
      if (
        rating < 1 ||
        rating > 5
      ) {
        Alert.alert(
          'Rating required',
          'Please select a rating from 1 to 5 stars.',
        );

        return;
      }

      if (
        !comment.trim()
      ) {
        Alert.alert(
          'Review required',
          'Please enter your review.',
        );

        return;
      }

      try {
        setSubmitting(true);

        const token =
          await getToken();

        if (!token) {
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

        const response =
          await fetch(
            createReviewApi(),
            {
              method: 'POST',

              headers: {
                Accept:
                  'application/json',

                'Content-Type':
                  'application/json',

                Authorization:
                  `Bearer ${token}`,
              },

              body:
                JSON.stringify({
                  productId,

                  rating,

                  comment:
                    comment.trim(),
                }),
            },
          );

        if (
          response.ok
        ) {
          Alert.alert(
            'Review submitted',
            'Thank you for your review.',
            [
              {
                text: 'OK',

                onPress: () =>
                  navigation.goBack(),
              },
            ],
          );

          return;
        }

        let message =
          'Unable to submit review.';

        try {
          const data =
            await response.json();

          if (
            data?.message
          ) {
            message =
              data.message;
          }
        } catch {
          // giữ message mặc định
        }

        if (
          response.status ===
          400
        ) {
          Alert.alert(
            'Invalid review',
            message,
          );

          return;
        }

        if (
          response.status ===
          401
        ) {
          Alert.alert(
            'Session expired',
            'Please sign in again.',
          );

          return;
        }

        if (
          response.status ===
          403
        ) {
          Alert.alert(
            'Cannot review',
            message,
          );

          return;
        }

        if (
          response.status ===
          409
        ) {
          Alert.alert(
            'Already reviewed',
            message,
          );

          return;
        }

        Alert.alert(
          'Review failed',
          message,
        );
      } catch (error) {
        console.log(
          'Create review error:',
          error,
        );

        Alert.alert(
          'Network Error',
          'Cannot connect to Review Service.',
        );
      } finally {
        setSubmitting(false);
      }
    };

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

  const imageUrl =
    normalizeImageUrl(
      product?.image ??
        null,
    );

  return (
    <SafeAreaView
      style={
        styles.container
      }
    >
      <ScrollView
        showsVerticalScrollIndicator={
          false
        }
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={
          styles.scrollContent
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
              color={DARK}
            />
          </Pressable>

          <Text
            style={
              styles.headerTitle
            }
          >
            Write Review
          </Text>

          <View
            style={
              styles.headerSide
            }
          />
        </View>

        <View
          style={
            styles.productCard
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
                  styles.productImage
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
              numberOfLines={2}
              style={
                styles.productName
              }
            >
              {product?.productName ??
                'Product'}
            </Text>

            {product?.categoryName ? (
              <Text
                style={
                  styles.category
                }
              >
                {
                  product.categoryName
                }
              </Text>
            ) : null}
          </View>
        </View>

        <Text
          style={
            styles.ratingLabel
          }
        >
          Your Rating
          <Text
            style={
              styles.required
            }
          >
            {' '}*
          </Text>
        </Text>

        <View
          style={
            styles.stars
          }
        >
          {[
            1,
            2,
            3,
            4,
            5,
          ].map(
            value => (
              <Pressable
                key={value}
                hitSlop={6}
                onPress={() =>
                  setRating(
                    value,
                  )
                }
              >
                <Icon
                  source={
                    value <= rating
                      ? 'star'
                      : 'star-outline'
                  }
                  size={34}
                  color={
                    value <= rating
                      ? GREEN
                      : '#8D9992'
                  }
                />
              </Pressable>
            ),
          )}
        </View>

        <Text
          style={
            styles.ratingText
          }
        >
          {rating === 0
            ? 'Tap a star to rate'
            : `${rating} / 5`}
        </Text>

        <Text
          style={
            styles.label
          }
        >
          Detailed Review
          <Text
            style={
              styles.required
            }
          >
            {' '}*
          </Text>
        </Text>

        <View
          style={
            styles.reviewBox
          }
        >
          <TextInput
            value={
              comment
            }
            onChangeText={
              setComment
            }
            placeholder="What did you like or dislike about this product?"
            placeholderTextColor="#8A9690"
            multiline
            maxLength={500}
            textAlignVertical="top"
            style={
              styles.reviewInput
            }
          />

          <Text
            style={
              styles.counter
            }
          >
            {comment.length}/500
          </Text>
        </View>

        <Pressable
          disabled={
            submitting
          }
          onPress={
            handleSubmit
          }
          style={({
            pressed,
          }) => [
            styles.submitButton,

            pressed &&
              styles.buttonPressed,

            submitting &&
              styles.disabledButton,
          ]}
        >
          {submitting ? (
            <ActivityIndicator
              size="small"
              color="#FFFFFF"
            />
          ) : (
            <>
              <Text
                style={
                  styles.submitText
                }
              >
                Submit Review
              </Text>

              <Icon
                source="check-circle-outline"
                size={18}
                color="#FFFFFF"
              />
            </>
          )}
        </Pressable>

        <Pressable
          style={
            styles.cancelButton
          }
          onPress={() =>
            navigation.goBack()
          }
        >
          <Text
            style={
              styles.cancelText
            }
          >
            Cancel
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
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

    scrollContent: {
      paddingHorizontal: 20,

      paddingBottom: 30,
    },

    header: {
      height: 56,

      flexDirection: 'row',

      alignItems: 'center',

      marginBottom: 8,
    },

    headerSide: {
      width: 55,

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

    productCard: {
      minHeight: 82,

      padding: 12,

      borderWidth: 1,

      borderColor:
        '#E1E8E3',

      borderRadius: 12,

      backgroundColor:
        '#FFFFFF',

      flexDirection: 'row',

      alignItems: 'center',

      marginBottom: 26,
    },

    imageBox: {
      width: 60,

      height: 60,

      borderRadius: 9,

      overflow: 'hidden',

      backgroundColor:
        '#EFF4F1',

      alignItems: 'center',

      justifyContent:
        'center',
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
      color: DARK,

      fontSize: 14,

      fontWeight: '700',

      lineHeight: 19,
    },

    category: {
      marginTop: 5,

      color: GRAY,

      fontSize: 10,

      textTransform:
        'uppercase',
    },

    ratingLabel: {
      color: DARK,

      fontSize: 13,

      fontWeight: '600',

      textAlign: 'center',
    },

    required: {
      color: ERROR,
    },

    stars: {
      marginTop: 10,

      flexDirection: 'row',

      justifyContent:
        'center',

      gap: 4,
    },

    ratingText: {
      marginTop: 5,

      marginBottom: 27,

      textAlign: 'center',

      color: GRAY,

      fontSize: 11,
    },

    label: {
      marginBottom: 7,

      color: DARK,

      fontSize: 12,

      fontWeight: '600',
    },

    reviewBox: {
      minHeight: 160,

      borderWidth: 1,

      borderColor:
        BORDER,

      borderRadius: 10,

      backgroundColor:
        '#FFFFFF',

      marginBottom: 18,
    },

    reviewInput: {
      minHeight: 125,

      paddingHorizontal: 12,

      paddingTop: 12,

      color: DARK,

      fontSize: 12,

      lineHeight: 18,
    },

    counter: {
      paddingRight: 10,

      paddingBottom: 8,

      textAlign: 'right',

      color: GRAY,

      fontSize: 9,
    },

    submitButton: {
      height: 49,

      marginTop: 6,

      borderRadius: 9,

      backgroundColor:
        GREEN,

      flexDirection: 'row',

      alignItems: 'center',

      justifyContent:
        'center',

      gap: 6,

      elevation: 2,
    },

    submitText: {
      color: '#FFFFFF',

      fontSize: 13,

      fontWeight: '700',
    },

    cancelButton: {
      height: 48,

      alignItems: 'center',

      justifyContent:
        'center',

      marginTop: 5,
    },

    cancelText: {
      color: GREEN,

      fontSize: 12,

      fontWeight: '600',
    },

    buttonPressed: {
      opacity: 0.88,
    },

    disabledButton: {
      opacity: 0.6,
    },
  });