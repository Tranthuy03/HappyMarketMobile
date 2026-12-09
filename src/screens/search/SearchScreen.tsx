import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  Alert,
  Animated,
  Dimensions,
  Image,
  Easing,
  FlatList,
  Keyboard,
  Modal,
  Pressable,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  TextInput,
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

import AsyncStorage from
  '@react-native-async-storage/async-storage';

import {
  getUserId,
} from '../../storage/authStorage';

import {
  authHeaders,
} from '../../services/http';

import type {
  NativeStackScreenProps,
} from '@react-navigation/native-stack';

import ProductCard from
  '../../components/product/ProductCard';

import type {
  Product,
} from '../../models/Product';

import type {
  RootStackParamList,
} from '../../navigation/types';

import {
  PRODUCTS_API,
  normalizeImageUrl,
  addCartItemApi,
} from '../../services/api';

import {
  useCart,
} from '../../context/CartContext';
import BottomNavigation from '../../components/common/BottomNavigation';

type Props =
  NativeStackScreenProps<
    RootStackParamList,
    'Search'
  >;

type SortOption =
  | 'relevance'
  | 'priceLowHigh'
  | 'priceHighLow'
  | 'newest';

type CategoryOption = {
  categoryId: number;
  categoryName: string;
};

const SCREEN_WIDTH =
  Dimensions.get('window').width;

const PAGE_SIZE = 10;

const RECENT_SEARCHES_KEY =
  'recentSearches';

const DEFAULT_SUGGESTIONS = [
  'Water',
  'Wafers',
  'Washing liquid',
  'Green Tea',
  'Black Tea',
  'Milk',
  'Coffee',
  'Juice',
  'Aquafina',
  'Loacker',
];

const FILTER_CATEGORIES:
  CategoryOption[] = [
    {
      categoryId: 1,
      categoryName: 'Beverages',
    },
    {
      categoryId: 2,
      categoryName:
        'Snacks & Confectionery',
    },
    {
      categoryId: 3,
      categoryName: 'Food',
    },
    {
      categoryId: 4,
      categoryName:
        'Personal Care',
    },
    {
      categoryId: 5,
      categoryName:
        'Household Essentials',
    },
  ];

export default function SearchScreen({
  navigation,
}: Props) {
  const {
    cartCount,
    refreshCartCount,
  } = useCart();

  const rootRef = useRef<View>(null);
  const cartIconRef = useRef<View>(null);
  const cartScale = useRef(new Animated.Value(1)).current;
  const flight = useRef(new Animated.Value(0)).current;
  const flightId = useRef(0);
  const mounted = useRef(true);
  const [flying, setFlying] = useState<{
    uri: string; x: number; y: number; dx: number; dy: number;
  } | null>(null);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      flightId.current += 1;
      flight.stopAnimation();
      cartScale.stopAnimation();
    };
  }, [flight, cartScale]);

  const bounceCart = () => {
    cartScale.stopAnimation();
    cartScale.setValue(1);
    Animated.sequence([
      Animated.spring(cartScale, {
        toValue: 1.35, friction: 4, useNativeDriver: true,
      }),
      Animated.spring(cartScale, {
        toValue: 1, friction: 5, useNativeDriver: true,
      }),
    ]).start();
  };

  const animateToCart = (product: Product, origin?: { x: number; y: number }) => {
    if (!mounted.current) return;
    const uri = normalizeImageUrl(product.image);
    if (!uri || !origin || !rootRef.current || !cartIconRef.current) {
      bounceCart();
      return;
    }
    const id = ++flightId.current;
    flight.stopAnimation();
    setFlying(null);
    rootRef.current.measureInWindow((rootX, rootY) => {
      cartIconRef.current?.measureInWindow((x, y, width, height) => {
        if (!mounted.current || id !== flightId.current) return;
        flight.setValue(0);
        setFlying({
          uri, x: origin.x - rootX - 28, y: origin.y - rootY - 28,
          dx: x + width / 2 - origin.x,
          dy: y + height / 2 - origin.y,
        });
        Animated.timing(flight, {
          toValue: 1, duration: 650,
          easing: Easing.inOut(Easing.quad), useNativeDriver: true,
        }).start(({ finished }) => {
          if (!mounted.current || id !== flightId.current) return;
          setFlying(null);
          if (finished) bounceCart();
        });
      });
    });
  };

  useFocusEffect(
    useCallback(() => {
      refreshCartCount();
    }, [refreshCartCount]),
  );

  const [
    products,
    setProducts,
  ] = useState<Product[]>([]);

  const [
    totalResults,
    setTotalResults,
  ] = useState(0);

  const [
    searchText,
    setSearchText,
  ] = useState('');

  const [
    searchedKeyword,
    setSearchedKeyword,
  ] = useState('');

  const [
    showSearchPanel,
    setShowSearchPanel,
  ] = useState(false);

  const [
    recentSearches,
    setRecentSearches,
  ] = useState<string[]>([]);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    refreshing,
    setRefreshing,
  ] = useState(false);

  const [
    loadingMore,
    setLoadingMore,
  ] = useState(false);

  const [
    currentPage,
    setCurrentPage,
  ] = useState(1);

  const [
    hasMore,
    setHasMore,
  ] = useState(true);

  const [
    errorMessage,
    setErrorMessage,
  ] = useState('');

  const [
    showFilterModal,
    setShowFilterModal,
  ] = useState(false);

  const [
    selectedCategoryId,
    setSelectedCategoryId,
  ] =
    useState<number | null>(
      null,
    );

  const [
    minPrice,
    setMinPrice,
  ] = useState('0');

  const [
    maxPrice,
    setMaxPrice,
  ] = useState('500000');

  const [
    sortBy,
    setSortBy,
  ] = useState<SortOption>(
    'relevance',
  );

  const latestRequestKey =
    useRef('');

  const loadingMoreRef =
    useRef(false);

  const filterTranslateX =
    useRef(
      new Animated.Value(
        SCREEN_WIDTH,
      ),
    ).current;

  const filteredSuggestions =
    useMemo(() => {
      const keyword =
        searchText
          .trim()
          .toLowerCase();

      if (!keyword) {
        return DEFAULT_SUGGESTIONS.slice(
          0,
          3,
        );
      }

      return DEFAULT_SUGGESTIONS.filter(
        item =>
          item
            .toLowerCase()
            .includes(keyword),
      ).slice(0, 5);
    }, [searchText]);

  const loadProducts =
    useCallback(
      async (
        keyword: string,
        isRefreshing = false,
        categoryId:
          number | null = null,
        minimumPrice:
          string | null = null,
        maximumPrice:
          string | null = null,
        selectedSort:
          SortOption =
          'relevance',
        pageNumber = 1,
        append = false,
      ): Promise<void> => {
        const trimmed =
          keyword.trim();

        const requestKey =
          [
            trimmed,
            categoryId ?? '',
            minimumPrice ?? '',
            maximumPrice ?? '',
            selectedSort,
          ].join('|');

        if (!append) {
          latestRequestKey.current =
            requestKey;
        }

        try {
          if (append) {
            if (
              loadingMoreRef.current
            ) {
              return;
            }

            loadingMoreRef.current =
              true;

            setLoadingMore(
              true,
            );
          } else if (
            isRefreshing
          ) {
            setRefreshing(
              true,
            );
          } else {
            setLoading(true);
          }

          if (!append) {
            setErrorMessage('');
          }

          const params:
            string[] = [
              `page=${pageNumber}`,
              `pageSize=${PAGE_SIZE}`,
              'status=active',
            ];

          if (trimmed) {
            params.push(
              `keyword=${encodeURIComponent(
                trimmed,
              )}`,
            );
          }

          if (
            categoryId !== null
          ) {
            params.push(
              `categoryId=${categoryId}`,
            );
          }

          if (
            minimumPrice !==
            null &&
            minimumPrice.trim() !==
            ''
          ) {
            params.push(
              `minPrice=${encodeURIComponent(
                minimumPrice,
              )}`,
            );
          }

          if (
            maximumPrice !==
            null &&
            maximumPrice.trim() !==
            ''
          ) {
            params.push(
              `maxPrice=${encodeURIComponent(
                maximumPrice,
              )}`,
            );
          }

          if (
            selectedSort !==
            'relevance'
          ) {
            params.push(
              `sortBy=${encodeURIComponent(
                selectedSort,
              )}`,
            );
          }

          const url =
            `${PRODUCTS_API}?` +
            params.join('&');

          console.log(
            'Products API URL:',
            url,
          );

          const response =
            await fetch(
              url,
              {
                method: 'GET',

                headers: {
                  Accept:
                    'application/json',
                },
              },
            );

          if (!response.ok) {
            throw new Error(
              `HTTP error: ${response.status}`,
            );
          }

          const data =
            await response.json();

          const newItems:
            Product[] =
            Array.isArray(
              data.items,
            )
              ? data.items
              : [];

          const backendTotal =
            Number(
              data.totalItems ??
              data.totalCount ??
              data.totalRecords ??
              data.total ??
              newItems.length,
            );

          if (
            latestRequestKey
              .current !==
            requestKey
          ) {
            return;
          }

          setTotalResults(
            backendTotal,
          );

          if (append) {
            setProducts(
              current => {
                const map =
                  new Map<
                    number,
                    Product
                  >();

                current.forEach(
                  item =>
                    map.set(
                      item.productId,
                      item,
                    ),
                );

                newItems.forEach(
                  item =>
                    map.set(
                      item.productId,
                      item,
                    ),
                );

                return Array.from(
                  map.values(),
                );
              },
            );
          } else {
            setProducts(
              newItems,
            );
          }

          setCurrentPage(
            pageNumber,
          );

          const totalPages =
            Number(
              data.totalPages ??
              0,
            );

          if (
            totalPages > 0
          ) {
            setHasMore(
              pageNumber <
              totalPages,
            );
          } else if (
            backendTotal > 0
          ) {
            setHasMore(
              pageNumber *
              PAGE_SIZE <
              backendTotal,
            );
          } else {
            setHasMore(
              newItems.length ===
              PAGE_SIZE,
            );
          }
        } catch (error) {
          console.log(
            'Load products error:',
            error,
          );

          if (!append) {
            setErrorMessage(
              'Cannot connect to the product API.',
            );
          }
        } finally {
          if (append) {
            loadingMoreRef.current =
              false;

            setLoadingMore(
              false,
            );
          } else {
            setLoading(false);

            setRefreshing(
              false,
            );
          }
        }
      },
      [],
    );

  useEffect(() => {
    const loadRecentSearches =
      async (): Promise<void> => {
        try {
          const stored =
            await AsyncStorage.getItem(
              RECENT_SEARCHES_KEY,
            );

          if (!stored) {
            return;
          }

          const parsed =
            JSON.parse(stored);

          if (Array.isArray(parsed)) {
            setRecentSearches(
              parsed
                .filter(
                  item =>
                    typeof item ===
                    'string',
                )
                .slice(0, 6),
            );
          }
        } catch (error) {
          console.log(
            'Load recent searches error:',
            error,
          );
        }
      };

    loadRecentSearches();
  }, []);

  useEffect(() => {
    loadProducts(
      '',
      false,
      null,
      null,
      null,
      'relevance',
      1,
      false,
    );
  }, [loadProducts]);

  const loadMoreProducts =
    (): void => {
      if (
        loading ||
        refreshing ||
        loadingMore ||
        !hasMore ||
        products.length === 0
      ) {
        return;
      }

      loadProducts(
        searchedKeyword,
        false,
        selectedCategoryId,
        minPrice,
        maxPrice,
        sortBy,
        currentPage + 1,
        true,
      );
    };

  const openFilterModal =
    (): void => {
      filterTranslateX.setValue(
        SCREEN_WIDTH,
      );

      setShowFilterModal(
        true,
      );

      requestAnimationFrame(
        () => {
          Animated.timing(
            filterTranslateX,
            {
              toValue: 0,
              duration: 150,
              useNativeDriver:
                true,
            },
          ).start();
        },
      );
    };

  const closeFilterModal =
    (): void => {
      Keyboard.dismiss();

      Animated.timing(
        filterTranslateX,
        {
          toValue:
            SCREEN_WIDTH,

          duration: 50,

          useNativeDriver:
            true,
        },
      ).start(() => {
        setShowFilterModal(
          false,
        );
      });
    };

  const saveRecentSearch =
    async (
      keyword: string,
    ): Promise<void> => {
      const trimmed =
        keyword.trim();

      if (!trimmed) {
        return;
      }

      try {
        const currentStored =
          await AsyncStorage.getItem(
            RECENT_SEARCHES_KEY,
          );

        let current:
          string[] = [];

        if (currentStored) {
          const parsed =
            JSON.parse(
              currentStored,
            );

          if (Array.isArray(parsed)) {
            current =
              parsed.filter(
                item =>
                  typeof item ===
                  'string',
              );
          }
        }

        const remaining =
          current.filter(
            item =>
              item.toLowerCase() !==
              trimmed.toLowerCase(),
          );

        const updated = [
          trimmed,
          ...remaining,
        ].slice(0, 6);

        setRecentSearches(
          updated,
        );

        await AsyncStorage.setItem(
          RECENT_SEARCHES_KEY,
          JSON.stringify(
            updated,
          ),
        );
      } catch (error) {
        console.log(
          'Save recent search error:',
          error,
        );
      }
    };

  const clearRecentSearches =
    async (): Promise<void> => {
      try {
        setRecentSearches(
          [],
        );

        await AsyncStorage.removeItem(
          RECENT_SEARCHES_KEY,
        );
      } catch (error) {
        console.log(
          'Clear recent searches error:',
          error,
        );
      }
    };

  const handleSearch = (
    keyword: string =
      searchText,
  ): void => {
    const trimmed =
      keyword.trim();

    Keyboard.dismiss();

    setSearchText(
      trimmed,
    );

    setSearchedKeyword(
      trimmed,
    );

    setShowSearchPanel(
      false,
    );

    if (trimmed) {
      void saveRecentSearch(
        trimmed,
      );
    }

    setCurrentPage(1);
    setHasMore(true);

    loadProducts(
      trimmed,
      false,
      selectedCategoryId,
      minPrice,
      maxPrice,
      sortBy,
      1,
      false,
    );
  };

  const handleClearInput =
    (): void => {
      setSearchText('');

      setShowSearchPanel(
        true,
      );
    };

  const handleShowAll =
    (): void => {
      Keyboard.dismiss();

      setSearchText('');

      setSearchedKeyword('');

      setShowSearchPanel(
        false,
      );

      setSelectedCategoryId(
        null,
      );

      setMinPrice('0');

      setMaxPrice(
        '500000',
      );

      setSortBy(
        'relevance',
      );

      setCurrentPage(1);
      setHasMore(true);

      loadProducts(
        '',
        false,
        null,
        null,
        null,
        'relevance',
        1,
        false,
      );
    };

  const handleBack =
    (): void => {
      if (
        showSearchPanel
      ) {
        Keyboard.dismiss();

        setShowSearchPanel(
          false,
        );

        setSearchText(
          searchedKeyword,
        );

        return;
      }

      navigation.goBack();
    };

  const handleSuggestionPress =
    (
      suggestion: string,
    ): void => {
      setSearchText(
        suggestion,
      );
    };

  const handleRecentPress =
    (
      keyword: string,
    ): void => {
      setSearchText(
        keyword,
      );

      handleSearch(
        keyword,
      );
    };

  const handleAddToCart =
    async (
      product: Product,
      origin?: { x: number; y: number },
    ): Promise<void> => {
      if (
        product
          .quantityInStock <= 0
      ) {
        Alert.alert(
          'Out of stock',
          'This product is currently unavailable.',
        );

        return;
      }

      try {
        const userIdString =
          await getUserId();

        if (
          !userIdString
        ) {
          Alert.alert(
            'Please login',
            'User ID was not found.',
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

        if (
          !response.ok
        ) {
          const message =
            await response.text();

          throw new Error(
            message ||
            `Add cart error: ${response.status}`,
          );
        }

        await refreshCartCount();

        animateToCart(product, origin);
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
      }
    };

  const handleApplyFilters =
    (): void => {
      const minimum =
        Number(minPrice);

      const maximum =
        Number(maxPrice);

      if (
        Number.isNaN(
          minimum,
        ) ||
        Number.isNaN(
          maximum,
        )
      ) {
        Alert.alert(
          'Invalid price',
          'Please enter valid prices.',
        );

        return;
      }

      if (
        minimum < 0 ||
        maximum < 0
      ) {
        Alert.alert(
          'Invalid price',
          'Price cannot be negative.',
        );

        return;
      }

      if (
        minimum > maximum
      ) {
        Alert.alert(
          'Invalid price range',
          'Minimum price cannot be greater than maximum price.',
        );

        return;
      }

      closeFilterModal();

      setCurrentPage(1);
      setHasMore(true);

      loadProducts(
        searchedKeyword,
        false,
        selectedCategoryId,
        minPrice,
        maxPrice,
        sortBy,
        1,
        false,
      );
    };

  const handleResetFilters =
    (): void => {
      setSelectedCategoryId(
        null,
      );

      setMinPrice('0');

      setMaxPrice(
        '500000',
      );

      setSortBy(
        'relevance',
      );
    };

  const handleResetAndApply =
    (): void => {
      setSelectedCategoryId(
        null,
      );

      setMinPrice('0');

      setMaxPrice(
        '500000',
      );

      setSortBy(
        'relevance',
      );

      closeFilterModal();

      setCurrentPage(1);
      setHasMore(true);

      loadProducts(
        searchedKeyword,
        false,
        null,
        null,
        null,
        'relevance',
        1,
        false,
      );
    };

  const handleRefresh =
    (): void => {
      setCurrentPage(1);
      setHasMore(true);

      loadProducts(
        searchedKeyword,
        true,
        selectedCategoryId,
        minPrice,
        maxPrice,
        sortBy,
        1,
        false,
      );
    };

  const renderSearchHeader =
    () => (
      <View
        style={
          styles.header
        }
      >
        <IconButton
          icon="arrow-left"
          size={27}
          iconColor="#007F4E"
          style={
            styles.backButton
          }
          onPress={
            handleBack
          }
        />

        <View
          style={
            styles.searchContainer
          }
        >
          {!showSearchPanel && (
            <IconButton
              icon="magnify"
              size={23}
              iconColor="#68766E"
              style={
                styles.insideSearchIcon
              }
              onPress={() =>
                handleSearch()
              }
            />
          )}

          <TextInput
            value={
              searchText
            }
            onChangeText={
              value => {
                setSearchText(
                  value,
                );

                setShowSearchPanel(
                  true,
                );
              }
            }
            onFocus={() =>
              setShowSearchPanel(
                true,
              )
            }
            onSubmitEditing={() =>
              handleSearch()
            }
            placeholder="Search products"
            placeholderTextColor="#6D7A70"
            returnKeyType="search"
            autoCorrect={false}
            autoCapitalize="none"
            showSoftInputOnFocus
            style={[
              styles.searchInput,

              !showSearchPanel &&
              styles.resultSearchInput,
            ]}
          />

          {searchText.length >
            0 && (
              <IconButton
                icon="close"
                size={20}
                iconColor="#4E5B54"
                style={
                  styles.clearButton
                }
                onPress={
                  handleClearInput
                }
              />
            )}

          {!showSearchPanel && (
            <IconButton
              icon="tune-variant"
              size={24}
              iconColor="#007F4E"
              style={
                styles.filterButton
              }
              onPress={
                openFilterModal
              }
            />
          )}
        </View>

        {showSearchPanel ? (
          <IconButton
            icon="magnify"
            size={27}
            iconColor="#5D6B63"
            style={
              styles.outsideSearchButton
            }
            onPress={() =>
              handleSearch()
            }
          />
        ) : (
          <Animated.View
            ref={cartIconRef}
            collapsable={false}
            style={[styles.cartContainer, { transform: [{ scale: cartScale }] }]}
          >
            <IconButton
              icon="cart-outline"
              size={29}
              iconColor="#007F4E"
              style={
                styles.cartButton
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
                  styles.cartBadge
                }
              >
                {cartCount}
              </Badge>
            )}
          </Animated.View>
        )}
      </View>
    );

  const renderSearchPanel =
    () => (
      <View
        style={
          styles.searchPanel
        }
      >
        {filteredSuggestions.map(
          item => (
            <Pressable
              key={item}
              style={
                styles.suggestionRow
              }
              onPress={() =>
                handleSuggestionPress(
                  item,
                )
              }
            >
              <IconButton
                icon="magnify"
                size={22}
                iconColor="#394840"
                style={
                  styles.suggestionSearchIcon
                }
              />

              <Text
                style={
                  styles.suggestionText
                }
              >
                {item}
              </Text>

              <IconButton
                icon="arrow-top-left"
                size={19}
                iconColor="#B8C6BD"
                style={
                  styles.suggestionFillIcon
                }
                onPress={() =>
                  handleSuggestionPress(
                    item,
                  )
                }
              />
            </Pressable>
          ),
        )}

        {filteredSuggestions.length ===
          0 &&
          searchText.trim() !==
          '' && (
            <Pressable
              style={
                styles.searchTypedRow
              }
              onPress={() =>
                handleSearch()
              }
            >
              <IconButton
                icon="magnify"
                size={22}
                iconColor="#394840"
                style={
                  styles.suggestionSearchIcon
                }
              />

              <Text
                style={
                  styles.searchTypedText
                }
              >
                Search for "
                {searchText.trim()}
                "
              </Text>
            </Pressable>
          )}

        <View
          style={
            styles.recentHeader
          }
        >
          <Text
            style={
              styles.recentTitle
            }
          >
            Recent Searches
          </Text>

          {recentSearches.length >
            0 && (
              <Pressable
                onPress={() =>
                  void clearRecentSearches()
                }
                hitSlop={10}
              >
                <Text
                  style={
                    styles.clearText
                  }
                >
                  CLEAR
                </Text>
              </Pressable>
            )}
        </View>

        <View
          style={
            styles.recentContainer
          }
        >
          {recentSearches.map(
            item => (
              <Pressable
                key={item}
                style={
                  styles.recentChip
                }
                onPress={() =>
                  handleRecentPress(
                    item,
                  )
                }
              >
                <IconButton
                  icon="history"
                  size={17}
                  iconColor="#506058"
                  style={
                    styles.recentChipIcon
                  }
                />

                <Text
                  style={
                    styles.recentChipText
                  }
                >
                  {item}
                </Text>
              </Pressable>
            ),
          )}
        </View>

        {recentSearches.length ===
          0 && (
            <Text
              style={
                styles.noRecentText
              }
            >
              No recent searches
            </Text>
          )}
      </View>
    );

  const renderSortOption = (
    value: SortOption,
    label: string,
  ) => {
    const selected =
      sortBy === value;

    return (
      <Pressable
        style={[
          styles.sortOption,

          selected &&
          styles.sortOptionSelected,
        ]}
        onPress={() =>
          setSortBy(value)
        }
      >
        <View
          style={[
            styles.radioOuter,

            selected &&
            styles.radioOuterSelected,
          ]}
        >
          {selected && (
            <View
              style={
                styles.radioInner
              }
            />
          )}
        </View>

        <Text
          style={
            styles.sortOptionText
          }
        >
          {label}
        </Text>
      </Pressable>
    );
  };

  const renderFilterModal =
    () => (
      <Modal
        visible={
          showFilterModal
        }
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={
          closeFilterModal
        }
      >
        <Pressable
          style={
            styles.modalOverlay
          }
          onPress={
            closeFilterModal
          }
        >
          <Animated.View
            style={[
              styles.filterSheet,

              {
                transform: [
                  {
                    translateX:
                      filterTranslateX,
                  },
                ],
              },
            ]}
          >
            <Pressable
              style={
                styles.filterSheetInner
              }
              onPress={() => { }}
            >
              <View
                style={
                  styles.filterHeader
                }
              >
                <IconButton
                  icon="close"
                  size={22}
                  iconColor="#006D43"
                  style={
                    styles.modalCloseButton
                  }
                  onPress={
                    closeFilterModal
                  }
                />

                <Text
                  style={
                    styles.filterTitle
                  }
                >
                  Filter
                </Text>

                <Pressable
                  onPress={
                    handleResetFilters
                  }
                  hitSlop={10}
                >
                  <Text
                    style={
                      styles.headerResetText
                    }
                  >
                    Reset
                  </Text>
                </Pressable>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={
                  false
                }
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={
                  styles.filterContent
                }
              >
                <Text
                  style={
                    styles.sectionLabel
                  }
                >
                  Sort By
                </Text>

                <View
                  style={
                    styles.sortGrid
                  }
                >
                  {renderSortOption(
                    'relevance',
                    'Relevance',
                  )}

                  {renderSortOption(
                    'priceLowHigh',
                    'Price: Low–High',
                  )}

                  {renderSortOption(
                    'priceHighLow',
                    'Price: High–Low',
                  )}

                  {renderSortOption(
                    'newest',
                    'Newest',
                  )}
                </View>

                <View
                  style={
                    styles.priceHeader
                  }
                >
                  <Text
                    style={
                      styles.sectionLabel
                    }
                  >
                    Price Range
                  </Text>

                  <Text
                    style={
                      styles.priceSummary
                    }
                  >
                    {Number(
                      minPrice ||
                      0,
                    ).toLocaleString(
                      'vi-VN',
                    )}
                    đ -{' '}
                    {Number(
                      maxPrice ||
                      0,
                    ).toLocaleString(
                      'vi-VN',
                    )}
                    đ
                  </Text>
                </View>

                <View
                  style={
                    styles.priceBox
                  }
                >
                  <View
                    style={
                      styles.priceLine
                    }
                  >
                    <View
                      style={
                        styles.priceDot
                      }
                    />
                  </View>

                  <View
                    style={
                      styles.priceInputRow
                    }
                  >
                    <View
                      style={
                        styles.priceInputGroup
                      }
                    >
                      <Text
                        style={
                          styles.priceInputLabel
                        }
                      >
                        Min (đ)
                      </Text>

                      <TextInput
                        value={
                          minPrice
                        }
                        onChangeText={
                          setMinPrice
                        }
                        keyboardType="numeric"
                        placeholder="0"
                        style={
                          styles.priceInput
                        }
                      />
                    </View>

                    <View
                      style={
                        styles.priceInputGroup
                      }
                    >
                      <Text
                        style={
                          styles.priceInputLabel
                        }
                      >
                        Max (đ)
                      </Text>

                      <TextInput
                        value={
                          maxPrice
                        }
                        onChangeText={
                          setMaxPrice
                        }
                        keyboardType="numeric"
                        placeholder="500000"
                        style={
                          styles.priceInput
                        }
                      />
                    </View>
                  </View>
                </View>

                <Text
                  style={[
                    styles.sectionLabel,
                    styles.categoryTitle,
                  ]}
                >
                  Categories
                </Text>

                <View
                  style={
                    styles.categoryContainer
                  }
                >
                  {FILTER_CATEGORIES.map(
                    category => {
                      const selected =
                        selectedCategoryId ===
                        category.categoryId;

                      return (
                        <Pressable
                          key={
                            category.categoryId
                          }
                          style={[
                            styles.categoryChip,

                            selected &&
                            styles.categoryChipSelected,
                          ]}
                          onPress={() =>
                            setSelectedCategoryId(
                              selected
                                ? null
                                : category.categoryId,
                            )
                          }
                        >
                          <Text
                            style={[
                              styles.categoryChipText,

                              selected &&
                              styles.categoryChipTextSelected,
                            ]}
                          >
                            {
                              category.categoryName
                            }
                          </Text>
                        </Pressable>
                      );
                    },
                  )}
                </View>
              </ScrollView>

              <View
                style={
                  styles.filterFooter
                }
              >
                <Button
                  mode="outlined"
                  textColor="#007F4E"
                  style={
                    styles.resetButton
                  }
                  contentStyle={
                    styles.footerButtonContent
                  }
                  onPress={
                    handleResetAndApply
                  }
                >
                  Reset All
                </Button>

                <Button
                  mode="contained"
                  buttonColor="#007F4E"
                  style={
                    styles.applyButton
                  }
                  contentStyle={
                    styles.footerButtonContent
                  }
                  onPress={
                    handleApplyFilters
                  }
                >
                  Apply Filters
                </Button>
              </View>
            </Pressable>
          </Animated.View>
        </Pressable>
      </Modal>
    );

  const renderResultInformation =
    () => (
      <View
        style={
          styles.resultRow
        }
      >
        <Text
          style={
            styles.resultText
          }
        >
          {searchedKeyword
            ? 'Showing results for '
            : 'All active products'}

          {searchedKeyword ? (
            <Text
              style={
                styles.keyword
              }
            >
              "
              {searchedKeyword}
              "
            </Text>
          ) : null}
        </Text>

        <View
          style={
            styles.resultBadge
          }
        >
          <Text
            style={
              styles.resultBadgeText
            }
          >
            {totalResults}{' '}
            results
          </Text>
        </View>
      </View>
    );

  const renderEmpty =
    () => (
      <View
        style={
          styles.emptyContainer
        }
      >
        <IconButton
          icon="magnify-close"
          size={58}
          iconColor="#007F4E"
        />

        <Text
          style={
            styles.emptyTitle
          }
        >
          No products found
        </Text>

        <Text
          style={
            styles.emptyText
          }
        >
          Try another name,
          product code or
          barcode.
        </Text>

        <Button
          mode="outlined"
          icon="refresh"
          textColor="#007F4E"
          style={
            styles.showAllButton
          }
          onPress={
            handleShowAll
          }
        >
          Show all products
        </Button>
      </View>
    );

  const renderBanner =
    () => (
      <View
        style={
          styles.banner
        }
      >
        <IconButton
          icon="leaf"
          size={52}
          iconColor="#007F4E"
          style={
            styles.bannerIcon
          }
        />

        <Text
          style={
            styles.bannerTitle
          }
        >
          Looking for something
          fresh?
        </Text>

        <Text
          style={
            styles.bannerText
          }
        >
          Discover more drinks
          and daily essentials in
          Happy Market.
        </Text>
      </View>
    );

  const renderListFooter =
    () => {
      if (
        products.length === 0
      ) {
        return null;
      }

      return (
        <View>
          {loadingMore ? (
            <View
              style={
                styles.loadMoreContainer
              }
            >
              <ActivityIndicator
                size="small"
                color="#007F4E"
              />

              <Text
                style={
                  styles.loadMoreText
                }
              >
                Loading more...
              </Text>
            </View>
          ) : null}

          {!hasMore &&
            renderBanner()}
        </View>
      );
    };

  if (showSearchPanel) {
    return (
      <SafeAreaView
        style={
          styles.safeArea
        }
      >
        <View
          style={
            styles.searchPage
          }
        >
          {renderSearchHeader()}
          {renderSearchPanel()}
        </View>
      </SafeAreaView>
    );
  }

  if (
    loading &&
    products.length === 0
  ) {
    return (
      <SafeAreaView
        style={
          styles.safeArea
        }
      >
        <View
          style={
            styles.headerPadding
          }
        >
          {renderSearchHeader()}
        </View>

        <View
          style={
            styles.centerContainer
          }
        >
          <ActivityIndicator
            size="large"
            color="#007F4E"
          />

          <Text
            style={
              styles.loadingText
            }
          >
            Loading products...
          </Text>
        </View>

        {renderFilterModal()}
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
            styles.headerPadding
          }
        >
          {renderSearchHeader()}
        </View>

        <View
          style={
            styles.centerContainer
          }
        >
          <IconButton
            icon="server-network-off"
            size={58}
            iconColor="#B3261E"
          />

          <Text
            style={
              styles.errorTitle
            }
          >
            Connection error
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
            buttonColor="#007F4E"
            onPress={() =>
              handleSearch(
                searchedKeyword,
              )
            }
          >
            Try again
          </Button>
        </View>

        {renderFilterModal()}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      ref={rootRef}
      collapsable={false}
      style={styles.safeArea}
    >
      <FlatList
        data={products}
        numColumns={2}
        keyExtractor={
          item =>
            item.productId.toString()
        }
        renderItem={({
          item,
        }) => (
          <View
            style={
              styles.productColumn
            }
          >
            <ProductCard
              product={item}
              onPress={() =>
                navigation.navigate(
                  'ProductDetail',
                  {
                    productId:
                      item.productId,
                  },
                )
              }
              onAddToCart={origin => handleAddToCart(item, origin)}
            />
          </View>
        )}
        ListHeaderComponent={
          <>
            {renderSearchHeader()}

            <View
              style={
                styles.headerSpacing
              }
            />

            {renderResultInformation()}
          </>
        }
        ListEmptyComponent={
          renderEmpty
        }
        ListFooterComponent={
          renderListFooter
        }
        columnWrapperStyle={
          products.length > 0
            ? styles.columnWrapper
            : undefined
        }
        contentContainerStyle={
          styles.listContent
        }
        showsVerticalScrollIndicator={
          false
        }
        keyboardShouldPersistTaps="handled"
        onEndReached={
          loadMoreProducts
        }
        onEndReachedThreshold={
          0.35
        }
        refreshControl={
          <RefreshControl
            refreshing={
              refreshing
            }
            onRefresh={
              handleRefresh
            }
          />
        }
      />

      {renderFilterModal()}
      <BottomNavigation
        active="Search"
      />
      {flying && (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute', left: flying.x, top: flying.y,
            width: 56, height: 56, zIndex: 999, elevation: 20,
            opacity: flight.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }),
            transform: [
              { translateX: flight.interpolate({ inputRange: [0, 1], outputRange: [0, flying.dx] }) },
              { translateY: flight.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, flying.dy / 2 - 65, flying.dy] }) },
              { scale: flight.interpolate({ inputRange: [0, 1], outputRange: [1, 0.15] }) },
            ],
          }}
        >
          <Image source={{ uri: flying.uri }} resizeMode="contain" style={{ width: 56, height: 56 }} />
        </Animated.View>
      )}

    </SafeAreaView>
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

    searchPage: {
      flex: 1,
      paddingHorizontal: 16,
      backgroundColor:
        '#FFFFFF',
    },

    headerPadding: {
      paddingHorizontal: 16,
    },

    listContent: {
      flexGrow: 1,
      paddingHorizontal: 12,
      paddingBottom: 24,
    },

    header: {
      minHeight: 64,
      flexDirection: 'row',
      alignItems: 'center',
    },

    backButton: {
      width: 42,
      height: 42,
      margin: 0,
      marginRight: 5,
    },

    searchContainer: {
      flex: 1,
      height: 46,
      flexDirection: 'row',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: '#C2CFC5',
      borderRadius: 14,
      backgroundColor:
        '#F8F9FB',
      overflow: 'hidden',
    },

    insideSearchIcon: {
      width: 38,
      height: 38,
      margin: 0,
      marginLeft: 2,
    },

    searchInput: {
      flex: 1,
      minWidth: 0,
      height: 46,
      paddingHorizontal: 12,
      paddingVertical: 0,
      color: '#152033',
      fontSize: 15,
    },

    resultSearchInput: {
      paddingLeft: 2,
    },

    clearButton: {
      width: 34,
      height: 34,
      margin: 0,
    },

    filterButton: {
      width: 38,
      height: 38,
      margin: 0,
      marginRight: 2,
    },

    outsideSearchButton: {
      width: 42,
      height: 42,
      margin: 0,
      marginLeft: 5,
    },

    cartContainer: {
      position: 'relative',
      marginLeft: 6,
    },

    cartButton: {
      width: 44,
      height: 44,
      margin: 0,
    },

    cartBadge: {
      position: 'absolute',
      top: -1,
      right: -1,
      minWidth: 19,
      height: 19,
      paddingHorizontal: 4,
      borderRadius: 10,
      backgroundColor:
        '#E94343',
      color: '#FFFFFF',
      fontSize: 10,
      lineHeight: 19,
    },

    searchPanel: {
      paddingTop: 12,
    },

    suggestionRow: {
      minHeight: 48,
      flexDirection: 'row',
      alignItems: 'center',
    },

    suggestionSearchIcon: {
      width: 35,
      height: 35,
      margin: 0,
    },

    suggestionText: {
      flex: 1,
      marginLeft: 8,
      color: '#222528',
      fontSize: 16,
      fontWeight: '600',
    },

    suggestionFillIcon: {
      width: 34,
      height: 34,
      margin: 0,
    },

    searchTypedRow: {
      minHeight: 54,
      flexDirection: 'row',
      alignItems: 'center',
    },

    searchTypedText: {
      flex: 1,
      marginLeft: 8,
      color: '#222528',
      fontSize: 15,
    },

    recentHeader: {
      marginTop: 20,
      marginBottom: 14,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent:
        'space-between',
    },

    recentTitle: {
      color: '#202326',
      fontSize: 19,
      fontWeight: '700',
    },

    clearText: {
      color: '#007F4E',
      fontSize: 13,
      fontWeight: '700',
    },

    recentContainer: {
      flexDirection: 'row',
      flexWrap: 'wrap',
    },

    recentChip: {
      minHeight: 38,
      marginRight: 9,
      marginBottom: 9,
      paddingRight: 13,
      flexDirection: 'row',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: '#C3CEC6',
      borderRadius: 20,
      backgroundColor:
        '#FFFFFF',
    },

    recentChipIcon: {
      width: 32,
      height: 32,
      margin: 0,
    },

    recentChipText: {
      color: '#40464A',
      fontSize: 14,
    },

    noRecentText: {
      color: '#78827D',
      fontSize: 14,
    },

    headerSpacing: {
      height: 24,
    },

    resultRow: {
      minHeight: 48,
      marginBottom: 16,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent:
        'space-between',
    },

    resultText: {
      flex: 1,
      marginRight: 10,
      color: '#45544C',
      fontSize: 16,
    },

    keyword: {
      color: '#007F4E',
      fontWeight: '600',
    },

    resultBadge: {
      minWidth: 86,
      height: 31,
      paddingHorizontal: 13,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 17,
      backgroundColor:
        '#A9EBC9',
    },

    resultBadgeText: {
      color: '#377557',
      fontSize: 12,
      fontWeight: '500',
    },

    columnWrapper: {
      justifyContent:
        'space-between',
    },

    productColumn: {
      flex: 1,
      maxWidth: '50%',
      marginHorizontal: 5,
      marginBottom: 16,
    },

    loadMoreContainer: {
      minHeight: 55,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent:
        'center',
      gap: 8,
    },

    loadMoreText: {
      color: '#6D7A70',
      fontSize: 12,
    },

    centerContainer: {
      flex: 1,
      paddingHorizontal: 30,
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
      marginBottom: 20,
      color: '#6D7A70',
      textAlign: 'center',
    },

    emptyContainer: {
      minHeight: 420,
      alignItems: 'center',
      justifyContent:
        'center',
    },

    emptyTitle: {
      color: '#0B1C30',
      fontSize: 18,
      fontWeight: '700',
    },

    emptyText: {
      marginTop: 8,
      color: '#6D7A70',
      textAlign: 'center',
    },

    showAllButton: {
      marginTop: 18,
      borderColor: '#007F4E',
    },

    banner: {
      minHeight: 140,
      marginTop: 24,
      padding: 20,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor:
        'rgba(0, 166, 105, 0.35)',
      borderRadius: 16,
      backgroundColor:
        '#FFFDEF',
    },

    bannerIcon: {
      margin: 0,
    },

    bannerTitle: {
      color: '#0B1C30',
      fontSize: 16,
      fontWeight: '700',
      textAlign: 'center',
    },

    bannerText: {
      marginTop: 6,
      color: '#6D7A70',
      fontSize: 13,
      lineHeight: 18,
      textAlign: 'center',
    },

    modalOverlay: {
      flex: 1,
      flexDirection: 'row',
      justifyContent:
        'flex-end',
      backgroundColor:
        'rgba(11, 28, 48, 0.35)',
    },

    filterSheet: {
      width: '100%',
      height: '100%',
      backgroundColor:
        '#FFFFFF',
    },

    filterSheetInner: {
      flex: 1,
      paddingTop: 40,
    },

    filterHeader: {
      height: 56,
      paddingHorizontal: 14,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent:
        'space-between',
      borderBottomWidth: 1,
      borderBottomColor:
        '#EEF2EF',
    },

    modalCloseButton: {
      width: 38,
      height: 38,
      margin: 0,
    },

    filterTitle: {
      color: '#006D43',
      fontSize: 18,
      fontWeight: '700',
    },

    headerResetText: {
      paddingRight: 8,
      color: '#007F4E',
      fontSize: 12,
      fontWeight: '600',
    },

    filterContent: {
      flexGrow: 1,
      paddingHorizontal: 16,
      paddingTop: 16,
      paddingBottom: 30,
    },

    sectionLabel: {
      color: '#006D43',
      fontSize: 14,
      fontWeight: '600',
    },

    sortGrid: {
      marginTop: 10,
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent:
        'space-between',
    },

    sortOption: {
      width: '48.5%',
      minHeight: 58,
      marginBottom: 10,
      paddingHorizontal: 12,
      flexDirection: 'row',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: '#C4D0C7',
      borderRadius: 10,
      backgroundColor:
        '#FFFFFF',
    },

    sortOptionSelected: {
      borderColor: '#007F4E',
    },

    sortOptionText: {
      flex: 1,
      marginLeft: 10,
      color: '#4A554F',
      fontSize: 13,
    },

    radioOuter: {
      width: 15,
      height: 15,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1.5,
      borderColor: '#7A8A81',
      borderRadius: 8,
    },

    radioOuterSelected: {
      borderColor: '#007F4E',
    },

    radioInner: {
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor:
        '#007F4E',
    },

    priceHeader: {
      marginTop: 8,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent:
        'space-between',
    },

    priceSummary: {
      color: '#007F4E',
      fontSize: 12,
    },

    priceBox: {
      marginTop: 10,
      padding: 14,
      borderRadius: 14,
      backgroundColor:
        '#FFFCEF',
    },

    priceLine: {
      height: 2,
      marginHorizontal: 5,
      marginTop: 7,
      marginBottom: 18,
      justifyContent: 'center',
      backgroundColor:
        '#CFE0D5',
    },

    priceDot: {
      position: 'absolute',
      left: '47%',
      width: 14,
      height: 14,
      borderRadius: 7,
      backgroundColor:
        '#007F4E',
    },

    priceInputRow: {
      flexDirection: 'row',
      justifyContent:
        'space-between',
    },

    priceInputGroup: {
      width: '47%',
    },

    priceInputLabel: {
      marginBottom: 5,
      color: '#6D7A70',
      fontSize: 9,
      textAlign: 'center',
    },

    priceInput: {
      height: 44,
      paddingHorizontal: 12,
      paddingVertical: 0,
      borderWidth: 1,
      borderColor: '#C7D2CA',
      borderRadius: 9,
      color: '#25352C',
      backgroundColor:
        '#FFFFFF',
    },

    categoryTitle: {
      marginTop: 22,
      marginBottom: 10,
    },

    categoryContainer: {
      flexDirection: 'row',
      flexWrap: 'wrap',
    },

    categoryChip: {
      minHeight: 37,
      marginRight: 8,
      marginBottom: 9,
      paddingHorizontal: 14,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: '#C4D0C7',
      borderRadius: 20,
      backgroundColor:
        '#FFFFFF',
    },

    categoryChipSelected: {
      borderColor: '#83D7AD',
      backgroundColor:
        '#ABEEC9',
    },

    categoryChipText: {
      color: '#4A554F',
      fontSize: 12,
    },

    categoryChipTextSelected: {
      color: '#2E6E50',
      fontWeight: '600',
    },

    filterFooter: {
      paddingHorizontal: 16,
      paddingTop: 12,
      paddingBottom: 24,
      flexDirection: 'row',
      alignItems: 'center',
      borderTopWidth: 1,
      borderTopColor:
        '#EEF2EF',
      backgroundColor:
        '#FFFFFF',
    },

    resetButton: {
      flex: 1,
      marginRight: 10,
      borderColor: '#007F4E',
      borderRadius: 9,
    },

    applyButton: {
      flex: 1,
      marginLeft: 12,
      borderRadius: 9,
    },

    footerButtonContent: {
      height: 46,
    },
  });