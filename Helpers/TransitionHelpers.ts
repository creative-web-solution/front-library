import onTransitionEnd from "../Events/OnTransitionEnd";
import onAnimationEnd from "../Events/OnAnimationEnd";
import { wait } from "./Wait";

type Watcher = { cancel(): void };

const WATCHERS = new WeakMap<HTMLElement, Watcher>();

/**
 * Watch for the end of a transition on $element, then call styleChange to start it.
 *
 * The promise is resolved with `{ e, $target }` (see `onTransitionEnd`), and rejected if styleChange throws an error or returns a rejected promise.
 * It is never resolved after a call to `cancel()` or `killWatcher($element)`.
 * Calling a watcher on an element cancels its previous watcher.
 *
 * @param styleChange - Change the style of $element inside this function by adding a class or set a style property
 * @param options - Options:
 *
 * - `delay`: delay between the add of the listener and the call of styleChange.
 *   `'idle'`: window.requestIdleCallback, `&lt; 0` (default): window.requestAnimationFrame, `&gt;= 0`: setTimeout
 * - `pseudoElement`, `properties`, `timeout`: see `onTransitionEnd` (`properties` is its `property` option)
 *
 * @example
 * ```ts
 * // Watch for the end of the transition of the property "opacity" on the pseudo element ::after on $element
 *
 * const myWatcher = transitionWatcher( $element, () =&gt; $element.classList.add('some-class'), {
 *  "pseudoElement": "after",
 *  "properties":   ["opacity"]
 * } );
 * ```
 */
export function transitionWatcher<T extends HTMLElement>(
    $element: T,
    styleChange: ($element: T) => Promise<void> | any,
    options?: {
        delay?: "idle" | number;
        pseudoElement?: "after" | "before" | "both";
        properties?: string[];
        timeout?: number;
    },
): ReturnType<typeof onTransitionEnd> {
    return addWatcher($element, styleChange, false, options);
}

/**
 * Watch for the end of an animation on $element, then call animationStart to start it.
 *
 * The promise is resolved with `{ e, $target }` (see `onAnimationEnd`), and rejected if animationStart throws an error or returns a rejected promise.
 * It is never resolved after a call to `cancel()` or `killWatcher($element)`.
 * Calling a watcher on an element cancels its previous watcher.
 *
 * @param animationStart - Start the animation of $element inside this function by adding a class or set a style property
 * @param options - Options:
 *
 * - `delay`: delay between the add of the listener and the call of animationStart.
 *   `'idle'`: window.requestIdleCallback, `&lt; 0` (default): window.requestAnimationFrame, `&gt;= 0`: setTimeout
 * - `pseudoElement`, `animationName`, `timeout`: see `onAnimationEnd`
 *
 * @example
 * ```ts
 * //Watch for the end of the animation "my-animation" on the pseudo element ::after on $element
 *
 * const myWatcher = animationWatcher( $element, () =&gt; $element.classList.add('some-class'), {
 *  "pseudoElement": "after",
 *  "animationName": ["my-animation"]
 * } );
 * ```
 */
export function animationWatcher<T extends HTMLElement>(
    $element: T,
    animationStart: ($element: T) => Promise<void> | any,
    options?: {
        delay?: "idle" | number;
        pseudoElement?: "after" | "before" | "both";
        animationName?: string[];
        timeout?: number;
    },
): ReturnType<typeof onAnimationEnd> {
    return addWatcher($element, animationStart, true, options);
}

/**
 * Kill a transition or animation watcher on $element.
 * Its style change function is not called if it has not been called yet, and its promise is never resolved.
 */
export function killWatcher<T extends HTMLElement>($element: T): T {
    WATCHERS.get($element)?.cancel();

    return $element;
}

function addWatcher<
    T extends HTMLElement,
    IsAnimation extends boolean,
    R extends (IsAnimation extends true
        ? ReturnType<typeof onAnimationEnd>
        : ReturnType<typeof onTransitionEnd>),
>(
    $element: T,
    styleChange: ($element: T) => Promise<void> | any,
    isAnimation: IsAnimation,
    options: {
        delay?: "idle" | number;
        pseudoElement?: "after" | "before" | "both";
        properties?: string[];
        animationName?: string[];
        timeout?: number;
    } = {},
): R {
    killWatcher($element);

    const delay =
        typeof options.delay === "number" || options.delay === "idle"
            ? options.delay
            : -1;

    const endPromise = isAnimation
        ? onAnimationEnd($element, {
              animationName: options.animationName,
              pseudoElement: options.pseudoElement,
              timeout: options.timeout,
          })
        : onTransitionEnd($element, {
              property: options.properties,
              pseudoElement: options.pseudoElement,
              timeout: options.timeout,
          });

    let isCancelled = false;
    const firstWait = wait(delay);
    let secondWait: ReturnType<typeof wait> | undefined;

    const watcher: Watcher = {
        cancel(): void {
            isCancelled = true;
            firstWait.off();
            secondWait?.off();
            endPromise.cancel();

            if (WATCHERS.get($element) === watcher) {
                WATCHERS.delete($element);
            }
        },
    };

    WATCHERS.set($element, watcher);

    const promise = new Promise((resolve, reject) => {
        endPromise.then((param) => {
            if (WATCHERS.get($element) === watcher) {
                WATCHERS.delete($element);
            }
            resolve(param);
        });

        firstWait
            .then(() => {
                if (isCancelled) {
                    return;
                }
                secondWait = wait();
                return secondWait;
            })
            .then(() => {
                if (isCancelled) {
                    return;
                }
                return styleChange($element);
            })
            .catch((error) => {
                watcher.cancel();
                reject(error);
            });
    });

    return {
        then: promise.then.bind(promise),
        cancel: watcher.cancel,
    } as unknown as R;
}
