import { useMemo } from "react";
import Constants from "../../../helpers/constants";
import { TrackConnectionEnd } from "../../../model/track-connection";
import { getTrackEndCrossPath } from "./utils/trackEndGeometry";

export default function IsolationEndRenderer(props) {
    const { object } = props;
    return (<>
        <IsolationEndMarker object={object} end={TrackConnectionEnd.START} />
        <IsolationEndMarker object={object} end={TrackConnectionEnd.END} />
    </>);
}

function IsolationEndMarker(props) {
    const { object, end = false } = props;

    const isShown = useMemo(() => {
        return object.connections.some((conn) => {
            if (!conn.otherTrack) return false;

            const isCorrectEnd = conn.end === end;
            const isolationIdChanged = conn.otherTrack.id_isolation !== object.id_isolation;

            // Prevent the marker from showing twice for both tracks
            const isPreferred = object.id < conn.otherTrackId;

            return isCorrectEnd && isolationIdChanged && isPreferred;
        });
    }, [object, end]);

    if (!isShown) return null;

    return <path
        className="isolation-end-marker"
        d={getTrackEndCrossPath(object, end, Constants.map.isolationEndMarkerLength)}
    />
}
