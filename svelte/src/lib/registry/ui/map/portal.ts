import type { Attachment } from "svelte/attachments";

/**
 * Counterpart of React's `createPortal`: moves the element into `target` (an
 * element MapLibre owns, such as a marker or popup container) and removes it
 * on cleanup.
 *
 * Attach it to an element whose parent is a Svelte-owned element (for example
 * `<div hidden><div {@attach portal(el)}>…</div></div>`), never to a component's
 * root node: Svelte removes root nodes by walking their siblings, which would
 * walk into `target` once the node has moved. Blocks inside the moved element
 * keep working, and context flows through as usual.
 */
export function portal(target: HTMLElement): Attachment<HTMLElement> {
	return (node) => {
		target.appendChild(node);
		return () => node.remove();
	};
}
