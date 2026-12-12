import { DerailerIcon } from '../../../icons';
import AlwaysUpText from '../text/AlwaysUpText';
import MapIcon from '../icon/MapIcon';

export default function DerailerRenderer(props) {
    const { object } = props;
    const [x, y] = object.pos.toSVGCoords();

    let icon_transform = `translate(-2.835, -2.835)`;
    if (object.is_left) {
        icon_transform = 'scale(-1, 1) ' + icon_transform;
    }

    return (
        <g transform={`translate(${x}, ${y}) rotate(${object.rot.y})`}>
            <MapIcon icon={DerailerIcon} size={1.5} transform={icon_transform} />
            <AlwaysUpText
                baseRot={object.rot.y}
                additionalRot={-90}
                offsetY={-3}
                text={object.getPrintableDerailerName()}
                
            />
        </g>
    );
}
