import Rotation from "../rotation";
import SceneryObject from "../scenery-object";
import Vector3 from "../vector3";
import { ProblemDetail } from "../problems/problem-enums";

export default class Misc extends SceneryObject {
    prefab_name;
    name;
    yawData;
    category = "misc";
    type = "Misc";

    constructor(id, misc_id, prefab_name, pos, rot, yawData, name) {
        super(id, pos, rot);
        Object.assign(this, {
            misc_id,
            prefab_name,
            name,
            yawData
        });
    }

    static fromText(id, text, miscGroups = [], sceneryFlags) {
        const values = text.split(";");

        const object = new Misc(
            id, // id
            values[1], // misc_id
            values[2], // prefab_name
            ...Misc.applyGroupTransforms(
                Vector3.fromValuesArray(values, 3), // pos
                Rotation.fromValuesArray(values, 6, sceneryFlags), // rot
                miscGroups
            ),
            values[9] // name
        );

        return object;
    }

    getProblemContext(details = {}) {
        return super.getProblemContext({
            [ProblemDetail.NAME]: this.name,
            [ProblemDetail.PREFAB]: this.prefab_name,
            ...details,
        });
    }

    static applyGroupTransforms(localPos, localRot, miscGroups) {
        if (!miscGroups.length) {
            return [ localPos, localRot, localRot.quaternion.getMiscYawData() ];
        }

        let worldQuat = localRot.quaternion;
        let worldPos = localPos;

        for (const group of miscGroups) {
            const groupQuat = group.rot.quaternion;
            worldPos = groupQuat.rotateVector(worldPos).add(group.pos);
            worldQuat = groupQuat.multiply(worldQuat).normalize();
        }

        return [ worldPos, Rotation.fromQuaternion(worldQuat), worldQuat.getMiscYawData() ];
    }
}
