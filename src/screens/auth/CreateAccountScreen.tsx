import React, { useState } from 'react';

import {
    Alert,
    KeyboardAvoidingView,
    Platform,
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
    Checkbox,
    Icon,
} from 'react-native-paper';

import {
    ApiError,
    OtpPurpose,
    sendOtp,
} from '../../services/api';

const GREEN = '#008A57';
const SUCCESS = '#16A36A';
const ERROR = '#E53935';
const DARK = '#142735';
const BORDER = '#CFD9D2';
const PLACEHOLDER = '#BCC8C1';

type FormErrors = {
    fullName: string;
    phone: string;
    password: string;
    confirmPassword: string;
    terms: string;
};

export default function CreateAccountScreen({
    navigation,
}: any) {
    const [fullName, setFullName] =
        useState('');

    const [phone, setPhone] =
        useState('');

    const [password, setPassword] =
        useState('');

    const [
        confirmPassword,
        setConfirmPassword,
    ] = useState('');

    const [
        showPassword,
        setShowPassword,
    ] = useState(false);

    const [
        showConfirmPassword,
        setShowConfirmPassword,
    ] = useState(false);

    const [acceptedTerms, setAcceptedTerms] =
        useState(false);

    const [loading, setLoading] =
        useState(false);

    const [errors, setErrors] =
        useState<FormErrors>({
            fullName: '',
            phone: '',
            password: '',
            confirmPassword: '',
            terms: '',
        });


    const isFullNameValid =
        fullName.trim().length >= 2;

    const isPhoneValid = () => {
        const value = phone.trim();

        return (
            value.length >= 8 &&
            value.length <= 15 &&
            /^[0-9+][0-9\s-]*$/.test(value)
        );
    };

    const isPasswordValid =
        password.length >= 6;

    const isConfirmPasswordValid =
        confirmPassword.length > 0 &&
        confirmPassword === password;

    const validateForm = (): boolean => {
        const newErrors: FormErrors = {
            fullName: '',
            phone: '',
            password: '',
            confirmPassword: '',
            terms: '',
        };

        const name = fullName.trim();
        const phoneNumber = phone.trim();

        if (!name) {
            newErrors.fullName =
                'Full name is required.';
        } else if (name.length < 2) {
            newErrors.fullName =
                'Full name is too short.';
        } else if (name.length > 100) {
            newErrors.fullName =
                'Full name cannot exceed 100 characters.';
        }

        if (!phoneNumber) {
            newErrors.phone =
                'Phone number is required.';
        } else if (
            phoneNumber.length < 8
        ) {
            newErrors.phone =
                'Phone number is too short.';
        } else if (
            phoneNumber.length > 15
        ) {
            newErrors.phone =
                'Phone number cannot exceed 15 characters.';
        } else if (
            !/^[0-9+][0-9\s-]*$/.test(
                phoneNumber,
            )
        ) {
            newErrors.phone =
                'Invalid phone number.';
        }

        if (!password) {
            newErrors.password =
                'Password is required.';
        } else if (password.length < 6) {
            newErrors.password =
                'Password must be at least 6 characters.';
        }

        if (!confirmPassword) {
            newErrors.confirmPassword =
                'Please confirm your password.';
        } else if (
            password !== confirmPassword
        ) {
            newErrors.confirmPassword =
                'Passwords do not match.';
        }

        if (!acceptedTerms) {
            newErrors.terms =
                'Please accept the Terms of Service and Privacy Policy.';
        }

        setErrors(newErrors);

        return !Object.values(
            newErrors,
        ).some(value => value !== '');
    };



    const handleRegister = async () => {
        if (!validateForm()) {
            return;
        }

        try {
            setLoading(true);

            // Bước 1: gửi OTP đăng ký. Tài khoản chỉ được tạo
            // ở VerifyOtpScreen sau khi xác thực mã thành công.
            await sendOtp(
                phone.trim(),
                OtpPurpose.Register,
            );

            navigation.navigate(
                'VerifyOtp',
                {
                    phone: phone.trim(),
                    purpose: 'register',
                    fullName: fullName.trim(),
                    password,
                },
            );
        } catch (error) {
            // 429: OTP vừa được gửi gần đây -> vẫn cho nhập mã
            if (
                error instanceof ApiError &&
                error.status === 429
            ) {
                navigation.navigate(
                    'VerifyOtp',
                    {
                        phone: phone.trim(),
                        purpose: 'register',
                        fullName: fullName.trim(),
                        password,
                        retryAfterSeconds:
                            error.retryAfterSeconds,
                    },
                );
                return;
            }

            const message =
                error instanceof Error
                    ? error.message
                    : 'Unable to create account.';

            Alert.alert(
                'Register failed',
                message,
            );
        } finally {
            setLoading(false);
        }
    };

   

    return (
        <SafeAreaView style={styles.container}>
            <KeyboardAvoidingView
                style={styles.flex}
                behavior={
                    Platform.OS === 'ios'
                        ? 'padding'
                        : undefined
                }>
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={
                        styles.scrollContent
                    }>

                    {/* LOGO */}

                    <Text style={styles.logo}>
                        Happy Market
                    </Text>

                    {/* TABS */}

                    <View style={styles.tabContainer}>
                        <Pressable
                            style={styles.tab}
                            onPress={() =>
                                navigation.navigate('Login')
                            }>
                            <Text style={styles.tabText}>
                                Sign In
                            </Text>
                        </Pressable>

                        <View
                            style={[
                                styles.tab,
                                styles.activeTab,
                            ]}>
                            <Text
                                style={[
                                    styles.tabText,
                                    styles.activeTabText,
                                ]}>
                                Register
                            </Text>
                        </View>
                    </View>

                    {/* TITLE */}

                    <Text style={styles.title}>
                        Create account
                    </Text>

                    <Text style={styles.subtitle}>
                        Join Happy Market — it's free!
                    </Text>

                    {/* FULL NAME */}

                    <Text style={styles.label}>
                        Full Name
                    </Text>

                    <View
                        style={[
                            styles.inputBox,
                            errors.fullName
                                ? styles.inputError
                                : isFullNameValid
                                    ? styles.inputSuccess
                                    : null,
                        ]}>
                        <Icon
                            source="account-outline"
                            size={20}
                            color={
                                errors.fullName
                                    ? ERROR
                                    : '#61736A'
                            }
                        />

                        <TextInput
                            style={styles.input}
                            placeholder="Full name"
                            placeholderTextColor={
                                PLACEHOLDER
                            }
                            value={fullName}
                            maxLength={100}
                            autoCapitalize="words"
                            onChangeText={value => {
                                setFullName(value);

                                setErrors(previous => ({
                                    ...previous,
                                    fullName: '',
                                }));
                            }}
                        />

                        {!errors.fullName &&
                            isFullNameValid && (
                                <Icon
                                    source="check-circle"
                                    size={20}
                                    color={SUCCESS}
                                />
                            )}
                    </View>

                    {errors.fullName ? (
                        <Text style={styles.errorText}>
                            {errors.fullName}
                        </Text>
                    ) : null}

                    {/* PHONE */}

                    <Text style={styles.label}>
                        Phone Number
                    </Text>

                    <View
                        style={[
                            styles.inputBox,
                            errors.phone
                                ? styles.inputError
                                : isPhoneValid()
                                    ? styles.inputSuccess
                                    : null,
                        ]}>
                        <Icon
                            source="phone-outline"
                            size={20}
                            color={
                                errors.phone
                                    ? ERROR
                                    : '#61736A'
                            }
                        />

                        <TextInput
                            style={styles.input}
                            placeholder="0912345678"
                            placeholderTextColor={
                                PLACEHOLDER
                            }
                            keyboardType="phone-pad"
                            value={phone}
                            maxLength={15}
                            onChangeText={value => {
                                setPhone(value);

                                setErrors(previous => ({
                                    ...previous,
                                    phone: '',
                                }));
                            }}
                        />

                        {!errors.phone &&
                            isPhoneValid() && (
                                <Icon
                                    source="check-circle"
                                    size={20}
                                    color={SUCCESS}
                                />
                            )}
                    </View>

                    {errors.phone ? (
                        <Text style={styles.errorText}>
                            {errors.phone}
                        </Text>
                    ) : null}

                    {/* PASSWORD */}

                    <Text style={styles.label}>
                        Password
                    </Text>

                    <View
                        style={[
                            styles.inputBox,
                            errors.password
                                ? styles.inputError
                                : isPasswordValid
                                    ? styles.inputSuccess
                                    : null,
                        ]}>
                        <Icon
                            source="lock-outline"
                            size={20}
                            color={
                                errors.password
                                    ? ERROR
                                    : '#61736A'
                            }
                        />

                        <TextInput
                            style={styles.input}
                            placeholder="••••••••"
                            placeholderTextColor={
                                PLACEHOLDER
                            }
                            secureTextEntry={
                                !showPassword
                            }
                            autoCapitalize="none"
                            value={password}
                            onChangeText={value => {
                                setPassword(value);

                                setErrors(previous => ({
                                    ...previous,
                                    password: '',

                                    confirmPassword:
                                        confirmPassword.length >
                                            0 &&
                                            confirmPassword !== value
                                            ? 'Passwords do not match.'
                                            : '',
                                }));
                            }}
                        />

                        <Pressable
                            hitSlop={10}
                            onPress={() =>
                                setShowPassword(
                                    previous => !previous,
                                )
                            }>
                            <Icon
                                source={
                                    showPassword
                                        ? 'eye-off-outline'
                                        : 'eye-outline'
                                }
                                size={20}
                                color="#61736A"
                            />
                        </Pressable>
                    </View>

                    {errors.password ? (
                        <Text style={styles.errorText}>
                            {errors.password}
                        </Text>
                    ) : (
                        <Text style={styles.helperText}>
                            Minimum 6 characters
                        </Text>
                    )}

                    {/* CONFIRM PASSWORD */}

                    <Text style={styles.label}>
                        Confirm Password
                    </Text>

                    <View
                        style={[
                            styles.inputBox,

                            errors.confirmPassword
                                ? styles.inputError
                                : isConfirmPasswordValid
                                    ? styles.inputSuccess
                                    : null,
                        ]}>
                        <Icon
                            source="shield-check-outline"
                            size={20}
                            color={
                                errors.confirmPassword
                                    ? ERROR
                                    : '#61736A'
                            }
                        />

                        <TextInput
                            style={styles.input}
                            placeholder="••••••••"
                            placeholderTextColor={
                                PLACEHOLDER
                            }
                            secureTextEntry={
                                !showConfirmPassword
                            }
                            autoCapitalize="none"
                            value={confirmPassword}
                            onChangeText={value => {
                                setConfirmPassword(value);

                                setErrors(previous => ({
                                    ...previous,

                                    confirmPassword:
                                        value.length > 0 &&
                                            value !== password
                                            ? 'Passwords do not match.'
                                            : '',
                                }));
                            }}
                        />

                        {isConfirmPasswordValid &&
                            !errors.confirmPassword ? (
                            <Icon
                                source="check-circle"
                                size={20}
                                color={SUCCESS}
                            />
                        ) : (
                            <Pressable
                                hitSlop={10}
                                onPress={() =>
                                    setShowConfirmPassword(
                                        previous =>
                                            !previous,
                                    )
                                }>
                                <Icon
                                    source={
                                        showConfirmPassword
                                            ? 'eye-off-outline'
                                            : 'eye-outline'
                                    }
                                    size={20}
                                    color="#61736A"
                                />
                            </Pressable>
                        )}
                    </View>

                    {errors.confirmPassword ? (
                        <Text style={styles.errorText}>
                            {errors.confirmPassword}
                        </Text>
                    ) : null}

                    {/* TERMS */}

                    <Pressable
                        style={styles.termsRow}
                        onPress={() => {
                            const value =
                                !acceptedTerms;

                            setAcceptedTerms(value);

                            if (value) {
                                setErrors(previous => ({
                                    ...previous,
                                    terms: '',
                                }));
                            }
                        }}>
                        <View style={styles.checkboxWrapper}>
                            <Checkbox
                                status={
                                    acceptedTerms
                                        ? 'checked'
                                        : 'unchecked'
                                }
                                color={GREEN}
                                uncheckedColor="#AAB6AF"
                                onPress={() => {
                                    const value =
                                        !acceptedTerms;

                                    setAcceptedTerms(value);

                                    if (value) {
                                        setErrors(previous => ({
                                            ...previous,
                                            terms: '',
                                        }));
                                    }
                                }}
                            />
                        </View>

                        <Text style={styles.terms}>
                            By creating an account, you
                            agree to Happy Market&apos;s{' '}
                            <Text style={styles.link}>
                                Terms of Service
                            </Text>{' '}
                            and{' '}
                            <Text style={styles.link}>
                                Privacy Policy
                            </Text>
                            .
                        </Text>
                    </Pressable>

                    {errors.terms ? (
                        <Text
                            style={styles.termsError}>
                            {errors.terms}
                        </Text>
                    ) : null}

                    {/* CREATE ACCOUNT */}

                    <Pressable
                        disabled={loading}
                        onPress={handleRegister}
                        style={({ pressed }) => [
                            styles.createButton,

                            pressed &&
                            styles.buttonPressed,

                            loading &&
                            styles.disabledButton,
                        ]}>
                        <Text
                            style={
                                styles.createButtonText
                            }>
                            {loading
                                ? 'Creating...'
                                : 'Create Account'}
                        </Text>
                    </Pressable>

                    {/* LOGIN */}

                    <View style={styles.signInRow}>
                        <Text style={styles.bottomText}>
                            Already have an account?{' '}
                        </Text>

                        <Pressable
                            onPress={() =>
                                navigation.navigate('Login')
                            }>
                            <Text style={styles.signIn}>
                                Sign in
                            </Text>
                        </Pressable>
                    </View>

                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}


const styles = StyleSheet.create({
    flex: {
        flex: 1,
    },
    container: {
        flex: 1,
        backgroundColor: '#F9FAFF',
    },
    scrollContent: {
        flexGrow: 1,
        paddingHorizontal: 22,
        paddingTop: 14,
        paddingBottom: 30,
    },

    logo: {
        textAlign: 'center',
        color: '#007C4C',
        fontSize: 22,
        fontWeight: '700',
        marginBottom: 20,
    },


    tabContainer: {
        width: 190,
        height: 36,
        alignSelf: 'center',
        flexDirection: 'row',
        backgroundColor: '#E5F2FF',
        borderRadius: 20,
        padding: 3,
        marginBottom: 24,
    },

    tab: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 18,
    },

    activeTab: {
        backgroundColor: '#FFFFFF',
        elevation: 2,

        shadowColor: '#000',
        shadowOpacity: 0.06,
        shadowRadius: 3,
        shadowOffset: {
            width: 0,
            height: 1,
        },
    },

    tabText: {
        color: '#35443D',
        fontSize: 13,
        fontWeight: '500',
    },

    activeTabText: {
        color: GREEN,
        fontWeight: '700',
    },

   

    title: {
        color: DARK,
        fontSize: 28,
        fontWeight: '700',
        marginBottom: 7,
    },

    subtitle: {
        color: '#69746F',
        fontSize: 14,
        marginBottom: 25,
    },

   

    label: {
        color: '#46534D',
        fontSize: 13,
        fontWeight: '500',
        marginLeft: 2,
        marginBottom: 7,
    },

    inputBox: {
        height: 52,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 13,

        backgroundColor: '#FBFDFC',

        borderWidth: 1,
        borderColor: BORDER,

        borderRadius: 10,

        marginBottom: 17,
    },

    input: {
        flex: 1,
        height: '100%',
        paddingVertical: 0,
        marginLeft: 11,
        color: DARK,
        fontSize: 15,
    },

    inputError: {
        borderColor: ERROR,
        borderWidth: 1.3,
    },

    inputSuccess: {
        borderColor: SUCCESS,
        borderWidth: 1.2,
    },

    errorText: {
        color: ERROR,
        fontSize: 11,
        marginTop: -11,
        marginBottom: 12,
        marginLeft: 3,
    },

    helperText: {
        color: '#89958F',
        fontSize: 11,
        marginTop: -11,
        marginBottom: 12,
        marginLeft: 3,
    },

  

    termsRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginTop: 2,
        marginBottom: 14,
    },

    checkboxWrapper: {
        width: 32,
        height: 32,
        marginLeft: -8,
        marginTop: -7,
        marginRight: 5,
    },

    terms: {
        flex: 1,
        color: '#69746F',
        fontSize: 12,
        lineHeight: 18,
    },

    link: {
        color: GREEN,
        fontWeight: '600',
        textDecorationLine: 'underline',
    },

    termsError: {
        color: ERROR,
        fontSize: 11,
        marginTop: -8,
        marginBottom: 14,
        marginLeft: 3,
    },


    createButton: {
        height: 52,
        backgroundColor: GREEN,
        borderRadius: 10,

        alignItems: 'center',
        justifyContent: 'center',

        elevation: 2,

        shadowColor: '#000',
        shadowOpacity: 0.1,
        shadowRadius: 4,
        shadowOffset: {
            width: 0,
            height: 2,
        },
    },

    createButtonText: {
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: '700',
    },

    buttonPressed: {
        opacity: 0.88,
    },

    disabledButton: {
        opacity: 0.6,
    },

    

    signInRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 24,
    },

    bottomText: {
        color: '#727D77',
        fontSize: 13,
    },

    signIn: {
        color: GREEN,
        fontSize: 13,
        fontWeight: '700',
    },
});