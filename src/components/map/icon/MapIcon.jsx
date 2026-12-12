const SVG_UNITS_PER_MM = 96 / 25.4;

export default function MapIcon(props) {
    const { icon: Icon, size = 1, className = 'map-icon', transform = '' } = props;
    const scale = size * SVG_UNITS_PER_MM / 100;

    return (
        <g className={className} transform={`${transform} scale(${scale})`.trim()}>
            <Icon />
        </g>
    );
}
