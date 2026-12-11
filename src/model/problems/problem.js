export default class Problem {
    id;
    type;
    title;
    priority;
    category;
    line;
    location;
    details;

    constructor(id, type, definition, { line, location, details }) {
        Object.assign(this, {
            id,
            type,
            title: definition.title,
            priority: definition.priority,
            category: definition.category,
            line,
            location,
            details: Problem._withoutEmptyValues(details),
        });
    }

    hasDetails() {
        return !!this.location || Object.keys(this.details).length > 0;
    }

    static _withoutEmptyValues(details) {
        return Object.fromEntries(
            Object.entries(details).filter(([, value]) => value !== null && value !== undefined && String(value).trim() !== '')
        );
    }
}
