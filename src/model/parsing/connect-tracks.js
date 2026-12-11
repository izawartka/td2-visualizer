import TrackConnection, {TrackConnectionEnd} from "../track-connection";
import SceneryParserLog from "./scenery-parser-log";
import SceneryParserReporter from "./scenery-parser-reporter";
import { ProblemDetail } from "../problems/problem-enums";
import Constants from "../../helpers/constants";
import {TrackSource} from "../tracks/track";

const connectionThresholdDistanceSq = 0.05;

export function connectTracks(scenery) {
    Object.values(scenery.objects['tracks'] || {}).forEach((track) => {
        track.connections.forEach((connection) =>
            _applyTrackConnection(scenery, track, connection)
        );
    });

    // additional debugging for track connections
    if(!Constants.parser.runTracksConnectionTest) return;
    Object.values(scenery.objects['tracks'] || {}).forEach((track) => {
        track.connections.forEach((connection) => {
            _testTrackConnection(track, connection);
        });
    });
}

function _applyTrackConnection(scenery, track, connection) {
    if (connection.otherTrack !== null) return;

    const otherTrack = scenery.getObject('tracks', connection.otherTrackId);
    if (!otherTrack) {
        SceneryParserReporter.warn('connectTracksFailed', `Track ${track.id} has a non-existing ${connection.end === TrackConnectionEnd.START ? 'previous' : 'next'} track: ${connection.otherTrackId}`, track.getEndProblemContext(connection.end, {
            [ProblemDetail.MISSING_TRACK]: connection.otherTrackId,
        }));
        return;
    }

    connection.otherTrack = otherTrack;

    // route tracks dont have reverse connections saved in file, so we add them here
    if (otherTrack.source === TrackSource.ROUTE) {
        const reverseConnection = new TrackConnection(track, TrackConnectionEnd.START);
        otherTrack.connections.push(reverseConnection);
    }
}

function _testTrackConnection(track, connection) {
    if (!connection.otherTrack) return;

    const reverseConnections = connection.otherTrack.connections.filter(
        (otherConnection) => otherConnection.otherTrackId === track.id,
    );

    if (reverseConnections.length > 1) {
        SceneryParserLog.warn(
            'tracksConnectionTest',
            `Track ${connection.otherTrack.id} has multiple connections to ${track.id}`,
        );
        return false;
    }
    if (reverseConnections.length === 0) {
        SceneryParserLog.warn(
            'tracksConnectionTest',
            `Track ${track.id} is connected to ${connection.otherTrackId} but there is no reverse connection`,
        );
        return false;
    }
    const reverseConnection = reverseConnections[0];

    const ownPosition = track.getEndPos(connection.end);
    const otherPosition = connection.otherTrack.getEndPos(reverseConnection.end);
    const distSq = Constants.parser.tracksConnectionTestIgnoreY ? 
        ownPosition.distanceSqExcludeY(otherPosition) :
        ownPosition.distanceSq(otherPosition);
    if (distSq > connectionThresholdDistanceSq) {
        SceneryParserLog.warn(
            'tracksConnectionTest',
            `Track ${track.id} with ${connection.end === TrackConnectionEnd.START ? 'start' : 'end'} position ${ownPosition.toString()} is too far from the track ${connection.otherTrackId} with ${connection.end === TrackConnectionEnd.START ? 'start' : 'end'} position ${otherPosition.toString()}. Distance: ${Math.sqrt(distSq).toFixed(3)}`,
        );

        if(track.switch) SceneryParserLog.warn(
            'tracksConnectionTestSwitchRelated',
            `The above warning may be related to switch ${track.switch.id}, model ${track.switch.bare_model}`
        )

        return false;
    }

    return true;
}
