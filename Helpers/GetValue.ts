function cleanFieldsValue(value: any): string {
    if (typeof value === "undefined" || value === null) {
        return "";
    } else if (typeof value === "string") {
        return value;
    } else if (typeof value === "number") {
        return `${value}`;
    } else {
        return value?.toString?.() ?? "";
    }
}

/**
 * Get the value of a form field (get from jQuery)
 *
 * @example value = getValue( $input )
 *
 * @returns The value of the form field
 */
export function getValue(
    $input: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement,
): string | string[] {
    if ($input instanceof HTMLSelectElement) {
        let value, i;

        const options = $input.options;
        const index = $input.selectedIndex;
        const one = $input.type === "select-one" || index < 0;
        const values: string[] = [];
        const max = one ? index + 1 : options.length;

        i = index < 0 ? max : one ? index : 0;

        // Loop through all the selected options
        for (; i < max; i++) {
            const option = options[i];

            if (
                // oldIE doesn't update selected after form reset (#2551)
                (option.selected || i === index) &&
                // Don't return options that are disabled or in a disabled optgroup
                !option.disabled &&
                (!(option.parentNode as HTMLSelectElement).disabled ||
                    option.parentNode?.nodeName !== "OPTGROUP")
            ) {
                // Get the specific value for the option
                value = option.getAttribute("value");

                if (value == null || typeof value === "undefined") {
                    value = option.text;
                }

                value = cleanFieldsValue(value);

                if (one) {
                    return value;
                }

                values.push(value);
            }
        }

        return $input.type === "select-one" ? "" : values;
    } else if ($input.type === "radio") {
        let value;
        const $radio = $input as HTMLInputElement;

        if (!$radio.name) {
            return cleanFieldsValue(
                $radio.checked && !$radio.disabled ? $radio.value : "",
            );
        }

        const $groupFields = Array.from(
            ($radio.form ?? document).querySelectorAll<HTMLInputElement>(
                `input[type="radio"][name="${CSS.escape($radio.name)}"]`,
            ),
        ).filter(($field) => $field.form === $radio.form);

        for (const $field of $groupFields) {
            if ($field.checked && !$field.disabled) {
                value = $field.value;
                break;
            }
        }

        return cleanFieldsValue(value);
    } else if ($input.type === "checkbox") {
        const $checkbox = $input as HTMLInputElement;

        return cleanFieldsValue($checkbox.checked ? $checkbox.value : "");
    }

    return cleanFieldsValue(($input as HTMLInputElement).value);
}
