import SpecialObject from "./special-object.js";
import Vector3 from "../vector3.js";
import Rotation from "../rotation.js";

export default class MainCamera extends SpecialObject {
    pos;
    rot;
    type = "MainCamera";

    constructor(pos, rot) {
        super();
        Object.assign(this, {
            pos, rot
        });
    }

    static fromText(text, sceneryFlags) {        
        const values = text.split(";");
        const mainCamera = new MainCamera(
            Vector3.fromValuesArray(values, 3), // pos
            Rotation.fromValuesArray(values, 6, sceneryFlags), // rot
        );

        return mainCamera;
    }
}
