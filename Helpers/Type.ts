const CLASS_TO_TYPE: { [key: string]: string } = {};
const CORE_TO_STRING = CLASS_TO_TYPE.toString;
const CORE_HAS_OWN = CLASS_TO_TYPE.hasOwnProperty;

/**
 * Check the type of an object
 *
 * @example
 * boolean = isType( obj, 'String' )
 *
 * @returns true if the object is in the asked type
 */
export function isType(obj: any, type: string): boolean {
    return Object.prototype.toString.call(obj).indexOf(type) > -1;
}

/**
 * Return true if the objec is an Array
 *
 * @example
 * boolean = isArray( obj )
 */
export function isArray(obj: any): boolean {
    return isType(obj, "Array");
}

/**
 * Return true if the object is a Function
 *
 * @example
 * boolean = isFunction( obj )
 */
export function isFunction(obj: any): boolean {
    return isType(obj, "Function");
}

/**
 * Return true if the object is a String
 *
 * @example
 * boolean = isString( obj )
 */
export function isString(obj: any): boolean {
    return isType(obj, "String");
}

/**
 * Return true if the object is a Number
 *
 * @example
 * boolean = isNumber( obj )
 */
export function isNumber(obj: any): boolean {
    return isType(obj, "Number");
}

export const isPlainObject = (v: unknown): v is PlainObject => {
    if (v === null || typeof v !== "object") {
        return false;
    }
    const proto = Object.getPrototypeOf(v);
    return proto === null || proto === Object.prototype;
};
