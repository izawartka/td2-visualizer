import AngleHelper from "../../helpers/angleHelper";
import Track, {TrackShape, TrackSource} from "./track";
import Vector3 from "../vector3";
import Rotation from "../rotation";
import TrackConnection, {TrackConnectionEnd} from "../track-connection";
import {ElectrificationStatus} from "../electrification-status";
import CurveHelper from "../../helpers/curveHelper";

export default class StandardTrack extends Track  {
    type = "StandardTrack";
    points = {
        start: Vector3.zero(),
        end: Vector3.zero(),
        middle: Vector3.zero(),
    };
    /**
     * Whether the elevation along the track comes from its slopes (flat rotation)
     * rather than from the tilt of its rotation, which already includes the slope
     */
    elevationFromSlopes;

    constructor(id, start, rot, len, r, connections, id_station, start_slope, end_slope, id_isolation, prefab_name, maxspeed, derailspeed, source, elevationFromSlopes) {
        const shape = r === 0 ? TrackShape.STRAIGHT : TrackShape.ARC;
        super(id, start, rot, len, r, connections, id_station, start_slope, end_slope, id_isolation, prefab_name, maxspeed, derailspeed, source, shape);
        this.elevationFromSlopes = elevationFromSlopes;
        this._calcPoints();
    }

    _transformPoint(point) {
        const rotRad = AngleHelper.vectorDegToRad(this.rot);
        return point.rotate(rotRad).add(this.points.start);
    }

    getPointAtDist(dist, fromEnd = TrackConnectionEnd.START) {
        if (fromEnd === TrackConnectionEnd.END) {
            return this.getPointAtDist(this.len - dist, TrackConnectionEnd.START);
        }

        const curveEnd = CurveHelper.calculateCurveEndStandard(this.r, dist).endPos;

        if (this.elevationFromSlopes) {
            curveEnd.y += (this.start_slope + this.end_slope) / 2000 * dist;
        }

        return this._transformPoint(curveEnd);
    }

    getStartAngleXZ() {
        return AngleHelper.degToRad(this.rot.y);
    }

    getEndAngleXZ() {
        const startAngle = AngleHelper.degToRad(this.rot.y);

        if (this.r === 0) return startAngle

        // This is only correct for a flat arc on the XZ plane
        return startAngle - this.len / this.r;
    }

    static fromText(text, sceneryFlags) {
        const values = text.split(";");

        const connections = [];
        if (values[11]) connections.push(new TrackConnection(values[11], TrackConnectionEnd.END));
        if (values[12]) connections.push(new TrackConnection(values[12], TrackConnectionEnd.START));

        const track = new StandardTrack(
            values[1], // id
            Vector3.fromValuesArray(values, 3), // start
            Rotation.fromValuesArray(values, 6, sceneryFlags), // rot
            parseFloat(values[9]), // len
            parseFloat(values[10]), // r
            connections,
            values[13], // id_station
            ...Track.numberPairFromText(values[14]), // start_slope, end_slope
            values[17], // id_isolation
            values[19], // prefab_name
            parseFloat(values[20]) || 0, // maxspeed
            parseFloat(values[21]) || 0, // derailspeed,
            TrackSource.STANDARD,
            true, // elevationFromSlopes
        );
        [track.start_cant, track.end_cant] = Track.numberPairFromText(values[15]);

        return track;
    }

    _calcPoints() {
        this.points.start = this.pos.clone();
        this.points.middle = this.getPointAtDist(this.len / 2, TrackConnectionEnd.START);
        this.points.end = this.getPointAtDist(this.len, TrackConnectionEnd.START);
    }

    applyObject(scenery) {
        super.applyObject(scenery);
    }

    static createRouteTrack(id, start, rot, len, r, connections, electrified, route, sourceLine) {
        const track = new StandardTrack(
            id, start, rot, len, r,
            connections,
            null, // id_station,
            0, // start_slope,
            0, // end_slope,
            null, // id_isolation
            null, // prefab_name
            null, // maxspeed,
            null, // derailspeed,
            TrackSource.ROUTE,
            false, // elevationFromSlopes
        );
        track.electrificationStatus = electrified ? ElectrificationStatus.ELECTRIFIED : ElectrificationStatus.NON_ELECTRIFIED;
        track.route = route;
        track.sourceLine = sourceLine;
        return track;
    }

    static createSwitchTrack(switchObj, id, start, rot, len, r, connections, start_slope, end_slope, speed_limit, elevationFromSlopes) {
        const track = new StandardTrack(
            id, start, rot, len, r,
            connections,
            switchObj.id_switch,
            start_slope,
            end_slope,
            switchObj.id_isolation,
            switchObj.track_prefab_name,
            Math.min(switchObj.maxspeed, speed_limit),
            Math.min(switchObj.derailspeed, speed_limit),
            TrackSource.SWITCH,
            elevationFromSlopes,
        );
        track.switch = switchObj;
        track.sourceLine = switchObj.sourceLine;
        return track;
    }
}
