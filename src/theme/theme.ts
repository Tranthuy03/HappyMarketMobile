import {
  MD3LightTheme,
} from 'react-native-paper';

export const appTheme = {
  ...MD3LightTheme,

  colors: {
    ...MD3LightTheme.colors,

    primary: '#006D43',
    secondary: '#ABEEC9',
    background: '#FFFFFF',
    surface: '#FFFFFF',
    outline: '#BCCABE',

    onPrimary: '#FFFFFF',
    onBackground: '#0B1C30',
    onSurface: '#0B1C30',

    error: '#B3261E',
  },
};