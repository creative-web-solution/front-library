/**
 * Throttled function returned by `throttle`
 */
export interface ThrottledFunction<F extends (...args: any[]) => void> {
    (this: ThisParameterType<F>, ...args: Parameters<F>): void;
    /**
     * Cancel the pending trailing call, if any, and reset the throttle
     */
    cancel(): void;
}

/**
 * Throttle
 *
 * The first call runs immediately, then the callback runs at most once every `limit` ms.
 * With `trailing`, the last call received during a wait is run at the end of it, with its arguments.
 *
 * @param limit - In millisecond
 * @param trailing - Run the last ignored call at the end of the wait
 *
 * @example
 * throttledFunction = throttle( cbFunction, 200 )
 *
 * // Cancel the pending call
 * throttledFunction.cancel()
 */
export function throttle<F extends (...args: any[]) => void>(
    callback: F,
    limit = 100,
    trailing = true,
): ThrottledFunction<F> {
    let timeout: ReturnType<typeof setTimeout> | undefined;
    let pendingArgs: Parameters<F> | undefined;
    let pendingThis: ThisParameterType<F> | undefined;

    const run = (context: ThisParameterType<F>, args: Parameters<F>): void => {
        timeout = setTimeout(later, limit);

        callback.apply(context, args);
    };

    const later = (): void => {
        timeout = undefined;

        if (pendingArgs) {
            const args = pendingArgs;
            const context = pendingThis as ThisParameterType<F>;

            pendingArgs = undefined;
            pendingThis = undefined;

            run(context, args);
        }
    };

    const throttled = function (
        this: ThisParameterType<F>,
        ...args: Parameters<F>
    ): void {
        if (!timeout) {
            run(this, args);
            return;
        }

        if (trailing) {
            pendingArgs = args;
            pendingThis = this;
        }
    } as ThrottledFunction<F>;

    throttled.cancel = (): void => {
        clearTimeout(timeout);
        timeout = undefined;
        pendingArgs = undefined;
        pendingThis = undefined;
    };

    return throttled;
}
