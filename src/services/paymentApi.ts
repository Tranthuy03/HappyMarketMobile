import {
  API_BASE_URL,
} from './api';

import {
  authHeaders,
} from './http';

// ================= PAYMENT (PaymentService qua Gateway) =================

export const PAYMENT_API =
  `${API_BASE_URL}/api/Payment`;

export type CreateVnPayResponse = {
  paymentId: number;
  txnRef: string;
  paymentUrl: string;
};

const readError = async (
  response: Response,
  fallback: string,
): Promise<string> => {
  try {
    const text = await response.text();

    if (!text) {
      return fallback;
    }

    try {
      const data = JSON.parse(text);
      return data.message || data.title || fallback;
    } catch {
      return text;
    }
  } catch {
    return fallback;
  }
};

// POST /api/Payment/vnpay/create  { orderId }
export const createVnPayPayment = async (
  orderId: number,
): Promise<CreateVnPayResponse> => {
  const response = await fetch(
    `${PAYMENT_API}/vnpay/create`,
    {
      method: 'POST',
      headers: await authHeaders(),
      body: JSON.stringify({ orderId }),
    },
  );

  if (!response.ok) {
    throw new Error(
      await readError(
        response,
        'Unable to create VNPay payment.',
      ),
    );
  }

  return response.json();
};

export type PaymentStatusResponse = {
  paymentId: number;
  orderId: number;
  status: string; // Pending | Completed | Failed
  txnRef: string;
};

// GET /api/Payment/txn/{txnRef}
// Trạng thái thật do backend lưu (cập nhật qua IPN của VNPay),
// không tin vào vnp_ResponseCode trên URL phía client.
export const getPaymentByTxnRef = async (
  txnRef: string,
): Promise<PaymentStatusResponse> => {
  const response = await fetch(
    `${PAYMENT_API}/txn/${encodeURIComponent(txnRef)}`,
    {
      method: 'GET',
      headers: await authHeaders(),
    },
  );

  if (!response.ok) {
    throw new Error(
      await readError(
        response,
        'Unable to check payment status.',
      ),
    );
  }

  return response.json();
};

// Gửi query của return URL về backend (qua API_BASE_URL, emulator gọi được)
// để backend xác thực chữ ký + cập nhật trạng thái khi IPN không tới (localhost).
// Backend trả redirect về FrontendResultUrl -> có thể lỗi mạng, bỏ qua.
export const confirmVnPayReturn = async (
  query: string,
): Promise<void> => {
  try {
    await fetch(`${PAYMENT_API}/vnpay-return?${query}`, {
      method: 'GET',
    });
  } catch {
    // ignore
  }
};

const sleep = (ms: number) =>
  new Promise<void>(resolve => setTimeout(resolve, ms));

// Hỏi lại backend vài lần vì IPN có thể đến chậm hơn redirect.
// Trả về 'Completed' | 'Failed' | 'Pending' (nếu hết lượt vẫn chưa có kết quả).
export const waitForPaymentResult = async (
  txnRef: string,
  attempts = 5,
  intervalMs = 1500,
): Promise<string> => {
  for (let i = 0; i < attempts; i++) {
    try {
      const payment = await getPaymentByTxnRef(txnRef);

      if (payment.status !== 'Pending') {
        return payment.status;
      }
    } catch {
      // lỗi mạng tạm thời -> thử lại
    }

    if (i < attempts - 1) {
      await sleep(intervalMs);
    }
  }

  return 'Pending';
};