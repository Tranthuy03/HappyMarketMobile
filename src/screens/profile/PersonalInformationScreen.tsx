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
  TextInput,
  View,
} from 'react-native';

import {
  SafeAreaView,
} from 'react-native-safe-area-context';

import {
  Icon,
} from 'react-native-paper';

import {
  useFocusEffect,
} from '@react-navigation/native';

import {
  getUserByIdApi,
  UPDATE_MY_INFO_API,
} from '../../services/api';

import {
  clearAuth,
  getToken,
  getUserId,
} from '../../storage/authStorage';

import type {
  UserProfile,
} from '../../models/UserProfile';

const GREEN = '#008A57';
const DARK = '#142735';
const BORDER = '#D5DDD7';
const ERROR = '#E53935';


type FormErrors = {
  firstName: string;
  lastName: string;
  email: string;
};

export default function PersonalInformationScreen({
  navigation,
}: any) {
  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    saving,
    setSaving,
  ] = useState(false);

  const [
    firstName,
    setFirstName,
  ] = useState('');

  const [
    lastName,
    setLastName,
  ] = useState('');

  const [
    phone,
    setPhone,
  ] = useState('');

  const [
    email,
    setEmail,
  ] = useState('');

  const [
    gender,
    setGender,
  ] = useState('');

  const [
    showGender,
    setShowGender,
  ] = useState(false);

  const [
    isEditing,
    setIsEditing,
  ] = useState(false);

  const [
    errors,
    setErrors,
  ] = useState<FormErrors>({
    firstName: '',
    lastName: '',
    email: '',
  });

  const applyFullName = (
    fullName: string | null,
  ): void => {
    const value =
      fullName?.trim() ?? '';

    if (!value) {
      setFirstName('');
      setLastName('');
      return;
    }

    const parts =
      value.split(/\s+/);

    if (parts.length === 1) {
      setFirstName(
        parts[0],
      );

      setLastName('');

      return;
    }

    setFirstName(
      parts
        .slice(
          0,
          parts.length - 1,
        )
        .join(' '),
    );

    setLastName(
      parts[
      parts.length - 1
      ],
    );
  };

  const loadUser =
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

            throw new Error(
              message ||
              'Cannot load personal information.',
            );
          }

          const data:
            UserProfile =
            await response.json();
          applyFullName(
            data.fullName,
          );
          setPhone(
            data.phone ?? '',
          );
          setEmail(
            data.email ?? '',
          );
          setGender(
            data.gender ?? '',
          );
        } catch (error) {
          console.log(
            'Load user error:',
            error,
          );
          Alert.alert(
            'Error',
            'Cannot load personal information.',
          );
        } finally {
          setLoading(false);
        }
      },
      [navigation],
    );

  useFocusEffect(
    useCallback(() => {
      loadUser();
    }, [loadUser]),
  );

  const validateForm =
    (): boolean => {
      const newErrors:
        FormErrors = {
        firstName: '',
        lastName: '',
        email: '',
      };

      const first =
        firstName.trim();

      const last =
        lastName.trim();

      const emailValue =
        email.trim();

      if (!first) {
        newErrors.firstName =
          'First name is required.';
      }

      if (!last) {
        newErrors.lastName =
          'Last name is required.';
      }

      if (
        emailValue &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
          emailValue,
        )
      ) {
        newErrors.email =
          'Invalid email address.';
      }

      setErrors(
        newErrors,
      );

      return !Object.values(
        newErrors,
      ).some(
        error =>
          error !== '',
      );
    };

  const handleEdit =
    (): void => {
      setIsEditing(
        true,
      );

      setErrors({
        firstName: '',
        lastName: '',
        email: '',
      });
    };

  const handleCancel =
    async (): Promise<void> => {
      setIsEditing(
        false,
      );

      setShowGender(
        false,
      );

      setErrors({
        firstName: '',
        lastName: '',
        email: '',
      });

      await loadUser();
    };

  const handleSave =
    async (): Promise<void> => {
      if (
        !validateForm()
      ) {
        return;
      }

      try {
        setSaving(true);

        const token =
          await getToken();

        if (!token) {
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

        const fullName =
          `${firstName.trim()} ${lastName.trim()}`
            .trim();

        const response =
          await fetch(
            UPDATE_MY_INFO_API,
            {
              method: 'PUT',

              headers: {
                Accept:
                  'application/json',

                'Content-Type':
                  'application/json',

                Authorization:
                  `Bearer ${token}`,
              },

              body:
                JSON.stringify({
                  fullName,

                  gender:
                    gender.trim() ||
                    null,

                  email:
                    email.trim() ||
                    null,
                }),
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

          throw new Error(
            message ||
            'Cannot update information.',
          );
        }

        setIsEditing(
          false,
        );

        setShowGender(
          false,
        );

        setErrors({
          firstName: '',
          lastName: '',
          email: '',
        });

        await loadUser();

        Alert.alert(
          'Success',
          'Personal information updated successfully.',
        );
      } catch (error) {
        console.log(
          'Update information error:',
          error,
        );

        Alert.alert(
          'Update failed',

          error instanceof Error
            ? error.message
            : 'Please try again.',
        );
      } finally {
        setSaving(false);
      }
    };

  const initials =
    `${firstName.charAt(0)}${lastName.charAt(0)}`
      .toUpperCase() ||
    'HM';

  if (loading) {
    return (
      <SafeAreaView
        style={
          styles.loading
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
    >
      <ScrollView
        showsVerticalScrollIndicator={
          false
        }
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={
          styles.scrollContent
        }
      >
        <View
          style={
            styles.header
          }
        >
          <Pressable
            style={
              styles.headerSide
            }
            hitSlop={10}
            onPress={() =>
              navigation.goBack()
            }
          >
            <Icon
              source="arrow-left"
              size={22}
              color={DARK}
            />
          </Pressable>

          <Text
            style={
              styles.headerTitle
            }
          >
            Personal Information
          </Text>

          {isEditing ? (
            <Pressable
              style={
                styles.editButton
              }
              disabled={
                saving
              }
              onPress={
                handleCancel
              }
            >
              <Text
                style={
                  styles.cancelHeaderText
                }
              >
                Cancel
              </Text>
            </Pressable>
          ) : (
            <Pressable
              style={
                styles.editButton
              }
              onPress={
                handleEdit
              }
            >
              <Icon
                source="pencil-outline"
                size={16}
                color={GREEN}
              />

              <Text
                style={
                  styles.editText
                }
              >
                Edit
              </Text>
            </Pressable>
          )}
        </View>

        <View
          style={
            styles.avatarSection
          }
        >
          <View
            style={
              styles.avatar
            }
          >
            <Text
              style={
                styles.avatarInitials
              }
            >
              {initials}
            </Text>
          </View>

          <Text
            style={
              styles.avatarText
            }
          >
            Profile Photo
          </Text>
        </View>

        <Text
          style={
            styles.label
          }
        >
          First Name
        </Text>

        <View
          style={[
            styles.inputBox,

            !isEditing &&
            styles.readOnlyBox,

            !!errors.firstName &&
            styles.inputError,
          ]}
        >
          <Icon
            source="account-outline"
            size={19}
            color={
              errors.firstName
                ? ERROR
                : GREEN
            }
          />

          <TextInput
            style={[
              styles.input,

              !isEditing &&
              styles.readOnlyText,
            ]}
            value={
              firstName
            }
            editable={
              isEditing &&
              !saving
            }
            placeholder="First name"
            placeholderTextColor="#BBC5BF"
            autoCapitalize="words"
            onChangeText={
              value => {
                setFirstName(
                  value,
                );

                setErrors(
                  previous => ({
                    ...previous,

                    firstName: '',
                  }),
                );
              }
            }
          />
        </View>

        {errors.firstName ? (
          <Text
            style={
              styles.errorText
            }
          >
            {
              errors.firstName
            }
          </Text>
        ) : null}

        <Text
          style={
            styles.label
          }
        >
          Last Name
        </Text>

        <View
          style={[
            styles.inputBox,

            !isEditing &&
            styles.readOnlyBox,

            !!errors.lastName &&
            styles.inputError,
          ]}
        >
          <Icon
            source="badge-account-outline"
            size={19}
            color={
              errors.lastName
                ? ERROR
                : GREEN
            }
          />

          <TextInput
            style={[
              styles.input,

              !isEditing &&
              styles.readOnlyText,
            ]}
            value={
              lastName
            }
            editable={
              isEditing &&
              !saving
            }
            placeholder="Last name"
            placeholderTextColor="#BBC5BF"
            autoCapitalize="words"
            onChangeText={
              value => {
                setLastName(
                  value,
                );

                setErrors(
                  previous => ({
                    ...previous,

                    lastName: '',
                  }),
                );
              }
            }
          />
        </View>

        {errors.lastName ? (
          <Text
            style={
              styles.errorText
            }
          >
            {
              errors.lastName
            }
          </Text>
        ) : null}

        <Text
          style={
            styles.label
          }
        >
          Phone Number
        </Text>

        <View
          style={[
            styles.inputBox,
            styles.readOnlyBox,
          ]}
        >
          <Icon
            source="phone-outline"
            size={19}
            color="#8A9890"
          />

          <TextInput
            style={[
              styles.input,
              styles.readOnlyText,
            ]}
            value={phone}
            editable={false}
            placeholder=""
            placeholderTextColor="#BBC5BF"
            keyboardType="phone-pad"
          />

          <Icon
            source="lock-outline"
            size={16}
            color="#9BA69F"
          />
        </View>

        <Text
          style={
            styles.helperText
          }
        >
          Phone number cannot be changed here.
        </Text>

        <Text
          style={
            styles.label
          }
        >
          Email Address
        </Text>

        <View
          style={[
            styles.inputBox,

            !isEditing &&
            styles.readOnlyBox,

            !!errors.email &&
            styles.inputError,
          ]}
        >
          <Icon
            source="email-outline"
            size={19}
            color={
              errors.email
                ? ERROR
                : GREEN
            }
          />

          <TextInput
            style={[
              styles.input,

              !isEditing &&
              styles.readOnlyText,
            ]}
            value={email}
            editable={
              isEditing &&
              !saving
            }
            placeholder=""
            placeholderTextColor="#BBC5BF"
            keyboardType="email-address"
            autoCapitalize="none"
            onChangeText={
              value => {
                setEmail(
                  value,
                );

                setErrors(
                  previous => ({
                    ...previous,

                    email: '',
                  }),
                );
              }
            }
          />
        </View>

        {errors.email ? (
          <Text
            style={
              styles.errorText
            }
          >
            {errors.email}
          </Text>
        ) : null}

        <Text
          style={
            styles.label
          }
        >
          Gender
        </Text>

        <Pressable
          disabled={
            !isEditing ||
            saving
          }
          style={[
            styles.inputBox,

            !isEditing &&
            styles.readOnlyBox,
          ]}
          onPress={() =>
            setShowGender(
              previous =>
                !previous,
            )
          }
        >
          <Icon
            source="human-male-female"
            size={19}
            color={
              isEditing
                ? GREEN
                : '#8A9890'
            }
          />

          <Text
            style={[
              styles.genderText,

              !isEditing &&
              styles.readOnlyText,
            ]}
          >
            {gender}
          </Text>

          {isEditing ? (
            <Icon
              source={
                showGender
                  ? 'chevron-up'
                  : 'chevron-down'
              }
              size={20}
              color="#69746F"
            />
          ) : null}
        </Pressable>

        {isEditing &&
          showGender ? (
          <View
            style={
              styles.genderDropdown
            }
          >
            {[
              'Male',
              'Female',
              'Other',
            ].map(
              item => (
                <Pressable
                  key={item}
                  style={
                    styles.genderOption
                  }
                  onPress={() => {
                    setGender(
                      item,
                    );

                    setShowGender(
                      false,
                    );
                  }}
                >
                  <Text
                    style={[
                      styles.genderOptionText,

                      gender ===
                      item &&
                      styles.genderSelected,
                    ]}
                  >
                    {item}
                  </Text>

                  {gender ===
                    item ? (
                    <Icon
                      source="check"
                      size={18}
                      color={GREEN}
                    />
                  ) : null}
                </Pressable>
              ),
            )}
          </View>
        ) : null}

        {isEditing ? (
          <Pressable
            disabled={
              saving
            }
            onPress={
              handleSave
            }
            style={({
              pressed,
            }) => [
                styles.saveButton,

                pressed &&
                !saving &&
                styles.buttonPressed,

                saving &&
                styles.saveButtonDisabled,
              ]}
          >
            {saving ? (
              <ActivityIndicator
                size="small"
                color="#FFFFFF"
              />
            ) : (
              <Text
                style={
                  styles.saveButtonText
                }
              >
                Save Changes
              </Text>
            )}
          </Pressable>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles =
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor:
        '#ffffff',
    },

    loading: {
      flex: 1,
      alignItems: 'center',
      justifyContent:
        'center',
      backgroundColor:
        '#F9FAFF',
    },

    scrollContent: {
      paddingHorizontal: 20,
      paddingBottom: 30,
    },

    header: {
      height: 56,
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 10,
    },

    headerSide: {
      width: 64,
      height: 40,
      justifyContent:
        'center',
    },

    headerTitle: {
      flex: 1,
      textAlign: 'center',
      color: '#087A4B',
      fontSize: 18,
      fontWeight: '700',
    },

    editButton: {
      width: 64,
      height: 40,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent:
        'flex-end',
      gap: 4,
    },

    editText: {
      color: GREEN,
      fontSize: 13,
      fontWeight: '600',
    },

    cancelHeaderText: {
      color: ERROR,
      fontSize: 12,
      fontWeight: '600',
    },

    avatarSection: {
      alignItems: 'center',
      marginBottom: 24,
    },

    avatar: {
      width: 76,
      height: 76,
      borderRadius: 38,
      borderWidth: 2,
      borderColor:
        '#45D88B',
      backgroundColor:
        GREEN,
      alignItems: 'center',
      justifyContent:
        'center',
    },

    avatarInitials: {
      color: '#FFFFFF',
      fontSize: 20,
      fontWeight: '700',
    },

    avatarText: {
      marginTop: 10,
      color: '#4F5D57',
      fontSize: 12,
      fontWeight: '500',
    },

    label: {
      color: '#46534D',
      fontSize: 12,
      fontWeight: '500',
      marginLeft: 2,
      marginBottom: 6,
    },

    inputBox: {
      height: 48,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 11,
      backgroundColor:
        '#FFFFFF',
      borderWidth: 1,
      borderColor:
        BORDER,
      borderRadius: 9,
      marginBottom: 14,
    },

    input: {
      flex: 1,
      height: '100%',
      paddingVertical: 0,
      marginLeft: 10,
      color: DARK,
      fontSize: 13,
    },

    readOnlyBox: {
      backgroundColor:
        '#F5F7F6',
    },

    readOnlyText: {
      color: '#606C66',
    },

    helperText: {
      marginTop: -8,
      marginBottom: 14,
      marginLeft: 3,
      color: '#8A9690',
      fontSize: 10,
    },

    inputError: {
      borderColor:
        ERROR,
      borderWidth: 1.3,
    },

    errorText: {
      color: ERROR,
      fontSize: 11,
      marginTop: -8,
      marginBottom: 10,
      marginLeft: 3,
    },

    genderText: {
      flex: 1,
      marginLeft: 10,
      color: DARK,
      fontSize: 13,
    },

    genderDropdown: {
      marginTop: -8,
      marginBottom: 14,
      backgroundColor:
        '#FFFFFF',
      borderWidth: 1,
      borderColor:
        BORDER,
      borderRadius: 9,
      overflow: 'hidden',
      elevation: 3,
      shadowColor:
        '#000000',
      shadowOpacity: 0.06,
      shadowRadius: 4,
      shadowOffset: {
        width: 0,
        height: 2,
      },
    },

    genderOption: {
      height: 44,
      paddingHorizontal: 14,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent:
        'space-between',
      borderBottomWidth:
        StyleSheet.hairlineWidth,
      borderBottomColor:
        '#EEEEEE',
    },

    genderOptionText: {
      color: DARK,
      fontSize: 13,
    },

    genderSelected: {
      color: GREEN,
      fontWeight: '600',
    },

    saveButton: {
      height: 48,
      marginTop: 7,
      backgroundColor:
        GREEN,
      borderRadius: 9,
      alignItems: 'center',
      justifyContent:
        'center',
      elevation: 2,
      shadowColor:
        '#000000',
      shadowOpacity: 0.08,
      shadowRadius: 4,
      shadowOffset: {
        width: 0,
        height: 2,
      },
    },

    saveButtonDisabled: {
      opacity: 0.6,
    },

    saveButtonText: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '700',
    },

    buttonPressed: {
      opacity: 0.88,
    },
  });