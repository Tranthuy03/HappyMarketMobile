import {
  authHeaders,
} from '../../services/http';

import React, {
  useState,
} from 'react';

import {
  Alert,
  Image,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  ActivityIndicator,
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
  cancelOrderApi,
  normalizeImageUrl,
} from '../../services/api';

type Props =
  NativeStackScreenProps<
    RootStackParamList,
    'CancelOrder'
  >;

const REASONS = [
  'Change shipping address',

  'Change items in order (size, color, quantity...)',

  'Payment process is too complicated',

  'No longer need this',

  'Other',
];

const formatPrice = (
  value: number,
): string => {
  return `${Number(
    value,
  ).toLocaleString(
    'vi-VN',
  )} đ`;
};

export default function CancelOrderScreen({
  navigation,
  route,
}: Props) {
  const {
    orderId,
    orderNumber,
    productName,
    image,
    itemCount,
    totalAmount,
  } = route.params;

  const [
    selectedReason,
    setSelectedReason,
  ] = useState(
    'No longer need this',
  );

  const [
    notes,
    setNotes,
  ] = useState('');

  const [
    cancelling,
    setCancelling,
  ] = useState(false);

  // Chuẩn hóa URL ảnh để Android Emulator
  // luôn dùng 10.0.2.2:5001
  const imageUrl =
    normalizeImageUrl(
      image ?? null,
    );

  const handleConfirm =
    async (): Promise<void> => {
      if (!selectedReason) {
        Alert.alert(
          'Select a reason',
          'Please select a reason for cancellation.',
        );

        return;
      }

      try {
        setCancelling(true);

        const response =
          await fetch(
            cancelOrderApi(
              orderId,
            ),
            {
              method: 'PUT',

              headers: await authHeaders(),
            },
          );

        if (!response.ok) {
          const message =
            await response.text();

          throw new Error(
            message ||
              `Cancel order error: ${response.status}`,
          );
        }

        Alert.alert(
          'Order Cancelled',
          'Your order has been cancelled successfully.',
          [
            {
              text: 'OK',

              onPress: () =>
                navigation.navigate(
                  'Orders',
                ),
            },
          ],
        );
      } catch (error) {
        console.log(
          'Cancel order error:',
          error,
        );

        Alert.alert(
          'Cannot cancel order',

          error instanceof Error
            ? error.message
            : 'Please try again.',
        );
      } finally {
        setCancelling(false);
      }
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
          size={22}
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
          Cancel Order
        </Text>

        <IconButton
          icon="help-circle-outline"
          size={20}
          iconColor="#17372B"
          style={
            styles.headerButton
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
        {/* INTRO */}

        <Text
          style={
            styles.description
          }
        >
          You are requesting to
          cancel order
        </Text>

        <Text
          style={
            styles.orderNumber
          }
        >
          {orderNumber}
        </Text>

        <Text
          style={
            styles.description
          }
        >
          Please let us know the
          reason to help us improve
          our service.
        </Text>

        {/* PRODUCT */}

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
                  styles.image
                }
                resizeMode="contain"
                onError={event => {
                  console.log(
                    'Cancel order image error:',
                    imageUrl,
                    event.nativeEvent,
                  );
                }}
              />
            ) : (
              <IconButton
                icon="image-outline"
                size={28}
                iconColor="#9AAA9F"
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
              numberOfLines={2}
            >
              {productName ??
                'Order products'}
            </Text>

            <View
              style={
                styles.productBottom
              }
            >
              <Text
                style={
                  styles.itemCount
                }
              >
                {itemCount}{' '}
                {itemCount === 1
                  ? 'item'
                  : 'items'}
              </Text>

              <Text
                style={
                  styles.price
                }
              >
                {formatPrice(
                  totalAmount,
                )}
              </Text>
            </View>
          </View>
        </View>

        {/* REASON */}

        <View
          style={
            styles.reasonCard
          }
        >
          <Text
            style={
              styles.reasonTitle
            }
          >
            Reason for cancellation

            <Text
              style={
                styles.required
              }
            >
              *
            </Text>
          </Text>

          <View
            style={
              styles.divider
            }
          />

          {REASONS.map(
            reason => {
              const selected =
                selectedReason ===
                reason;

              return (
                <TouchableOpacity
                  key={reason}
                  activeOpacity={0.75}
                  style={
                    styles.reasonRow
                  }
                  onPress={() =>
                    setSelectedReason(
                      reason,
                    )
                  }
                >
                  <View
                    style={[
                      styles.radio,

                      selected &&
                        styles.radioSelected,
                    ]}
                  >
                    {selected && (
                      <View
                        style={
                          styles.radioDot
                        }
                      />
                    )}
                  </View>

                  <Text
                    style={
                      styles.reasonText
                    }
                  >
                    {reason}
                  </Text>
                </TouchableOpacity>
              );
            },
          )}
        </View>

        {/* NOTES */}

        <Text
          style={
            styles.notesLabel
          }
        >
          Additional notes
          (optional)
        </Text>

        <TextInput
          value={notes}
          onChangeText={
            setNotes
          }
          placeholder="Enter more details to help us understand..."
          placeholderTextColor="#89968F"
          multiline
          textAlignVertical="top"
          style={
            styles.notesInput
          }
        />
      </ScrollView>

      {/* FOOTER */}

      <View
        style={
          styles.footer
        }
      >
        <Button
          mode="contained"
          buttonColor="#007A4D"
          style={
            styles.confirmButton
          }
          contentStyle={
            styles.confirmContent
          }
          loading={
            cancelling
          }
          disabled={
            cancelling
          }
          onPress={
            handleConfirm
          }
        >
          Confirm Cancellation
        </Button>
      </View>

      {cancelling && (
        <View
          style={
            styles.loadingOverlay
          }
        >
          <ActivityIndicator
            size="large"
            color="#007A4D"
          />
        </View>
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

    header: {
      minHeight: 58,
      paddingHorizontal: 10,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent:
        'space-between',
      borderBottomWidth: 1,
      borderBottomColor:
        '#EDF1EE',
    },

    headerButton: {
      margin: 0,
    },

    headerTitle: {
      color: '#006C46',
      fontSize: 16,
      fontWeight: '700',
    },

    content: {
      paddingHorizontal: 16,
      paddingTop: 14,
      paddingBottom: 110,
    },

    description: {
      color: '#394A40',
      fontSize: 12,
      lineHeight: 18,
    },

    orderNumber: {
      color: '#007A4D',
      fontSize: 13,
      fontWeight: '700',
    },

    productCard: {
      minHeight: 76,
      marginTop: 16,
      padding: 10,
      borderWidth: 1,
      borderColor:
        '#DDE5E0',
      borderRadius: 10,
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor:
        '#FFFFFF',
    },

    imageBox: {
      width: 52,
      height: 52,
      borderRadius: 6,
      backgroundColor:
        '#F5F7F6',
      alignItems: 'center',
      justifyContent:
        'center',
      overflow: 'hidden',
    },

    image: {
      width: '100%',
      height: '100%',
    },

    productInfo: {
      flex: 1,
      marginLeft: 12,
    },

    productName: {
      color: '#203347',
      fontSize: 12,
      fontWeight: '500',
    },

    productBottom: {
      marginTop: 4,
      flexDirection: 'row',
      alignItems: 'center',
    },

    itemCount: {
      color: '#6D7B72',
      fontSize: 10,
    },

    price: {
      marginLeft: 8,
      color: '#007A4D',
      fontSize: 11,
      fontWeight: '700',
    },

    reasonCard: {
      marginTop: 18,
      padding: 14,
      borderWidth: 1,
      borderColor:
        '#DBE4DE',
      borderRadius: 10,
      backgroundColor:
        '#FFFFFF',
    },

    reasonTitle: {
      color: '#26394B',
      fontSize: 12,
      fontWeight: '700',
    },

    required: {
      color: '#D71920',
    },

    divider: {
      height: 1,
      marginTop: 9,
      marginBottom: 7,
      backgroundColor:
        '#E9EEEB',
    },

    reasonRow: {
      minHeight: 43,
      flexDirection: 'row',
      alignItems: 'center',
    },

    radio: {
      width: 17,
      height: 17,
      marginRight: 12,
      borderWidth: 1,
      borderColor:
        '#AAB8AF',
      borderRadius: 9,
      alignItems: 'center',
      justifyContent:
        'center',
    },

    radioSelected: {
      borderColor:
        '#007A4D',
    },

    radioDot: {
      width: 9,
      height: 9,
      borderRadius: 5,
      backgroundColor:
        '#007A4D',
    },

    reasonText: {
      flex: 1,
      color: '#26394B',
      fontSize: 11,
      lineHeight: 16,
    },

    notesLabel: {
      marginTop: 18,
      marginBottom: 7,
      color: '#35463D',
      fontSize: 11,
    },

    notesInput: {
      minHeight: 105,
      paddingHorizontal: 12,
      paddingTop: 12,
      borderWidth: 1,
      borderColor:
        '#DBE4DE',
      borderRadius: 10,
      color: '#23364A',
      fontSize: 11,
      backgroundColor:
        '#FFFFFF',
    },

    footer: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      paddingHorizontal: 16,
      paddingTop: 12,
      paddingBottom: 18,
      borderTopWidth: 1,
      borderTopColor:
        '#EDF1EE',
      backgroundColor:
        '#FFFFFF',
    },

    confirmButton: {
      borderRadius: 24,
    },

    confirmContent: {
      height: 48,
    },

    loadingOverlay: {
      ...StyleSheet.absoluteFill,
      backgroundColor:
        'rgba(255,255,255,0.45)',
      alignItems: 'center',
      justifyContent:
        'center',
    },
  });