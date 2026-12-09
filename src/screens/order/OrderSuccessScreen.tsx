import React from 'react';

import {
  SafeAreaView,
  Platform,
  StatusBar,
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

import {
  formatMoney as formatPrice,
  useCurrency,
} from '../../context/CurrencyContext';

type Props = NativeStackScreenProps<
  RootStackParamList,
  'OrderSuccess'
>;

export default function OrderSuccessScreen({
  navigation,
  route,
}: Props) {
  useCurrency();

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
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>HAPPY MARKET</Text>
          {/* SUCCESS ICON */}

          <View style={styles.successHalo}>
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

          </View>
          <Text
            style={styles.title}
          >
            You’re all set!
          </Text>

          <Text
            style={styles.description}
          >
            Your order has been placed successfully.
            We’ll take it from here.
          </Text>

          <View style={styles.statusPill}>
            <Text style={styles.statusPillText}>✓  Order received</Text>
          </View>
        </View>
        {/* ORDER DETAILS */}

        <View
          style={styles.orderCard}
        >
          <Text
            style={styles.cardTitle}
          >
            Order summary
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
              Order total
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
              Estimated delivery
            </Text>

            <Text
              style={styles.deliveryTime}
            >
              Within 3–5 days
            </Text>
          </View>
        </View>

        {/* BUTTONS */}

        <View
          style={styles.buttonArea}
        >
          <Button
            mode="contained"  
            labelStyle={styles.buttonLabel}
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
            labelStyle={styles.buttonLabel}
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
            Continue shopping
          </Button>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1, backgroundColor: '#ffffff',
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 0,
  },
  content: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 18, paddingBottom: 24 },
  hero: { alignItems: 'center', paddingTop: 12, paddingBottom: 24 },
  eyebrow: { fontSize: 10, letterSpacing: 2.5, color: '#73857B', fontWeight: '700', marginBottom: 20 },
  successHalo: { width: 108, height: 108, borderRadius: 54, backgroundColor: '#E3F2E9', alignItems: 'center', justifyContent: 'center' },
  successIcon: { width: 76, height: 76, borderRadius: 38, backgroundColor: '#007A4D', alignItems: 'center', justifyContent: 'center' },
  noMargin: { margin: 0 },
  title: { marginTop: 20, color: '#133B2B', fontSize: 29, fontWeight: '800', textAlign: 'center', letterSpacing: -0.7 },
  description: { marginTop: 10, paddingHorizontal: 12, maxWidth: 340, color: '#718078', fontSize: 13, lineHeight: 20, textAlign: 'center' },
  statusPill: { marginTop: 14, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: '#E5F3EB', borderRadius: 20 },
  statusPillText: { color: '#007A4D', fontSize: 11, fontWeight: '700' },
  orderCard: { borderWidth: 1, borderColor: '#E1E9E4', borderRadius: 18, backgroundColor: '#FFFFFF', overflow: 'hidden' },
  cardTitle: { paddingHorizontal: 18, paddingTop: 18, paddingBottom: 10, color: '#223D30', fontSize: 14, fontWeight: '700' },
  itemRow: { minHeight: 64, paddingHorizontal: 18, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  itemInfo: { flex: 1, marginRight: 14 },
  itemName: { color: '#344C40', fontSize: 13, lineHeight: 19, fontWeight: '500' },
  itemQuantity: { marginTop: 4, color: '#849088', fontSize: 11 },
  itemPrice: { color: '#304D3D', fontSize: 13, fontWeight: '600' },
  totalRow: { minHeight: 62, paddingHorizontal: 18, paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#E8EEE9', backgroundColor: '#F1F9F4', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  totalLabel: { color: '#53695B', fontSize: 13, flexShrink: 1, marginRight: 12 },
  totalValue: { color: '#007A4D', fontSize: 23, fontWeight: '800' },
  deliveryCard: { marginTop: 12, minHeight: 70, paddingHorizontal: 12, paddingVertical: 10, borderWidth: 1, borderColor: '#E1E9E4', borderRadius: 16, backgroundColor: '#FFFFFF', flexDirection: 'row', alignItems: 'center' },
  deliveryInfo: { marginLeft: 8, flex: 1 },
  deliveryLabel: { color: '#819087', fontSize: 11 },
  deliveryTime: { marginTop: 4, color: '#344F40', fontSize: 13, fontWeight: '600' },
  buttonArea: { marginTop: 'auto', paddingTop: 24 },
  primaryButton: { borderRadius: 12 },
  secondaryButton: { marginTop: 10, borderColor: '#C9DCD0', borderRadius: 12, backgroundColor: '#FFFFFF' },
  buttonContent: { minHeight: 50 },
  buttonLabel: { fontSize: 13, fontWeight: '700', letterSpacing: 0.1 },
});
