import Constants from "../../helpers/constants";
import { useZoomPanEmitter } from "../../hooks/useZoomPubSub";
import { PinIcon } from "../../icons";
import ProblemsConsts from "./ProblemsConsts";

export default function ProblemLocationButton({ location }) {
    const { setCamera } = useZoomPanEmitter();

    const onClick = () => {
        const [x, y] = location.toSVGCoords();
        setCamera(x, y, null, Constants.map.problemLocationZoom);
    };

    return (
        <button className="problem-location-button" onClick={onClick} title={ProblemsConsts.showOnMapLabel} aria-label={ProblemsConsts.showOnMapLabel}>
            <PinIcon />
        </button>
    );
}
