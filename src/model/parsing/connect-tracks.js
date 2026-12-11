import TrackConnection, {TrackConnectionEnd} from "../track-connection";
import SceneryParserReporter from "./scenery-parser-reporter";
import { ProblemDetail } from "../problems/problem-enums";
import {TrackSource} from "../tracks/track";

export function connectTracks(scenery) {
    Object.values(scenery.objects['tracks'] || {}).forEach((track) => {
        track.connections.forEach((connection) =>
            _applyTrackConnection(scenery, track, connection)
        );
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
