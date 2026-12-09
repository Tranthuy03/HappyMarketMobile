import React, {
  useState,
} from 'react';

import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  View,
} from 'react-native';

import {
  Button,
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
  LOGIN_API,
} from '../../services/api';

import {
  saveAuth,
} from '../../storage/authStorage';

type Props =
  NativeStackScreenProps<
    RootStackParamList,
    'Login'
  >;

type LoginResponse = {
  token: string;
  userId: number;
  fullName: string;
  role: string;
};

export default function LoginScreen({
  navigation,
}: Props) {
  const [
    phone,
    setPhone,
  ] = useState('');

  const [
    password,
    setPassword,
  ] = useState('');

  const [
    loading,
    setLoading,
  ] = useState(false);

  const [
    showPassword,
    setShowPassword,
  ] = useState(false);



  const handleLogin =
    async (): Promise<void> => {
      if (
        !phone.trim() ||
        !password
      ) {
        Alert.alert(
          'Login',
          'Please enter phone number and password.',
        );

        return;
      }

      try {
        setLoading(true);

        const response =
          await fetch(
            LOGIN_API,
            {
              method: 'POST',

              headers: {
                Accept:
                  'application/json',

                'Content-Type':
                  'application/json',
              },

              body:
                JSON.stringify({
                  phone:
                    phone.trim(),

                  password,
                }),
            },
          );

        if (!response.ok) {
          const message =
            await response.text();

          throw new Error(
            message ||
            'Invalid phone number or password.',
          );
        }

        const data:
          LoginResponse =
          await response.json();

        await saveAuth(
          data.userId,
          data.token,
          data.fullName,
          data.role,
        );

        navigation.reset({
          index: 0,

          routes: [
            {
              name: 'Home',
            },
          ],
        });
      } catch (error) {
        Alert.alert(
          'Login failed',

          error instanceof Error
            ? error.message
            : 'Network request failed.',
        );
      } finally {
        setLoading(false);
      }
    };

  return (
    <KeyboardAvoidingView
      style={
        styles.container
      }
      behavior={
        Platform.OS === 'ios'
          ? 'padding'
          : undefined
      }
    >
      <View
        style={
          styles.content
        }
      >
        <Text
          style={
            styles.brand
          }
        >
          Happy Market
        </Text>

        <Text
          style={
            styles.title
          }
        >
          Welcome back
        </Text>

        <Text
          style={
            styles.subtitle
          }
        >
          Sign in to your Happy Market account
        </Text>

        <Text
          style={
            styles.label
          }
        >
          Phone Number
        </Text>

        <TextInput
          mode="outlined"
          value={phone}
          onChangeText={
            setPhone
          }
          placeholder="Enter your phone number"
          placeholderTextColor="#8B9790"
          keyboardType="phone-pad"
          autoCapitalize="none"
          left={
            <TextInput.Icon
              icon="phone-outline"
              color="#7A8A81"
            />
          }
          outlineColor="#C9D5CD"
          activeOutlineColor="#007A4D"
          style={
            styles.input
          }
          contentStyle={
            styles.inputContent
          }
        />

        <View
          style={
            styles.passwordLabelRow
          }
        >
          <Text
            style={
              styles.label
            }
          >
            Password
          </Text>

          <Text
            style={
              styles.forgotText
            }
            onPress={() =>
              navigation.navigate(
                'ForgotPassword',
              )
            }
          >
            Forgot password?
          </Text>
        </View>

        <TextInput
          mode="outlined"
          value={
            password
          }
          onChangeText={
            setPassword
          }
          placeholder="Enter your password"
          placeholderTextColor="#8B9790"
          secureTextEntry={
            !showPassword
          }
          left={
            <TextInput.Icon
              icon="lock-outline"
              color="#7A8A81"
            />
          }
          right={
            <TextInput.Icon
              icon={
                showPassword
                  ? 'eye-off-outline'
                  : 'eye-outline'
              }
              color="#7A8A81"
              onPress={() =>
                setShowPassword(
                  value =>
                    !value,
                )
              }
            />
          }
          outlineColor="#C9D5CD"
          activeOutlineColor="#007A4D"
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
          onPress={
            handleLogin
          }
          style={
            styles.signInButton
          }
          contentStyle={
            styles.signInContent
          }
          labelStyle={
            styles.signInLabel
          }
        >
          Sign In →
        </Button>

        <View
          style={
            styles.registerRow
          }
        >
          <Text
            style={
              styles.registerText
            }
          >
            New to Happy Market?
          </Text>

          <Text
            style={
              styles.createAccountText
            }
            onPress={() =>
              navigation.navigate(
                'CreateAccount',
              )
            }
          >
            {' '}
            Create account
          </Text>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles =
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor:
        '#F8FBFF',
    },

    content: {
      flex: 1,
      paddingHorizontal: 24,
      paddingTop: 44,
    },

    brand: {
      color: '#007A4D',
      fontSize: 25,
      fontWeight: '800',
      textAlign: 'center',
    },

    title: {
      marginTop: 28,
      color: '#13263D',
      fontSize: 30,
      fontWeight: '800',
    },

    subtitle: {
      marginTop: 8,
      marginBottom: 30,
      color: '#66746C',
      fontSize: 14,
      lineHeight: 20,
    },

    label: {
      marginBottom: 8,
      color: '#26394B',
      fontSize: 13,
      fontWeight: '700',
    },

    passwordLabelRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },

    forgotText: {
      marginBottom: 8,
      color: '#007A4D',
      fontSize: 11,
      fontWeight: '600',
    },

    input: {
      height: 58,
      marginBottom: 18,
      backgroundColor:
        '#FFFFFF',
      fontSize: 14,
      borderRadius: 14,
    },

    inputContent: {
      fontSize: 14,
    },

    signInButton: {
      marginTop: 14,
      borderRadius: 14,
      elevation: 4,
    },

    signInContent: {
      height: 56,
    },

    signInLabel: {
      fontSize: 14,
      fontWeight: '600',
    },

    registerRow: {
      marginTop: 40,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
    },

    registerText: {
      color: '#68766E',
      fontSize: 12,
    },

    createAccountText: {
      color: '#007A4D',
      fontSize: 12,
      fontWeight: '700',
    },
  });