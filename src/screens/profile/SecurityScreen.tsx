import React, {
  useState,
} from 'react';

import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import {
  Button,
  IconButton,
  Text,
  TextInput,
} from 'react-native-paper';

import type {
  NativeStackScreenProps,
} from '@react-navigation/native-stack';

import type {
  RootStackParamList,
} from '../../navigation/types';

import {
  CHANGE_PASSWORD_API,
} from '../../services/api';

import {
  getToken,
} from '../../storage/authStorage';

import CommonHeader from
  '../../components/common/CommonHeader';

type Props =
  NativeStackScreenProps<
    RootStackParamList,
    'Security'
  >;

type MessageState = {
  type:
    | 'success'
    | 'error';

  text: string;
};

export default function SecurityScreen({
  navigation,
}: Props) {
  const [
    currentPassword,
    setCurrentPassword,
  ] =
    useState('');

  const [
    newPassword,
    setNewPassword,
  ] =
    useState('');

  const [
    confirmNewPassword,
    setConfirmNewPassword,
  ] =
    useState('');

  const [
    showCurrentPassword,
    setShowCurrentPassword,
  ] =
    useState(false);

  const [
    showNewPassword,
    setShowNewPassword,
  ] =
    useState(false);

  const [
    showConfirmPassword,
    setShowConfirmPassword,
  ] =
    useState(false);

  const [
    loading,
    setLoading,
  ] =
    useState(false);

  const [
    message,
    setMessage,
  ] =
    useState<
      MessageState | null
    >(null);

  const showError = (
    text: string,
  ): void => {
    setMessage({
      type: 'error',
      text,
    });
  };

  const handleUpdatePassword =
    async (): Promise<void> => {
      setMessage(null);

      if (
        !currentPassword.trim() ||
        !newPassword.trim() ||
        !confirmNewPassword.trim()
      ) {
        showError(
          'Please fill in all fields.',
        );

        return;
      }

      if (
        newPassword.length < 6
      ) {
        showError(
          'New password must be at least 6 characters.',
        );

        return;
      }

      if (
        newPassword !==
        confirmNewPassword
      ) {
        showError(
          'Confirm password does not match.',
        );

        return;
      }

      try {
        setLoading(true);

        const token =
          await getToken();

        if (!token) {
          showError(
            'Your login session has expired. Please login again.',
          );

          return;
        }

        const response =
          await fetch(
            CHANGE_PASSWORD_API,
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
                  currentPassword:
                    currentPassword,

                  newPassword:
                    newPassword,

                  confirmNewPassword:
                    confirmNewPassword,
                }),
            },
          );

        let data:
          {
            message?: string;
          } = {};

        try {
          data =
            await response.json();
        } catch {
          data = {};
        }

        if (!response.ok) {
          throw new Error(
            data.message ||
              'Unable to update password.',
          );
        }

        setCurrentPassword(
          '',
        );

        setNewPassword(
          '',
        );

        setConfirmNewPassword(
          '',
        );

        setShowCurrentPassword(
          false,
        );

        setShowNewPassword(
          false,
        );

        setShowConfirmPassword(
          false,
        );

        setMessage({
          type:
            'success',

          text:
            data.message ||
            'Password updated successfully.',
        });
      } catch (error) {
        console.log(
          'Change password error:',
          error,
        );

        showError(
          error instanceof Error
            ? error.message
            : 'Unable to update password. Please try again.',
        );
      } finally {
        setLoading(false);
      }
    };

  return (
    <SafeAreaView
      style={
        styles.safeArea
      }
    >
      <CommonHeader
        title="Security"
        showCart={false}
        onBack={() =>
          navigation.goBack()
        }
      />

      <ScrollView
        showsVerticalScrollIndicator={
          false
        }
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={
          styles.content
        }
      >
        <Text
          style={
            styles.title
          }
        >
          Security Settings
        </Text>

        <Text
          style={
            styles.subtitle
          }
        >
          Manage your account protection and
          authentication methods.
        </Text>

        {message && (
          <View
            style={[
              styles.messageBox,

              message.type ===
                'success'
                ? styles.successBox
                : styles.errorBox,
            ]}
          >
            <View
              style={[
                styles.messageIconBox,

                message.type ===
                  'success'
                  ? styles.successIconBox
                  : styles.errorIconBox,
              ]}
            >
              <IconButton
                icon={
                  message.type ===
                    'success'
                    ? 'check'
                    : 'alert-circle-outline'
                }
                size={19}
                iconColor={
                  message.type ===
                    'success'
                    ? '#007A4D'
                    : '#B3261E'
                }
                style={
                  styles.noMargin
                }
              />
            </View>

            <View
              style={
                styles.messageInfo
              }
            >
              <Text
                style={[
                  styles.messageTitle,

                  message.type ===
                    'success'
                    ? styles.successTitle
                    : styles.errorMessageTitle,
                ]}
              >
                {message.type ===
                'success'
                  ? 'Password Updated'
                  : 'Unable to Update'}
              </Text>

              <Text
                style={[
                  styles.messageText,

                  message.type ===
                    'success'
                    ? styles.successText
                    : styles.errorMessageText,
                ]}
              >
                {message.text}
              </Text>
            </View>

            <IconButton
              icon="close"
              size={18}
              iconColor="#718078"
              style={
                styles.messageClose
              }
              onPress={() =>
                setMessage(
                  null,
                )
              }
            />
          </View>
        )}

        <View
          style={
            styles.card
          }
        >
          <View
            style={
              styles.cardTitleRow
            }
          >
            <View
              style={
                styles.iconBox
              }
            >
              <IconButton
                icon="lock-outline"
                size={20}
                iconColor="#007A4D"
                style={
                  styles.noMargin
                }
              />
            </View>

            <Text
              style={
                styles.cardTitle
              }
            >
              Change Password
            </Text>
          </View>

          <Text
            style={
              styles.label
            }
          >
            Current Password
          </Text>

          <TextInput
            mode="outlined"
            value={
              currentPassword
            }
            onChangeText={
              value => {
                setCurrentPassword(
                  value,
                );

                if (message) {
                  setMessage(
                    null,
                  );
                }
              }
            }
            secureTextEntry={
              !showCurrentPassword
            }
            placeholder="••••••••"
            placeholderTextColor="#A5B0AA"
            outlineColor="#C9D5CD"
            activeOutlineColor="#007A4D"
            textColor="#15263A"
            theme={{
              roundness: 13,
            }}
            right={
              <TextInput.Icon
                icon={
                  showCurrentPassword
                    ? 'eye-off-outline'
                    : 'eye-outline'
                }
                color="#5F6E66"
                onPress={() =>
                  setShowCurrentPassword(
                    value =>
                      !value,
                  )
                }
              />
            }
            style={
              styles.input
            }
            contentStyle={
              styles.inputContent
            }
          />

          <Text
            style={
              styles.label
            }
          >
            New Password
          </Text>

          <TextInput
            mode="outlined"
            value={
              newPassword
            }
            onChangeText={
              value => {
                setNewPassword(
                  value,
                );

                if (message) {
                  setMessage(
                    null,
                  );
                }
              }
            }
            secureTextEntry={
              !showNewPassword
            }
            placeholder="••••••••"
            placeholderTextColor="#A5B0AA"
            outlineColor="#C9D5CD"
            activeOutlineColor="#007A4D"
            textColor="#15263A"
            theme={{
              roundness: 13,
            }}
            right={
              <TextInput.Icon
                icon={
                  showNewPassword
                    ? 'eye-off-outline'
                    : 'eye-outline'
                }
                color="#5F6E66"
                onPress={() =>
                  setShowNewPassword(
                    value =>
                      !value,
                  )
                }
              />
            }
            style={
              styles.input
            }
            contentStyle={
              styles.inputContent
            }
          />

          <Text
            style={
              styles.label
            }
          >
            Confirm New Password
          </Text>

          <TextInput
            mode="outlined"
            value={
              confirmNewPassword
            }
            onChangeText={
              value => {
                setConfirmNewPassword(
                  value,
                );

                if (message) {
                  setMessage(
                    null,
                  );
                }
              }
            }
            secureTextEntry={
              !showConfirmPassword
            }
            placeholder="••••••••"
            placeholderTextColor="#A5B0AA"
            outlineColor="#C9D5CD"
            activeOutlineColor="#007A4D"
            textColor="#15263A"
            theme={{
              roundness: 13,
            }}
            right={
              <TextInput.Icon
                icon={
                  showConfirmPassword
                    ? 'eye-off-outline'
                    : 'eye-outline'
                }
                color="#5F6E66"
                onPress={() =>
                  setShowConfirmPassword(
                    value =>
                      !value,
                  )
                }
              />
            }
            style={
              styles.input
            }
            contentStyle={
              styles.inputContent
            }
          />

          <Button
            mode="contained"
            buttonColor="#007A4D"
            textColor="#FFFFFF"
            loading={
              loading
            }
            disabled={
              loading
            }
            style={
              styles.button
            }
            contentStyle={
              styles.buttonContent
            }
            labelStyle={
              styles.buttonLabel
            }
            onPress={
              handleUpdatePassword
            }
          >
            Update Password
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
      paddingTop: 42,
      backgroundColor:
        '#FFFFFF',
    },

    content: {
      paddingHorizontal: 16,
      paddingTop: 2,
      paddingBottom: 40,
    },

    title: {
      marginTop: 2,
      color: '#15263A',
      fontSize: 22,
      fontWeight: '800',
    },

    subtitle: {
      marginTop: 6,
      color: '#56645D',
      fontSize: 14,
      lineHeight: 20,
    },

    messageBox: {
      minHeight: 70,
      marginTop: 18,
      paddingVertical: 10,
      paddingLeft: 10,
      paddingRight: 4,
      borderWidth: 1,
      borderRadius: 14,
      flexDirection: 'row',
      alignItems: 'center',
    },

    successBox: {
      borderColor:
        '#B9E5CB',
      backgroundColor:
        '#F0FFF6',
    },

    errorBox: {
      borderColor:
        '#F0C7C4',
      backgroundColor:
        '#FFF5F4',
    },

    messageIconBox: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent:
        'center',
    },

    successIconBox: {
      backgroundColor:
        '#DDF6E7',
    },

    errorIconBox: {
      backgroundColor:
        '#FBE0DE',
    },

    messageInfo: {
      flex: 1,
      marginLeft: 10,
    },

    messageTitle: {
      fontSize: 13,
      fontWeight: '700',
    },

    successTitle: {
      color: '#12633E',
    },

    errorMessageTitle: {
      color: '#9E2F27',
    },

    messageText: {
      marginTop: 2,
      fontSize: 11,
      lineHeight: 16,
    },

    successText: {
      color: '#41715A',
    },

    errorMessageText: {
      color: '#8F504B',
    },

    messageClose: {
      width: 34,
      height: 34,
      margin: 0,
    },

    card: {
      marginTop: 28,
      padding: 20,
      borderRadius: 18,
      backgroundColor:
        '#FFFFFF',

      shadowColor:
        '#234134',

      shadowOffset: {
        width: 0,
        height: 5,
      },

      shadowOpacity:
        0.08,

      shadowRadius: 12,

      elevation: 4,
    },

    cardTitleRow: {
      marginBottom: 22,
      flexDirection: 'row',
      alignItems: 'center',
    },

    iconBox: {
      width: 34,
      height: 34,
      borderRadius: 10,
      backgroundColor:
        '#E5F7ED',
      alignItems: 'center',
      justifyContent:
        'center',
    },

    cardTitle: {
      marginLeft: 10,
      color: '#15263A',
      fontSize: 20,
      fontWeight: '700',
    },

    label: {
      marginLeft: 3,
      marginBottom: 7,
      color: '#16263A',
      fontSize: 13,
      fontWeight: '500',
    },

    input: {
      height: 54,
      marginBottom: 18,
      backgroundColor:
        '#FBFCFC',
    },

    inputContent: {
      fontSize: 14,
    },

    button: {
      marginTop: 1,
      borderRadius: 12,
    },

    buttonContent: {
      height: 50,
    },

    buttonLabel: {
      fontSize: 14,
      fontWeight: '600',
    },

    noMargin: {
      margin: 0,
    },
  });