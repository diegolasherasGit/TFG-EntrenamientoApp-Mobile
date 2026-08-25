// Mock oficial de AsyncStorage (almacenamiento en memoria durante los tests)
jest.mock('@react-native-async-storage/async-storage', () =>
    require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

// Mock oficial de react-native-keyboard-controller (el módulo nativo no existe en tests)
jest.mock('react-native-keyboard-controller', () =>
    require('react-native-keyboard-controller/jest')
);

jest.setTimeout(15000);
