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
    OtpPurpose,
    sendOtp,
} from '../../services/api';

const GREEN = '#008A57';
const ERROR = '#E53935';
const DARK = '#142735';
const BORDER = '#CFD9D2';
const PLACEHOLDER = '#BCC8C1';

const PHONE_REGEX = /^[0-9+][0-9\s-]*$/;

export default function ForgotPasswordScreen({
    navigation,
}: any) {
    const [phone, setPhone] =
        useState('');

    const [error, setError] =
        useState('');

    const [loading, setLoading] =
        useState(false);

    const validate = (): boolean => {
        const value = phone.trim();

        if (!value) {
            setError('Phone number is required.');
            return false;
        }

        if (value.length < 8) {
            setError('Phone number is too short.');
            return false;
        }

        if (value.length > 15) {
            setError('Phone number cannot exceed 15 characters.');
            return false;
        }

        if (!PHONE_REGEX.test(value)) {
            setError('Invalid phone number.');
            return false;
        }

        setError('');
        return true;
    };

    const handleSendCode = async () => {
        if (!validate()) {
            return;
        }

        try {
            setLoading(true);

            await sendOtp(
                phone,
                OtpPurpose.ForgotPassword,
            );

            navigation.navigate(
                'VerifyOtp',
                {
                    phone: phone.trim(),
                },
            );
        } catch (err) {
            // 429: đã gửi OTP gần đây -> vẫn cho qua màn nhập mã
            if (
                err instanceof ApiError &&
                err.status === 429
            ) {
                navigation.navigate(
                    'VerifyOtp',
                    {
                        phone: phone.trim(),
                        retryAfterSeconds:
                            err.retryAfterSeconds,
                    },
                );
                return;
            }

            if (
                err instanceof ApiError &&
                err.status === 404
            ) {
                setError(err.message);
                return;
            }

            Alert.alert(
                'Forgot password',
                err instanceof Error
                    ? err.message
                    : 'Network request failed.',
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
                        Forgot password?
                    </Text>

                    <Text style={styles.subtitle}>
                        Enter the phone number linked to your
                        account. We&apos;ll send you a 6-digit
                        verification code.
                    </Text>

                    {/* PHONE */}

                    <Text style={styles.label}>
                        Phone Number
                    </Text>

                    <View
                        style={[
                            styles.inputBox,
                            error
                                ? styles.inputError
                                : null,
                        ]}>
                        <Icon
                            source="phone-outline"
                            size={20}
                            color={
                                error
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
                            autoFocus
                            onChangeText={value => {
                                setPhone(value);
                                setError('');
                            }}
                            onSubmitEditing={
                                handleSendCode
                            }
                        />
                    </View>

                    {error ? (
                        <Text style={styles.errorText}>
                            {error}
                        </Text>
                    ) : null}

                    {/* SEND CODE */}

                    <Pressable
                        disabled={loading}
                        onPress={handleSendCode}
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
                                ? 'Sending...'
                                : 'Send Code →'}
                        </Text>
                    </Pressable>

                    {/* BACK TO LOGIN */}

                    <View style={styles.bottomRow}>
                        <Text style={styles.bottomText}>
                            Remember your password?{' '}
                        </Text>

                        <Pressable
                            onPress={() =>
                                navigation.navigate('Login')
                            }>
                            <Text style={styles.link}>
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

    errorText: {
        color: ERROR,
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

    bottomRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 28,
    },

    bottomText: {
        color: '#727D77',
        fontSize: 13,
    },

    link: {
        color: GREEN,
        fontSize: 13,
        fontWeight: '700',
    },
});
