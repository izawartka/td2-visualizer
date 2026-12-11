import SceneryObject from "../scenery-object";
import { ElectrificationStatus } from "../electrification-status";
import {TrackConnectionEnd, getEndName} from "../track-connection";
import { ProblemDetail } from "../problems/problem-enums";
import SceneryParserReporter from "../parsing/scenery-parser-reporter";

const zeroLengthThresholdSq = 0.001;

export const TrackSource = {
    STANDARD: Symbol("TrackSource.STANDARD"),
    SWITCH: Symbol("TrackSource.SWITCH"),
    ROUTE: Symbol("TrackSource.ROUTE"),
};

export const TrackShape = {
    STRAIGHT: Symbol("TrackShape.STRAIGHT"),
    ARC: Symbol("TrackShape.ARC"),
    BEZIER: Symbol("TrackShape.BEZIER"),
};

export default class Track extends SceneryObject {
    len;
    r;
    id_station;
    id_isolation;
    maxspeed;
    derailspeed;
    category = "tracks";
    type = "Track";
    connections = [];
    start_slope;
    end_slope;
    start_cant = 0;
    end_cant = 0;
    prefab_name;
    switch = null;
    route = null;
    electrificationStatus = ElectrificationStatus.NOT_CHECKED;
    hasNEVP = false;
    source;
    shape;

    constructor(id, pos, rot, len, r, connections, id_station, start_slope, end_slope, id_isolation, prefab_name, maxspeed, derailspeed, source, shape) {
        super(id, pos, rot);
        Object.assign(this, {
            len, r,
            connections,
            id_station,
            start_slope, end_slope,
            id_isolation,
            prefab_name,
            maxspeed, derailspeed,
            source,
            shape,
        });
    }

    hasNoMaterials() {
        if(!this.prefab_name) return false;
        const materials = this.prefab_name.split(',');
        if(materials.length < 3) return false;

        return materials[0] === 'none-slp' && materials[2] === 'trans-mat';
    }

    isUnusedSwitchTrack() {
        return this.source === TrackSource.SWITCH && this.connections.length === 0;
    }

    getStartAngleXZ() {
        throw new Error("getStartAngleXZ() must be implemented in subclass");
    }

    getEndAngleXZ() {
        throw new Error("getEndAngleXZ() must be implemented in subclass");
    }

    getAngleXZForEnd(end) {
        if (end === TrackConnectionEnd.START) return this.getStartAngleXZ();
        else return this.getEndAngleXZ();
    }

    getOutwardAngleXZ(end) {
        const angle = this.getAngleXZForEnd(end);
        return end === TrackConnectionEnd.START ? angle + Math.PI : angle;
    }

    getOutwardSlope(end) {
        return end === TrackConnectionEnd.START ? -this.start_slope : this.end_slope;
    }

    getOutwardCant(end) {
        return end === TrackConnectionEnd.START ? -this.start_cant : this.end_cant;
    }

    getPointAtDist(_dist, _fromEnd) {
        throw new Error("getPointAtDist() must be implemented in subclass");
    }

    static numberPairFromText(text) {
        const [start, end = start] = (text ?? '').split(",", 2).map((value) => parseFloat(value) || 0);
        return [start, end];
    }

    static isMaxspeedAboveDerailspeed(maxspeed, derailspeed) {
        return derailspeed > 0 && maxspeed > derailspeed;
    }

    hasEndConnection(end) {
        return this.connections.some((connection) => connection.end === end);
    }

    hasZeroLength() {
        return this.points.start.distanceSq(this.points.end) < zeroLengthThresholdSq;
    }

    getEndPos(end) {
        return end === TrackConnectionEnd.START ? this.points.start : this.points.end;
    }

    getCloserEndPos(pos) {
        const distStartSq = pos.distanceSq(this.points.start);
        const distEndSq = pos.distanceSq(this.points.end);
        if (distStartSq < distEndSq) {
            return this.points.start;
        } else {
            return this.points.end;
        }
    }

    getRenderBounds() {
        return Object.values(this.points);
    }

    applyObject(scenery) {
        super.applyObject(scenery);
        if (this.source === TrackSource.STANDARD) this._validate();
    }

    _validate() {
        if (this.hasZeroLength()) {
            SceneryParserReporter.warn('zeroLengthTrack', `Track ${this.id} has zero length`, this.getProblemContext());
        }

        if (Track.isMaxspeedAboveDerailspeed(this.maxspeed, this.derailspeed)) {
            SceneryParserReporter.warn('maxspeedAboveDerailspeed', `Track ${this.id} has max speed ${this.maxspeed} above its derail speed ${this.derailspeed}`, this.getProblemContext({
                [ProblemDetail.MAX_SPEED]: this.maxspeed,
                [ProblemDetail.DERAIL_SPEED]: this.derailspeed,
            }));
        }
    }

    getProblemContext(details = {}) {
        return {
            ...super.getProblemContext({
                [ProblemDetail.TRACK]: this.id,
                [ProblemDetail.SWITCH]: this.switch?.id_switch,
                [ProblemDetail.ROUTE]: this.route?.route_name,
                ...details,
            }),
            location: this.points.middle,
        };
    }

    getEndProblemContext(end, details = {}) {
        return {
            ...this.getProblemContext({
                [ProblemDetail.TRACK_END]: getEndName(end),
                ...details,
            }),
            location: this.getEndPos(end),
        };
    }
}
