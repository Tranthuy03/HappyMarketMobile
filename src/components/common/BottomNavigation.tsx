import React from 'react';

import {
  Pressable,
  StyleSheet,
  View,
} from 'react-native';

import {
  IconButton,
  Text,
} from 'react-native-paper';

import {
  useNavigation,
} from '@react-navigation/native';

import type {
  NativeStackNavigationProp,
} from '@react-navigation/native-stack';

import type {
  RootStackParamList,
} from '../../navigation/types';

type Navigation =
  NativeStackNavigationProp<
    RootStackParamList
  >;

type BottomTab =
  | 'Home'
  | 'Search'
  | 'Orders'
  | 'Profile';

type Props = {
  active: BottomTab;
};

export default function BottomNavigation({
  active,
}: Props) {
  const navigation =
    useNavigation<Navigation>();

  return (
    <View
      style={
        styles.container
      }
    >
      <NavItem
        icon="home-outline"
        activeIcon="home"
        label="Home"
        active={
          active === 'Home'
        }
        onPress={() =>
          navigation.navigate(
            'Home',
          )
        }
      />

      <NavItem
        icon="storefront-outline"
        activeIcon="storefront"
        label="Shop"
        active={
          active === 'Search'
        }
        onPress={() =>
          navigation.navigate('Search')
        }
      />

      <NavItem
        icon="clipboard-text-outline"
        activeIcon="clipboard-text"
        label="Orders"
        active={
          active === 'Orders'
        }
        onPress={() =>
          navigation.navigate(
            'Orders',
          )
        }
      />

      <NavItem
        icon="account-outline"
        activeIcon="account"
        label="Profile"
        active={
          active === 'Profile'
        }
        onPress={() =>
          navigation.navigate(
            'Profile',
          )
        }
      />
    </View>
  );
}

type NavItemProps = {
  icon: string;

  activeIcon: string;

  label: string;

  active: boolean;

  onPress: () => void;
};

function NavItem({
  icon,
  activeIcon,
  label,
  active,
  onPress,
}: NavItemProps) {
  return (
    <Pressable
      style={
        styles.item
      }
      onPress={
        onPress
      }
      android_ripple={{
        color:
          'rgba(0,122,77,0.08)',
        borderless: true,
      }}
    >
      <View
        style={[
          styles.iconBox,

          active &&
          styles.iconBoxActive,
        ]}
      >
        <IconButton
          icon={
            active
              ? activeIcon
              : icon
          }
          size={20}
          iconColor={
            active
              ? '#007A4D'
              : '#66756D'
          }
          style={
            styles.icon
          }
        />
      </View>

      <Text
        style={[
          styles.label,

          active &&
          styles.labelActive,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles =
  StyleSheet.create({
    container: {
      height: 82,

      paddingHorizontal: 10,

      paddingTop: 6,

      paddingBottom: 14,

      borderTopWidth: 1,

      borderTopColor:
        '#E6EDE8',

      backgroundColor:
        '#FFFFFF',

      flexDirection: 'row',

      alignItems: 'center',

      justifyContent:
        'space-around',
    },

    item: {
      flex: 1,

      height: 62,

      alignItems: 'center',

      justifyContent:
        'center',
    },

    iconBox: {
      minWidth: 44,

      height: 31,

      paddingHorizontal: 10,

      borderRadius: 18,

      alignItems: 'center',

      justifyContent:
        'center',
    },

    iconBoxActive: {
      backgroundColor:
        '#DDF7E8',
    },

    icon: {
      margin: 0,
    },

    label: {
      marginTop: 3,

      color: '#66756D',

      fontSize: 10,

      fontWeight: '500',
    },

    labelActive: {
      color: '#007A4D',

      fontWeight: '700',
    },
  });