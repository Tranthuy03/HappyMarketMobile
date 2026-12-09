import React, { useState } from 'react';

import {
    Alert,
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native';

import {
    SafeAreaView,
} from 'react-native-safe-area-context';

import {
    Icon,
} from 'react-native-paper';

import {
    createVnPayPayment,
} from '../../services/paymentApi';

const GREEN = '#007A4D';
const RED = '#D93025';

// Một số mã lỗi VNPay hay gặp
const VNPAY_MESSAGES: Record<string, string> = {
    '07': 'Transaction is suspected of fraud.',
    '09': 'Your card/account has not registered for Internet Banking.',
    '10': 'Card/account verification failed more than 3 times.',
    '11': 'Payment session has expired.',
    '12': 'Your card/account is locked.',
    '13': 'Wrong OTP.',
    '24': 'You cancelled the payment.',
    '51': 'Insufficient balance.',
    '65': 'Daily transaction limit exceeded.',
    '75': 'Bank is under maintenance.',
    '79': 'Wrong payment password too many times.',
};

export default function PaymentFailedScreen({
    navigation,
    route,
}: any) {
    const {
        orderId,
        orderSuccess,
        code,
        message,
    } = route.params ?? {};

    const [retrying, setRetrying] =
        useState(false);

    const reason =
        message ||
        VNPAY_MESSAGES[code] ||
        'Your payment could not be completed.';

    const handleRetry = async () => {
        try {
            setRetrying(true);

            const payment =
                await createVnPayPayment(orderId);

            navigation.replace(
                'PaymentWebView',
                {
                    paymentUrl: payment.paymentUrl,
                    txnRef: payment.txnRef,
                    orderId,
                    orderSuccess,
                },
            );
        } catch (error) {
            Alert.alert(
                'VNPay',
                error instanceof Error
                    ? error.message
                    : 'Unable to create VNPay payment.',
            );
        } finally {
            setRetrying(false);
        }
    };

    const handleViewOrder = () => {
        navigation.reset({
            index: 1,
            routes: [
                { name: 'Home' },
                {
                    name: 'OrderDetail',
                    params: { orderId },
                },
            ],
        });
    };

    const handleHome = () => {
        navigation.reset({
            index: 0,
            routes: [{ name: 'Home' }],
        });
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.content}>
                <View style={styles.iconCircle}>
                    <View style={styles.iconInner}>
                        <Icon
                            source="close-circle-outline"
                            size={62}
                            color={RED}
                        />
                    </View>
                </View>

                <Text style={styles.title}>
                    Payment Failed
                </Text>

                <Text style={styles.description}>
                    {reason}
                    {'\n'}
                    Your order has been saved. You can
                    try paying again.
                </Text>

                {code ? (
                    <Text style={styles.codeText}>
                        Error code: {code}
                    </Text>
                ) : null}

                <Pressable
                    disabled={retrying}
                    onPress={handleRetry}
                    style={({ pressed }) => [
                        styles.primaryButton,
                        pressed && styles.pressed,
                        retrying && styles.disabled,
                    ]}>
                    <Text style={styles.primaryButtonText}>
                        {retrying
                            ? 'Connecting...'
                            : 'Try VNPay Again'}
                    </Text>
                </Pressable>

                <Pressable
                    onPress={handleViewOrder}
                    style={({ pressed }) => [
                        styles.outlineButton,
                        pressed && styles.pressed,
                    ]}>
                    <Text style={styles.outlineButtonText}>
                        View Order
                    </Text>
                </Pressable>

                <Pressable
                    onPress={handleHome}
                    hitSlop={8}>
                    <Text style={styles.linkText}>
                        Back to Home
                    </Text>
                </Pressable>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F9FAFF',
    },

    content: {
        flex: 1,
        paddingHorizontal: 24,
        alignItems: 'center',
        justifyContent: 'center',
        paddingBottom: 45,
    },

    iconCircle: {
        width: 150,
        height: 150,
        borderRadius: 75,
        backgroundColor: '#FCE4E2',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 28,
    },

    iconInner: {
        width: 112,
        height: 112,
        borderRadius: 56,
        backgroundColor: '#FFF1F0',
        alignItems: 'center',
        justifyContent: 'center',
    },

    title: {
        color: RED,
        fontSize: 24,
        fontWeight: '700',
        textAlign: 'center',
        marginBottom: 12,
    },

    description: {
        color: '#63716A',
        fontSize: 14,
        lineHeight: 21,
        textAlign: 'center',
        marginBottom: 10,
    },

    codeText: {
        color: '#98A39D',
        fontSize: 12,
        marginBottom: 26,
    },

    primaryButton: {
        width: '100%',
        height: 50,
        marginTop: 8,
        borderRadius: 10,
        backgroundColor: GREEN,
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 3,
    },

    primaryButtonText: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: '700',
    },

    outlineButton: {
        width: '100%',
        height: 50,
        marginTop: 12,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: GREEN,
        alignItems: 'center',
        justifyContent: 'center',
    },

    outlineButtonText: {
        color: GREEN,
        fontSize: 14,
        fontWeight: '700',
    },

    linkText: {
        marginTop: 20,
        color: '#68766E',
        fontSize: 13,
        fontWeight: '600',
    },

    pressed: {
        opacity: 0.88,
    },

    disabled: {
        opacity: 0.6,
    },
});