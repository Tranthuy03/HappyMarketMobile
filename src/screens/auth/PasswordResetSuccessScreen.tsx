import React from 'react';
import {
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

export default function PasswordResetSuccessScreen({
    navigation,
}: any) {
    const handleLogin = () => {
        navigation.reset({
            index: 0,
            routes: [
                {
                    name: 'Login',
                },
            ],
        });
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.content}>
                <View style={styles.iconCircle}>
                    <View style={styles.iconInner}>
                        <Icon
                            source="shield-check"
                            size={62}
                            color="#087A4B"
                        />
                    </View>
                </View>

                <Text style={styles.title}>
                    Password Reset
                    {'\n'}
                    Successfully!
                </Text>

                <Text style={styles.description}>
                    Your password has been updated.
                    {'\n'}
                    Sign in with your new password.
                </Text>

                <Pressable
                    onPress={handleLogin}
                    style={({ pressed }) => [
                        styles.loginButton,
                        pressed &&
                        styles.loginButtonPressed,
                    ]}>
                    <Text style={styles.loginButtonText}>
                        Back to Login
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
        backgroundColor: '#D8EEE3',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 28,
        elevation: 4,
        shadowColor: '#087A4B',
        shadowOpacity: 0.08,
        shadowRadius: 12,
        shadowOffset: {
            width: 0,
            height: 4,
        },
    },

    iconInner: {
        width: 112,
        height: 112,
        borderRadius: 56,
        backgroundColor: '#E8F6EF',
        alignItems: 'center',
        justifyContent: 'center',
    },

    title: {
        color: '#087A4B',
        fontSize: 24,
        lineHeight: 31,
        fontWeight: '700',
        textAlign: 'center',
        marginBottom: 14,
    },

    description: {
        color: '#63716A',
        fontSize: 14,
        lineHeight: 21,
        fontWeight: '400',
        textAlign: 'center',
        marginBottom: 34,
    },

    loginButton: {
        width: '100%',
        height: 50,
        borderRadius: 10,
        backgroundColor: '#008A57',
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 3,
        shadowColor: '#008A57',
        shadowOpacity: 0.15,
        shadowRadius: 5,
        shadowOffset: {
            width: 0,
            height: 3,
        },
    },

    loginButtonPressed: {
        opacity: 0.88,
    },

    loginButtonText: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: '700',
    },
});
