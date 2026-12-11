import { ProblemCategory, ProblemPriority } from "../problems/problem-enums";

const DefinedProblems = {
    connectTracksFailed: {
        title: 'Connection to a non-existing track',
        priority: ProblemPriority.HIGH,
        category: ProblemCategory.TRACKS,
    },
    switchNoModel: {
        title: 'Switch without a model',
        priority: ProblemPriority.HIGH,
        category: ProblemCategory.SWITCHES,
    },
    switchInvalidDataFormat: {
        title: 'Invalid switch data',
        priority: ProblemPriority.HIGH,
        category: ProblemCategory.SWITCHES,
    },
    switchMissingTrackId: {
        title: 'Missing switch track ID',
        priority: ProblemPriority.HIGH,
        category: ProblemCategory.SWITCHES,
    },
    routeInvalidSegment: {
        title: 'Invalid route segment',
        priority: ProblemPriority.HIGH,
        category: ProblemCategory.ROUTES,
    },
    trackObjectCannotBeApplied: {
        title: 'Track object on a non-existing track',
        priority: ProblemPriority.MEDIUM,
        category: ProblemCategory.TRACK_OBJECTS,
    },
    spawnWithoutSpawnInfo: {
        title: 'Spawn without spawn info',
        priority: ProblemPriority.MEDIUM,
        category: ProblemCategory.TRACK_OBJECTS,
    },
    electrificationConflict: {
        title: 'Electrification conflict',
        priority: ProblemPriority.MEDIUM,
        category: ProblemCategory.ELECTRIFICATION,
    },
    electrificationNevpNotApplied: {
        title: 'NEVP on a non-existing track',
        priority: ProblemPriority.MEDIUM,
        category: ProblemCategory.ELECTRIFICATION,
    },
    endMiscGroupWithoutStart: {
        title: 'EndMiscGroup without a MiscGroup',
        priority: ProblemPriority.MEDIUM,
        category: ProblemCategory.SCENERY_FILE,
    },
    switchUndefinedModel: {
        title: 'Unsupported switch model',
        priority: ProblemPriority.LOW,
        category: ProblemCategory.SWITCHES,
    },
    unknownTrackType: {
        title: 'Unsupported track type',
        priority: ProblemPriority.LOW,
        category: ProblemCategory.TRACKS,
    },
    signalElemsUnknownPrefab: {
        title: 'Unsupported signal prefab',
        priority: ProblemPriority.LOW,
        category: ProblemCategory.SIGNALS,
    },
    signalElemsRecognizedUnknownPrefab: {
        title: 'Unsupported signal variant',
        priority: ProblemPriority.LOW,
        category: ProblemCategory.SIGNALS,
    },
    signalElemsUnknownSign: {
        title: 'Unsupported signal sign',
        priority: ProblemPriority.LOW,
        category: ProblemCategory.SIGNALS,
    },
    signalElemsUnknownSignText: {
        title: 'Unrecognized signal sign text',
        priority: ProblemPriority.LOW,
        category: ProblemCategory.SIGNALS,
    },
    signUndefinedPrefabName: {
        title: 'Unsupported sign prefab',
        priority: ProblemPriority.LOW,
        category: ProblemCategory.SIGNS,
    },
    derailerUnknownDirection: {
        title: 'Unknown derailer direction',
        priority: ProblemPriority.LOW,
        category: ProblemCategory.TRACK_OBJECTS,
    },
    signalBoxUndefinedPrefabName: {
        title: 'Unsupported signal box prefab',
        priority: ProblemPriority.LOW,
        category: ProblemCategory.MISC,
    },
    platformUndefinedPrefabName: {
        title: 'Unsupported platform prefab',
        priority: ProblemPriority.LOW,
        category: ProblemCategory.MISC,
    },
    invalidSceneryInfoVersion: {
        title: 'Unsupported scenery format version',
        priority: ProblemPriority.LOW,
        category: ProblemCategory.SCENERY_FILE,
    },
    unknownObjectType: {
        title: 'Unsupported object type',
        priority: ProblemPriority.LOW,
        category: ProblemCategory.SCENERY_FILE,
    },
    electrificationResolverError: {
        title: 'Electrification resolution failed',
        priority: ProblemPriority.LOW,
        category: ProblemCategory.ELECTRIFICATION,
    },
};

export default DefinedProblems;
