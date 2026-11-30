type LoadEvent = "load" | "error" | "complete";

type ImageElement = HTMLImageElement | SVGImageElement;

const XLINK_NS = "http://www.w3.org/1999/xlink";

interface CallbackParam {
    $element: Element;
    type: LoadEvent;
}

interface PromiseLoad extends Promise<CallbackParam> {
    cancel();
}

interface PromisesLoad extends Promise<CallbackParam[]> {
    cancel();
}

function getSvgHref($element: SVGImageElement): string {
    return (
        $element.getAttribute("href") ||
        $element.getAttributeNS(XLINK_NS, "href") ||
        ""
    );
}

function hasSource($element: HTMLImageElement): boolean {
    return (
        $element.hasAttribute("src") ||
        $element.hasAttribute("srcset") ||
        $element.parentNode instanceof HTMLPictureElement
    );
}

export function onImageLoad(
    $element: ImageElement,
    callback?: (data: CallbackParam) => void,
    handleError = false,
): PromiseLoad {
    let _resolve, _reject;
    const state: {
        $img: ImageElement | null;
        cancelled: boolean;
    } = {
        $img: null,
        cancelled: false,
    };

    function clean() {
        if (!state.$img) {
            return;
        }
        state.$img.removeEventListener("error", onImageLoaded);
        state.$img.removeEventListener("load", onImageLoaded);
        state.$img = null;
    }

    const promResult: PromiseLoad = new Promise(function (resolve, reject) {
        _resolve = resolve;
        _reject = reject;
    }) as PromiseLoad;
    promResult.cancel = function () {
        state.cancelled = true;
        clean();
    };

    function done(type: LoadEvent) {
        const callbackObjectParam: CallbackParam = {
            $element,
            type,
        };

        callback?.(callbackObjectParam);

        if (handleError && type === "error") {
            _reject();
            return;
        }

        _resolve(callbackObjectParam);
    }

    function onImageLoaded(e) {
        clean();
        done(e.type as LoadEvent);
    }

    // Deferred so the callback is never called before onImageLoad returns
    Promise.resolve().then(() => {
        if (state.cancelled) {
            return;
        }

        if ($element instanceof HTMLImageElement) {
            // Image already processed: `complete` is also true when loading failed
            if (hasSource($element) && $element.complete) {
                done($element.naturalWidth === 0 ? "error" : "complete");
                return;
            }

            state.$img = $element;
        } else {
            // SVG <image> has no `complete` property: a loaded image never
            // fires `load` again, so its href is loaded in a new image
            const href = getSvgHref($element);

            if (href) {
                state.$img = document.createElement("IMG") as HTMLImageElement;
                state.$img.src = href;
            } else {
                state.$img = $element;
            }
        }

        state.$img.addEventListener("error", onImageLoaded);
        state.$img.addEventListener("load", onImageLoaded);
    });

    return promResult;
}

export function onAllImagesLoad(
    $images: NodeListOf<ImageElement> | ImageElement[],
    callback?: (data: CallbackParam) => void,
    handleError = false,
): PromisesLoad {
    const promArray: PromiseLoad[] = [];

    $images.forEach(($img) => {
        promArray.push(onImageLoad($img, callback, handleError));
    });

    const promResult: PromisesLoad = Promise.all(promArray) as PromisesLoad;

    promResult.cancel = function () {
        promArray.forEach((imageLoad) => {
            imageLoad.cancel();
        });
    };

    return promResult;
}
