export default class SceneryObject {
    id;
    pos;
    rot;
    sourceLine = null;

    constructor(id, pos, rot) {
        Object.assign(this, {
            id,
            pos,
            rot
        });
    }

    static fromText(text) {
        throw new Error("fromText() must be implemented in subclass");
    }

    applyObject(scenery) {

    }

    getRenderBounds() {
        return [this.pos];
    }

    getProblemContext(details = {}) {
        return {
            line: this.sourceLine,
            location: this.pos,
            details,
        };
    }
}