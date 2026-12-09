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
    Icon,
} from 'react-native-paper';

import {
    ApiError,
    resetPassword,
} from '../../services/api';

const GREEN = '#008A57';
const SUCCESS = '#16A36A';
const ERROR = '#E53935';
const DARK = '#142735';
const BORDER = '#CFD9D2';
const PLACEHOLDER = '#BCC8C1';

type FormErrors = {
    password: string;
    confirmPassword: string;
};

const EMPTY_ERRORS: FormErrors = {
    password: '',
    confirmPassword: '',
};

export default function ResetPasswordScreen({
    navigation,
    route,
}: any) {
    const phone: string =
        route?.params?.phone ?? '';

    const verificationToken: string =
        route?.params?.verificationToken ?? '';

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

    const [loading, setLoading] =
        useState(false);

    const [errors, setErrors] =
        useState<FormErrors>(EMPTY_ERRORS);

    const isPasswordValid =
        password.length >= 6;

    const isConfirmPasswordValid =
        confirmPassword.length > 0 &&
        confirmPassword === password;

    const validateForm = (): boolean => {
        const newErrors: FormErrors = {
            ...EMPTY_ERRORS,
        };

        if (!password) {
            newErrors.password =
                'New password is required.';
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

        setErrors(newErrors);

        return !Object.values(
            newErrors,
        ).some(value => value !== '');
    };

    const handleReset = async () => {
        if (!validateForm()) {
            return;
        }

        try {
            setLoading(true);

            await resetPassword({
                phone,
                newPassword: password,
                confirmNewPassword: confirmPassword,
                verificationToken,
            });

            navigation.reset({
                index: 0,
                routes: [
                    {
                        name: 'PasswordResetSuccess',
                    },
                ],
            });
        } catch (err) {
            const message =
                err instanceof Error
                    ? err.message
                    : 'Network request failed.';

            // Token OTP hết hạn -> quay lại bước nhập SĐT
            if (
                err instanceof ApiError &&
                err.status === 400 &&
                message.includes('OTP')
            ) {
                Alert.alert(
                    'Session expired',
                    message,
                    [
                        {
                            text: 'OK',
                            onPress: () =>
                                navigation.replace(
                                    'ForgotPassword',
                                ),
                        },
                    ],
                );
                return;
            }

            Alert.alert(
                'Reset failed',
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

                    {/* HEADER */}

                    <View style={styles.header}>
                        <Pressable
                            hitSlop={10}
                            onPress={() =>
                                navigation.goBack()
                            }
                            style={styles.backButton}>
                            <Icon
                                source="arrow-left"
                                size={22}
                                color={DARK}
                            />
                        </Pressable>

                        <Text style={styles.logo}>
                            Happy Market
                        </Text>

                        <View style={styles.backButton} />
                    </View>

                    {/* ICON */}

                    <View style={styles.iconCircle}>
                        <Icon
                            source="lock-reset"
                            size={44}
                            color={GREEN}
                        />
                    </View>

                    {/* TITLE */}

                    <Text style={styles.title}>
                        Create new password
                    </Text>

                    <Text style={styles.subtitle}>
                        Your new password must be different
                        from previously used passwords.
                    </Text>

                    {/* NEW PASSWORD */}

                    <Text style={styles.label}>
                        New Password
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
                            autoFocus
                            value={password}
                            onChangeText={value => {
                                setPassword(value);

                                setErrors(previous => ({
                                    ...previous,
                                    password: '',
                                    confirmPassword:
                                        confirmPassword.length > 0 &&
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
                        Confirm New Password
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
                            onSubmitEditing={handleReset}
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
                                        previous => !previous,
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

                    {/* RESET */}

                    <Pressable
                        disabled={loading}
                        onPress={handleReset}
                        style={({ pressed }) => [
                            styles.primaryButton,
                            pressed &&
                            styles.buttonPressed,
                            loading &&
                            styles.disabledButton,
                        ]}>
                        <Text
                            style={
                                styles.primaryButtonText
                            }>
                            {loading
                                ? 'Resetting...'
                                : 'Reset Password'}
                        </Text>
                    </Pressable>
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

    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 28,
    },

    backButton: {
        width: 36,
        height: 36,
        alignItems: 'center',
        justifyContent: 'center',
    },

    logo: {
        color: '#007C4C',
        fontSize: 22,
        fontWeight: '700',
    },

    iconCircle: {
        width: 88,
        height: 88,
        borderRadius: 44,
        backgroundColor: '#E8F6EF',
        alignSelf: 'center',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 24,
    },

    title: {
        color: DARK,
        fontSize: 28,
        fontWeight: '700',
        marginBottom: 8,
    },

    subtitle: {
        color: '#69746F',
        fontSize: 14,
        lineHeight: 21,
        marginBottom: 28,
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

    primaryButton: {
        height: 52,
        marginTop: 8,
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

    primaryButtonText: {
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
});
