import { SignalIcon } from "../../../icons";
import AlwaysUpText from "../text/AlwaysUpText";
import MapIcon from "../icon/MapIcon";

export default function SignalStandardRenderer(props) {
    const { object, showOriginalName } = props;
    const [x, y] = object.pos.toSVGCoords();
    const name = showOriginalName ? object.name?.trim() : object.getPrintableSignalName();

    return (
        <g transform={`translate(${x}, ${y}) rotate(${object.rot.y})`}>
            <MapIcon icon={SignalIcon} className="map-icon-stroked" transform={`translate(-1.89, -1.89)`} />
            <AlwaysUpText
                baseRot={object.rot.y}
                additionalRot={-90}
                offsetY={-2}
                text={name}
            />
        </g>
    );
}
