function getTrackEndFrame(track, end) {
    const [x, y] = track.getEndPos(end).toSVGCoords();
    const angle = track.getOutwardAngleXZ(end);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    return {
        x,
        y,
        inward: [-sin, cos],
        across: [cos, sin],
    };
}

export function getTrackEndCrossPath(track, end, length) {
    const { x, y, across: [acrossX, acrossY] } = getTrackEndFrame(track, end);
    const halfLength = length / 2;

    return `M ${x - halfLength * acrossX} ${y - halfLength * acrossY} L ${x + halfLength * acrossX} ${y + halfLength * acrossY}`;
}

export function getTrackEndStubPath(track, end, length) {
    const { x, y, inward: [inwardX, inwardY] } = getTrackEndFrame(track, end);

    return `M ${x} ${y} L ${x + length * inwardX} ${y + length * inwardY}`;
}
