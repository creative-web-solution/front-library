type AriaAnnouncementHelperBaseOptions = {
    /** In words/minute. Average is between 150 and 200
     * @default 175
     */
    estimatedSpeechSpeed?: number;
};
type AriaAnnouncementHelperSelectorsOptions =
    AriaAnnouncementHelperBaseOptions & {
        assertiveAreaSelector: string;
        politeAreaSelector: string;
    };
type AriaAnnouncementHelperCssClassOptions =
    AriaAnnouncementHelperBaseOptions & {
        /** `%s` is replaced by the priority. Without `%s`, `-polite` and `-assertive` are added at the end.
         * @default "announcement-%s"
         */
        baseId?: string;
        areaCssClass?: string;
    };
type AriaAnnouncementOptions = OneOf<
    [
        AriaAnnouncementHelperSelectorsOptions,
        AriaAnnouncementHelperCssClassOptions,
    ]
>;

type MessagePriority = "polite" | "assertive";

type Message = {
    message: string;
    priority: MessagePriority;
};

const PRIORITIES: Record<MessagePriority, MessagePriority> = {
    assertive: "assertive",
    polite: "polite",
} as const;

const ESTIMATED_WORDS_BY_MINUTES_SPEED = 175;
const DEFAULT_BASE_ID = "announcement-%s";
/** Minimum time a message stays in its area before the next one, in ms */
const MIN_MESSAGE_DURATION = 1000;
/** Delay between emptying an area and writing the new message, so a repeated message is read again */
const UPDATE_DELAY = 100;

export default class AriaAnnouncementHelper {
    #$assertiveArea!: HTMLElement;
    /** Areas created by the helper (not found with a selector), removed on dispose */
    #$createdAreas: HTMLElement[] = [];
    #estimatedSpeechSpeed: number;
    /** Message being read, `null` when nothing is read */
    #currentMessage: Message | null = null;
    #isDisposed: boolean = false;
    /** Assertive messages are always before polite ones */
    #messages: Message[] = [];
    #options?: AriaAnnouncementOptions;
    #$politeArea!: HTMLElement;
    #timeoutId: ReturnType<typeof setTimeout> = -1;
    #updateTimeoutId: ReturnType<typeof setTimeout> = -1;

    constructor(options?: AriaAnnouncementOptions) {
        this.#options = options;
        this.#estimatedSpeechSpeed =
            this.#options?.estimatedSpeechSpeed ??
            ESTIMATED_WORDS_BY_MINUTES_SPEED;
        this.#createElements();
    }

    #createElements(): void {
        this.#$politeArea = this.#createArea(
            PRIORITIES.polite,
            (this.#options as AriaAnnouncementHelperSelectorsOptions)
                ?.politeAreaSelector,
        );
        this.#$assertiveArea = this.#createArea(
            PRIORITIES.assertive,
            (this.#options as AriaAnnouncementHelperSelectorsOptions)
                ?.assertiveAreaSelector,
        );
    }

    #createArea(priority: MessagePriority, selector?: string): HTMLElement {
        let $element: HTMLElement | null = null;
        if (selector) {
            $element = document.querySelector<HTMLElement>(selector);
        }
        if (!$element) {
            $element = document.createElement("div");
            const areaCssClass = (
                this.#options as AriaAnnouncementHelperCssClassOptions
            )?.areaCssClass;
            if (areaCssClass) {
                $element.classList.add(areaCssClass);
            }

            document.body.appendChild($element);
            this.#$createdAreas.push($element);
        }

        const idTemplate = this.#options?.baseId
            ? this.#options.baseId
            : DEFAULT_BASE_ID;

        $element.id =
            $element.id ||
            (idTemplate.includes("%s")
                ? idTemplate.replace("%s", priority)
                : `${idTemplate}-${priority}`);
        $element.setAttribute("aria-live", priority);
        $element.setAttribute("aria-atomic", "true");

        return $element;
    }

    assertiveMessage(message: string): this {
        this.#addMessage(message, PRIORITIES.assertive);
        return this;
    }

    politeMessage(message: string): this {
        this.#addMessage(message, PRIORITIES.polite);
        return this;
    }

    #addMessage(message: string, priority: MessagePriority): void {
        if (this.#isDisposed) {
            return;
        }

        if (priority === PRIORITIES.polite) {
            this.#messages.push({ message, priority });
            this.#processMessages();
            return;
        }

        // Assertive: after the other assertive messages, before the polite ones
        this.#insertBeforePoliteMessages({ message, priority });

        if (this.#currentMessage?.priority === PRIORITIES.polite) {
            this.#interruptPoliteMessage();
        }

        this.#processMessages();
    }

    /** Stop the polite message being read and put it back first in the polite messages */
    #interruptPoliteMessage(): void {
        const interruptedMessage = this.#currentMessage!;
        this.#stopCurrentMessage();
        this.#insertBeforePoliteMessages(interruptedMessage);
    }

    #insertBeforePoliteMessages(item: Message): void {
        const firstPoliteIndex = this.#messages.findIndex(
            ({ priority }) => priority === PRIORITIES.polite,
        );
        this.#messages.splice(
            firstPoliteIndex === -1 ? this.#messages.length : firstPoliteIndex,
            0,
            item,
        );
    }

    #stopCurrentMessage(): void {
        clearTimeout(this.#timeoutId);
        clearTimeout(this.#updateTimeoutId);
        this.#currentMessage = null;
    }

    #processMessages(): void {
        if (this.#currentMessage || this.#messages.length === 0) {
            return;
        }
        this.#currentMessage = this.#messages.shift()!;
        this.#clearZones();

        const { message, priority } = this.#currentMessage;

        this.#updateZone(
            message,
            priority === PRIORITIES.assertive
                ? this.#$assertiveArea
                : this.#$politeArea,
        );

        this.#timeoutId = setTimeout(() => {
            this.#currentMessage = null;
            this.#processMessages();
        }, this.#timeEstimationInMs(message));
    }

    #updateZone(message: string, $element: HTMLElement): void {
        this.#updateTimeoutId = setTimeout(() => {
            $element.textContent = message;
        }, UPDATE_DELAY);
    }

    #timeEstimationInMs(texte: string): number {
        const wordsCount = texte.trim().split(/\s+/).length;
        return Math.max(
            MIN_MESSAGE_DURATION,
            UPDATE_DELAY +
                (wordsCount / this.#estimatedSpeechSpeed) * 60 * 1000,
        );
    }

    clearAll(): this {
        this.#messages.length = 0;
        this.#stopCurrentMessage();
        this.#clearZones();
        return this;
    }

    /**
     * Stop all announcements and remove the areas created by the helper.
     * Areas found with `politeAreaSelector` or `assertiveAreaSelector` are only emptied.
     * After this, new messages are ignored.
     */
    dispose(): void {
        this.clearAll();
        this.#isDisposed = true;
        this.#$createdAreas.forEach(($area) => $area.remove());
        this.#$createdAreas.length = 0;
    }

    #clearZones(): void {
        this.#$politeArea.textContent = "";
        this.#$assertiveArea.textContent = "";
    }
}
