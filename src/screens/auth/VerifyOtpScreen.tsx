import React, {
    useEffect,
    useRef,
    useState,
} from 'react';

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
    register,
    sendOtp,
    verifyOtp,
} from '../../services/api';

const GREEN = '#008A57';
const SUCCESS = '#16A36A';
const ERROR = '#E53935';
const DARK = '#142735';
const BORDER = '#CFD9D2';

const OTP_LENGTH = 6;
const RESEND_SECONDS = 60;

export default function VerifyOtpScreen({
    navigation,
    route,
}: any) {
    const phone: string =
        route?.params?.phone ?? '';

    // Dùng chung màn này cho Đăng ký và Quên mật khẩu
    const isRegister =
        route?.params?.purpose === 'register';

    const otpPurpose = isRegister
        ? OtpPurpose.Register
        : OtpPurpose.ForgotPassword;

    const [code, setCode] =
        useState('');

    const [error, setError] =
        useState('');

    const [loading, setLoading] =
        useState(false);

    const [resending, setResending] =
        useState(false);

    const [countdown, setCountdown] =
        useState<number>(
            route?.params?.retryAfterSeconds ??
            RESEND_SECONDS,
        );

    const inputRef =
        useRef<TextInput>(null);

    useEffect(() => {
        if (countdown <= 0) {
            return;
        }

        const timer = setTimeout(
            () => setCountdown(value => value - 1),
            1000,
        );

        return () => clearTimeout(timer);
    }, [countdown]);

    const handleVerify = async (
        value: string = code,
    ) => {
        if (value.length !== OTP_LENGTH) {
            setError(
                `Please enter the ${OTP_LENGTH}-digit code.`,
            );
            return;
        }

        if (loading) {
            return;
        }

        try {
            setLoading(true);

            const verificationToken =
                await verifyOtp(
                    phone,
                    otpPurpose,
                    value,
                );

            if (isRegister) {
                await register({
                    fullName:
                        route?.params?.fullName ?? '',
                    phone,
                    password:
                        route?.params?.password ?? '',
                    verificationToken,
                });

                navigation.replace(
                    'AccountCreated',
                );
                return;
            }

            navigation.replace(
                'ResetPassword',
                {
                    phone,
                    verificationToken,
                },
            );
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Invalid or expired verification code.',
            );
            setCode('');
            inputRef.current?.focus();
        } finally {
            setLoading(false);
        }
    };

    const handleResend = async () => {
        if (countdown > 0 || resending) {
            return;
        }

        try {
            setResending(true);

            await sendOtp(
                phone,
                otpPurpose,
            );

            setCode('');
            setError('');
            setCountdown(RESEND_SECONDS);

            Alert.alert(
                'Code sent',
                'A new verification code has been sent.',
            );
        } catch (err) {
            if (
                err instanceof ApiError &&
                err.status === 429 &&
                err.retryAfterSeconds
            ) {
                setCountdown(err.retryAfterSeconds);
                return;
            }

            Alert.alert(
                'Resend failed',
                err instanceof Error
                    ? err.message
                    : 'Network request failed.',
            );
        } finally {
            setResending(false);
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
                            source="message-lock-outline"
                            size={42}
                            color={GREEN}
                        />
                    </View>

                    {/* TITLE */}

                    <Text style={styles.title}>
                        Verify your phone
                    </Text>

                    <Text style={styles.subtitle}>
                        Enter the 6-digit code sent to{' '}
                        <Text style={styles.phoneText}>
                            {phone}
                        </Text>
                    </Text>

                    {/* OTP BOXES */}

                    <Pressable
                        style={styles.otpRow}
                        onPress={() =>
                            inputRef.current?.focus()
                        }>
                        {Array.from({
                            length: OTP_LENGTH,
                        }).map((_, index) => {
                            const digit =
                                code[index] ?? '';
                            const isActive =
                                index === code.length;

                            return (
                                <View
                                    key={index}
                                    style={[
                                        styles.otpBox,
                                        digit
                                            ? styles.otpBoxFilled
                                            : null,
                                        isActive
                                            ? styles.otpBoxActive
                                            : null,
                                        error
                                            ? styles.otpBoxError
                                            : null,
                                    ]}>
                                    <Text style={styles.otpDigit}>
                                        {digit}
                                    </Text>
                                </View>
                            );
                        })}

                        <TextInput
                            ref={inputRef}
                            value={code}
                            onChangeText={value => {
                                const next = value
                                    .replace(/[^0-9]/g, '')
                                    .slice(0, OTP_LENGTH);

                                setCode(next);
                                setError('');

                                // Tự verify khi đủ 6 số
                                if (
                                    next.length === OTP_LENGTH
                                ) {
                                    handleVerify(next);
                                }
                            }}
                            keyboardType="number-pad"
                            textContentType="oneTimeCode"
                            autoComplete="sms-otp"
                            maxLength={OTP_LENGTH}
                            autoFocus
                            caretHidden
                            style={styles.hiddenInput}
                        />
                    </Pressable>

                    {error ? (
                        <Text style={styles.errorText}>
                            {error}
                        </Text>
                    ) : null}

                    {/* RESEND */}

                    <View style={styles.resendRow}>
                        <Text style={styles.bottomText}>
                            Didn&apos;t receive the code?{' '}
                        </Text>

                        {countdown > 0 ? (
                            <Text style={styles.countdownText}>
                                Resend in {countdown}s
                            </Text>
                        ) : (
                            <Pressable
                                disabled={resending}
                                onPress={handleResend}>
                                <Text style={styles.link}>
                                    {resending
                                        ? 'Sending...'
                                        : 'Resend code'}
                                </Text>
                            </Pressable>
                        )}
                    </View>

                    {/* VERIFY */}

                    <Pressable
                        disabled={loading}
                        onPress={() => handleVerify()}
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
                                ? 'Verifying...'
                                : 'Verify Code'}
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

    phoneText: {
        color: DARK,
        fontWeight: '700',
    },

    otpRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 14,
    },

    otpBox: {
        width: 46,
        height: 54,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: BORDER,
        backgroundColor: '#FBFDFC',
        alignItems: 'center',
        justifyContent: 'center',
    },

    otpBoxFilled: {
        borderColor: SUCCESS,
        backgroundColor: '#F1FAF5',
    },

    otpBoxActive: {
        borderColor: GREEN,
        borderWidth: 1.6,
    },

    otpBoxError: {
        borderColor: ERROR,
        borderWidth: 1.3,
    },

    otpDigit: {
        color: DARK,
        fontSize: 22,
        fontWeight: '700',
    },

    hiddenInput: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        opacity: 0,
    },

    errorText: {
        color: ERROR,
        fontSize: 11,
        marginBottom: 10,
        marginLeft: 3,
    },

    resendRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 24,
    },

    countdownText: {
        color: '#89958F',
        fontSize: 13,
        fontWeight: '600',
    },

    primaryButton: {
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
