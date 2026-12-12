import { NEVPIcon } from '../../../icons';
import MapIcon from '../icon/MapIcon';

export default function NEVPRenderer(props) {
    const { object } = props;
    const [x, y] = object.pos.toSVGCoords();

    return (
        <MapIcon
            icon={NEVPIcon}
            transform={`translate(${x}, ${y}) rotate(${object.rot.y}) translate(-1.89, -1.89)`}
        />
    );
}
