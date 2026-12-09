import React, {
  useCallback,
  useEffect,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Alert,
  Modal,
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
const BORDER = '#D5DDD7';
const ERROR = '#E53935';

type UserData = {
  userId: number;
  fullName: string | null;
  gender: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
};

export default function AddressFormScreen({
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
    address,
    setAddress,
  ] =
    useState('');

  const [
    loading,
    setLoading,
  ] =
    useState(true);

  const [
    saving,
    setSaving,
  ] =
    useState(false);

  const [
    error,
    setError,
  ] =
    useState('');

  const [
    showSuccess,
    setShowSuccess,
  ] =
    useState(false);

  const loadUser =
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
            response.status === 401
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
            const message =
              await response.text();

            throw new Error(
              message ||
                'Cannot load user.',
            );
          }

          const data:
            UserData =
            await response.json();

          setUser(data);

          setAddress(
            data.address ?? '',
          );
        } catch (error) {
          console.log(
            'Load address form error:',
            error,
          );

          Alert.alert(
            'Error',
            'Cannot load address information.',
          );
        } finally {
          setLoading(false);
        }
      },
      [navigation],
    );

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const handleSave =
    async (): Promise<void> => {
      const value =
        address.trim();

      if (!value) {
        setError(
          'Address is required.',
        );

        return;
      }

      try {
        setSaving(true);

        const token =
          await getToken();

        if (!token) {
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
            UPDATE_MY_INFO_API,
            {
              method: 'PUT',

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
                    user?.fullName ??
                    null,

                  gender:
                    user?.gender ??
                    null,

                  email:
                    user?.email ??
                    null,

                  address:
                    value,
                }),
            },
          );

        if (
          response.status === 401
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
          const message =
            await response.text();

          throw new Error(
            message ||
              'Cannot save address.',
          );
        }

        setShowSuccess(true);
      } catch (error) {
        console.log(
          'Save address error:',
          error,
        );

        Alert.alert(
          'Error',

          error instanceof Error
            ? error.message
            : 'Cannot save address.',
        );
      } finally {
        setSaving(false);
      }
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

  const isEdit =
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
            {isEdit
              ? 'Edit Address'
              : 'Add Address'}
          </Text>

          <View
            style={
              styles.headerSide
            }
          />
        </View>

        <Text
          style={
            styles.label
          }
        >
          Full Name
        </Text>

        <View
          style={[
            styles.inputBox,
            styles.readOnlyBox,
          ]}
        >
          <Icon
            source="account-outline"
            size={19}
            color="#8A9890"
          />

          <TextInput
            style={[
              styles.input,
              styles.readOnlyText,
            ]}
            value={
              user?.fullName ??
              ''
            }
            editable={false}
          />
        </View>

        <Text
          style={
            styles.label
          }
        >
          Phone Number
        </Text>

        <View
          style={[
            styles.inputBox,
            styles.readOnlyBox,
          ]}
        >
          <Icon
            source="phone-outline"
            size={19}
            color="#8A9890"
          />

          <TextInput
            style={[
              styles.input,
              styles.readOnlyText,
            ]}
            value={
              user?.phone ??
              ''
            }
            editable={false}
          />
        </View>

        <Text
          style={
            styles.label
          }
        >
          Address
        </Text>

        <View
          style={[
            styles.addressInputBox,

            !!error &&
              styles.inputError,
          ]}
        >
          <Icon
            source="map-marker-outline"
            size={20}
            color={
              error
                ? ERROR
                : GREEN
            }
          />

          <TextInput
            style={
              styles.addressInput
            }
            value={address}
            onChangeText={
              value => {
                setAddress(
                  value,
                );

                setError('');
              }
            }
            multiline
            textAlignVertical="top"
            placeholder="House number, street, ward, district, city..."
            placeholderTextColor="#9FAAA4"
          />
        </View>

        {error ? (
          <Text
            style={
              styles.errorText
            }
          >
            {error}
          </Text>
        ) : null}

        <Pressable
          disabled={
            saving
          }
          style={({
            pressed,
          }) => [
            styles.saveButton,

            pressed &&
              !saving &&
              styles.buttonPressed,

            saving &&
              styles.disabledButton,
          ]}
          onPress={
            handleSave
          }
        >
          {saving ? (
            <ActivityIndicator
              size="small"
              color="#FFFFFF"
            />
          ) : (
            <Text
              style={
                styles.saveButtonText
              }
            >
              {isEdit
                ? 'Save Changes'
                : 'Add Address'}
            </Text>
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

      <Modal
        visible={
          showSuccess
        }
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() =>
          setShowSuccess(
            false,
          )
        }
      >
        <View
          style={
            styles.modalOverlay
          }
        >
          <View
            style={
              styles.successModal
            }
          >
            <View
              style={
                styles.successIconOuter
              }
            >
              <View
                style={
                  styles.successIcon
                }
              >
                <Icon
                  source="check"
                  size={29}
                  color="#FFFFFF"
                />
              </View>
            </View>

            <Text
              style={
                styles.successTitle
              }
            >
              {isEdit
                ? 'Address Updated'
                : 'Address Added'}
            </Text>

            <Text
              style={
                styles.successMessage
              }
            >
              {isEdit
                ? 'Your delivery address has been updated successfully.'
                : 'Your delivery address has been added successfully.'}
            </Text>

            <Pressable
              style={({
                pressed,
              }) => [
                styles.successButton,

                pressed &&
                  styles.successButtonPressed,
              ]}
              onPress={() => {
                setShowSuccess(
                  false,
                );

                navigation.goBack();
              }}
            >
              <Text
                style={
                  styles.successButtonText
                }
              >
                Done
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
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

      marginBottom:
        12,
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

    label: {
      color:
        '#46534D',

      fontSize: 12,

      fontWeight:
        '500',

      marginBottom: 6,
    },

    inputBox: {
      height: 48,

      flexDirection:
        'row',

      alignItems:
        'center',

      paddingHorizontal:
        12,

      backgroundColor:
        '#FBFDFC',

      borderWidth: 1,

      borderColor:
        BORDER,

      borderRadius: 9,

      marginBottom:
        15,
    },

    readOnlyBox: {
      backgroundColor:
        '#F2F5F3',
    },

    input: {
      flex: 1,

      marginLeft: 9,

      color: DARK,

      fontSize: 13,

      paddingVertical: 0,
    },

    readOnlyText: {
      color:
        '#606C66',
    },

    addressInputBox: {
      minHeight: 115,

      flexDirection:
        'row',

      alignItems:
        'flex-start',

      paddingHorizontal:
        12,

      paddingTop: 13,

      backgroundColor:
        '#FFFFFF',

      borderWidth: 1,

      borderColor:
        BORDER,

      borderRadius: 9,
    },

    addressInput: {
      flex: 1,

      minHeight: 90,

      marginLeft: 8,

      paddingTop: 0,

      color: DARK,

      fontSize: 13,

      lineHeight: 19,
    },

    inputError: {
      borderColor:
        ERROR,
    },

    errorText: {
      marginTop: 6,

      color: ERROR,

      fontSize: 11,
    },

    saveButton: {
      height: 49,

      marginTop: 22,

      backgroundColor:
        GREEN,

      borderRadius: 9,

      alignItems:
        'center',

      justifyContent:
        'center',

      elevation: 2,

      shadowColor:
        '#000000',

      shadowOpacity:
        0.08,

      shadowRadius: 4,

      shadowOffset: {
        width: 0,

        height: 2,
      },
    },

    saveButtonText: {
      color:
        '#FFFFFF',

      fontSize: 13,

      fontWeight:
        '700',
    },

    cancelButton: {
      height: 48,

      marginTop: 5,

      alignItems:
        'center',

      justifyContent:
        'center',
    },

    cancelText: {
      color: GREEN,

      fontSize: 12,

      fontWeight:
        '600',
    },

    buttonPressed: {
      opacity: 0.88,
    },

    disabledButton: {
      opacity: 0.6,
    },

    modalOverlay: {
      flex: 1,

      paddingHorizontal:
        28,

      backgroundColor:
        'rgba(20, 39, 53, 0.38)',

      alignItems:
        'center',

      justifyContent:
        'center',
    },

    successModal: {
      width: '100%',

      maxWidth: 330,

      paddingHorizontal:
        24,

      paddingTop: 29,

      paddingBottom:
        22,

      backgroundColor:
        '#FFFFFF',

      borderRadius: 22,

      alignItems:
        'center',

      elevation: 12,

      shadowColor:
        '#000000',

      shadowOpacity:
        0.16,

      shadowRadius: 18,

      shadowOffset: {
        width: 0,

        height: 7,
      },
    },

    successIconOuter: {
      width: 76,

      height: 76,

      borderRadius: 38,

      backgroundColor:
        '#E2F5EB',

      alignItems:
        'center',

      justifyContent:
        'center',

      marginBottom:
        17,
    },

    successIcon: {
      width: 58,

      height: 58,

      borderRadius: 29,

      backgroundColor:
        GREEN,

      alignItems:
        'center',

      justifyContent:
        'center',
    },

    successTitle: {
      color: DARK,

      fontSize: 19,

      fontWeight:
        '700',

      textAlign:
        'center',
    },

    successMessage: {
      maxWidth: 250,

      marginTop: 8,

      color:
        '#748079',

      fontSize: 12,

      lineHeight: 19,

      textAlign:
        'center',
    },

    successButton: {
      width: '100%',

      height: 46,

      marginTop: 22,

      borderRadius: 10,

      backgroundColor:
        GREEN,

      alignItems:
        'center',

      justifyContent:
        'center',
    },

    successButtonPressed: {
      opacity: 0.88,
    },

    successButtonText: {
      color:
        '#FFFFFF',

      fontSize: 13,

      fontWeight:
        '700',
    },
  });