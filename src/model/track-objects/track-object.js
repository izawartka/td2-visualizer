import SceneryObject from '../scenery-object';
import SceneryParserReporter from '../parsing/scenery-parser-reporter';
import Vector3 from '../vector3';
import Rotation from '../rotation';
import { ProblemDetail } from '../problems/problem-enums';

export default class TrackObject extends SceneryObject {
    prefab_name;
    track_id;
    name;
    category = "track-objects";
    type = "TrackObject";
    track;
    applied = false;

    constructor(id, prefab_name, pos, rot, track_id, name) {
        super(id, pos, rot);
        Object.assign(this, {
            prefab_name,
            track_id,
            name
        });
    }

    static fromText(text, sceneryFlags) {
        const values = text.split(";");
        const obj = new TrackObject(
            values[1], // id
            values[2], // prefab_name
            Vector3.fromValuesArray(values, 3), // pos
            Rotation.fromValuesArray(values, 6, sceneryFlags), // rot
            values[9], // track_id
            values[11] // name
        );

        return obj;
    }

    applyObject(scenery) {
        if(this.applied) return; // already applied
        this.applied = true;

        const track = scenery.getObject('tracks', this.track_id);
        if (!track) {
            SceneryParserReporter.warn('trackObjectCannotBeApplied', `TrackObject ${this.id} cannot be applied: track ${this.track_id} not found`, this.getProblemContext({
                [ProblemDetail.MISSING_TRACK]: this.track_id,
            }));
            return;
        }
        this.track = track;
    }

    getProblemContext(details = {}) {
        return super.getProblemContext({
            [ProblemDetail.OBJECT]: this.id,
            [ProblemDetail.NAME]: this.name,
            ...details,
        });
    }
}
