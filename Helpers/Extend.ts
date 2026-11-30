import { isPlainObject } from "./Type";

type UnionToIntersection<U> = (
    U extends unknown ? (x: U) => void : never
) extends (x: infer I) => void
    ? I
    : never;

type DeepPartial<T> = {
    [K in keyof T]?: T[K] extends Function | readonly unknown[]
        ? T[K]
        : T[K] extends object
          ? DeepPartial<T[K]>
          : T[K];
};

type RequiredKeys<T> = {
    [K in keyof T]-?: {} extends Pick<T, K> ? never : K;
}[keyof T];

type CoveredKeys<T, D> = {
    [K in keyof T]-?: K extends RequiredKeys<D>
        ? K extends keyof D
            ? D[K] extends T[K]
                ? K
                : never
            : never
        : never;
}[keyof T];

type MissingKeys<T, D> = Exclude<RequiredKeys<T>, CoveredKeys<T, D>>;

type OptionsFor<T, D> = Pick<T, MissingKeys<T, D>> &
    DeepPartial<Omit<T, MissingKeys<T, D>>>;

const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

const clone = <V>(v: V): V =>
    (Array.isArray(v)
        ? v.map(clone)
        : isPlainObject(v)
          ? deepExtend({}, v)
          : v) as V;

function deepExtend<T extends object, S extends object[]>(
    target: T,
    ...sources: S
): T & UnionToIntersection<S[number]> {
    const t = target as PlainObject;
    for (const source of sources) {
        if (!isPlainObject(source)) {
            continue;
        }
        for (const key of Object.keys(source)) {
            if (FORBIDDEN_KEYS.has(key)) {
                continue;
            }

            const value = source[key];
            if (value === undefined || value === target) {
                continue;
            }

            if (isPlainObject(value) && isPlainObject(t[key])) {
                deepExtend(t[key] as PlainObject, value);
                continue;
            }

            t[key] = clone(value);
        }
    }
    return target as T & UnionToIntersection<S[number]>;
}

/**
 * Clone the properties of an object and its children (deep copy)
 *
 * @example
 * clonedObject = copy(target)
 */
export function copy(target: any): any {
    return deepExtend({}, target);
}

/**
 * Merge the properties of an object and its children (deep merge) with others objects.
 * It doesn't modify the target object.
 *
 * @example
 * extendedObject = extend(target, obj1, obj2)
 */
export function extend(...args: any[]): any {
    return deepExtend({}, ...args);
}

/**
 * Handle merge of default options
 *
 * const createConfig = defineDefaults<ConfigType>()({
 *  prop1: "test",
 *  ...
 * })
 *
 * const options = createConfig(userOptions)
 */
export function defineDefaults<T extends object>() {
    return <D extends DeepPartial<T>>(defaults: D) =>
        (options: OptionsFor<T, D>): T =>
            deepExtend({}, defaults, options) as T;
}
