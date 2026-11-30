/**
 * Remove an object from a list. Doesn't change the original list.
 *
 * @example
 * modifiedArray = slice( list, obj )
 *
 * @returns New modified list
 */
export function slice(list: any[], what: any, all = false): any[] {
    if (!list) {
        return list;
    }

    const index = list.indexOf(what);

    if (index === -1) {
        return list;
    }

    if (all) {
        return list.filter((item) => item !== what);
    }

    const modifiedList = [...list];
    modifiedList.splice(index, 1);

    return modifiedList;
}
