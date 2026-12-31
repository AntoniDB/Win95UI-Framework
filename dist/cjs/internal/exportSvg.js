"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.exportSvg = exportSvg;
/** Copies a drawing as a document of its own, without what only makes sense on screen (`data-screen-only`). */
function exportSvg(content, bounds, background, margin = 16) {
    const x = Math.floor(bounds.x - margin);
    const y = Math.floor(bounds.y - margin);
    const width = Math.ceil(bounds.width + margin * 2);
    const height = Math.ceil(bounds.height + margin * 2);
    const copy = content.cloneNode(true);
    copy.removeAttribute('transform');
    copy.querySelectorAll('[data-screen-only]').forEach((el) => el.remove());
    copy.querySelectorAll('[tabindex]').forEach((el) => {
        ['class', 'role', 'tabindex', 'aria-label', 'aria-pressed'].forEach((name) => el.removeAttribute(name));
    });
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('width', String(width));
    svg.setAttribute('height', String(height));
    svg.setAttribute('viewBox', `${x} ${y} ${width} ${height}`);
    const back = document.createElementNS(ns, 'rect');
    Object.entries({ x, y, width, height, fill: background }).forEach(([k, v]) => back.setAttribute(k, String(v)));
    svg.append(back, copy);
    return new XMLSerializer().serializeToString(svg);
}
