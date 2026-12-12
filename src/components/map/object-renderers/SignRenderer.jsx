import { SignIcons } from '../../../icons';
import MapIcon from '../icon/MapIcon';

export default function SignRenderer(props) {
    const { object } = props;
    const shouldRender = object.def?.icon && !object.attached_skip_rendering;
    if (!shouldRender) return null;

    const [x, y] = object.pos.toSVGCoords();

    const offX = -1.89 + (object.def.offsetX || 0);
    const offY = -1.89 + (object.def.offsetY || 0);
    const rot = object.rot.y + (object.def.rot || 0) * 90;

    return (
        <g transform={`translate(${x}, ${y}) rotate(${rot}) translate(${offX}, ${offY})`}>
            <MapIcon icon={SignIcons[object.def.icon]} />
            <SignTextRenderer object={object} />
        </g>
    );
}

function SignTextRenderer(props) {
    const { object } = props;
    if(!object.text) return;

    const x = object.def.textOffsetX || 0;
    const y = object.def.textOffsetY || 0;

    return (
        <text
            className="sign-text"
            transform={`translate(${x}, ${y})`}
            style={{ fontSize: `${object.def.textSize}mm` }}
            textAnchor="middle"
            dominantBaseline="central"
        >
            {object.text}
        </text>
    );
}
