import {
  API_BASE_URL,
} from './api';

import {
  authHeaders,
} from './http';

// ================= PROMOTION (OrderService qua Gateway) =================

export const PROMOTION_API =
  `${API_BASE_URL}/api/Promotion`;

export type PromotionApplyResult = {
  promotionId: number;
  code: string;
  discount: number;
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

// POST /api/Promotion/validate  { code, orderAmount }
// Chỉ để HIỂN THỊ trước số tiền giảm.
// Checkout sẽ tự kiểm tra + tính lại trên server.
export const validatePromotion = async (
  code: string,
  orderAmount: number,
): Promise<PromotionApplyResult> => {
  const response = await fetch(
    `${PROMOTION_API}/validate`,
    {
      method: 'POST',
      headers: await authHeaders(),
      body: JSON.stringify({
        code,
        orderAmount,
      }),
    },
  );

  if (!response.ok) {
    throw new Error(
      await readError(
        response,
        'Invalid promotion code.',
      ),
    );
  }

  return response.json();
};