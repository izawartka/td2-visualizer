import Vector3 from "./vector3";
import Quaternion from "./quaternion";
import AngleHelper from "../helpers/angleHelper";

export default class Rotation extends Vector3 {
    quaternion;

    constructor(x = 0, y = 0, z = 0, quaternion = null) {
        super(x, y, z);
        this.quaternion = quaternion
            ?? Quaternion.fromEulerAnglesRad(AngleHelper.vectorDegToRad(this)).normalize();
    }

    static fromText(text, sceneryFlags) {
        return Rotation.fromValuesArray(text.split(";"), 0, sceneryFlags);
    }

    /**
     * Since scenery info version 32 rotations are stored as the x, y, z components of a unit quaternion,
     * before that as euler angles in degrees.
     */
    static fromValuesArray(values, startIndex = 0, sceneryFlags = {}) {
        const x = parseFloat(values[startIndex]);
        const y = parseFloat(values[startIndex + 1]);
        const z = parseFloat(values[startIndex + 2]);

        if (!sceneryFlags.useQuaternionRotation) return new Rotation(x, y, z);

        return Rotation.fromQuaternion(Quaternion.fromXYZ(x, y, z));
    }

    static fromQuaternion(quaternion) {
        const rad = quaternion.toEulerAnglesRad();
        return new Rotation(
            Rotation._radToNormalizedDeg(rad.x),
            Rotation._radToNormalizedDeg(rad.y),
            Rotation._radToNormalizedDeg(rad.z),
            quaternion,
        );
    }

    static zero() {
        return new Rotation(0, 0, 0, Quaternion.identity());
    }

    static _radToNormalizedDeg(angle) {
        return AngleHelper.normalizeDegAngle(AngleHelper.radToDeg(angle));
    }
}
