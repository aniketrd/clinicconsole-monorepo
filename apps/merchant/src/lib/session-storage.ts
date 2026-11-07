import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

// Sessions hold a refresh token, so they go in the keychain, not plain storage.
// Some iOS versions refuse values over about 2,048 bytes, so each value is split.
const CHUNK_SIZE = 1800;

const countKey = (key: string) => `${key}.count`;
const chunkKey = (key: string, index: number) => `${key}.${index}`;

async function readCount(key: string): Promise<number> {
  return Number((await SecureStore.getItemAsync(countKey(key))) ?? 0);
}

async function removeChunks(key: string, from: number, to: number) {
  for (let index = from; index < to; index += 1) {
    await SecureStore.deleteItemAsync(chunkKey(key, index));
  }
}

const nativeStorage = {
  async getItem(key: string): Promise<string | null> {
    const count = await readCount(key);
    if (count === 0) return null;

    let value = "";
    for (let index = 0; index < count; index += 1) {
      const chunk = await SecureStore.getItemAsync(chunkKey(key, index));
      if (chunk === null) return null;
      value += chunk;
    }
    return value;
  },

  async setItem(key: string, value: string): Promise<void> {
    const previous = await readCount(key);
    const count = Math.ceil(value.length / CHUNK_SIZE);

    for (let index = 0; index < count; index += 1) {
      const start = index * CHUNK_SIZE;
      await SecureStore.setItemAsync(chunkKey(key, index), value.slice(start, start + CHUNK_SIZE));
    }
    await SecureStore.setItemAsync(countKey(key), String(count));
    await removeChunks(key, count, previous);
  },

  async removeItem(key: string): Promise<void> {
    const count = await readCount(key);
    await removeChunks(key, 0, count);
    await SecureStore.deleteItemAsync(countKey(key));
  },
};

// expo-secure-store has no web build. window is missing during server rendering.
const webStorage = {
  async getItem(key: string) {
    return typeof window === "undefined" ? null : window.localStorage.getItem(key);
  },
  async setItem(key: string, value: string) {
    if (typeof window !== "undefined") window.localStorage.setItem(key, value);
  },
  async removeItem(key: string) {
    if (typeof window !== "undefined") window.localStorage.removeItem(key);
  },
};

const deviceStorage = Platform.OS === "web" ? webStorage : nativeStorage;

// "Remember this device" unticked: the session lives in memory only, so it
// ends when the app closes. A stored session from before is still read.
let remember = true;
const memory = new Map<string, string>();

export function setRememberDevice(value: boolean) {
  remember = value;
}

export const sessionStorage = {
  async getItem(key: string): Promise<string | null> {
    return memory.get(key) ?? deviceStorage.getItem(key);
  },
  async setItem(key: string, value: string): Promise<void> {
    if (remember) {
      memory.delete(key);
      return deviceStorage.setItem(key, value);
    }
    memory.set(key, value);
    await deviceStorage.removeItem(key);
  },
  async removeItem(key: string): Promise<void> {
    memory.delete(key);
    await deviceStorage.removeItem(key);
  },
};
