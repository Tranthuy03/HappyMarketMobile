import { CheckoutItem } from "../models/Checkout";

export type RootStackParamList = {
  Login: undefined;
  CreateAccount: undefined;
  AccountCreated: undefined;
  ForgotPassword: undefined;
  VerifyOtp: {
    phone: string;
    retryAfterSeconds?: number;
    // 'register' -> tạo tài khoản sau khi verify; mặc định là quên mật khẩu
    purpose?: 'register' | 'forgotPassword';
    fullName?: string;
    password?: string;
  };
  ResetPassword: {
    phone: string;
    verificationToken: string;
  };
  PasswordResetSuccess: undefined;
  Home: undefined;
  Search: undefined;
  ProductDetail: {
    productId: number;
  };
  Cart: undefined;
  Checkout:
  | {
    source: 'buyNow';
    productId: number;
    quantity: number;
  }
  | {
    source: 'cart';
    items: CheckoutItem[];
  };

  AddAddress: undefined;
  Addresses: undefined;
  AddressForm: {
    mode: 'add' | 'edit';
    address?: {
      id: number;
      type:
      | 'Home'
      | 'Office'
      | 'Other';

      fullName: string;
      phone: string;
      streetAddress: string;
      city: string;
      isDefault: boolean;
    };
  };

  Profile: undefined;
  PersonalInformation: undefined;
  OrderSuccess: {
    orderId?: number;
    total: number;
    items: {
      productId: number;
      productName?: string;
      quantity: number;
      subtotal: number;
    }[];
  };

  Orders: undefined;
  OrderDetail: {
    orderId: number;
  };
  CancelOrder: {
    orderId: number;
    orderNumber: string;
    productName?: string;
    image?: string | null;
    itemCount: number;
    totalAmount: number;
  };

  MyReviews: undefined;
  WriteReview: {
    productId: number;
  };

  Security: undefined;

  PaymentWebView: {
    paymentUrl: string;
    txnRef: string;
    orderId: number;
    orderSuccess: RootStackParamList['OrderSuccess'];
  };
  PaymentFailed: {
    orderId: number;
    orderSuccess: RootStackParamList['OrderSuccess'];
    code?: string;
    message?: string;
  };
};