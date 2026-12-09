import React, {
    useRef,
    useState,
} from 'react';

import {
    ActivityIndicator,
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
    WebView,
} from 'react-native-webview';

import {
    confirmVnPayReturn,
    waitForPaymentResult,
} from '../../services/paymentApi';

const GREEN = '#007A4D';
const DARK = '#142735';

// Backend: GET /api/Payment/vnpay-return  (VNPay redirect về đây sau khi thanh toán)
const VNPAY_RETURN_PATH = '/api/Payment/vnpay-return';

const getQueryParams = (
    url: string,
): Record<string, string> => {
    const params: Record<string, string> = {};
    const queryIndex = url.indexOf('?');

    if (queryIndex === -1) {
        return params;
    }

    url
        .substring(queryIndex + 1)
        .split('#')[0]
        .split('&')
        .forEach(pair => {
            if (!pair) {
                return;
            }

            const [key, value = ''] = pair.split('=');

            try {
                params[decodeURIComponent(key)] =
                    decodeURIComponent(
                        value.replace(/\+/g, ' '),
                    );
            } catch {
                params[key] = value;
            }
        });

    return params;
};

export default function PaymentWebViewScreen({
    navigation,
    route,
}: any) {
    const {
        paymentUrl,
        txnRef,
        orderId,
        orderSuccess,
    } = route.params;

    const [loading, setLoading] =
        useState(true);

    const handledRef = useRef(false);

    const [verifying, setVerifying] =
        useState(false);

    const goFailed = (code: string) => {
        navigation.replace(
            'PaymentFailed',
            {
                orderId,
                orderSuccess,
                code,
            },
        );
    };

    // Xác nhận lại trạng thái thật với backend
    // (không tin vnp_ResponseCode trên URL phía client)
    const verifyAndFinish = async (
        code: string,
        returnQuery?: string,
    ) => {
        setVerifying(true);

        // Báo backend xử lý kết quả (thay IPN khi chạy localhost)
        if (returnQuery) {
            await confirmVnPayReturn(returnQuery);
        }

        const status =
            await waitForPaymentResult(txnRef);

        setVerifying(false);

        if (status === 'Completed') {
            navigation.replace(
                'OrderSuccess',
                orderSuccess,
            );
            return;
        }

        if (status === 'Failed') {
            goFailed(code);
            return;
        }

        // Pending: VNPay báo thành công nhưng backend chưa nhận IPN
        Alert.alert(
            'Payment processing',
            'Your payment is being confirmed. Please check the order status again in a few minutes.',
            [
                {
                    text: 'OK',
                    onPress: () =>
                        navigation.replace(
                            'OrderSuccess',
                            orderSuccess,
                        ),
                },
            ],
        );
    };

    const finish = (
        success: boolean,
        code: string,
        returnQuery?: string,
    ) => {
        if (handledRef.current) {
            return;
        }

        handledRef.current = true;

        if (success) {
            verifyAndFinish(code, returnQuery);
            return;
        }

        // Thất bại: vẫn báo backend để ghi Failed, không cần chờ
        if (returnQuery) {
            confirmVnPayReturn(returnQuery);
        }

        goFailed(code);
    };

    // true = cho WebView load tiếp, false = chặn lại
    const handleUrl = (url: string): boolean => {
        if (!url) {
            return true;
        }

        // Đã có kết quả -> chặn mọi điều hướng tiếp theo
        if (handledRef.current) {
            return false;
        }

        console.log('[VNPay WebView]', url);

        // Chỉ so phần đường dẫn (trước dấu ?),
        // vì link VNPay có chứa vnp_ReturnUrl=... trong query
        const path = url
            .split('?')[0]
            .split('#')[0]
            .toLowerCase();

        // Trang VNPay / ngân hàng -> cho load bình thường
        if (path.includes('vnpayment.vn')) {
            return true;
        }

        const params = getQueryParams(url);

        // 1. Return URL của backend: đúng path + đúng giao dịch + có chữ ký
        if (
            path.endsWith(VNPAY_RETURN_PATH.toLowerCase()) &&
            params.vnp_ResponseCode &&
            params.vnp_TxnRef === txnRef &&
            params.vnp_SecureHash
        ) {
            finish(
                params.vnp_ResponseCode === '00',
                params.vnp_ResponseCode,
                url.substring(url.indexOf('?') + 1),
            );
            return false;
        }

        // 2. Dự phòng: FrontendResultUrl ?txnRef=...&success=...&code=...
        //    chỉ nhận khi đúng txnRef của giao dịch này
        if (
            params.txnRef === txnRef &&
            params.success !== undefined
        ) {
            finish(
                params.success === 'true',
                params.code ?? '',
            );
            return false;
        }

        return true;
    };

    const handleCancel = () => {
        Alert.alert(
            'Cancel payment',
            'Are you sure you want to cancel this payment?',
            [
                {
                    text: 'Continue paying',
                    style: 'cancel',
                },
                {
                    text: 'Cancel payment',
                    style: 'destructive',
                    onPress: () =>
                        finish(false, '24'),
                },
            ],
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            {/* HEADER */}

            <View style={styles.header}>
                <Pressable
                    hitSlop={10}
                    onPress={handleCancel}
                    style={styles.headerButton}>
                    <Icon
                        source="close"
                        size={22}
                        color={DARK}
                    />
                </Pressable>

                <View style={styles.headerCenter}>
                    <Icon
                        source="lock"
                        size={14}
                        color={GREEN}
                    />

                    <Text style={styles.headerTitle}>
                        VNPay Payment
                    </Text>
                </View>

                <View style={styles.headerButton} />
            </View>

            {/* WEBVIEW */}

            <View style={styles.webviewWrapper}>
                <WebView
                    source={{ uri: paymentUrl }}
                    originWhitelist={['*']}
                    javaScriptEnabled
                    domStorageEnabled
                    setSupportMultipleWindows={false}
                    onShouldStartLoadWithRequest={request =>
                        handleUrl(request.url)
                    }
                    onNavigationStateChange={state => {
                        // Dự phòng cho Android
                        handleUrl(state.url);
                    }}
                    onLoadEnd={() => setLoading(false)}
                    onError={() => {
                        if (!handledRef.current) {
                            setLoading(false);

                            Alert.alert(
                                'VNPay',
                                'Unable to load payment page.',
                            );
                        }
                    }}
                />

                {loading || verifying ? (
                    <View style={styles.loadingOverlay}>
                        <ActivityIndicator
                            size="large"
                            color={GREEN}
                        />

                        <Text style={styles.loadingText}>
                            {verifying
                                ? 'Confirming payment...'
                                : 'Connecting to VNPay...'}
                        </Text>
                    </View>
                ) : null}
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },

    header: {
        height: 52,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#E6ECE8',
    },

    headerButton: {
        width: 36,
        height: 36,
        alignItems: 'center',
        justifyContent: 'center',
    },

    headerCenter: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },

    headerTitle: {
        color: DARK,
        fontSize: 16,
        fontWeight: '700',
    },

    webviewWrapper: {
        flex: 1,
    },

    loadingOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#FFFFFF',
    },

    loadingText: {
        marginTop: 12,
        color: '#69746F',
        fontSize: 14,
    },
});