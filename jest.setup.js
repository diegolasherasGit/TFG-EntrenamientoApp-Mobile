// Mock oficial de AsyncStorage (almacenamiento en memoria durante los tests)
jest.mock('@react-native-async-storage/async-storage', () =>
    require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

jest.setTimeout(15000);
