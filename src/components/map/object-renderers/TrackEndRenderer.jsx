import { memo, useContext } from "react";
import Constants from "../../../helpers/constants";
import SettingsContext from "../../../contexts/SettingsContext";
import GradientsContext from "../../../contexts/GradientsContext";
import { TrackConnectionEnd, getEndName } from "../../../model/track-connection";
import { getTrackEndStubPath } from "./utils/trackEndGeometry";
import { getTrackColor } from "./utils/trackColor";

const trackEnds = [TrackConnectionEnd.START, TrackConnectionEnd.END];

export default function TrackEndRenderer(props) {
    const { object } = props;
    const { trackColorMode } = useContext(SettingsContext);
    const { gradientDefs } = useContext(GradientsContext);

    return (
        <MemoizedTrackEndRenderer
            object={object}
            trackColorMode={trackColorMode}
            gradientDef={gradientDefs[trackColorMode] ?? null}
        />
    );
}

const MemoizedTrackEndRenderer = memo(StatelessTrackEndRenderer);

function StatelessTrackEndRenderer(props) {
    const { object, trackColorMode, gradientDef } = props;

    if (object.hasZeroLength() || object.isUnusedSwitchTrack()) return null;

    const openEnds = trackEnds.filter((end) => !object.hasEndConnection(end));
    if (openEnds.length === 0) return null;

    const trackColor = getTrackColor(object, trackColorMode, gradientDef);

    return openEnds.map((end) => (
        <TrackEndMarker
            track={object}
            end={end}
            color={trackColor}
            key={getEndName(end)}
        />
    ));
}

function TrackEndMarker(props) {
    const { track, end, color } = props;
    const { trackEndMarkerLength, trackEndMarkerWidth } = Constants.map;

    return <path
        className="track-end-marker"
        d={getTrackEndStubPath(track, end, Math.min(trackEndMarkerLength, track.len))}
        stroke={color}
        strokeWidth={trackEndMarkerWidth}
    />
}
