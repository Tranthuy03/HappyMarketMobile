import React, {
  useCallback,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  useFocusEffect,
} from '@react-navigation/native';

import {
  SafeAreaView,
} from 'react-native-safe-area-context';

import {
  Icon,
} from 'react-native-paper';

import {
  getUserByIdApi,
  UPDATE_MY_INFO_API,
} from '../../services/api';

import {
  clearAuth,
  getToken,
  getUserId,
} from '../../storage/authStorage';

const GREEN = '#008A57';
const DARK = '#142735';
const BORDER = '#D5E3DA';

type UserData = {
  userId: number;
  fullName: string | null;
  gender: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
};

export default function AddAddressScreen({
  navigation,
}: any) {
  const [
    user,
    setUser,
  ] =
    useState<UserData | null>(
      null,
    );

  const [
    loading,
    setLoading,
  ] =
    useState(true);

  const [
    deleting,
    setDeleting,
  ] =
    useState(false);

  const loadAddress =
    useCallback(
      async (): Promise<void> => {
        try {
          setLoading(true);

          const [
            userId,
            token,
          ] =
            await Promise.all([
              getUserId(),
              getToken(),
            ]);

          if (
            !userId ||
            !token
          ) {
            await clearAuth();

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
              getUserByIdApi(
                userId,
              ),
              {
                method: 'GET',

                headers: {
                  Accept:
                    'application/json',

                  Authorization:
                    `Bearer ${token}`,
                },
              },
            );

          if (
            response.status ===
            401
          ) {
            await clearAuth();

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

          if (!response.ok) {
            throw new Error(
              'Cannot load address.',
            );
          }

          const data:
            UserData =
            await response.json();

          setUser(data);
        } catch (error) {
          console.log(
            'Load address error:',
            error,
          );

          Alert.alert(
            'Error',
            'Cannot load address.',
          );
        } finally {
          setLoading(false);
        }
      },
      [navigation],
    );

  useFocusEffect(
    useCallback(() => {
      loadAddress();
    }, [loadAddress]),
  );

  const handleDelete =
    (): void => {
      if (!user) {
        return;
      }

      Alert.alert(
        'Delete Address',
        'Are you sure you want to delete this address?',
        [
          {
            text: 'Cancel',
            style: 'cancel',
          },

          {
            text: 'Delete',
            style:
              'destructive',

            onPress:
              async () => {
                try {
                  setDeleting(
                    true,
                  );

                  const token =
                    await getToken();

                  if (!token) {
                    await clearAuth();

                    navigation.reset({
                      index: 0,

                      routes: [
                        {
                          name:
                            'Login',
                        },
                      ],
                    });

                    return;
                  }

                  const response =
                    await fetch(
                      UPDATE_MY_INFO_API,
                      {
                        method:
                          'PUT',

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
                            fullName:
                              user.fullName,

                            gender:
                              user.gender,

                            email:
                              user.email,

                            address:
                              null,
                          }),
                      },
                    );

                  if (
                    response.status ===
                    401
                  ) {
                    await clearAuth();

                    navigation.reset({
                      index: 0,

                      routes: [
                        {
                          name:
                            'Login',
                        },
                      ],
                    });

                    return;
                  }

                  if (
                    !response.ok
                  ) {
                    const message =
                      await response.text();

                    throw new Error(
                      message ||
                        'Cannot delete address.',
                    );
                  }

                  await loadAddress();

                  Alert.alert(
                    'Success',
                    'Address deleted successfully.',
                  );
                } catch (
                  error
                ) {
                  console.log(
                    'Delete address error:',
                    error,
                  );

                  Alert.alert(
                    'Error',
                    error instanceof Error
                      ? error.message
                      : 'Cannot delete address.',
                  );
                } finally {
                  setDeleting(
                    false,
                  );
                }
              },
          },
        ],
      );
    };

  if (loading) {
    return (
      <SafeAreaView
        style={
          styles.loading
        }
      >
        <ActivityIndicator
          size="large"
          color={GREEN}
        />
      </SafeAreaView>
    );
  }

  const hasAddress =
    Boolean(
      user?.address?.trim(),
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
            Address
          </Text>

          <View
            style={
              styles.headerSide
            }
          />
        </View>

        {!hasAddress ? (
          <View
            style={
              styles.actionRow
            }
          >
            <Pressable
              style={
                styles.actionButton
              }
              onPress={() =>
                navigation.navigate(
                  'AddressForm',
                )
              }
            >
              <Icon
                source="plus"
                size={17}
                color="#FFFFFF"
              />

              <Text
                style={
                  styles.actionButtonText
                }
              >
                Add Address
              </Text>
            </Pressable>
          </View>
        ) : null}

        {!hasAddress ? (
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
                source="map-marker-outline"
                size={38}
                color={GREEN}
              />
            </View>

            <Text
              style={
                styles.emptyTitle
              }
            >
              No address yet
            </Text>

            <Text
              style={
                styles.emptyText
              }
            >
              Add an address to make checkout
              faster and easier.
            </Text>
          </View>
        ) : (
          <View
            style={
              styles.addressCard
            }
          >
            <View
              style={
                styles.cardTop
              }
            >
              <View
                style={
                  styles.addressBadge
                }
              >
                <Text
                  style={
                    styles.addressBadgeText
                  }
                >
                  ADDRESS
                </Text>
              </View>

              <View
                style={
                  styles.cardActions
                }
              >
                <Pressable
                  onPress={() =>
                    navigation.navigate(
                      'AddressForm',
                    )
                  }
                >
                  <Text
                    style={
                      styles.editText
                    }
                  >
                    Edit
                  </Text>
                </Pressable>

                <Pressable
                  disabled={
                    deleting
                  }
                  onPress={
                    handleDelete
                  }
                >
                  <Text
                    style={[
                      styles.deleteText,

                      deleting &&
                        styles.disabledText,
                    ]}
                  >
                    {deleting
                      ? 'Deleting...'
                      : 'Delete'}
                  </Text>
                </Pressable>
              </View>
            </View>

            <Text
              style={
                styles.name
              }
            >
              {user?.fullName ?? ''}
            </Text>

            <Text
              style={
                styles.phone
              }
            >
              {user?.phone ?? ''}
            </Text>

            <View
              style={
                styles.addressRow
              }
            >
              <Icon
                source="map-marker-outline"
                size={17}
                color={GREEN}
              />

              <Text
                style={
                  styles.addressText
                }
              >
                {user?.address ?? ''}
              </Text>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles =
  StyleSheet.create({
    container: {
      flex: 1,

      backgroundColor:
        '#ffffff',
    },

    loading: {
      flex: 1,

      alignItems:
        'center',

      justifyContent:
        'center',

      backgroundColor:
        '#F9FAFF',
    },

    scrollContent: {
      flexGrow: 1,

      paddingHorizontal:
        20,

      paddingBottom:
        30,
    },

    header: {
      height: 56,

      flexDirection:
        'row',

      alignItems:
        'center',
    },

    headerSide: {
      width: 60,

      height: 40,

      justifyContent:
        'center',
    },

    headerTitle: {
      flex: 1,

      textAlign:
        'center',

      color:
        '#087A4B',

      fontSize: 18,

      fontWeight:
        '700',
    },

    actionRow: {
      flexDirection:
        'row',

      justifyContent:
        'flex-end',

      marginTop: 5,

      marginBottom:
        14,
    },

    actionButton: {
      minWidth: 103,

      height: 38,

      paddingHorizontal:
        13,

      flexDirection:
        'row',

      alignItems:
        'center',

      justifyContent:
        'center',

      gap: 5,

      backgroundColor:
        GREEN,

      borderRadius: 8,

      elevation: 2,
    },

    actionButtonText: {
      color:
        '#FFFFFF',

      fontSize: 12,

      fontWeight:
        '600',
    },

    addressCard: {
      width: '100%',

      marginTop: 12,

      padding: 16,

      backgroundColor:
        '#FFFFFF',

      borderWidth: 1,

      borderColor:
        BORDER,

      borderRadius: 12,

      elevation: 2,

      shadowColor:
        '#000000',

      shadowOpacity:
        0.04,

      shadowRadius: 5,

      shadowOffset: {
        width: 0,

        height: 2,
      },
    },

    cardTop: {
      flexDirection:
        'row',

      alignItems:
        'center',

      marginBottom:
        12,
    },

    addressBadge: {
      paddingHorizontal:
        8,

      paddingVertical:
        4,

      borderRadius: 8,

      backgroundColor:
        '#DDF5E9',
    },

    addressBadgeText: {
      color: GREEN,

      fontSize: 8,

      fontWeight:
        '700',
    },

    cardActions: {
      marginLeft:
        'auto',

      flexDirection:
        'row',

      gap: 14,
    },

    editText: {
      color: GREEN,

      fontSize: 11,

      fontWeight:
        '600',
    },

    deleteText: {
      color:
        '#D93636',

      fontSize: 11,

      fontWeight:
        '600',
    },

    disabledText: {
      opacity: 0.5,
    },

    name: {
      color: DARK,

      fontSize: 14,

      fontWeight:
        '700',

      marginBottom: 5,
    },

    phone: {
      color:
        '#66726C',

      fontSize: 12,

      marginBottom:
        12,
    },

    addressRow: {
      flexDirection:
        'row',

      alignItems:
        'flex-start',

      gap: 7,
    },

    addressText: {
      flex: 1,

      color:
        '#66726C',

      fontSize: 12,

      lineHeight: 18,
    },

    emptyContainer: {
      flex: 1,

      minHeight: 430,

      alignItems:
        'center',

      justifyContent:
        'center',
    },

    emptyIcon: {
      width: 74,

      height: 74,

      borderRadius: 37,

      backgroundColor:
        '#E3F5EC',

      alignItems:
        'center',

      justifyContent:
        'center',

      marginBottom:
        15,
    },

    emptyTitle: {
      color: DARK,

      fontSize: 17,

      fontWeight:
        '700',

      marginBottom: 7,
    },

    emptyText: {
      maxWidth: 240,

      color:
        '#748079',

      fontSize: 12,

      lineHeight: 18,

      textAlign:
        'center',
    },
  });