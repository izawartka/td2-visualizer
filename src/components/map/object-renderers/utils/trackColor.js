import Constants from "../../../../helpers/constants";
import MiscHelper from "../../../../helpers/miscHelper";
import { ElectrificationStatus } from "../../../../model/electrification-status";
import { TrackSource } from "../../../../model/tracks/track";

export function getGradientValues(object, trackColorMode) {
    switch (trackColorMode) {
        case 'slope':
            return [Math.abs(object.start_slope), Math.abs(object.end_slope)];
        case 'elevation':
            return [object.points.start.y, object.points.end.y];
        default:
            return null;
    }
}

export function getTrackColor(object, trackColorMode, gradientDef) {
    const modeDef = Constants.trackColorModes[trackColorMode];

    switch (trackColorMode) {
        case "standard":
        default:
            if (object.hasNoMaterials()) {
                return modeDef.options['invisible'][0];
            }

            return modeDef.options[modeDef.optionDefault][0];

        case "electrification":
            switch (object.electrificationStatus) {
                case ElectrificationStatus.NOT_CHECKED:
                    return modeDef.options['not-checked'][0];
                case ElectrificationStatus.NON_ELECTRIFIED:
                    return modeDef.options['non-electrified'][0];
                case ElectrificationStatus.ELECTRIFIED:
                    return modeDef.options['electrified'][0];
                case ElectrificationStatus.CONFLICT:
                    return modeDef.options['conflict'][0];
                default:
                    return modeDef.options[modeDef.optionDefault][0];
            }

        case "type":
            switch (object.source) {
                case TrackSource.STANDARD:
                    if (object.type === 'BezierTrack') {
                        return modeDef.options['bezier-track'][0];
                    }
                    return modeDef.options['standard-track'][0];
                case TrackSource.SWITCH:
                    return modeDef.options['point-track'][0];
                case TrackSource.ROUTE:
                    return modeDef.options['route-track'][0];
                default:
                    return modeDef.options[modeDef.optionDefault][0];
            }

        case "maxspeed":
            if (!object.maxspeed) {
                if (object.type === 'RouteTrack') return modeDef.options['unknown'][0];
                return modeDef.options['derail'][0];
            }
            return MiscHelper.getTrackGradientColor(gradientDef, object.maxspeed);

        case "elevation":
        case "slope":
            const [startValue, endValue] = getGradientValues(object, trackColorMode);
            if (startValue === endValue) return MiscHelper.getTrackGradientColor(gradientDef, startValue);
            return `url(#track-${trackColorMode}-${object.id})`;
    }
}
