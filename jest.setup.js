// Mock oficial de AsyncStorage (almacenamiento en memoria durante los tests)
jest.mock('@react-native-async-storage/async-storage', () =>
    require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

// Mock oficial de react-native-keyboard-controller (el módulo nativo no existe en tests)
jest.mock('react-native-keyboard-controller', () =>
    require('react-native-keyboard-controller/jest')
);

// Mock oficial de react-native-safe-area-context (sin SafeAreaProvider real en los tests,
// useSafeAreaInsets() lanzaría; este mock da insets en 0 por defecto)
jest.mock('react-native-safe-area-context', () =>
    require('react-native-safe-area-context/jest/mock').default
);

jest.setTimeout(15000);
