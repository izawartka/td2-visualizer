import SceneryObject from "./scenery-object.js";
import SceneryParserReporter from "./parsing/scenery-parser-reporter.js";
import Vector3 from "./vector3.js";
import Rotation from "./rotation.js";
import {DefinedSwitches, SwitchTrackConnectionType} from "./defs/defined-switches.js";
import {DefinedSwitchesV2} from "./defs/defined-switches-v2.js";
import TrackConnection, {TrackConnectionEnd} from "./track-connection";
import CurveHelper from "../helpers/curveHelper";
import AngleHelper from "../helpers/angleHelper";
import StandardTrack from "./tracks/standard-track";
import Track from "./tracks/track";
import { ProblemDetail } from "./problems/problem-enums.js";

export default class Switch extends SceneryObject {
    model;
    bare_model;
    data;
    id_isolation;
    id_switch;
    maxspeed;
    derailspeed;
    category = "switches";
    type = "Switch";
    applied = false;
    track_prefab_name;
    tracks = [];
    def = null;
    isolation_id_pos = null;
    /**
     * V2 switches have a flat rotation and explicit slopes distributed along their tracks,
     * older ones get their slopes from the tilt of their rotation
     */
    isV2 = false;
    start_slope = null;
    end_slope = null;

    constructor(id, model, pos, rot, data, id_isolation, id_switch, maxspeed, derailspeed, track_prefab_name, isV2 = false, start_slope = null, end_slope = null) {
        super(id, pos, rot);
        Object.assign(this, {
            model,
            data,
            id_switch,
            id_isolation,
            maxspeed,
            derailspeed,
            track_prefab_name,
            isV2,
            start_slope,
            end_slope
        });

        this.bare_model = model.split(',')[0]?.trim() || model.trim();

        if (Track.isMaxspeedAboveDerailspeed(maxspeed, derailspeed)) {
            SceneryParserReporter.warn('maxspeedAboveDerailspeed', `Switch ${this.id} has max speed ${maxspeed} above its derail speed ${derailspeed}`, this.getProblemContext({
                [ProblemDetail.MAX_SPEED]: maxspeed,
                [ProblemDetail.DERAIL_SPEED]: derailspeed,
            }));
        }
    }

    static fromText(text, sceneryFlags) {
        const values = text.split(";");

        const isV2 = Switch._isV2Line(values);
        if (isV2) values.splice(3, 1);

        const sw = new Switch(
            values[1], // id
            values[2], // model
            Vector3.fromValuesArray(values, 3), // pos
            Rotation.fromValuesArray(values, 6, sceneryFlags), // rot
            values[9], // data
            values[10], // id_isolation
            values[11], // id_switch
            parseFloat(values[13]) || 0, // maxspeed
            parseFloat(values[14]) || 0, // derailspeed
            values[15], // track_prefab_name
            isV2,
            isV2 ? parseFloat(values[32]) || 0 : null, // start_slope
            isV2 ? parseFloat(values[33]) || 0 : null, // end_slope
        );

        return sw;
    }

    static _isV2Line(values) {
        const flag = values[3];
        return flag === 'True' || flag === 'False';
    }

    applyObject(scenery) {
        if(this.applied) return; // already applied
        this.applied = true;

        if(!this.bare_model) {
            SceneryParserReporter.warn('switchNoModel', `Switch ${this.id} has no model defined, apply`, this.getProblemContext());
            return;
        }

        const definitions = this.isV2 ? DefinedSwitchesV2 : DefinedSwitches;
        const def = definitions[this.bare_model] || null;

        if (!def) {
            SceneryParserReporter.warn('switchUndefinedModel', `Switch ${this.id} has an undefined model "${this.bare_model}"`, this.getProblemContext());
            return;
        }

        this._applySwitchFromDef(scenery, def);
    }

    _applySwitchFromDef(scenery, def) {
        const trackIds = this._getTrackIds();
        if (!trackIds || !this._hasEnoughTrackIds(def, trackIds)) return;

        this.tracks = Object.values(def.tracks).map((track) => {
            return this._createSwitchTrackFromDef(scenery, def, track, trackIds);
        });
        this.def = def;

        const rotRad = AngleHelper.vectorDegToRad(this.rot);
        this.isolation_id_pos = this.pos.add(def.isolationLabelPos.rotate(rotRad));
        super.applyObject(scenery);
    }

    getProblemContext(details = {}) {
        return super.getProblemContext({
            [ProblemDetail.SWITCH]: this.id_switch,
            [ProblemDetail.MODEL]: this.bare_model,
            ...details,
        });
    }

    _getTrackIds() {
        const ids = this.data
            .split(",")
            .filter(part => part.trim() !== '')
            .map(
                (value) => value.split(":").map((part) => part.trim()),
            );
        if (ids.some((part) => part.length !== 3)) {
            SceneryParserReporter.warn('switchInvalidDataFormat', `Switch ${this.id} has invalid data: ${this.data}`, this.getProblemContext({
                [ProblemDetail.DATA]: this.data,
            }));
        }
        return ids;
    }

    _hasEnoughTrackIds(def, trackIds) {
        const expectedCount = Math.max(...Object.values(def.tracks).map((trackDef) => trackDef.dataIndex)) + 1;
        if (trackIds.length >= expectedCount) return true;

        SceneryParserReporter.warn(
            'switchMissingTrackId',
            `Switch ${this.id} with model ${this.bare_model} has ${trackIds.length} track IDs, expected ${expectedCount}`,
            this.getProblemContext({ [ProblemDetail.EXPECTED_TRACK_COUNT]: expectedCount }),
        );
        return false;
    }

    _createTrackConnections(switchDef, trackDef, ids) {
        const connections = [];
        // eslint-disable-next-line no-unused-vars
        const [_, prevId, nextId] = ids[trackDef.dataIndex];
        trackDef.connections.forEach((connection) => {
            if (connection.type === SwitchTrackConnectionType.INTERNAL) {
                const otherTrackDef = switchDef.tracks[connection.internalId];
                if (!otherTrackDef) {
                    SceneryParserReporter.warn(
                        'switchMissingTrackId',
                        `Switch ${this.id} with model ${this.bare_model} does not have the internal track ${connection.internalId}`,
                        this.getProblemContext({ [ProblemDetail.TRACK_INDEX]: connection.internalId }),
                    );
                    return;
                }
                const otherTrackId = ids[otherTrackDef.dataIndex][0];
                if (otherTrackId) {
                    connections.push(new TrackConnection(otherTrackId, connection.end));
                }
            } else if (connection.type === SwitchTrackConnectionType.EXTERNAL) {
                const otherTrackId = connection.end === TrackConnectionEnd.START ? prevId : nextId;
                if (otherTrackId) {
                    connections.push(new TrackConnection(otherTrackId, connection.end));
                }
            }
        });
        return connections;
    }

    _getProfiledSlopes(slopeProfile) {
        const slopeChange = this.end_slope - this.start_slope;
        return {
            startSlope: this.start_slope + slopeChange * slopeProfile.startFraction,
            endSlope: this.start_slope + slopeChange * slopeProfile.endFraction,
            startElevation: this.start_slope * slopeProfile.elevationPerStartSlope + slopeChange * slopeProfile.elevationPerSlopeChange,
        };
    }

    _createSwitchTrackFromDef(scenery, switchDef, trackDef, ids) {
        const trackId = ids[trackDef.dataIndex][0];
        const connections = this._createTrackConnections(switchDef, trackDef, ids);
        const { startPos, rotationQuat, rotationDeg } = CurveHelper.transformStart(
            this.pos,
            this.rot,
            trackDef.pos,
            trackDef.rot
        );

        let trackStartPos = startPos;
        let slopes;
        if (this.isV2) {
            slopes = this._getProfiledSlopes(trackDef.slopeProfile);
            trackStartPos = startPos.add(new Vector3(0, slopes.startElevation, 0));
        } else {
            slopes = CurveHelper.calculateSlopesFromQuaternion(
                rotationQuat,
                trackDef.radius,
                trackDef.length
            );
        }

        const track = StandardTrack.createSwitchTrack(
            this,
            trackId,
            trackStartPos,
            rotationDeg,
            trackDef.length,
            trackDef.radius,
            connections,
            slopes.startSlope,
            slopes.endSlope,
            trackDef.speedLimit ?? 999,
            this.isV2
        );
        scenery.addObject(track);
        return track;
    }
}
