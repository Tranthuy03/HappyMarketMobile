import React, {
  useCallback,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  SafeAreaView,
} from 'react-native-safe-area-context';

import {
  IconButton,
} from 'react-native-paper';

import {
  useFocusEffect,
} from '@react-navigation/native';

import BottomNavigation from
  '../../components/common/BottomNavigation';

import {
  getUserByIdApi,
} from '../../services/api';

import {
  clearAuth,
  getToken,
  getUserId,
} from '../../storage/authStorage';

import type {
  UserProfile,
} from '../../models/UserProfile';


const GREEN = '#00A86B';
const DARK = '#172B3A';
const GRAY = '#69766F';
const BACKGROUND = '#F8FAF9';


export default function ProfileScreen({
  navigation,
}: any) {
  const [
    user,
    setUser,
  ] =
    useState<UserProfile | null>(
      null,
    );

  const [
    loading,
    setLoading,
  ] =
    useState(true);


  const loadProfile =
    useCallback(
      async (): Promise<void> => {
        try {
          setLoading(true);

          const [
            userId,
            token,
          ] =
            await Promise.all([
              getUserId(),
              getToken(),
            ]);

          if (
            !userId ||
            !token
          ) {
            await clearAuth();

            navigation.reset({
              index: 0,

              routes: [
                {
                  name: 'Login',
                },
              ],
            });

            return;
          }

          const response =
            await fetch(
              getUserByIdApi(
                userId,
              ),
              {
                method: 'GET',

                headers: {
                  Accept:
                    'application/json',

                  Authorization:
                    `Bearer ${token}`,
                },
              },
            );

          if (
            response.status ===
            401
          ) {
            await clearAuth();

            navigation.reset({
              index: 0,

              routes: [
                {
                  name: 'Login',
                },
              ],
            });

            return;
          }

          if (!response.ok) {
            const message =
              await response.text();

            console.log(
              'PROFILE API ERROR:',
              response.status,
              message,
            );

            throw new Error(
              message ||
              'Cannot load profile.',
            );
          }

          const data:
            UserProfile =
            await response.json();

          console.log(
            'PROFILE DATA:',
            data,
          );

          setUser(data);
        } catch (error) {
          console.log(
            'Load profile error:',
            error,
          );

          Alert.alert(
            'Profile Error',
            'Cannot load your profile.',
          );
        } finally {
          setLoading(false);
        }
      },
      [navigation],
    );



  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [loadProfile]),
  );



  const getInitials =
    (): string => {
      const name =
        user?.fullName?.trim();

      if (!name) {
        return 'HM';
      }

      const parts =
        name.split(/\s+/);

      if (
        parts.length === 1
      ) {
        return parts[0]
          .substring(0, 2)
          .toUpperCase();
      }

      const first =
        parts[0][0];

      const last =
        parts[
        parts.length - 1
        ][0];

      return `${first}${last}`.toUpperCase();
    };



  const showComingSoon =
    (
      feature: string,
    ): void => {
      Alert.alert(
        feature,
        'This feature will be available soon.',
      );
    };

  const handleLogout =
    (): void => {
      Alert.alert(
        'Sign Out',
        'Are you sure you want to sign out?',
        [
          {
            text: 'Cancel',
            style: 'cancel',
          },

          {
            text: 'Sign Out',
            style:
              'destructive',

            onPress:
              async () => {
                try {
                  await clearAuth();

                  navigation.reset({
                    index: 0,

                    routes: [
                      {
                        name:
                          'Login',
                      },
                    ],
                  });
                } catch (error) {
                  console.log(
                    'Logout error:',
                    error,
                  );

                  Alert.alert(
                    'Logout failed',
                    'Please try again.',
                  );
                }
              },
          },
        ],
      );
    };


  if (loading) {
    return (
      <SafeAreaView
        style={
          styles.loadingContainer
        }
      >
        <ActivityIndicator
          size="large"
          color={GREEN}
        />
      </SafeAreaView>
    );
  }


  return (
    <SafeAreaView
      style={
        styles.container
      }
      edges={['top']}
    >
      <View
        style={
          styles.main
        }
      >
        <ScrollView
          showsVerticalScrollIndicator={
            false
          }
          contentContainerStyle={
            styles.scrollContent
          }
        >


          <View
            style={
              styles.profileTop
            }
          >
            <View
              style={
                styles.avatarWrapper
              }
            >
              <View
                style={
                  styles.avatar
                }
              >
                <Text
                  style={
                    styles.avatarText
                  }
                >
                  {getInitials()}
                </Text>
              </View>

              <Pressable
                style={
                  styles.editAvatar
                }
                onPress={() =>
                  navigation.navigate(
                    'PersonalInformation',
                  )
                }
              >
                <IconButton
                  icon="pencil"
                  size={13}
                  iconColor={GREEN}
                  style={
                    styles.noMargin
                  }
                />
              </Pressable>
            </View>

            <Text
              style={
                styles.name
              }
            >
              {user?.fullName ??
                'Happy Market User'}
            </Text>

            <Text
              style={
                styles.email
              }
            >
              {user?.email ??
                user?.phone ??
                'Happy Market Member'}
            </Text>
          </View>

          <Text
            style={
              styles.sectionLabel
            }
          >
            ACCOUNT SETTINGS
          </Text>

          <View
            style={
              styles.menuCard
            }
          >
            <MenuItem
              icon="account-outline"
              title="Personal Information"
              onPress={() =>
                navigation.navigate(
                  'PersonalInformation',
                )
              }
            />

            <Divider />

            <MenuItem
              icon="map-marker-outline"
              title="Addresses"
              onPress={() =>
                navigation.navigate(
                  'Addresses',
                )
              }
            />

            <Divider />

            <MenuItem
              icon="shield-outline"
              title="Security"
              onPress={() =>
                navigation.navigate(
                  'Security',
                )
              }
            />

            <Divider />

            <MenuItem
              icon="bell-outline"
              title="Notifications"
              onPress={() =>
                showComingSoon(
                  'Notifications',
                )
              }
            />
          </View>

          <Text
            style={[
              styles.sectionLabel,
              styles.activityLabel,
            ]}
          >
            ACTIVITY
          </Text>

          <View
            style={
              styles.menuCard
            }
          >
            <MenuItem
              icon="clipboard-text-outline"
              title="Order History"
              onPress={() =>
                navigation.navigate(
                  'Orders',
                )
              }
            />

            <Divider />

            <MenuItem
              icon="message-text-outline"
              title="My Reviews"
              onPress={() =>
                navigation.navigate(
                  'MyReviews',
                )
              }
            />
          </View>

          <Pressable
            style={
              styles.signOutButton
            }
            onPress={
              handleLogout
            }
          >
            <IconButton
              icon="logout"
              size={18}
              iconColor="#E53E3E"
              style={
                styles.noMargin
              }
            />

            <Text
              style={
                styles.signOutText
              }
            >
              Sign Out
            </Text>
          </Pressable>
        </ScrollView>
      </View>

      <BottomNavigation
        active="Profile"
      />
    </SafeAreaView>
  );
}


function MenuItem({
  icon,
  title,
  onPress,
}: {
  icon: string;

  title: string;

  onPress: () => void;
}) {
  return (
    <Pressable
      style={
        styles.menuItem
      }
      onPress={
        onPress
      }
    >
      <View
        style={
          styles.menuIconBox
        }
      >
        <IconButton
          icon={icon}
          size={18}
          iconColor={GREEN}
          style={
            styles.noMargin
          }
        />
      </View>

      <Text
        style={
          styles.menuTitle
        }
      >
        {title}
      </Text>

      <IconButton
        icon="chevron-right"
        size={18}
        iconColor="#AAB7AF"
        style={
          styles.noMargin
        }
      />
    </Pressable>
  );
}


function Divider() {
  return (
    <View
      style={
        styles.divider
      }
    />
  );
}



const styles =
  StyleSheet.create({
    container: {
      flex: 1,

      backgroundColor:
        BACKGROUND,
    },

    loadingContainer: {
      flex: 1,

      alignItems: 'center',

      justifyContent:
        'center',

      backgroundColor:
        BACKGROUND,
    },

    main: {
      flex: 1,
    },

    scrollContent: {
      paddingHorizontal: 20,

      paddingTop: 18,

      paddingBottom: 24,
    },

    noMargin: {
      margin: 0,
    },


    profileTop: {
      alignItems: 'center',

      marginBottom: 10,
    },

    avatarWrapper: {
      position: 'relative',
    },

    avatar: {
      width: 72,

      height: 72,

      borderRadius: 36,

      backgroundColor:
        GREEN,

      alignItems: 'center',

      justifyContent:
        'center',
    },

    avatarText: {
      color: '#FFFFFF',

      fontSize: 18,

      fontWeight: '500',
    },

    editAvatar: {
      position: 'absolute',

      right: -3,

      bottom: 1,

      width: 24,

      height: 24,

      borderRadius: 12,

      backgroundColor:
        '#FFFFFF',

      alignItems: 'center',

      justifyContent:
        'center',

      elevation: 2,

      shadowColor:
        '#000000',

      shadowOpacity: 0.08,

      shadowRadius: 3,

      shadowOffset: {
        width: 0,
        height: 1,
      },
    },

    name: {
      marginTop: 10,

      color: DARK,

      fontSize: 18,

      fontWeight: '800',
    },

    email: {
      marginTop: 3,

      color: GRAY,

      fontSize: 11,
    },


    sectionLabel: {
      marginTop: 24,

      marginBottom: 8,

      marginLeft: 2,

      color: '#5E6963',

      fontSize: 10,

      letterSpacing: 1.1,

      fontWeight: '500',
    },

    activityLabel: {
      marginTop: 14,
    },

    menuCard: {
      overflow: 'hidden',

      borderRadius: 13,

      backgroundColor:
        '#FFFFFF',

      elevation: 2,

      shadowColor:
        '#000000',

      shadowOpacity: 0.04,

      shadowRadius: 6,

      shadowOffset: {
        width: 0,
        height: 2,
      },
    },

    menuItem: {
      height: 54,

      paddingHorizontal: 10,

      flexDirection: 'row',

      alignItems: 'center',
    },

    menuIconBox: {
      width: 31,

      height: 31,

      borderRadius: 8,

      backgroundColor:
        '#E7F8F0',

      alignItems: 'center',

      justifyContent:
        'center',
    },

    menuTitle: {
      flex: 1,

      marginLeft: 12,

      color: DARK,

      fontSize: 12,

      fontWeight: '500',
    },

    divider: {
      height: 1,

      marginLeft: 53,

      backgroundColor:
        '#EEF2EF',
    },


    signOutButton: {
      height: 46,

      marginTop: 22,

      borderWidth: 1,

      borderColor:
        '#F2CACA',

      borderRadius: 12,

      backgroundColor:
        '#FFF7F7',

      flexDirection: 'row',

      alignItems: 'center',

      justifyContent:
        'center',
    },

    signOutText: {
      marginLeft: 6,

      color: '#E53E3E',

      fontSize: 12,

      fontWeight: '500',
    },
  });