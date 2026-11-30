/**
 * Debounced function returned by `debounce`
 */
export interface DebouncedFunction<F extends (...args: any[]) => void> {
    (this: ThisParameterType<F>, ...args: Parameters<F>): void;
    /**
     * Cancel the pending call, if any
     */
    cancel(): void;
}

/**
 * Debounce
 *
 * @example
 * debouncedFunction = debounce( myFunction, 200 )
 *
 * // Cancel the pending call
 * debouncedFunction.cancel()
 */
export function debounce<F extends (...args: any[]) => void>(
    callback: F,
    threshold = 100,
    immediate = false,
): DebouncedFunction<F> {
    let timeout: ReturnType<typeof setTimeout> | undefined;

    const debounced = function (
        this: ThisParameterType<F>,
        ...args: Parameters<F>
    ): void {
        const later = () => {
            timeout = undefined;

            if (!immediate) {
                callback.apply(this, args);
            }
        };

        const callNow: boolean = immediate && !timeout;

        clearTimeout(timeout);

        timeout = setTimeout(later, threshold);

        if (callNow) {
            callback.apply(this, args);
        }
    } as DebouncedFunction<F>;

    debounced.cancel = (): void => {
        clearTimeout(timeout);
        timeout = undefined;
    };

    return debounced;
}
