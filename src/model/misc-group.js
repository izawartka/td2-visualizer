import Vector3 from "./vector3";
import Rotation from "./rotation";

export default class MiscGroup {
    pos;
    rot;

    constructor(pos, rot) {
        this.pos = pos;
        this.rot = rot;
    }

    static fromText(text, sceneryFlags) {
        const values = text.split(";");
        const object = new MiscGroup(
            Vector3.fromValuesArray(values, 3), // pos
            Rotation.fromValuesArray(values, 6, sceneryFlags), // rot
        );

        return object;
    }
}
