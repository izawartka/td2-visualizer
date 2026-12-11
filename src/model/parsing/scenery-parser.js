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

export default class SceneryParser {
    static nextMiscId = 1;

    static fromText(scText) {
        SceneryParser.nextMiscId = 1;
        SceneryProblems.clear();
        const lines = scText.split("\n").map(line => line.trim());
        const scenery = new Scenery();

        let currentRoute = null;
        const currentMiscGroups = [];

        const parseLine = (line, lineNumber) => {
            if(lineNumber === 1) {
                const sceneryInfo = SceneryParser._parseSceneryInfo(line);
                if(!sceneryInfo) return;

                sceneryInfo.sourceLine = lineNumber;
                scenery.addObject(sceneryInfo);
                scenery.flags.setFromSceneryInfo(sceneryInfo);
                return;
            }

            if(!line?.length) return;

            if (currentRoute !== null && !SceneryParser._isRouteEntry(line)) {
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

    static _getEntryType(text) {
        return text.split(";", 2)[0];
    }

    static _isRouteEntry(text) {
        const type = SceneryParser._getEntryType(text);
        return type === 'EndRoute' || type.indexOf("Forest") !== -1 || type.indexOf("Empty") !== -1;
    }

    static _parseObject(text, lineNumber, currentMiscGroups, sceneryFlags) {
        const type = SceneryParser._getEntryType(text);

        if (SceneryParser._isRouteEntry(text)) {
            SceneryParserReporter.warn('routeEntryOutsideRoute', `Unexpected entry of type ${type} without a preceding Route object`, {
                details: { [ProblemDetail.ENTRY_TYPE]: type },
            });
            return null;
        }

        switch(type) {
            case 'Track':
                return SceneryParser._parseTrack(text, sceneryFlags);
            case 'TrackStructure':
                return Switch.fromText(text, sceneryFlags);
            case 'TrackObject':
                return SceneryParser._parseTrackObject(text, sceneryFlags);
            case 'Route':
                return Route.fromText(text, sceneryFlags);
            case 'Misc':
                return SceneryParser._parseMisc(text, currentMiscGroups, sceneryFlags);
            case 'CameraHome':
                return CameraHome.fromText(text, sceneryFlags);
            case 'MainCamera':
                return MainCamera.fromText(text, sceneryFlags);
            case 'MiscGroup':
                const group = MiscGroup.fromText(text, currentMiscGroups, sceneryFlags);
                group.sourceLine = lineNumber;
                currentMiscGroups.unshift(group);

                return null;
            case 'EndMiscGroup':
                if(!currentMiscGroups.shift()) {
                    SceneryParserReporter.warn('endMiscGroupWithoutStart', 'Unexpected EndMiscGroup found without a preceding MiscGroup');
                }

                return null;
            case 'Wires':
            case 'Fence':
            case 'TerrainPoint':
            case 'shv001':
            case 'WorldRotation':
            case 'WorldTranslation':
            case 'SSPRepeater':
            case 'SSPController':
            case 'TerrainGroup':
            case 'EndTerrainGroup':
            case 'TerrainVegetation':
            case '':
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

    static _parseMisc(text, miscGroups, sceneryFlags) {
        const prefabName = text.split(';', 4)[2];
        const id = SceneryParser.nextMiscId++;

        if (Platform.isPlatform(prefabName)) {
            if(Constants.parser.skipPlatforms) return null;
            return Platform.fromText(id, text, miscGroups, sceneryFlags);
        } else if(SignalBox.isSignalBox(prefabName)) {
            return SignalBox.fromText(id, text, miscGroups, sceneryFlags);
        } else {
            if(Constants.parser.skipBaseMisc) return null;
            return Misc.fromText(id, text, miscGroups, sceneryFlags);
        }
    }

    // Returns true if EndRoute was found, false otherwise
    static _parseRouteLine(text, route, lineNumber) {
        if (text === 'EndRoute') return true;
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
