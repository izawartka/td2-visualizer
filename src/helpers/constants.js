import { readEnvBool, readEnvString} from './envHelper';

const Constants = {
    buildVersion: readEnvString('VITE_APP_VERSION') ?? 'unknown',
    showBackMaseuko: readEnvBool('VITE_DO_SHOW_BACK_MASEUKO') ?? false,
    smallScreenWidthThreshold: 1000,
    map: {
        zoomSensitivity: 0.002,
        zoomMin: 0.03,
        zoomMax: 200.0,
        zoomDefault: 5,
        zoomDefaultEmbedded: 2.5,
        rotationSensitivity: 0.2,
        forcePointerEvents: false,
        platformMaxTilt: 0.5,
        showDebugTrackIds: false,
        mapZoomTrackDetailsThreshold: 1 / 1.44,
        mapZoomObjectDetailsThreshold: 0.5,
        distanceMeterMaxMovePx: 10,
        routeTextMinZoom: 1.5,
        routeTextMaxZoom: 3,
        trackEndMarkerWidth: 3.0,
        trackEndMarkerLength: 1.0,
        isolationEndMarkerLength: 3.0,
        problemLocationZoom: 15,
    },
    parser: {
        logSceneryAfterFinished: readEnvBool('VITE_DO_LOG_SCENERY') ?? false,
        sceneryInfoVersionMin: 29,
        sceneryInfoVersionMax: 32,
        alwaysShowLogDialog: false,
        runTracksConnectionTest: true,
        tracksConnectionTestIgnoreY: true,
        tracksConnectionTestMaxGap: 0.22, // m
        tracksConnectionTestMaxKink: 2, // deg
        tracksConnectionTestMaxSlopeJump: 10, // per mille
        tracksConnectionTestMaxCantJump: 0.5,
        tracksConnectionTestEndsMaxDistance: 0.5, // m
        resolveElectrification: true,
        skipElectrificationErrorsPropagation: false,
        attachSigns: true,
        attachSignsNeedsSameTrack: false,
        attachSignsMaxDistanceZ: 1.0,
        attachSignsMaxDistanceX: 0.3,
        logAttachedSigns: false,
        skipBaseMisc: true,
        skipPlatforms: false,
        resolveElectrificationStepMode: false,
    },
    svgExport: {
        hidePanelDuration: 500,
        borderDuration: 100,
        originalPublicBuildUrl: 'https://maseuko.pl/soft/td2-visualizer-2/', // do NOT change
    },
    warnings: {
        all: false, // enable all warnings
        trackObjectCannotBeApplied: false,
        unknownObjectType: true,
        routeEntryOutsideRoute: true,
        unknownTrackType: true,
        spawnWithoutSpawnInfo: false,
        switchUndefinedModel: true,
        switchInvalidDataFormat: true,
        switchNoModel: true,
        switchMissingTrackId: true,
        signalBoxUndefinedPrefabName: true,
        invalidSceneryInfoVersion: true,
        signUndefinedPrefabName: true,
        trackConnectionNotMutual: false,
        trackConnectionGap: false,
        trackConnectionKink: false,
        trackConnectionSlopeJump: false,
        trackConnectionCantJump: false,
        trackEndsNotConnected: false,
        electrificationNevpNotApplied: false,
        electrificationConflict: false,
        electrificationConnectionMissing: false,
        electrificationResolverError: true,
        electrificationResolverWarnings: true,
        signalElemsUnknownPrefab: true,
        signalElemsRecognizedUnknownPrefab: true,
        signalElemsUnknownSign: true,
        signalElemsUnknownSignText: true,
        connectTracksFailed: true,
        routeInvalidSegment: true,
        derailerUnknownDirection: true,
        platformUndefinedPrefabName: true,
        endMiscGroupWithoutStart: true,
        duplicateObjectId: true,
        routeWithoutEndRoute: true,
        miscGroupWithoutEnd: false,
        signalWithoutName: false,
        zeroLengthTrack: false,
        maxspeedAboveDerailspeed: false,
        noSignalBox: false,
    },
    errors: {
        invalidSceneryInfo: true
    },
    sceneryFiles: {
        enableBuiltIn: readEnvBool('VITE_DO_ENABLE_BUILTIN_SCENERIES') ?? false,
        fetchBaseUrl: `${import.meta.env.BASE_URL}sceneries/`,
        fetchListUrl: `${import.meta.env.BASE_URL}sceneries/sceneries.json`,
    },
    layers: [
        {
            id: 'platforms',
            name: 'Platforms',
            default: true,
            cond: () => !Constants.parser.skipPlatforms,
        },
        {
            id: 'tracks',
            name: 'Tracks',
            default: true,
        },
        {
            id: 'switches-names',
            name: 'Switch names',
            default: false,
        },
        {
            id: 'isolations-ids',
            name: 'Isolations',
            default: false,
        },
        {
            id: 'track-objects',
            name: 'Track objects',
            default: false,
        },
        {
            id: 'signals',
            name: 'Signals',
            default: true,
        },
        {
            id: 'spawn-points',
            name: 'Spawn points',
            default: true,
        },
        {
            id: 'derailers',
            name: 'Derailers',
            default: true,
        },
        {
            id: 'signs',
            name: 'Signs',
            default: true,
        },
        {
            id: 'nevps',
            name: 'No Electric Vehicles Points',
            default: true,
        },
        {
            id: 'signalboxes',
            name: 'Signal boxes',
            default: true,
        },
        {
            id: 'routes',
            name: 'Routes',
            default: true,
        }
    ],
    trackColorModeDefault: 'standard',
    trackColorModes: {
        'standard': {
            name: 'Standard',
            optionDefault: 'default',
            options: {
                'default': ['var(--map-track-color)', 'Standard track'],
                'invisible': ['var(--map-track-color-invisible)', 'Invisible track'],
            }
        },
        'electrification': {
            name: 'Electrification',
            optionDefault: 'conflict',
            options: {
                'electrified': ['var(--map-track-color-electrified)', 'Electrified'],
                'non-electrified': ['var(--map-track-color)', 'Non-electrified'],
                'not-checked': ['#aa4', 'Unknown'],
                'conflict': ['#f44', 'Error / Conflict'],
            }
        },
        'type': {
            name: 'Type',
            optionDefault: 'standard-track',
            options: {
                'standard-track': ['#00a', 'Standard track'],
                'bezier-track': ['#aa8', 'Bézier track'],
                'point-track': ['#0a0', 'Switch track'],
                'route-track': ['#a6d', 'Route track'],
            }
        },
        'slope': {
            name: 'Slope',
            type: 'gradient',
            dynamicGradient: {
                min: [128, 0, 128],
                max: [128, 255, 128],
                defaultMin: 0,
                defaultMax: 10,
                limitMax: 40,
                unit: '‰',
                startLegendAt0: false,
            }
        },
        'maxspeed': {
            name: 'Max speed',
            type: 'gradient',
            dynamicGradient: {
                min: [128, 0, 0],
                max: [128, 255, 128],
                defaultMin: 0,
                defaultMax: 170,
                unit: 'km/h',
                startLegendAt0: false,
            },
            options: {
                'derail': ['#f22', 'Derail track'],
                'unknown': ['#f88', 'Unknown speed'],
            }
        },
        'elevation': {
            name: 'Elevation',
            type: 'gradient',
            dynamicGradient: {
                min: [0, 190, 0],
                max: [255, 22, 22],
                defaultMin: 0,
                defaultMax: 2,
                unit: 'm',
                startLegendAt0: true,
            },
        },
    }
};

export default Constants;
