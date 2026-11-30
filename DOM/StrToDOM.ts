/**
 * Convert an html string into a DOM object.
 * If the string doesn't have exactly one root node, a DocumentFragment is returned.
 * Scripts in the html are not executed.
 * Make sure to sanitize (Ex: with DOMPurify) the html before passing it to the function.
 *
 * @example
 * $input = strToDOM<HTMLInputElement>( html );
 */
export function strToDOM<T extends HTMLElement>(html: string): T {
    const $template = document.createElement("template");
    $template.innerHTML = html.trim();

    const $content: DocumentFragment = $template.content;

    return (
        $content.childNodes.length === 1 ? $content.firstChild : $content
    ) as T;
}
