import { SpawnPointIcon } from '../../../icons';
import AlwaysUpText from '../text/AlwaysUpText';
import MapIcon from '../icon/MapIcon';

export default function SpawnPointRenderer(props) {
    const { object } = props;
    const [x, y] = object.pos.toSVGCoords();

    return (
        <g transform={`translate(${x}, ${y}) rotate(${object.rot.y})`}>
            <MapIcon icon={SpawnPointIcon} size={1.5} transform={`rotate(180) translate(-2.835, -2.835)`} />
            <AlwaysUpText
                baseRot={object.rot.y}
                additionalRot={-90}
                offsetY={3}
                reverseAnchor={true}
                text={object.getPrintableSpawnPointName()}
            />
        </g>
    );
}
