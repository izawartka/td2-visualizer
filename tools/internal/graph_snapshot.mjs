//
//    [ OBJECT GRAPH SNAPSHOT ]
//    by masuo
//    v1.0
//
//    Serializes an object graph, including its class names and shared and circular references,
//    to a deterministic string, so that two graphs can be compared for equality.
//
//    Not to be run directly; this is a module for the lite_export.mjs script.
//

function encodeNumber(value) {
    if (Object.is(value, -0)) return { number: '-0' };
    return Number.isFinite(value) ? value : { number: String(value) };
}

function encodeValue(value, register) {
    switch (typeof value) {
        case 'undefined':
            return { undefined: true };
        case 'function':
            return { function: value.name };
        case 'symbol':
            return { symbol: value.description };
        case 'number':
            return encodeNumber(value);
        case 'object':
            return value === null ? null : { ref: register(value) };
        default:
            return value;
    }
}

function encodeObject(object, encode) {
    if (Array.isArray(object)) return { type: 'Array', items: object.map(encode) };
    if (object instanceof RegExp) return { type: 'RegExp', source: String(object) };
    if (object instanceof Map) return { type: 'Map', entries: [...object].map((entry) => entry.map(encode)) };
    if (object instanceof Set) return { type: 'Set', items: [...object].map(encode) };

    const entries = Object.entries(object).map(([key, value]) => [key, encode(value)]);
    return { type: object.constructor?.name ?? 'null', entries };
}

export function snapshotGraph(root) {
    const ids = new Map();
    const pending = [];
    const register = (object) => {
        if (!ids.has(object)) {
            ids.set(object, ids.size);
            pending.push(object);
        }
        return ids.get(object);
    };
    const encode = (value) => encodeValue(value, register);

    const nodes = [];
    register(root);
    for (let index = 0; index < pending.length; index++) nodes.push(encodeObject(pending[index], encode));

    return JSON.stringify(nodes);
}
