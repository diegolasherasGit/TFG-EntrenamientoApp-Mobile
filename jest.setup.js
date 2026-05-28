jest.mock('./src/context/ThemeContext', () => ({
    useAppTheme: () => ({ activeTheme: 'light', themeMode: 'light', setThemeMode: jest.fn() }),
    AppThemeProvider: ({ children }) => children,
}));

jest.setTimeout(15000);
