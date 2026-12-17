import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants, { ExecutionEnvironment } from 'expo-constants';

const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

let mmkvInstance = null;
if (!isExpoGo) {
  try {
    const { MMKV } = require('react-native-mmkv');
    mmkvInstance = new MMKV({ id: 'mushtemil-app-storage' });
  } catch {
    // Fallback to AsyncStorage when running without native MMKV module
  }
}

export const storageAdapter = mmkvInstance
  ? {
      getItem: (name) => mmkvInstance.getString(name) ?? null,
      setItem: (name, value) => mmkvInstance.set(name, value),
      removeItem: (name) => mmkvInstance.delete(name),
    }
  : AsyncStorage;
