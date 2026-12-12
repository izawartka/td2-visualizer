import Misc from "./misc.js";
import SceneryParserReporter from "../parsing/scenery-parser-reporter.js";
import Vector3 from "../vector3.js";
import Rotation from "../rotation.js";
import DefinedSignalBoxes from "../defs/defined-signalboxes.js";
import TextHelper from "../../helpers/textHelper.js";

export default class SignalBox extends Misc {
    type = "SignalBox";
    applied = false;
    def = null;

    constructor(id, misc_id, prefab_name, pos, rot, yawData, name) {
        super(id, misc_id, prefab_name, pos, rot, yawData, name);

        this.def = SignalBox.getDef(name, prefab_name);
        if (this.def.undef) {
            SceneryParserReporter.warn('signalBoxUndefinedPrefabName', `SignalBox ${name} has an undefined prefab name ${prefab_name}`, this.getProblemContext());
        }
    }

    getPrintableSignalBoxName() {
        return TextHelper.removeTags(this.name) || "Signal box";
    }

    applyObject(scenery) {
        if(this.applied) return; // already applied
        this.applied = true;

        scenery.addSignalBox(this);
    }

    getFinalRotation() {
        const baseRot = this.yawData.yaw || this.rot.y || 0;
        const defRot = (this.def?.rot || 0) * 90;
        return baseRot + defRot + 180;
    }

    static isSignalBox(prefabName) { 
        return prefabName.startsWith('SignalBox');
    }

    static fromText(id, text, miscGroups = [], sceneryFlags) {        
        const values = text.split(";");
        const object = new SignalBox(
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

    static getDef(name, prefabName) {
        let def = DefinedSignalBoxes[prefabName];
        if (!def) {
            def = {
                rot: 0,
                undef: true,
            };
        }

        if (def.rot === undefined) def.rot = 0;
        def.skp = name.toLowerCase().indexOf('skp') >= 0 || !isNaN(parseFloat(name));
        def.icon = SignalBox.getIcon(def);

        return def;
    }

    static getIcon(def) {
        if (def.undef) {
            return 'signalbox-undef.svg';
        } else if (def.empty) {
            return 'signalbox-empty.svg';
        } else if (def.skp) {
            return 'signalbox-skp.svg';
        } else {
            return 'signalbox.svg';
        }
    }
}
