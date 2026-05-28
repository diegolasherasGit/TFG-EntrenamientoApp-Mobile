import React, { createContext, useContext, useState, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';
import { useColorScheme as useDeviceColorScheme } from 'react-native';

export type ThemeMode = 'light' | 'dark' | 'system';

interface ThemeContextProps {
    themeMode: ThemeMode;
    setThemeMode: (mode: ThemeMode) => void;
    activeTheme: 'light' | 'dark';
}

const ThemeContext = createContext<ThemeContextProps | undefined>(undefined);

export const AppThemeProvider = ({ children }: { children: React.ReactNode }) => {
    const [themeMode, setThemeModeState] = useState<ThemeMode>('system');
    const deviceColorScheme = useDeviceColorScheme() ?? 'light';

    useEffect(() => {
        const loadTheme = async () => {
            try {
                const stored = await SecureStore.getItemAsync('theme_mode');
                if (stored === 'light' || stored === 'dark' || stored === 'system') {
                    setThemeModeState(stored);
                }
            } catch (e) {
                console.error('Error al cargar la preferencia de tema', e);
            }
        };
        loadTheme();
    }, []);

    const setThemeMode = async (mode: ThemeMode) => {
        setThemeModeState(mode);
        try {
            await SecureStore.setItemAsync('theme_mode', mode);
        } catch (e) {
            console.error('Error al guardar la preferencia de tema', e);
        }
    };

    const activeTheme = themeMode === 'system' ? deviceColorScheme : themeMode;

    return (
        <ThemeContext.Provider value={{ themeMode, setThemeMode, activeTheme }}>
            {children}
        </ThemeContext.Provider>
    );
};

export const useAppTheme = () => {
    const context = useContext(ThemeContext);
    if (context === undefined) {
        throw new Error('useAppTheme debe ser usado dentro de un AppThemeProvider');
    }
    return context;
};
