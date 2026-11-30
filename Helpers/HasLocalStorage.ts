let hasStorage: boolean;

/**
 * Check if the localstorage is available.
 *
 * @example
 * hasStorage = hasLocalStorage();
 */
export function hasLocalStorage(): boolean {
    if (typeof hasStorage !== "undefined") {
        return hasStorage;
    }

    hasStorage = typeof window !== "undefined" && "localStorage" in window;

    if (!hasStorage) {
        return false;
    }

    const STORAGE_TEST_KEY = [
        "__AVLBL__",
        Math.round(Math.random() * 100000000),
    ].join("");

    let storage: Storage | undefined;

    try {
        storage = window.localStorage;
        storage.setItem(STORAGE_TEST_KEY, "available");
        storage.removeItem(STORAGE_TEST_KEY);
        hasStorage = true;
    } catch (e) {
        // A full storage is still available: acknowledge QuotaExceededError
        // only if something is already stored (private mode in old Safari
        // throws it on an empty storage)
        hasStorage =
            e instanceof DOMException &&
            e.name === "QuotaExceededError" &&
            !!storage &&
            storage.length !== 0;
    }

    return hasStorage;
}
