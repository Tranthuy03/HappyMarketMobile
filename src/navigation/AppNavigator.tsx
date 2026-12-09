import React from 'react';

import {
  NavigationContainer,
} from '@react-navigation/native';

import {
  createNativeStackNavigator,
} from '@react-navigation/native-stack';

import type {
  RootStackParamList,
} from './types';

import LoginScreen from
  '../screens/auth/LoginScreen';

import CreateAccountScreen from
  '../screens/auth/CreateAccountScreen';

import AccountCreatedScreen from
  '../screens/auth/AccountCreatedScreen';

import ForgotPasswordScreen from
  '../screens/auth/ForgotPasswordScreen';

import VerifyOtpScreen from
  '../screens/auth/VerifyOtpScreen';

import ResetPasswordScreen from
  '../screens/auth/ResetPasswordScreen';

import PasswordResetSuccessScreen from
  '../screens/auth/PasswordResetSuccessScreen';

import HomeScreen from
  '../screens/home/HomeScreen';

import SearchScreen from
  '../screens/search/SearchScreen';

import ProductDetailScreen from
  '../screens/product/ProductDetailScreen';

import CartScreen from
  '../screens/cart/CartScreen';

import CheckoutScreen from
  '../screens/checkout/CheckoutScreen';

import AddAddressScreen from
  '../screens/address/AddAddressScreen';


import AddressFormScreen from
  '../screens/address/AddressFormScreen';

import ProfileScreen from
  '../screens/profile/ProfileScreen';

import PersonalInformationScreen from
  '../screens/profile/PersonalInformationScreen';

import OrderSuccessScreen from
  '../screens/order/OrderSuccessScreen';

import OrderHistoryScreen from
  '../screens/order/OrderHistoryScreen';

import OrderDetailScreen from
  '../screens/order/OrderDetailScreen';

import CancelOrderScreen from
  '../screens/order/CancelOrderScreen';
import WriteReviewScreen from '../screens/review/WriteReviewScreen';
import MyReviewsScreen from '../screens/review/MyReviewsScreen';
import SecurityScreen from '../screens/profile/SecurityScreen';

import PaymentWebViewScreen from
  '../screens/payment/PaymentWebViewScreen';

import PaymentFailedScreen from
  '../screens/payment/PaymentFailedScreen';



const Stack =
  createNativeStackNavigator<
    RootStackParamList
  >();

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Login"
        screenOptions={{
          headerShown: false,
        }}
      >
        <Stack.Screen
          name="Login"
          component={LoginScreen}
        />

        <Stack.Screen
          name="CreateAccount"
          component={CreateAccountScreen}
        />

        <Stack.Screen
          name="AccountCreated"
          component={AccountCreatedScreen}
        />

        <Stack.Screen
          name="ForgotPassword"
          component={ForgotPasswordScreen}
        />

        <Stack.Screen
          name="VerifyOtp"
          component={VerifyOtpScreen}
        />

        <Stack.Screen
          name="ResetPassword"
          component={ResetPasswordScreen}
        />

        <Stack.Screen
          name="PasswordResetSuccess"
          component={PasswordResetSuccessScreen}
        />
        <Stack.Screen
          name="Security"
          component={SecurityScreen}
        />

        <Stack.Screen
          name="Home"
          component={HomeScreen}
        />

        <Stack.Screen
          name="Search"
          component={SearchScreen}
        />

        <Stack.Screen
          name="ProductDetail"
          component={ProductDetailScreen}
        />

        <Stack.Screen
          name="Cart"
          component={CartScreen}
        />

        <Stack.Screen
          name="Checkout"
          component={CheckoutScreen}
        />

        <Stack.Screen
          name="AddAddress"
          component={AddAddressScreen}
        />

        <Stack.Screen
          name="Addresses"
          component={AddAddressScreen}
        />

        <Stack.Screen
          name="AddressForm"
          component={AddressFormScreen}
        />

        <Stack.Screen
          name="Profile"
          component={ProfileScreen}
        />

        <Stack.Screen
          name="PersonalInformation"
          component={PersonalInformationScreen}
        />

        <Stack.Screen
          name="OrderSuccess"
          component={OrderSuccessScreen}
        />

        <Stack.Screen
          name="Orders"
          component={OrderHistoryScreen}
        />

        <Stack.Screen
          name="OrderDetail"
          component={OrderDetailScreen}
        />

        <Stack.Screen
          name="CancelOrder"
          component={CancelOrderScreen}
        />

        <Stack.Screen
          name="MyReviews"
          component={MyReviewsScreen}
        />

        <Stack.Screen
          name="WriteReview"
          component={WriteReviewScreen}
        />

        <Stack.Screen
          name="PaymentWebView"
          component={PaymentWebViewScreen}
          options={{
            gestureEnabled: false,
          }}
        />

        <Stack.Screen
          name="PaymentFailed"
          component={PaymentFailedScreen}
          options={{
            gestureEnabled: false,
          }}
        />
      </Stack.Navigator>

    </NavigationContainer>
  );
}