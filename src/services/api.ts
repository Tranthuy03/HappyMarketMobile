import { Platform } from 'react-native';

// ================= API GATEWAY =================
// Máy thật: đặt DEVICE_HOST = IP LAN của máy chạy backend (vd '192.168.1.10')
// và chạy cùng mạng Wi-Fi. Để null thì dùng mặc định cho emulator/simulator.
const DEVICE_HOST: string | null = null;

const GATEWAY_PORT = 5000;

const DEFAULT_HOST =
  Platform.OS === 'android'
    ? '10.0.2.2'   // Android Emulator -> localhost của máy dev
    : 'localhost'; // iOS Simulator

export const API_BASE_URL =
  `http://${DEVICE_HOST ?? DEFAULT_HOST}:${GATEWAY_PORT}`;

// ================= PRODUCT =================

export const PRODUCTS_API =
  `${API_BASE_URL}/api/Products`;

export const PRODUCT_IMAGE_URL =
  `${API_BASE_URL}/images`;

// Chuẩn hóa URL ảnh backend trả về
export const normalizeImageUrl = (
  image: string | null,
): string | null => {
  if (!image) {
    return null;
  }

  // Backend trả full URL, ví dụ:
  // http://192.168.1.10:5001/images/sweet1.png
  if (
    image.startsWith('http://') ||
    image.startsWith('https://')
  ) {
    const imagePath = image.replace(
      /^https?:\/\/[^/]+/,
      '',
    );

    return `${API_BASE_URL}${imagePath}`;
  }

  // Backend trả /images/sweet1.png
  if (image.startsWith('/')) {
    return `${API_BASE_URL}${image}`;
  }

  // Backend chỉ trả sweet1.png
  return `${PRODUCT_IMAGE_URL}/${image}`;
};

export const getProductDetailApi = (
  productId: number,
): string => {
  return `${PRODUCTS_API}/${productId}`;
};

export const getRelatedProductsApi = (
  productId: number,
): string => {
  return `${PRODUCTS_API}/${productId}/related`;
};

// ================= CATEGORY =================

export const CATEGORIES_API =
  `${API_BASE_URL}/api/Categories`;

export const getCategoriesApi = (
  page: number = 1,
  pageSize: number = 20,
): string => {
  return (
    `${CATEGORIES_API}` +
    `?page=${page}` +
    `&pageSize=${pageSize}`
  );
};

// ================= CART =================

export const CART_API =
  `${API_BASE_URL}/api/Cart`;

export const getCartApi = (
  userId: number,
): string => {
  return `${CART_API}/${userId}`;
};

export const addCartItemApi = (): string => {
  return `${CART_API}/items`;
};

export const updateCartItemApi = (
  cartDetailId: number,
): string => {
  return `${CART_API}/items/${cartDetailId}`;
};

export const deleteCartItemApi = (
  cartDetailId: number,
): string => {
  return `${CART_API}/items/${cartDetailId}`;
};

// ================= ORDER =================

export const ORDER_API =
  `${API_BASE_URL}/api/Order`;

export const CHECKOUT_API =
  `${ORDER_API}/checkout`;

export const getOrdersByUserApi = (
  userId: number,
): string => {
  return `${ORDER_API}/user/${userId}`;
};

export const getOrderDetailApi = (
  orderId: number,
): string => {
  return `${ORDER_API}/${orderId}`;
};

export const cancelOrderApi = (
  orderId: number,
): string => {
  return `${ORDER_API}/${orderId}/cancel`;
};

// ================= AUTH =================

export const LOGIN_API =
  `${API_BASE_URL}/api/Auth/login`;

export const REGISTER_API =
  `${API_BASE_URL}/api/Auth/register`;

export const ME_API =
  `${API_BASE_URL}/api/Auth/me`;

export const CHANGE_PASSWORD_API =
  `${API_BASE_URL}/api/Auth/change-password`;

// ================= REGISTER =================

export type RegisterRequest = {
  fullName: string;
  phone: string;
  password: string;
  // Token nhận được sau khi verify OTP (purpose = Register)
  verificationToken: string;
};

export const register = async (
  data: RegisterRequest,
) => {
  const response = await fetch(
    REGISTER_API,
    {
      method: 'POST',

      headers: {
        'Content-Type': 'application/json',
      },

      body: JSON.stringify({
        fullName: data.fullName.trim(),
        phone: data.phone.trim(),
        password: data.password,
        verificationToken: data.verificationToken,
      }),
    },
  );

  if (!response.ok) {
    let message =
      'Unable to create account.';

    try {
      const error = await response.json();

      message =
        error.message ||
        error.title ||
        message;
    } catch {
      // Không đọc được JSON error
    }

    throw new Error(message);
  }

  return response.json();
};

// ================= USER =================

export const USER_API =
  `${API_BASE_URL}/api/User`;

export const getUserByIdApi = (
  userId: number,
): string => {
  return `${USER_API}/${userId}`;
};

export const UPDATE_MY_INFO_API =
  `${USER_API}/me/infor`;

// ================= REVIEW =================

export const REVIEWS_API =
  `${API_BASE_URL}/api/Reviews`;

export const getReviewsApi = (): string => {
  return REVIEWS_API;
};

export const createReviewApi = (): string => {
  return REVIEWS_API;
};

export const getReviewsByProductApi = (
  productId: number,
): string => {
  return `${REVIEWS_API}/product/${productId}`;
};

// ================= OTP + FORGOT PASSWORD =================
//
// Luồng backend (UserService):
// 1. POST /api/Otp/send             { phone, purpose }
// 2. POST /api/Otp/verify           { phone, purpose, code }  -> verificationToken
// 3. POST /api/Auth/reset-password  { phone, newPassword, confirmNewPassword, verificationToken }

export const OTP_SEND_API =
  `${API_BASE_URL}/api/Otp/send`;

export const OTP_VERIFY_API =
  `${API_BASE_URL}/api/Otp/verify`;

export const RESET_PASSWORD_API =
  `${API_BASE_URL}/api/Auth/reset-password`;

// ⚠️ Phải khớp enum OtpPurpose trong backend (Models/Otp/OtpPurpose.cs)
// Gửi dạng số để chạy được dù backend có bật JsonStringEnumConverter hay không.
export const OtpPurpose = {
  Register: 0,
  ForgotPassword: 1,
} as const;

export type OtpPurposeValue =
  (typeof OtpPurpose)[keyof typeof OtpPurpose];

export class ApiError extends Error {
  status: number;
  retryAfterSeconds?: number;

  constructor(
    message: string,
    status: number,
    retryAfterSeconds?: number,
  ) {
    super(message);
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

const postJson = async (
  url: string,
  body: unknown,
  fallbackMessage: string,
): Promise<any> => {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  const text = await response.text();

  let data: any = null;

  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!response.ok) {
    let message = fallbackMessage;

    if (typeof data === 'string' && data) {
      message = data;
    } else if (data) {
      // Lỗi validation của ASP.NET: { title, errors: { Field: [msg] } }
      const firstValidationError =
        data.errors
          ? (Object.values(data.errors) as string[][])
            .flat()
            .find(Boolean)
          : undefined;

      message =
        data.message ||
        firstValidationError ||
        data.title ||
        fallbackMessage;
    }

    throw new ApiError(
      message,
      response.status,
      data?.retryAfterSeconds,
    );
  }

  return data;
};

export const sendOtp = async (
  phone: string,
  purpose: OtpPurposeValue,
): Promise<any> => {
  return postJson(
    OTP_SEND_API,
    {
      phone: phone.trim(),
      purpose,
    },
    'Unable to send verification code.',
  );
};

export const verifyOtp = async (
  phone: string,
  purpose: OtpPurposeValue,
  code: string,
): Promise<string> => {
  const data = await postJson(
    OTP_VERIFY_API,
    {
      phone: phone.trim(),
      purpose,
      code: code.trim(),
    },
    'Invalid or expired verification code.',
  );

  const token: string | undefined =
    data?.verificationToken ??
    data?.token ??
    data?.data?.verificationToken;

  if (!token) {
    throw new Error(
      'Verification token not found in response.',
    );
  }

  return token;
};

export type ResetPasswordRequest = {
  phone: string;
  newPassword: string;
  confirmNewPassword: string;
  verificationToken: string;
};

export const resetPassword = async (
  data: ResetPasswordRequest,
): Promise<void> => {
  await postJson(
    RESET_PASSWORD_API,
    {
      phone: data.phone.trim(),
      newPassword: data.newPassword,
      confirmNewPassword: data.confirmNewPassword,
      verificationToken: data.verificationToken,
    },
    'Unable to reset password.',
  );
};
