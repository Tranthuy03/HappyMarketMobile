import React from 'react';

import {
  Animated,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';

import {
  Badge,
  IconButton,
  Text,
} from 'react-native-paper';

import {
  useCurrency,
} from '../../context/CurrencyContext';

type Props = {
  title?: string;
  showBack?: boolean;
  showLogo?: boolean;
  showSearch?: boolean;
  showCart?: boolean;
  showProfile?: boolean;
  showCurrency?: boolean;
  cartCount?: number;
  cartRef?: React.RefObject<
    View | null
  >;
  cartScale?: Animated.Value;

  onBack?: () => void;
  onSearch?: () => void;
  onCart?: () => void;
  onProfile?: () => void;
  centerContent?:
    React.ReactNode;
};

export default function CommonHeader({
  title,
  showBack = true,
  showLogo = false,
  showSearch = false,
  showCart = true,
  showProfile = false,
  showCurrency,
  cartCount = 0,
  cartRef,
  cartScale,
  onBack,
  onSearch,
  onCart,
  onProfile,
  centerContent,
}: Props) {
  const {
    currency,
    toggleCurrency,
  } = useCurrency();

  // shown on the home header by default
  const currencyVisible =
    showCurrency ?? showLogo;

  const currencyButton =
    currencyVisible ? (
      <Pressable
        style={
          styles.currencyPill
        }
        onPress={
          toggleCurrency
        }
        hitSlop={8}
      >
        <Text
          style={
            styles.currencyText
          }
        >
          {currency === 'VND'
            ? '₫ VND'
            : '$ USD'}
        </Text>
      </Pressable>
    ) : null;

  if (showLogo) {
    return (
      <View
        style={
          styles.homeHeader
        }
      >
        <View
          style={
            styles.brandContainer
          }
        >
          <View
            style={
              styles.logoCircle
            }
          >
            <IconButton
              icon="basket-outline"
              size={18}
              iconColor="#007A4D"
              style={
                styles.button
              }
            />
          </View>

          <Text
            style={
              styles.brandText
            }
            numberOfLines={1}
          >
            {title ??
              'Happy Market'}
          </Text>
        </View>

        <View
          style={
            styles.homeActions
          }
        >
          {currencyButton}

          {showSearch && (
            <IconButton
              icon="magnify"
              size={22}
              iconColor="#26394B"
              style={
                styles.actionButton
              }
              onPress={
                onSearch
              }
            />
          )}

          {showCart && (
            <View
              ref={cartRef}
              collapsable={false}
              style={
                styles.cartWrapper
              }
            >
              <Animated.View
                style={{
                  transform: [
                    {
                      scale:
                        cartScale ??
                        1,
                    },
                  ],
                }}
              >
                <IconButton
                  icon="cart-outline"
                  size={22}
                  iconColor="#26394B"
                  style={
                    styles.actionButton
                  }
                  onPress={
                    onCart
                  }
                />
              </Animated.View>

              {cartCount > 0 && (
                <Badge
                  style={
                    styles.homeCartBadge
                  }
                >
                  {cartCount > 99
                    ? '99+'
                    : cartCount}
                </Badge>
              )}
            </View>
          )}

          {showProfile && (
            <Pressable
              style={
                styles.profileCircle
              }
              onPress={
                onProfile
              }
            >
              <IconButton
                icon="account-outline"
                size={18}
                iconColor="#007A4D"
                style={
                  styles.button
                }
              />
            </Pressable>
          )}
        </View>
      </View>
    );
  }

  return (
    <View
      style={
        styles.header
      }
    >
      <View
        style={
          styles.side
        }
      >
        {showBack && (
          <IconButton
            icon="arrow-left"
            size={25}
            iconColor="#007A4D"
            style={
              styles.button
            }
            onPress={
              onBack
            }
          />
        )}
      </View>

      <View
        style={
          styles.center
        }
      >
        {centerContent ? (
          centerContent
        ) : (
          <Text
            style={
              styles.title
            }
            numberOfLines={1}
          >
            {title}
          </Text>
        )}
      </View>

      <View
        style={[
          styles.side,
          currencyVisible &&
            styles.sideWide,
        ]}
      >
        {currencyButton}

        {showSearch && (
          <IconButton
            icon="magnify"
            size={24}
            iconColor="#007A4D"
            style={
              styles.button
            }
            onPress={
              onSearch
            }
          />
        )}

        {showCart && (
          <View
            ref={cartRef}
            collapsable={false}
            style={
              styles.cartWrapper
            }
          >
            <Animated.View
              style={{
                transform: [
                  {
                    scale:
                      cartScale ??
                      1,
                  },
                ],
              }}
            >
              <IconButton
                icon="cart-outline"
                size={26}
                iconColor="#007A4D"
                style={
                  styles.button
                }
                onPress={
                  onCart
                }
              />
            </Animated.View>

            {cartCount > 0 && (
              <Badge
                style={
                  styles.cartBadge
                }
              >
                {cartCount > 99
                  ? '99+'
                  : cartCount}
              </Badge>
            )}
          </View>
        )}

        {showProfile && (
          <IconButton
            icon="account-outline"
            size={24}
            iconColor="#007A4D"
            style={
              styles.button
            }
            onPress={
              onProfile
            }
          />
        )}
      </View>
    </View>
  );
}

const styles =
  StyleSheet.create({
    header: {
      minHeight: 68,
      paddingHorizontal: 8,
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor:
        '#FFFFFF',
    },

    side: {
      width: 52,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent:
        'center',
    },

    sideWide: {
      width: undefined,
      minWidth: 52,
      gap: 4,
    },

    currencyPill: {
      height: 28,
      paddingHorizontal: 10,
      marginRight: 4,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: '#007A4D',
      backgroundColor:
        '#E7F8EE',
      alignItems: 'center',
      justifyContent:
        'center',
    },

    currencyText: {
      color: '#007A4D',
      fontSize: 12,
      fontWeight: '700',
    },

    center: {
      flex: 1,
      alignItems: 'center',
      justifyContent:
        'center',
    },

    title: {
      color: '#007A4D',
      fontSize: 20,
      fontWeight: '800',
      textAlign: 'center',
    },

    homeHeader: {
      minHeight: 62,
      paddingHorizontal: 16,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent:
        'space-between',
      backgroundColor:
        '#FFFFFF',
    },

    brandContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      flexShrink: 1,
    },

    logoCircle: {
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor:
        '#E7F8EE',
      alignItems: 'center',
      justifyContent:
        'center',
    },

    brandText: {
      marginLeft: 8,
      color: '#007A4D',
      fontSize: 20,
      fontWeight: '800',
    },

    homeActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
    },

    actionButton: {
      margin: 0,
      width: 38,
      height: 38,
    },

    profileCircle: {
      width: 34,
      height: 34,
      marginLeft: 2,
      borderRadius: 17,
      backgroundColor:
        '#DDF7E8',
      alignItems: 'center',
      justifyContent:
        'center',
    },

    button: {
      margin: 0,
    },

    cartWrapper: {
      position: 'relative',
    },

    cartBadge: {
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

    homeCartBadge: {
      position: 'absolute',
      top: -1,
      right: -1,
      minWidth: 16,
      height: 16,
      paddingHorizontal: 3,
      borderRadius: 8,
      backgroundColor:
        '#E94343',
      color: '#FFFFFF',
      fontSize: 8,
      lineHeight: 16,
    },
  });