type AnimationEndPromiseParameter<T> = {
    /** `null` when the promise is resolved by the `timeout` option */
    e: AnimationEvent | null;
    $target: T;
};
export type AnimationEndPromise<T extends HTMLElement | SVGElement> =
    PromiseLike<AnimationEndPromiseParameter<T>> & { cancel(): void };
export type OnAnimationEndOptions = {
    pseudoElement?: "after" | "before" | "both";
    animationName?: string[];
    /** Time in ms after which the promise is resolved, even if no animation has ended */
    timeout?: number;
};

/**
 * Bind a one time `animationend` event on a DOM element.
 * The promise is also resolved if the animation is cancelled (`animationcancel` event, check `e.type`).
 * It is never resolved after a call to `cancel()`.
 */
export default function onAnimationEnd<T extends HTMLElement | SVGElement>(
    $element: T,
    options: OnAnimationEndOptions = {},
): AnimationEndPromise<T> {
    let _resolve: (param: AnimationEndPromiseParameter<T>) => void;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    // HTMLElement and SVGElement share the same animation and transition events,
    // but TypeScript can't pick the right addEventListener overload on the union
    const $listenedElement = $element as HTMLElement;

    const promise = new Promise<AnimationEndPromiseParameter<T>>(function (
        resolve,
    ) {
        _resolve = resolve;
    }) as Omit<AnimationEndPromise<T>, "cancel">;

    function onAnimationEnd(e: AnimationEvent) {
        if (shouldNotHandleEvent($element, e, options)) {
            return;
        }

        done(e);
    }

    function done(e: AnimationEvent | null): void {
        remove();
        _resolve({ e, $target: $element });
    }

    function remove() {
        clearTimeout(timeoutId);
        $listenedElement.removeEventListener("animationend", onAnimationEnd);
        $listenedElement.removeEventListener("animationcancel", onAnimationEnd);
    }

    $listenedElement.addEventListener("animationend", onAnimationEnd, false);
    $listenedElement.addEventListener("animationcancel", onAnimationEnd, false);

    if (typeof options.timeout === "number") {
        timeoutId = setTimeout(() => done(null), options.timeout);
    }

    return {
        then: promise.then.bind(promise),
        cancel: remove,
    };
}

function shouldNotHandleEvent<T>(
    $element: T,
    e: AnimationEvent,
    options: OnAnimationEndOptions,
): boolean {
    return (
        e.target !== $element ||
        (options.animationName &&
            !options.animationName.includes(e.animationName)) ||
        (options.pseudoElement === "after" && e.pseudoElement !== "::after") ||
        (options.pseudoElement === "before" &&
            e.pseudoElement !== "::before") ||
        (options.pseudoElement === "both" && !e.pseudoElement) ||
        (!options.pseudoElement && e.pseudoElement !== "")
    );
}
