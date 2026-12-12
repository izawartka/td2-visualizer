import { SignalBoxIcons } from '../../../icons';
import AlwaysUpText from '../text/AlwaysUpText';
import SimpleLabelText from '../text/SimpleLabelText';
import MapIcon from '../icon/MapIcon';

export default function SignalBoxRenderer(props) {
    const { object } = props;
    const [x, y] = object.pos.toSVGCoords();
    const rot = object.getFinalRotation();
    
    return (
        <g transform={`translate(${x}, ${y})`}>
            <MapIcon
                icon={SignalBoxIcons[object.def.icon]}
                size={2.5}
                transform={`rotate(${rot}) translate(-4.725, -4.725)`}
            />
            <SignalBoxText object={object} rot={rot} />
        </g>
    );
}

function SignalBoxText(props) {
    const { object, rot } = props;
    const text = object.getPrintableSignalBoxName();

    if (object.def?.empty) {
        return <SimpleLabelText
            text={text}
            textProps={{ y: 6 }}
        />;
    }

    return (
        <AlwaysUpText
            baseRot={rot - 90}
            additionalRot={180}
            additionalPreRot={rot}
            offsetY={6}
            textProps={{
                textAnchor: 'middle',
                className: "signalbox-text",
            }}
            text={text}
        />
    );
}
