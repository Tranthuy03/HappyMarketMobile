import {
  getToken,
} from '../storage/authStorage';


export const authHeaders =
  async (): Promise<Record<string, string>> => {
    const token =
      await getToken();

    return {
      Accept:
        'application/json',

      'Content-Type':
        'application/json',

      ...(token
        ? {
            Authorization:
              `Bearer ${token}`,
          }
        : {}),
    };
  };