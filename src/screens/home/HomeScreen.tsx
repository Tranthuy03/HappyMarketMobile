import React, {
  useCallback,
  useState,
} from 'react';

import {
  Alert,
  ImageBackground,
  Pressable,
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
  getUserId,
} from '../../storage/authStorage';

import {
  authHeaders,
} from '../../services/http';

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
  Product,
} from '../../models/Product';

import ProductCard from
  '../../components/product/ProductCard';

import {
  PRODUCTS_API,
  addCartItemApi,
  getCategoriesApi,
} from '../../services/api';

import {
  useCart,
} from '../../context/CartContext';

import CommonHeader from
  '../../components/common/CommonHeader';

import BottomNavigation from
  '../../components/common/BottomNavigation';
import { Category } from '../../models/Category';

type Props =
  NativeStackScreenProps<
    RootStackParamList,
    'Home'
  >;

const HERO_IMAGE =
  require('../../../assets/home/hero.png');

const CATEGORY_IMAGES = [
  require('../../../assets/home/beverages.png'),
  require('../../../assets/home/household.png'),
  require('../../../assets/home/snacks.png'),
];

const getCategoryIcon = (
  name: string,
): string => {
  const value =
    name.toLowerCase();

  if (
    value.includes(
      'beverage',
    ) ||
    value.includes(
      'drink',
    )
  ) {
    return 'bottle-soda-outline';
  }

  if (
    value.includes(
      'snack',
    ) ||
    value.includes(
      'food',
    )
  ) {
    return 'food-outline';
  }

  if (
    value.includes(
      'house',
    ) ||
    value.includes(
      'clean',
    )
  ) {
    return 'home-outline';
  }

  if (
    value.includes(
      'personal',
    ) ||
    value.includes(
      'care',
    )
  ) {
    return 'heart-outline';
  }

  return 'shape-outline';
};


export default function HomeScreen({
  navigation,
}: Props) {
  const [
    products,
    setProducts,
  ] =
    useState<Product[]>([]);

  const [
    categories,
    setCategories,
  ] =
    useState<Category[]>([]);

  const [
    loadingProducts,
    setLoadingProducts,
  ] =
    useState(true);

  const [
    loadingCategories,
    setLoadingCategories,
  ] =
    useState(true);

  const {
    cartCount,
    refreshCartCount,
  } = useCart();

  const loadProducts =
    useCallback(
      async (): Promise<void> => {
        try {
          setLoadingProducts(
            true,
          );

          const response =
            await fetch(
              `${PRODUCTS_API}?page=1&pageSize=5`,
            );

          if (!response.ok) {
            throw new Error(
              'Cannot load products.',
            );
          }

          const data =
            await response.json();

          setProducts(
            data.items ??
            data ??
            [],
          );
        } catch (error) {
          console.log(
            'Load products error:',
            error,
          );

          setProducts([]);
        } finally {
          setLoadingProducts(
            false,
          );
        }
      },
      [],
    );

  const loadCategories =
    useCallback(
      async (): Promise<void> => {
        try {
          setLoadingCategories(
            true,
          );

          const response =
            await fetch(
              getCategoriesApi(
                1,
                3,
              ),
            );

          if (!response.ok) {
            throw new Error(
              'Cannot load categories.',
            );
          }

          const data =
            await response.json();

          const items:
            Category[] =
            data.items ??
            data ??
            [];

          const active =
            items.filter(
              category =>
                !category.status ||
                category.status
                  .toLowerCase() ===
                'active',
            );

          setCategories(
            active,
          );
        } catch (error) {
          console.log(
            'Load categories error:',
            error,
          );

          setCategories([]);
        } finally {
          setLoadingCategories(
            false,
          );
        }
      },
      [],
    );

  useFocusEffect(
    useCallback(() => {
      loadProducts();

      loadCategories();

      refreshCartCount();
    }, [
      loadProducts,
      loadCategories,
      refreshCartCount,
    ]),
  );



  const handleAddCart =
    async (
      product: Product,
    ): Promise<void> => {
      try {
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

        const userIdString =
          await getUserId();

        if (!userIdString) {
          Alert.alert(
            'Login required',
            'Please sign in to add products to your cart.',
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

                  quantity: 1,
                }),
            },
          );

        if (!response.ok) {
          const message =
            await response.text();

          throw new Error(
            message ||
            'Cannot add product to cart.',
          );
        }

        await refreshCartCount();
      } catch (error) {
        console.log(
          'Add cart error:',
          error,
        );

        Alert.alert(
          'Add to cart failed',

          error instanceof Error
            ? error.message
            : 'Please try again.',
        );
      }
    };


  const handleCategoryPress =
    (
      category: Category,
    ): void => {
      console.log(
        'Category:',
        category.categoryId,
      );

      navigation.navigate(
        'Search',
      );
    };

  return (
    <SafeAreaView
      style={
        styles.safeArea
      }
    >


      <CommonHeader
        title="Happy Market"
        showBack={false}
        showLogo
        showSearch
        showCart
        showProfile
        cartCount={
          cartCount
        }
        onSearch={() =>
          navigation.navigate(
            'Search',
          )
        }
        onCart={() =>
          navigation.navigate(
            'Cart',
          )
        }
      />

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


        <ImageBackground
          source={HERO_IMAGE}
          style={
            styles.banner
          }
          imageStyle={
            styles.bannerImage
          }
          resizeMode="cover"
        >
          <View
            style={
              styles.bannerOverlay
            }
          />
          <View
            style={
              styles.offerBadge
            }
          >
            <Text
              style={
                styles.offerText
              }
            >
              LIMITED OFFER
            </Text>
          </View>

          <Text
            style={
              styles.bannerTitle
            }
          >
            Get 20% Off Your
            {'\n'}
            First Order
          </Text>

          <Text
            style={
              styles.bannerSubtitle
            }
          >
            Use code HAPPY20
            at checkout
          </Text>

          <Button
            mode="contained"
            buttonColor="#FFFFFF"
            textColor="#007A4D"
            style={
              styles.shopButton
            }
            contentStyle={
              styles.shopButtonContent
            }
            labelStyle={
              styles.shopButtonLabel
            }
            onPress={() =>
              navigation.navigate(
                'Search',
              )
            }
          >
            Shop Now
          </Button>

          <View
            style={styles.bannerCircleLarge}
          />

          <View
            style={styles.bannerCircleSmall}
          />
        </ImageBackground>


        <View
          style={
            styles.statsCard
          }
        >
          <StatItem
            value="500+"
            label="Products"
          />

          <StatItem
            value="50K+"
            label="Customers"
          />

          <StatItem
            value="4.9 ★"
            label="Avg Rating"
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
            Categories
          </Text>

          <Text
            style={
              styles.sectionSubtitle
            }
          >
            Find exactly what
            you need
          </Text>
        </View>


        {loadingCategories ? (
          <View
            style={
              styles.categoryLoading
            }
          >
            <ActivityIndicator
              color="#007A4D"
            />
          </View>
        ) : categories.length ===
          0 ? (
          <View
            style={
              styles.emptyCategory
            }
          >
            <Text
              style={
                styles.emptyText
              }
            >
              No categories
              available.
            </Text>
          </View>
        ) : (
          <View
            style={
              styles.categoryGrid
            }
          >
            {categories.map(
              (
                category,
                index,
              ) => (
                <CategoryCard
                  key={
                    category.categoryId
                  }
                  category={
                    category
                  }
                  imageSource={
                    CATEGORY_IMAGES[
                    index
                    ]
                  }
                  large={
                    index ===
                    0
                  }
                  onPress={() =>
                    handleCategoryPress(
                      category,
                    )
                  }
                />
              ),
            )}
          </View>
        )}
        <View
          style={
            styles.productsHeader
          }
        >
          <Text
            style={
              styles.sectionTitle
            }
          >
            Featured Products
          </Text>

          <Pressable
            onPress={() =>
              navigation.navigate(
                'Search',
              )
            }
          >
            <Text
              style={
                styles.viewAll
              }
            >
              View All
            </Text>
          </Pressable>
        </View>

        {loadingProducts ? (
          <View
            style={
              styles.productLoading
            }
          >
            <ActivityIndicator
              color="#007A4D"
            />
          </View>
        ) : products.length ===
          0 ? (
          <View
            style={
              styles.emptyProducts
            }
          >
            <Text
              style={
                styles.emptyText
              }
            >
              No products
              available.
            </Text>
          </View>
        ) : (
          <ScrollView
            horizontal
            nestedScrollEnabled
            showsHorizontalScrollIndicator={
              false
            }
            contentContainerStyle={
              styles.productRow
            }
          >
            {products.map(
              product => (
                <View
                  key={
                    product.productId
                  }
                  style={
                    styles.productItem
                  }
                >
                  <ProductCard
                    product={
                      product
                    }
                    onPress={() =>
                      navigation.navigate(
                        'ProductDetail',
                        {
                          productId:
                            product.productId,
                        },
                      )
                    }
                    onAddToCart={() =>
                      handleAddCart(
                        product,
                      )
                    }
                  />
                </View>
              ),
            )}
          </ScrollView>
        )}
        <View
          style={
            styles.clubCard
          }
        >
          <Text
            style={
              styles.clubTitle
            }
          >
            Join the Club
          </Text>

          <Text
            style={
              styles.clubText
            }
          >
            Subscribe for
            exclusive weekly
            deals and
            member-only coupons.
          </Text>

          <View
            style={
              styles.clubRow
            }
          >
            <View
              style={
                styles.emailBox
              }
            >
              <Text
                style={
                  styles.emailPlaceholder
                }
              >
                Your email
              </Text>
            </View>

            <Button
              mode="contained"
              buttonColor="#007A4D"
              style={
                styles.joinButton
              }
              contentStyle={
                styles.joinContent
              }
              labelStyle={
                styles.joinLabel
              }
              onPress={() =>
                Alert.alert(
                  'Coming Soon',
                  'Newsletter subscription will be available soon.',
                )
              }
            >
              Join
            </Button>
          </View>
        </View>
      </ScrollView>



      <BottomNavigation
        active="Home"
      />
    </SafeAreaView>
  );
}


function CategoryCard({
  category,
  imageSource,
  large,
  onPress,
}: {
  category: Category;

  imageSource: number;

  large: boolean;

  onPress: () => void;
}) {
  if (large) {
    return (
      <Pressable
        style={
          styles.largeCategory
        }
        onPress={
          onPress
        }
      >
        <ImageBackground
          source={imageSource}
          style={
            styles.categoryBackgroundImage
          }
          imageStyle={
            styles.categoryBackgroundImageStyle
          }
          resizeMode="cover"
        />

        <View
          style={
            styles.categoryShade
          }
        />

        <View
          style={
            styles.categoryIcon
          }
        >
          <IconButton
            icon={getCategoryIcon(
              category.categoryName,
            )}
            size={20}
            iconColor="#007A4D"
            style={
              styles.noMargin
            }
          />
        </View>

        <Text
          style={
            styles.largeCategoryTitle
          }
        >
          {
            category.categoryName
          }
        </Text>

        <Text
          style={
            styles.categoryDescription
          }
          numberOfLines={2}
        >
          {category.description ??
            'Explore products in this category'}
        </Text>
      </Pressable>
    );
  }

  return (
    <Pressable
      style={
        styles.smallCategory
      }
      onPress={
        onPress
      }
    >
      <ImageBackground
        source={imageSource}
        style={
          styles.categoryBackgroundImage
        }
        imageStyle={
          styles.categoryBackgroundImageStyle
        }
        resizeMode="cover"
      />

      <View
        style={
          styles.categoryShade
        }
      />

      <View
        style={
          styles.categoryIcon
        }
      >
        <IconButton
          icon={getCategoryIcon(
            category.categoryName,
          )}
          size={19}
          iconColor="#007A4D"
          style={
            styles.noMargin
          }
        />
      </View>

      <Text
        style={
          styles.smallCategoryTitle
        }
        numberOfLines={1}
      >
        {
          category.categoryName
        }
      </Text>

      <Text
        style={
          styles.smallCategoryText
        }
        numberOfLines={2}
      >
        {category.description ??
          'View products'}
      </Text>
    </Pressable>
  );
}



function StatItem({
  value,
  label,
}: {
  value: string;

  label: string;
}) {
  return (
    <View
      style={
        styles.statItem
      }
    >
      <Text
        style={
          styles.statValue
        }
      >
        {value}
      </Text>

      <Text
        style={
          styles.statLabel
        }
      >
        {label}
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

    scrollView: {
      flex: 1,
    },

    noMargin: {
      margin: 0,
    },

    content: {
      paddingHorizontal: 16,

      paddingTop: 6,

      paddingBottom: 28,
    },


    banner: {
      minHeight: 190,

      marginTop: 6,

      padding: 20,

      overflow: 'hidden',

      borderRadius: 22,

      backgroundColor:
        '#2F8F68',

      shadowColor: '#000000',
      shadowOffset: {
        width: 0,
        height: 5,
      },
      shadowOpacity: 0.12,
      shadowRadius: 10,
      elevation: 4,
    },

    bannerImage: {
      borderRadius: 22,
    },

    bannerOverlay: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,

      backgroundColor:
        'rgba(0, 81, 51, 0.58)',
    },

    bannerCircleLarge: {
      position: 'absolute',
      top: -28,
      right: -34,
      width: 160,
      height: 160,
      borderRadius: 80,
      backgroundColor:
        'rgba(255, 255, 255, 0.09)',
    },

    bannerCircleSmall: {
      position: 'absolute',
      right: 28,
      bottom: -42,
      width: 105,
      height: 105,
      borderRadius: 53,
      backgroundColor:
        'rgba(255, 255, 255, 0.08)',
    },

    offerBadge: {
      alignSelf:
        'flex-start',

      paddingHorizontal: 10,
      paddingVertical: 5,

      borderRadius: 999,

      backgroundColor:
        '#DDF7E8',
    },

    offerText: {
      color: '#126842',

      fontSize: 9,
      fontWeight: '700',
    },

    bannerTitle: {
      width: '72%',

      marginTop: 12,

      color: '#FFFFFF',

      fontSize: 27,
      lineHeight: 31,

      fontWeight: '800',
    },

    bannerSubtitle: {
      marginTop: 7,

      color: '#EAF8F0',

      fontSize: 12,
      fontWeight: '500',
    },

    shopButton: {
      width: 108,

      marginTop: 14,

      borderRadius: 11,
    },

    shopButtonContent: {
      height: 40,
    },

    shopButtonLabel: {
      fontSize: 11,

      fontWeight: '700',
    },



    statsCard: {
      marginTop: 16,

      flexDirection: 'row',

      gap: 9,
    },

    statItem: {
      flex: 1,

      minHeight: 72,

      paddingVertical: 12,

      alignItems: 'center',
      justifyContent: 'center',

      borderWidth: 1,
      borderColor: '#E5EBE7',
      borderRadius: 14,

      backgroundColor: '#FFFFFF',

      shadowColor: '#000000',
      shadowOffset: {
        width: 0,
        height: 2,
      },
      shadowOpacity: 0.05,
      shadowRadius: 5,
      elevation: 2,
    },

    statValue: {
      color: '#007A4D',

      fontSize: 16,

      fontWeight: '800',
    },

    statLabel: {
      marginTop: 3,

      color: '#708077',

      fontSize: 10,
    },

    statDivider: {
      width: 1,

      height: 32,

      backgroundColor:
        '#E4EBE6',
    },


    sectionHeader: {
      marginTop: 26,
    },

    sectionTitle: {
      color: '#172B3A',

      fontSize: 18,

      fontWeight: '800',
    },

    sectionSubtitle: {
      marginTop: 3,

      color: '#758279',

      fontSize: 11,
    },


    categoryLoading: {
      height: 130,

      alignItems: 'center',

      justifyContent:
        'center',
    },

    categoryGrid: {
      marginTop: 13,

      flexDirection: 'row',

      flexWrap: 'wrap',

      gap: 10,
    },

    categoryBackgroundImage: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
    },

    categoryBackgroundImageStyle: {
      opacity: 0.72,
    },

    categoryShade: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,

      backgroundColor:
        'rgba(255, 255, 255, 0.38)',
    },

    largeCategory: {
      width: '100%',

      height: 145,

      padding: 17,

      overflow: 'hidden',

      borderRadius: 20,

      backgroundColor:
        '#D9F0E3',

      justifyContent:
        'flex-end',
    },

    smallCategory: {
      width: '48.5%',

      height: 122,

      padding: 14,

      overflow: 'hidden',

      borderWidth: 1,
      borderColor: '#E7EEE9',
      borderRadius: 18,

      backgroundColor:
        '#F5F8F6',

      justifyContent:
        'flex-end',
    },

    categoryIcon: {
      position: 'absolute',

      top: 13,
      left: 13,

      width: 38,
      height: 38,

      borderRadius: 19,

      backgroundColor:
        '#FFFFFF',

      alignItems: 'center',

      justifyContent:
        'center',

      shadowColor: '#000000',
      shadowOffset: {
        width: 0,
        height: 2,
      },
      shadowOpacity: 0.06,
      shadowRadius: 4,
      elevation: 2,
    },

    largeCategoryTitle: {
      color: '#315548',

      fontSize: 16,

      fontWeight: '700',
    },

    categoryDescription: {
      marginTop: 4,

      color: '#708077',

      fontSize: 11,

      lineHeight: 15,
    },

    smallCategoryTitle: {
      color: '#273B4B',

      fontSize: 13,

      fontWeight: '600',
    },

    smallCategoryText: {
      marginTop: 3,

      color: '#748078',

      fontSize: 10,

      lineHeight: 14,
    },

    emptyCategory: {
      height: 100,

      alignItems: 'center',

      justifyContent:
        'center',
    },


    productsHeader: {
      marginTop: 28,

      flexDirection: 'row',

      alignItems: 'center',

      justifyContent:
        'space-between',
    },

    viewAll: {
      color: '#007A4D',

      fontSize: 11,

      fontWeight: '700',
    },

    productLoading: {
      height: 180,

      alignItems: 'center',

      justifyContent:
        'center',
    },

    productRow: {
      paddingTop: 13,
      paddingBottom: 4,
      paddingRight: 12,
      gap: 10,
    },

    productItem: {
      width: 142,
    },

    emptyProducts: {
      height: 120,

      alignItems: 'center',

      justifyContent:
        'center',
    },

    emptyText: {
      color: '#7B8981',

      fontSize: 12,
    },

    clubCard: {
      marginTop: 34,

      marginBottom: 15,

      padding: 20,

      borderWidth: 1,
      borderColor: '#DCEEDF',
      borderRadius: 20,

      backgroundColor:
        '#F1FAF3',
    },

    clubTitle: {
      color: '#17382A',

      fontSize: 18,

      fontWeight: '800',
    },

    clubText: {
      marginTop: 5,

      color: '#66756C',

      fontSize: 12,

      lineHeight: 17,
    },

    clubRow: {
      marginTop: 14,

      flexDirection: 'row',

      gap: 8,
    },

    emailBox: {
      flex: 1,

      height: 44,

      paddingHorizontal: 14,

      borderWidth: 1,
      borderColor: '#E1EAE4',
      borderRadius: 11,

      backgroundColor:
        '#FFFFFF',

      justifyContent:
        'center',
    },

    emailPlaceholder: {
      color: '#85928A',

      fontSize: 11,
    },

    joinButton: {
      borderRadius: 11,
    },

    joinContent: {
      height: 44,
    },

    joinLabel: {
      fontSize: 11,

      fontWeight: '600',
    },
  });