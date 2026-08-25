import { Redirect } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';
import { View, ActivityIndicator } from 'react-native';
import { Colors } from '../constants/theme';

export default function Index() {
    const { token, user, isLoading } = useAuth();

    if (isLoading) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }} testID="loading-screen">
                <ActivityIndicator size="large" color={Colors.primary} testID="activity-indicator" />
            </View>
        );
    }

    if (token) {
        if (user?.role === 'admin') {
            return <Redirect href="/(admin)" />;
        }
        return <Redirect href="/(tabs)" />;
    }

    return <Redirect href="/login" />;
}
