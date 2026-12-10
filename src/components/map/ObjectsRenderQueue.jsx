import TrackRenderer from './object-renderers/TrackRenderer';
import SwitchNameRenderer from './object-renderers/SwitchNameRenderer';
import IsolationIdRenderer from './object-renderers/IsolationIdRenderer';
import TrackObjectRenderer from './object-renderers/TrackObjectRenderer';
import SignalRenderer from './object-renderers/SignalRenderer';
import RouteRenderer from './object-renderers/RouteRenderer';
import SignalBoxRenderer from './object-renderers/SignalBoxRenderer';
import SignRenderer from './object-renderers/SignRenderer';
import NEVPRenderer from './object-renderers/NEVPRenderer';
import DerailerRenderer from './object-renderers/DerailerRenderer';
import ElectrificationStatusPopup from './additional-layer-components/ElectrificationStatusPopup';
import SpawnPointRenderer from './object-renderers/SpawnPointRenderer';
import IsolationEndRenderer from './object-renderers/IsolationEndRenderer';
import PlatformRenderer from './object-renderers/PlatformRenderer';
import TrackEndRenderer from './object-renderers/TrackEndRenderer';
import Constants from '../../helpers/constants';
import {TrackSource} from "../../model/tracks/track";

const ObjectRendererQueue = [
    {
        'name': 'platforms',
        'category': 'misc',
        'type': 'Platform',
        'renderer': PlatformRenderer,
        'cond': (layers) => layers['platforms'] && !Constants.parser.skipPlatforms
    },
    {
        'name': 'tracks',
        'category': 'tracks',
        'renderer': TrackRenderer,
        'additionalComponents': [
            ElectrificationStatusPopup
        ],
        'cond': (layers) => layers['tracks'],
        'pointerEvents': true
    },
    {
        'name': 'track-ends',
        'category': 'tracks',
        'trackSources': [TrackSource.STANDARD, TrackSource.SWITCH],
        'renderer': TrackEndRenderer,
        'cond': (layers) => layers['tracks'],
        'usesObjectDetails': true
    },
    {
        'name': 'isolations-ends',
        'category': 'tracks',
        'renderer': IsolationEndRenderer,
        'cond': (layers) => layers['isolations-ids'],
        'usesObjectDetails': true
    },
    {
        'name': 'isolations-ids',
        'category': ['tracks', 'switches'],
        'trackSources': [TrackSource.STANDARD],
        'renderer': IsolationIdRenderer,
        'cond': (layers) => layers['isolations-ids'],
        'usesObjectDetails': true
    },
    {
        'name': 'switches-names',
        'category': 'switches',
        'type': 'Switch',
        'renderer': SwitchNameRenderer,
        'cond': (layers) => layers['switches-names'],
        'usesObjectDetails': true
    },
    {
        'name': 'derailers',
        'category': 'track-objects',
        'type': 'Derailer',
        'renderer': DerailerRenderer,
        'cond': (layers) => layers['derailers'],
        'usesObjectDetails': true
    },
    {
        'name': 'signs',
        'category': 'track-objects',
        'type': 'Sign',
        'renderer': SignRenderer,
        'cond': (layers) => layers['signs'],
        'usesObjectDetails': true
    },
    {
        'name': 'nevps',
        'category': 'track-objects',
        'type': 'NEVP',
        'renderer': NEVPRenderer,
        'cond': (layers) => layers['nevps'],
        'usesObjectDetails': true
    },
    {
        'name': 'signals',
        'category': 'track-objects',
        'type': 'Signal',
        'renderer': SignalRenderer,
        'cond': (layers) => layers['signals'],
        'usesObjectDetails': true
    },
    {
        'name': 'spawn-points',
        'category': 'track-objects',
        'type': 'SpawnPoint',
        'renderer': SpawnPointRenderer,
        'cond': (layers) => layers['spawn-points'],
        'usesObjectDetails': true
    },
    {
        'name': 'signalboxes',
        'category': 'misc',
        'type': 'SignalBox',
        'renderer': SignalBoxRenderer,
        'cond': (layers) => layers['signalboxes']
    },
    {
        'name': 'routes',
        'category': 'routes',
        'renderer': RouteRenderer,
        'cond': (layers) => layers['routes']
    },
    {
        'name': 'track-objects',
        'category': 'track-objects',
        'renderer': TrackObjectRenderer,
        'cond': (layers) => layers['track-objects'],
        'pointerEvents': true,
        'usesObjectDetails': true
    }
]

export default ObjectRendererQueue;
