import AsyncStorage from
  '@react-native-async-storage/async-storage';

const USER_ID_KEY = 'userId';
const TOKEN_KEY = 'token';
const FULL_NAME_KEY = 'fullName';
const ROLE_KEY = 'role';

export const saveAuth = async (
  userId: number,
  token: string,
  fullName: string,
  role: string,
): Promise<void> => {
  await Promise.all([
    AsyncStorage.setItem(
      USER_ID_KEY,
      String(userId),
    ),
    AsyncStorage.setItem(
      TOKEN_KEY,
      token,
    ),
    AsyncStorage.setItem(
      FULL_NAME_KEY,
      fullName,
    ),
    AsyncStorage.setItem(
      ROLE_KEY,
      role,
    ),
  ]);
};
export const getUserId =
  async (): Promise<number | null> => {
    const value =
      await AsyncStorage.getItem(USER_ID_KEY);

    if (!value) {
      return null;
    }

    return Number(value);
  };

export const getToken =
  async (): Promise<string | null> => {
    return AsyncStorage.getItem(TOKEN_KEY);
  };

export const clearAuth =
  async (): Promise<void> => {
    await Promise.all([
      AsyncStorage.removeItem(USER_ID_KEY),
      AsyncStorage.removeItem(TOKEN_KEY),
      AsyncStorage.removeItem(FULL_NAME_KEY),
      AsyncStorage.removeItem(ROLE_KEY),
    ]);
  };