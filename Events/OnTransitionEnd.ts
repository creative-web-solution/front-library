type TransitionEndPromiseParameter<T> = {
    /** `null` when the promise is resolved by the `timeout` option */
    e: TransitionEvent | null;
    $target: T;
};
export type TransitionEndPromise<T extends HTMLElement | SVGElement> =
    PromiseLike<TransitionEndPromiseParameter<T>> & { cancel(): void };
export type OnTransitionEndOptions = {
    pseudoElement?: "after" | "before" | "both";
    /**
     * Properties to watch. A shorthand property also matches its longhand properties
     * (`border` matches `border-top-width`, `inset` matches `top`, ...). `all` matches every property.
     */
    property?: string[];
    /** Time in ms after which the promise is resolved, even if no transition has ended */
    timeout?: number;
};

// Shorthand properties whose longhand properties don't start with "<shorthand>-"
const SHORTHAND_LONGHANDS: Record<string, string[]> = {
    inset: ["top", "right", "bottom", "left"],
    gap: ["row-gap", "column-gap"],
    "grid-gap": ["row-gap", "column-gap"],
    "place-content": ["align-content", "justify-content"],
    "place-items": ["align-items", "justify-items"],
    "place-self": ["align-self", "justify-self"],
    "flex-flow": ["flex-direction", "flex-wrap"],
};

/**
 * Bind a one time `transitionend` event on a DOM element.
 *
 * If the transition is cancelled (`transitioncancel` event) and no new transition
 * on the same property replaces it, the promise is resolved with the `transitioncancel` event (check `e.type`).
 * It is never resolved after a call to `cancel()`.
 */
export default function onTransitionEnd<T extends HTMLElement | SVGElement>(
    $element: T,
    options: OnTransitionEndOptions = {},
): TransitionEndPromise<T> {
    let _resolve: (param: TransitionEndPromiseParameter<T>) => void;
    let isDone = false;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    // HTMLElement and SVGElement share the same animation and transition events,
    // but TypeScript can't pick the right addEventListener overload on the union
    const $listenedElement = $element as HTMLElement;

    const promise = new Promise<TransitionEndPromiseParameter<T>>(function (
        resolve,
    ) {
        _resolve = resolve;
    }) as Omit<TransitionEndPromise<T>, "cancel">;

    function done(e: TransitionEvent | null): void {
        remove();
        _resolve({ e, $target: $element });
    }

    const onTransitionEnd = function (e: TransitionEvent): void {
        if (shouldNotHandleEvent<T>($element, e, options)) {
            return;
        }

        done(e);
    };

    const onTransitionCancel = function (e: TransitionEvent): void {
        if (shouldNotHandleEvent<T>($element, e, options)) {
            return;
        }

        // When a transition is reversed (e.g. on mouse out during a hover transition),
        // a new transition replaces the cancelled one: keep waiting for its end.
        requestAnimationFrame(() => {
            if (!isDone && !hasRunningTransition($element, e)) {
                done(e);
            }
        });
    };

    function remove(): void {
        isDone = true;
        clearTimeout(timeoutId);
        $listenedElement.removeEventListener("transitionend", onTransitionEnd);
        $listenedElement.removeEventListener(
            "transitioncancel",
            onTransitionCancel,
        );
    }

    $listenedElement.addEventListener("transitionend", onTransitionEnd, false);
    $listenedElement.addEventListener(
        "transitioncancel",
        onTransitionCancel,
        false,
    );

    if (typeof options.timeout === "number") {
        timeoutId = setTimeout(() => done(null), options.timeout);
    }

    return {
        then: promise.then.bind(promise),
        cancel: remove,
    };
}

function hasRunningTransition(
    $element: HTMLElement | SVGElement,
    e: TransitionEvent,
): boolean {
    if (typeof $element.getAnimations !== "function") {
        return false;
    }

    const pseudoElement = e.pseudoElement || null;

    return $element.getAnimations({ subtree: true }).some((animation) => {
        const effect = animation.effect as KeyframeEffect | null;

        return (
            animation instanceof CSSTransition &&
            animation.transitionProperty === e.propertyName &&
            effect?.target === $element &&
            (effect.pseudoElement || null) === pseudoElement
        );
    });
}

function matchesProperty(propertyName: string, properties: string[]): boolean {
    return properties.some(
        (property) =>
            property === "all" ||
            property === propertyName ||
            propertyName.startsWith(`${property}-`) ||
            Boolean(SHORTHAND_LONGHANDS[property]?.includes(propertyName)),
    );
}

function shouldNotHandleEvent<T>(
    $element: T,
    e: TransitionEvent,
    options: OnTransitionEndOptions,
): boolean {
    return Boolean(
        e.target !== $element ||
        (options.property &&
            !matchesProperty(e.propertyName, options.property)) ||
        (options.pseudoElement === "after" && e.pseudoElement !== "::after") ||
        (options.pseudoElement === "before" &&
            e.pseudoElement !== "::before") ||
        (options.pseudoElement === "both" && !e.pseudoElement) ||
        (!options.pseudoElement && e.pseudoElement !== ""),
    );
}
