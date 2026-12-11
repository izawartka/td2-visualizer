import { ProblemCategory, ProblemDetail, ProblemPriority } from "../../model/problems/problem-enums";

const ProblemsConsts = {
    lineLabel: 'File line',
    locationLabel: 'Location',
    showOnMapLabel: 'Show on map',
    priorities: {
        [ProblemPriority.HIGH]: 'High priority',
        [ProblemPriority.MEDIUM]: 'Medium priority',
        [ProblemPriority.LOW]: 'Low priority',
    },
    categories: {
        [ProblemCategory.TRACKS]: 'Tracks',
        [ProblemCategory.SWITCHES]: 'Switches',
        [ProblemCategory.ROUTES]: 'Routes',
        [ProblemCategory.SIGNALS]: 'Signals',
        [ProblemCategory.SIGNS]: 'Signs',
        [ProblemCategory.TRACK_OBJECTS]: 'Track objects',
        [ProblemCategory.ELECTRIFICATION]: 'Electrification',
        [ProblemCategory.MISC]: 'Misc objects',
        [ProblemCategory.SCENERY_FILE]: 'Scenery file',
    },
    details: {
        [ProblemDetail.TRACK]: 'Track ID',
        [ProblemDetail.TRACK_END]: 'Track end',
        [ProblemDetail.MISSING_TRACK]: 'Missing track ID',
        [ProblemDetail.CONNECTED_TRACK]: 'Connected track ID',
        [ProblemDetail.SWITCH]: 'Switch',
        [ProblemDetail.MODEL]: 'Model',
        [ProblemDetail.DATA]: 'Data',
        [ProblemDetail.TRACK_INDEX]: 'Track index',
        [ProblemDetail.ROUTE]: 'Route',
        [ProblemDetail.TRACK_IDS]: 'Track IDs',
        [ProblemDetail.EXPECTED_TRACK_COUNT]: 'Expected tracks',
        [ProblemDetail.OBJECT]: 'Object ID',
        [ProblemDetail.NAME]: 'Name',
        [ProblemDetail.PREFAB]: 'Prefab',
        [ProblemDetail.RECOGNIZED_AS]: 'Recognized as',
        [ProblemDetail.SIGN]: 'Sign',
        [ProblemDetail.ENTRY_TYPE]: 'Entry type',
        [ProblemDetail.FORMAT_VERSION]: 'Format version',
        [ProblemDetail.SUPPORTED_VERSIONS]: 'Supported versions',
        [ProblemDetail.ERROR]: 'Error',
    },
};

export default ProblemsConsts;
