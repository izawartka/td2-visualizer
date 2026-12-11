import Misc from "./misc.js";
import SceneryParserReporter from "../parsing/scenery-parser-reporter.js";
import Vector3 from "../vector3.js";
import Rotation from "../rotation.js";
import DefinedPlatforms from "../defs/defined-platforms.js";

export default class Platform extends Misc {
    type = "Platform";
    def = null;

    constructor(id, misc_id, prefab_name, pos, rot, yawData, name) {
        super(id, misc_id, prefab_name, pos, rot, yawData, name);

        this.def = Platform.getDef(prefab_name);
        if (!this.def) {
            SceneryParserReporter.warn('platformUndefinedPrefabName', `Platform ${name} has an undefined prefab name ${prefab_name}`, this.getProblemContext());
        }
    }

    static isPlatform(prefabName) {
        const regex = /^(platform|peron|wgt_peron)(?!_cover)/i;
        return regex.test(prefabName);
    }

    static fromText(id, text, miscGroups = [], sceneryFlags) {
        const values = text.split(";");
        const object = new Platform(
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

    static getDef(prefabName) {
        const def = DefinedPlatforms[prefabName];
        if (!def) return null;

        if(def.alias) return Platform.getDef(def.alias);
        return def;
    }
}
