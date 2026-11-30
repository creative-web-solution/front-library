const emptyRe = /(^$)|(^[\s]*$)/i;

export default function isEmpty(value: Nullable<string | string[]>): boolean {
    if (typeof value === "undefined" || value === null) {
        return true;
    }
    if (Array.isArray(value)) {
        return value.length === 0;
    }
    return emptyRe.test(value);
}
