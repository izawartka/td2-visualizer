import Vector3 from "./vector3";
import Rotation from "./rotation";
import Misc from "./misc/misc";

export default class MiscGroup {
    pos;
    rot;
    worldPos;
    sourceLine = null;

    constructor(pos, rot, parentGroups) {
        this.pos = pos;
        this.rot = rot;
        [this.worldPos] = Misc.applyGroupTransforms(pos, rot, parentGroups);
    }

    static fromText(text, parentGroups, sceneryFlags) {
        const values = text.split(";");
        const object = new MiscGroup(
            Vector3.fromValuesArray(values, 3), // pos
            Rotation.fromValuesArray(values, 6, sceneryFlags), // rot
            parentGroups,
        );

        return object;
    }

    getProblemContext() {
        return {
            line: this.sourceLine,
            location: this.worldPos,
        };
    }
}
