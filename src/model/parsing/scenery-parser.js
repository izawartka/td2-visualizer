import Scenery from '../scenery';
import Switch from '../switch';
import StandardTrack from '../tracks/standard-track';
import BezierTrack from '../tracks/bezier-track';
import TrackObject from '../track-objects/track-object';
import Signal from '../track-objects/signal';
import Route from '../route';
import Misc from '../misc/misc';
import SceneryParserReporter from './scenery-parser-reporter';
import SceneryProblems from './scenery-problems';
import SignalBox from '../misc/signalbox';
import Constants from '../../helpers/constants';
import SceneryInfo from '../special-objects/scenery-info';
import Sign from '../track-objects/sign';
import CameraHome from '../special-objects/camera-home';
import MainCamera from '../special-objects/main-camera';
import ElectrificationResolver from './electrification-resolver';
import NEVP from '../track-objects/nevp';
import Derailer from '../track-objects/derailer';
import SpawnPoint from '../track-objects/spawn-point';
import Platform from '../misc/platform';
import { attachSigns } from './attach-signs';
import {connectTracks} from "./connect-tracks";
import { testTrackConnections } from './test-track-connections';
import { checkSceneryContents } from './check-scenery-contents';
import MiscGroup from '../misc-group';
import Vector3 from '../vector3';
import { ProblemDetail } from '../problems/problem-enums';

export const SceneryEntryType = {
    ROUTE: 'Route',
    ROUTE_END: 'EndRoute',
    MISC: 'Misc',
    MISC_GROUP: 'MiscGroup',
    MISC_GROUP_END: 'EndMiscGroup',
};

const HEADER_LINE_NUMBER = 1;
const IGNORED_ENTRY_TYPES = new Set([
    'Wires',
    'Fence',
    'TerrainPoint',
    'shv001',
    'WorldRotation',
    'WorldTranslation',
    'SSPRepeater',
    'SSPController',
    'TerrainGroup',
    'EndTerrainGroup',
    'TerrainVegetation',
    '',
]);

export default class SceneryParser {
    static fromText(scText) {
        SceneryProblems.clear();
        const lines = SceneryParser.splitLines(scText);
        const scenery = new Scenery();

        let currentRoute = null;
        const currentMiscGroups = [];

        const parseLine = (line, lineNumber) => {
            if(lineNumber === HEADER_LINE_NUMBER) {
                const sceneryInfo = SceneryParser._parseSceneryInfo(line);
                if(!sceneryInfo) return;

                sceneryInfo.sourceLine = lineNumber;
                scenery.addObject(sceneryInfo);
                scenery.flags.setFromSceneryInfo(sceneryInfo);
                return;
            }

            if(!line?.length) return;

            if (currentRoute !== null && !SceneryParser.isRouteEntry(line)) {
                SceneryParser._addUnfinishedRoute(scenery, currentRoute);
                currentRoute = null;
            }

            if (currentRoute !== null) {
                const isRouteEnd = SceneryParser._parseRouteLine(line, currentRoute, lineNumber);
                
                if (isRouteEnd) {
                    scenery.addObject(currentRoute);
                    currentRoute = null;
                }

                return;
            }

            const object = SceneryParser._parseObject(line, lineNumber, currentMiscGroups, scenery.flags);
            if(!object) return; // skip null objects

            object.sourceLine = lineNumber;

            switch(object.type) {
                case 'Route':
                    currentRoute = object;
                    return; // do not add Route object yet
                default:
                    scenery.addObject(object);
                    break;
            }
        };

        lines.forEach((line, index) => {
            const lineNumber = index + 1;
            SceneryProblems.withContext({ line: lineNumber }, () => parseLine(line, lineNumber));
        });

        if (currentRoute !== null) SceneryParser._addUnfinishedRoute(scenery, currentRoute);
        [...currentMiscGroups].reverse().forEach((group) => SceneryParser._reportUnfinishedMiscGroup(group));

        scenery.applyObjects();
        connectTracks(scenery);

        if(Constants.parser.runTracksConnectionTest) testTrackConnections(scenery);
        if(Constants.parser.resolveElectrification) ElectrificationResolver.resolveScenery(scenery);
        if(Constants.parser.attachSigns) attachSigns(scenery);
        checkSceneryContents(scenery);
        scenery.setProblems(SceneryProblems.getAll());
        if(Constants.parser.logSceneryAfterFinished) console.log(scenery);

        return scenery;
    }

    static splitLines(scText) {
        return scText.split("\n").map(line => line.trim());
    }

    static isSignificantLine(line, lineNumber) {
        if (lineNumber === HEADER_LINE_NUMBER) return true;

        const type = SceneryParser.getEntryType(line);
        if (IGNORED_ENTRY_TYPES.has(type)) return false;

        return type !== SceneryEntryType.MISC || !!SceneryParser._getMiscClass(line);
    }

    static _parseSceneryInfo(text) {
        return SceneryInfo.fromText(text);
    }

    static _addUnfinishedRoute(scenery, route) {
        SceneryParserReporter.warn('routeWithoutEndRoute', `Route ${route.route_name} is not terminated with EndRoute`, route.getProblemContext());
        scenery.addObject(route);
    }

    static _reportUnfinishedMiscGroup(group) {
        SceneryParserReporter.warn('miscGroupWithoutEnd', 'MiscGroup is not terminated with EndMiscGroup before the end of the file', group.getProblemContext());
    }

    static getEntryType(text) {
        return text.split(";", 2)[0];
    }

    static isRouteEntry(text) {
        const type = SceneryParser.getEntryType(text);
        return type === SceneryEntryType.ROUTE_END || type.indexOf("Forest") !== -1 || type.indexOf("Empty") !== -1;
    }

    static isRouteEnd(text) {
        return text === SceneryEntryType.ROUTE_END;
    }

    static _parseObject(text, lineNumber, currentMiscGroups, sceneryFlags) {
        const type = SceneryParser.getEntryType(text);

        if (SceneryParser.isRouteEntry(text)) {
            SceneryParserReporter.warn('routeEntryOutsideRoute', `Unexpected entry of type ${type} without a preceding Route object`, {
                details: { [ProblemDetail.ENTRY_TYPE]: type },
            });
            return null;
        }

        if (IGNORED_ENTRY_TYPES.has(type)) return null;

        switch(type) {
            case 'Track':
                return SceneryParser._parseTrack(text, sceneryFlags);
            case 'TrackStructure':
                return Switch.fromText(text, sceneryFlags);
            case 'TrackObject':
                return SceneryParser._parseTrackObject(text, sceneryFlags);
            case SceneryEntryType.ROUTE:
                return Route.fromText(text, sceneryFlags);
            case SceneryEntryType.MISC:
                return SceneryParser._parseMisc(text, lineNumber, currentMiscGroups, sceneryFlags);
            case 'CameraHome':
                return CameraHome.fromText(text, sceneryFlags);
            case 'MainCamera':
                return MainCamera.fromText(text, sceneryFlags);
            case SceneryEntryType.MISC_GROUP:
                const group = MiscGroup.fromText(text, currentMiscGroups, sceneryFlags);
                group.sourceLine = lineNumber;
                currentMiscGroups.unshift(group);

                return null;
            case SceneryEntryType.MISC_GROUP_END:
                if(!currentMiscGroups.shift()) {
                    SceneryParserReporter.warn('endMiscGroupWithoutStart', 'Unexpected EndMiscGroup found without a preceding MiscGroup');
                }

                return null;
            default:
                SceneryParserReporter.warn('unknownObjectType', `Unknown object type: ${type}`, {
                    details: { [ProblemDetail.ENTRY_TYPE]: type },
                });
                return null;
        }
    }

    static _parseTrack(text, sceneryFlags) {
        const values = text.split(';');
        const trackType = values[2];
        switch(trackType) {
            case 'Track':
                return StandardTrack.fromText(text, sceneryFlags);
            case 'BTrack':
                return BezierTrack.fromText(text);
            default:
                SceneryParserReporter.warn('unknownTrackType', `Unknown track type: ${trackType}`, {
                    location: Vector3.fromValuesArray(values, 3),
                    details: {
                        [ProblemDetail.TRACK]: values[1],
                        [ProblemDetail.ENTRY_TYPE]: trackType,
                    },
                });
                return null;
        }
    }

    static _parseTrackObject(text, sceneryFlags) {
        if(Sign.isSign(text)) {
            return Sign.fromText(text, sceneryFlags);
        } else if(Signal.isSignal(text)) {
            return Signal.fromText(text, sceneryFlags);
        } else if(Derailer.isDerailer(text)) {
            return Derailer.fromText(text, sceneryFlags);
        } else if(NEVP.isNEVP(text)) {
            return NEVP.fromText(text, sceneryFlags);
        } else if(SpawnPoint.isSpawnPoint(text)) {
            return SpawnPoint.fromText(text, sceneryFlags);
        } else {
            return TrackObject.fromText(text, sceneryFlags);
        }
    }

    static _parseMisc(text, lineNumber, miscGroups, sceneryFlags) {
        const MiscClass = SceneryParser._getMiscClass(text);
        if (!MiscClass) return null;

        return MiscClass.fromText(lineNumber, text, miscGroups, sceneryFlags);
    }

    static _getMiscClass(text) {
        const prefabName = text.split(';', 4)[2];

        if (Platform.isPlatform(prefabName)) {
            return Constants.parser.skipPlatforms ? null : Platform;
        } else if(SignalBox.isSignalBox(prefabName)) {
            return SignalBox;
        } else {
            return Constants.parser.skipBaseMisc ? null : Misc;
        }
    }

    // Returns true if EndRoute was found, false otherwise
    static _parseRouteLine(text, route, lineNumber) {
        if (SceneryParser.isRouteEnd(text)) return true;
        const fields = text.split(';');
        if (fields.length < 4) {
            SceneryParserReporter.warn('routeInvalidSegment', `Invalid route segment: "${text}", not enough fields`, route.getSegmentProblemContext());
            return;
        }
        const trackIds = fields[3]
            .split(',')
            .map(segment => {
                const id = segment.split(':')[0].trim();
                if (id === '') return null;
                return id;
            });
        if (trackIds.some(id => id === null || isNaN(id))) {
            SceneryParserReporter.warn('routeInvalidSegment', `Invalid route segment track IDs: ${fields[3]}`, route.getSegmentProblemContext({
                [ProblemDetail.TRACK_IDS]: fields[3],
            }));
            return;
        }
        route.addSegment(
            parseInt(fields[1]), // length
            parseInt(fields[2]), // radius
            trackIds,
            lineNumber,
        );
        return false;
    }
}
