import AngleHelper from "../../helpers/angleHelper";
import Constants from "../../helpers/constants";
import SpatialGrid from "../../helpers/spatialGrid";
import Vector3 from "../vector3";

function attach(sign, signal) {
    if(Constants.parser.logAttachedSigns) {
        const distance = sign.pos.distanceExcludeY(signal.pos);
        console.log(`Attaching sign ${sign.name} (${sign.id}) to signal ${signal.name} (${signal.id}) at distance ${distance.toFixed(2)} m`);
    }

    sign.attached_to = signal;
    signal.attached_signs.push(sign);

    const attachAs = sign.def?.attachAs || null;
    if(!attachAs || !signal.signal_elements) return;

    sign.attached_skip_rendering = true;
    signal.signal_elements.signs[attachAs] = sign.text ? { text: sign.text } : true;
}

function findClosestSignal(sign, signals, maxDistSq) {
    let closestSignal = null;
    let closestDistanceSq = Infinity;

    for(const signal of signals) {
        if(Constants.parser.attachSignsNeedsSameTrack && signal.track_id !== sign.track_id) continue; // skip signals on different tracks

        const distanceSq = signal.pos.distanceSqExcludeY(sign.pos);
        if(distanceSq > maxDistSq) continue; // skip too far signals

        const signalAngleRad = AngleHelper.degToRad(signal.rot.y);
        const localPos = sign.pos.toLocal(signal.pos, new Vector3(0, signalAngleRad, 0));
        if(Math.abs(localPos.z) > Constants.parser.attachSignsMaxDistanceZ) continue; // skip signals that are too far in front or behind
        if(Math.abs(localPos.x) > Constants.parser.attachSignsMaxDistanceX) continue; // skip signals that are too far to the side

        if(distanceSq < closestDistanceSq) {
            closestDistanceSq = distanceSq;
            closestSignal = signal;
        }
    }

    return closestSignal;
}

export function attachSigns(scenery) {
    const maxDistSq = Constants.parser.attachSignsMaxDistanceZ ** 2 + Constants.parser.attachSignsMaxDistanceX ** 2;
    const trackObjects = Object.values(scenery.objects['track-objects'] || {});
    const signalsGrid = new SpatialGrid(Math.sqrt(maxDistSq));

    trackObjects
        .filter((trackObject) => trackObject.type === 'Signal')
        .forEach((signal) => signalsGrid.add(signal.pos, signal));

    trackObjects
        .filter((trackObject) => trackObject.type === 'Sign')
        .forEach((sign) => {
            const closestSignal = findClosestSignal(sign, signalsGrid.getNearby(sign.pos), maxDistSq);
            if(closestSignal) attach(sign, closestSignal);
        });
}
