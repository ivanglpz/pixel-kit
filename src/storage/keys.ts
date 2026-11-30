const UNSAFE_KEY_CHARACTERS = /[\\\0]/;

export function isSafeStorageKey(key: string): boolean {
  if (key === "" || key.startsWith("/") || UNSAFE_KEY_CHARACTERS.test(key)) {
    return false;
  }
  return key
    .split("/")
    .every((segment) => segment !== "" && segment !== "." && segment !== "..");
}
