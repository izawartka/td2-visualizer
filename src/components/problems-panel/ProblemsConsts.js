import { ProblemCategory, ProblemPriority } from "../../model/problems/problem-enums";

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
    details: {},
};

export default ProblemsConsts;
