import Constants from "../../helpers/constants";
import AngleHelper from "../../helpers/angleHelper";
import SpatialGrid from "../../helpers/spatialGrid";
import SceneryParserReporter from "./scenery-parser-reporter";
import { TrackConnectionEnd, getEndName } from "../track-connection";
import { TrackSource } from "../tracks/track";
import { ProblemDetail } from "../problems/problem-enums";

const trackEnds = [TrackConnectionEnd.START, TrackConnectionEnd.END];

const junctionTests = [
    testJunctionGap,
    testJunctionKink,
    testJunctionSlope,
    testJunctionCant,
];

export function testTrackConnections(scenery) {
    const tracks = Object.values(scenery.objects['tracks'] || {}).filter(shouldBeTested);
    getConnectedTrackPairs(tracks).forEach(testConnectedTrackPair);
    testUnconnectedTrackEnds(tracks);
}

function shouldBeTested(track) {
    return !track.hasNoMaterials();
}

function getConnectedTrackPairs(tracks) {
    const pairs = new Map();

    tracks.forEach((track) => {
        track.connections.forEach(({ otherTrack }) => {
            if (!otherTrack || otherTrack === track || !shouldBeTested(otherTrack)) return;

            const key = getTrackPairKey(track, otherTrack);
            if (pairs.has(key)) return;

            pairs.set(key, {
                track,
                otherTrack,
                connections: getConnectionsTo(track, otherTrack),
                reverseConnections: getConnectionsTo(otherTrack, track),
            });
        });
    });

    return [...pairs.values()];
}

function getTrackPairKey(track, otherTrack) {
    return [track.id, otherTrack.id].sort().join(';');
}

function getConnectionsTo(track, otherTrack) {
    return track.connections.filter((connection) => connection.otherTrack === otherTrack);
}

function testConnectedTrackPair(pair) {
    const { track, otherTrack, connections, reverseConnections } = pair;
    if (connections.length !== reverseConnections.length) {
        SceneryParserReporter.warn(
            'trackConnectionNotMutual',
            `Track ${track.id} has ${connections.length} connection(s) to track ${otherTrack.id}, which has ${reverseConnections.length} connection(s) back`,
            getJunctionProblemContext({ track, end: connections[0].end, otherTrack }, {
                [ProblemDetail.CONNECTION_COUNT]: connections.length,
                [ProblemDetail.REVERSE_CONNECTION_COUNT]: reverseConnections.length,
            }),
        );
        return;
    }

    getJunctions(pair).forEach((junction) => junctionTests.forEach((test) => test(junction)));
}

function getJunctions({ track, otherTrack, connections, reverseConnections }) {
    return connections.map(({ end }) => ({
        track,
        end,
        otherTrack,
        otherEnd: getClosestConnectionEnd(otherTrack, reverseConnections, track.getEndPos(end)),
    }));
}

function getClosestConnectionEnd(track, connections, pos) {
    const getDistanceToEnd = ({ end }) => getDistance(pos, track.getEndPos(end));
    const closestConnection = connections.reduce((closest, connection) => (
        getDistanceToEnd(connection) < getDistanceToEnd(closest) ? connection : closest
    ));
    return closestConnection.end;
}

function getJunctionProblemContext({ track, end, otherTrack }, details = {}) {
    return track.getEndProblemContext(end, {
        [ProblemDetail.CONNECTED_TRACK]: otherTrack.id,
        ...details,
    });
}

function testJunctionGap(junction) {
    const { track, end, otherTrack, otherEnd } = junction;
    const distance = getDistance(track.getEndPos(end), otherTrack.getEndPos(otherEnd));
    if (distance <= Constants.parser.tracksConnectionTestMaxGap) return;

    SceneryParserReporter.warn(
        'trackConnectionGap',
        `Connected tracks ${track.id} and ${otherTrack.id} are ${formatNumber(distance)} m apart`,
        getJunctionProblemContext(junction, {
            [ProblemDetail.DISTANCE]: `${formatNumber(distance)} m`,
            [ProblemDetail.SWITCH]: (track.switch ?? otherTrack.switch)?.id_switch,
        }),
    );
}

function testJunctionKink(junction) {
    const { track, end, otherTrack, otherEnd } = junction;
    if (track.hasZeroLength() || otherTrack.hasZeroLength()) return;

    const outwardAnglesDelta = AngleHelper.radToDeg(track.getOutwardAngleXZ(end) - otherTrack.getOutwardAngleXZ(otherEnd));
    const kink = Math.abs(AngleHelper.normalizeAngleDelta(AngleHelper.normalizeDegAngle(outwardAnglesDelta - 180)));
    if (kink <= Constants.parser.tracksConnectionTestMaxKink) return;

    SceneryParserReporter.warn(
        'trackConnectionKink',
        `Tracks ${track.id} and ${otherTrack.id} meet at an angle of ${formatNumber(kink)}°`,
        getJunctionProblemContext(junction, { [ProblemDetail.ANGLE]: `${formatNumber(kink)}°` }),
    );
}

function testJunctionSlope(junction) {
    testJunctionValueJump(junction, {
        problemType: 'trackConnectionSlopeJump',
        valueName: 'Slope',
        unit: '‰',
        detail: ProblemDetail.SLOPES,
        maxJump: Constants.parser.tracksConnectionTestMaxSlopeJump,
        getOutwardValue: (track, end) => track.getOutwardSlope(end),
    });
}

function testJunctionCant(junction) {
    testJunctionValueJump(junction, {
        problemType: 'trackConnectionCantJump',
        valueName: 'Cant',
        unit: '',
        detail: ProblemDetail.CANTS,
        maxJump: Constants.parser.tracksConnectionTestMaxCantJump,
        getOutwardValue: (track, end) => track.getOutwardCant(end),
    });
}

function testJunctionValueJump(junction, { problemType, valueName, unit, detail, maxJump, getOutwardValue }) {
    const { track, end, otherTrack, otherEnd } = junction;
    if (track.source === TrackSource.ROUTE || otherTrack.source === TrackSource.ROUTE) return;

    const outgoingValue = getOutwardValue(track, end);
    const incomingValue = -getOutwardValue(otherTrack, otherEnd);
    const jump = Math.abs(outgoingValue - incomingValue);
    if (Number.isNaN(jump) || jump <= maxJump) return;

    const change = `${formatNumber(outgoingValue)}${unit} → ${formatNumber(incomingValue)}${unit}`;
    SceneryParserReporter.warn(
        problemType,
        `${valueName} changes ${change} between tracks ${track.id} and ${otherTrack.id}`,
        getJunctionProblemContext(junction, { [detail]: change }),
    );
}

function testUnconnectedTrackEnds(tracks) {
    const maxDistance = Constants.parser.tracksConnectionTestEndsMaxDistance;
    const openTrackEnds = tracks
        .filter(canHaveOpenEnds)
        .flatMap((track) => trackEnds.map((end) => ({ track, end, pos: track.getEndPos(end) })))
        .filter(({ track, end }) => !track.hasEndConnection(end));
    const trackEndsGrid = new SpatialGrid(maxDistance);
    openTrackEnds.forEach((trackEnd) => trackEndsGrid.add(trackEnd.pos, trackEnd));

    const reportedTrackPairs = new Set();
    openTrackEnds.forEach((trackEnd) => {
        const nearbyTrackEnd = findNearestTrackEnd(trackEndsGrid, trackEnd, maxDistance);
        if (!nearbyTrackEnd) return;

        const trackPairKey = getTrackPairKey(trackEnd.track, nearbyTrackEnd.track);
        if (reportedTrackPairs.has(trackPairKey)) return;

        reportedTrackPairs.add(trackPairKey);
        reportUnconnectedTrackEnds(trackEnd, nearbyTrackEnd);
    });
}

function canHaveOpenEnds(track) {
    return track.source !== TrackSource.ROUTE
        && !track.hasZeroLength()
        && !track.isUnusedSwitchTrack();
}

function findNearestTrackEnd(trackEndsGrid, trackEnd, maxDistance) {
    let nearestTrackEnd = null;
    let nearestDistance = maxDistance;

    trackEndsGrid.getNearby(trackEnd.pos).forEach((candidate) => {
        if (candidate.track === trackEnd.track) return;

        const distance = getDistance(trackEnd.pos, candidate.pos);
        if (distance > nearestDistance) return;

        nearestTrackEnd = candidate;
        nearestDistance = distance;
    });

    return nearestTrackEnd;
}

function reportUnconnectedTrackEnds(trackEnd, nearbyTrackEnd) {
    const distance = formatNumber(getDistance(trackEnd.pos, nearbyTrackEnd.pos));

    SceneryParserReporter.warn(
        'trackEndsNotConnected',
        `The ${getEndName(trackEnd.end)} of track ${trackEnd.track.id} is ${distance} m from the ${getEndName(nearbyTrackEnd.end)} of track ${nearbyTrackEnd.track.id}, but they are not connected`,
        trackEnd.track.getEndProblemContext(trackEnd.end, {
            [ProblemDetail.NEARBY_TRACK]: nearbyTrackEnd.track.id,
            [ProblemDetail.DISTANCE]: `${distance} m`,
        }),
    );
}

function getDistance(pos, otherPos) {
    const distanceSq = Constants.parser.tracksConnectionTestIgnoreY
        ? pos.distanceSqExcludeY(otherPos)
        : pos.distanceSq(otherPos);
    return Math.sqrt(distanceSq);
}

function formatNumber(value) {
    return Number(value.toFixed(2));
}
