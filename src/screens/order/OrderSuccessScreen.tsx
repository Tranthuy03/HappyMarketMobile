import React from 'react';

import {
  Alert,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import {
  Button,
  IconButton,
  Text,
} from 'react-native-paper';

import type {
  NativeStackScreenProps,
} from '@react-navigation/native-stack';

import type {
  RootStackParamList,
} from '../../navigation/types';

type Props = NativeStackScreenProps<
  RootStackParamList,
  'OrderSuccess'
>;

const formatPrice = (
  value: number,
): string => {
  return `${value.toLocaleString(
    'vi-VN',
  )} đ`;
};

export default function OrderSuccessScreen({
  navigation,
  route,
}: Props) {
  const {
    total,
    items,
  } = route.params;

  return (
    <SafeAreaView
      style={styles.safeArea}
    >
      <ScrollView
        contentContainerStyle={
          styles.content
        }
        showsVerticalScrollIndicator={
          false
        }
      >
        {/* SUCCESS ICON */}

        <View
          style={styles.successIcon}
        >
          <IconButton
            icon="check"
            size={36}
            iconColor="#FFFFFF"
            style={styles.noMargin}
          />
        </View>

        <Text
          style={styles.title}
        >
          Order Placed!
        </Text>

        <Text
          style={styles.description}
        >
          Thank you for your purchase.
          Your order is being processed
          and will be delivered soon.
        </Text>

        {/* ORDER DETAILS */}

        <View
          style={styles.orderCard}
        >
          <Text
            style={styles.cardTitle}
          >
            Order Details
          </Text>

          {items.map(
            (item, index) => (
              <View
                key={`${item.productId}-${index}`}
                style={styles.itemRow}
              >
                <View
                  style={styles.itemInfo}
                >
                  <Text
                    style={styles.itemName}
                    numberOfLines={2}
                  >
                    {item.productName ??
                      `Product ${item.productId}`}
                  </Text>

                  <Text
                    style={styles.itemQuantity}
                  >
                    Quantity: {item.quantity}
                  </Text>
                </View>

                <Text
                  style={styles.itemPrice}
                >
                  {formatPrice(
                    item.subtotal,
                  )}
                </Text>
              </View>
            ),
          )}

          <View
            style={styles.totalRow}
          >
            <Text
              style={styles.totalLabel}
            >
              Total Paid
            </Text>

            <Text
              style={styles.totalValue}
            >
              {formatPrice(total)}
            </Text>
          </View>
        </View>

        {/* DELIVERY */}

        <View
          style={styles.deliveryCard}
        >
          <IconButton
            icon="truck-outline"
            size={22}
            iconColor="#007A4D"
            style={styles.noMargin}
          />

          <View
            style={styles.deliveryInfo}
          >
            <Text
              style={styles.deliveryLabel}
            >
              Estimated Delivery
            </Text>

            <Text
              style={styles.deliveryTime}
            >
              Delivery within 3–5 days
            </Text>
          </View>
        </View>

        {/* BUTTONS */}

        <View
          style={styles.buttonArea}
        >
          <Button
            mode="contained"
            buttonColor="#007A4D"
            style={styles.primaryButton}
            contentStyle={styles.buttonContent}
            onPress={() =>
              navigation.navigate(
                'Orders',
              )
            }
          >
            View Orders
          </Button>

          <Button
            mode="outlined"
            textColor="#007A4D"
            style={styles.secondaryButton}
            contentStyle={styles.buttonContent}
            onPress={() =>
              navigation.reset({
                index: 0,
                routes: [
                  {
                    name: 'Home',
                  },
                ],
              })
            }
          >
            Back to Home
          </Button>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles =
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor:
        '#FFFFFF',
    },

    content: {
      flexGrow: 1,
      paddingHorizontal: 24,
      paddingTop: 46,
      paddingBottom: 30,
    },

    successIcon: {
      width: 74,
      height: 74,
      alignSelf: 'center',
      borderRadius: 37,
      backgroundColor:
        '#007A4D',
      alignItems: 'center',
      justifyContent:
        'center',
    },

    noMargin: {
      margin: 0,
    },

    title: {
      marginTop: 18,
      color: '#007A4D',
      fontSize: 28,
      fontWeight: '800',
      textAlign: 'center',
    },

    description: {
      marginTop: 18,
      paddingHorizontal: 18,
      color: '#6D7A70',
      fontSize: 13,
      lineHeight: 20,
      textAlign: 'center',
    },

    orderCard: {
      marginTop: 30,
      borderWidth: 1,
      borderColor:
        '#E4EBE6',
      borderRadius: 14,
      backgroundColor:
        '#FFFFFF',
      overflow: 'hidden',
      elevation: 1,
    },

    cardTitle: {
      paddingHorizontal: 14,
      paddingTop: 16,
      paddingBottom: 12,
      color: '#203144',
      fontSize: 13,
      fontWeight: '700',
    },

    itemRow: {
      minHeight: 66,
      paddingHorizontal: 14,
      paddingVertical: 10,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent:
        'space-between',
    },

    itemInfo: {
      flex: 1,
      marginRight: 12,
    },

    itemName: {
      color: '#33475A',
      fontSize: 13,
    },

    itemQuantity: {
      marginTop: 3,
      color: '#6D7A70',
      fontSize: 11,
    },

    itemPrice: {
      color: '#314255',
      fontSize: 13,
    },

    totalRow: {
      minHeight: 48,
      paddingHorizontal: 14,
      backgroundColor:
        '#F1FFF5',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent:
        'space-between',
    },

    totalLabel: {
      color: '#53645A',
      fontSize: 13,
    },

    totalValue: {
      color: '#007A4D',
      fontSize: 15,
      fontWeight: '800',
    },

    deliveryCard: {
      marginTop: 28,
      minHeight: 72,
      paddingHorizontal: 14,
      borderWidth: 1,
      borderColor:
        '#EFE7C8',
      borderRadius: 12,
      backgroundColor:
        '#FFFCEF',
      flexDirection: 'row',
      alignItems: 'center',
    },

    deliveryInfo: {
      marginLeft: 8,
    },

    deliveryLabel: {
      color: '#4E755F',
      fontSize: 13,
    },

    deliveryTime: {
      marginTop: 3,
      color: '#4E755F',
      fontSize: 13,
      fontWeight: '600',
    },

    buttonArea: {
      marginTop: 32,
    },

    primaryButton: {
      borderRadius: 9,
    },

    secondaryButton: {
      marginTop: 10,
      borderColor:
        '#007A4D',
      borderRadius: 9,
    },

    buttonContent: {
      height: 50,
    },
  });