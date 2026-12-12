import TrackObject from './track-object';
import Vector3 from '../vector3';
import Rotation from '../rotation';
import SceneryParserReporter from "../parsing/scenery-parser-reporter";
import { ProblemDetail } from '../problems/problem-enums';
import TextHelper from '../../helpers/textHelper';

export default class Derailer extends TrackObject {
    type = "Derailer";
    is_left;

    constructor(id, prefab_name, pos, rot, track_id, name) {
        super(id, prefab_name, pos, rot, track_id, name);

        const side = Derailer._parseSide(prefab_name);
        if (side === null) {
            SceneryParserReporter.warn('derailerUnknownDirection', `Failed to determine the direction of derailer: ${prefab_name}`, this.getProblemContext({
                [ProblemDetail.PREFAB]: prefab_name,
            }));
        }
        this.is_left = side === 'l';
    }

    getPrintableDerailerName() {
        return TextHelper.removeTags(this.name) || "Derailer";
    }

    static isDerailer(text) {
        const prefabName = text.split(";", 4)[2];
        const regex = /^wykolejnica(?!_(?:latarnia|belka)).*$/;
        return regex.test(prefabName);
    }

    static _parseSide(prefabName) {
        const regex = /^wykolejnica(?!_(?:latarnia|belka)).*_([lr])(?:[_,].+)?$/;
        return regex.exec(prefabName)?.[1] ?? null;
    }

    static fromText(text, sceneryFlags) {
        const values = text.split(";");
        const obj = new Derailer(
            values[1], // id
            values[2], // prefab_name
            Vector3.fromValuesArray(values, 3), // pos
            Rotation.fromValuesArray(values, 6, sceneryFlags), // rot
            values[9], // track_id
            values[11] // name
        );

        return obj;
    }
}
