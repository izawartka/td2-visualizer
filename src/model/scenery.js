import { ElectrificationResolutionStatus } from './electrification-status.js';
import DynamicGradientBoundsItem from './dynamic-gradient-bounds-item.js';
import SceneryFlags from './scenery-flags.js';
import SceneryParserReporter from './parsing/scenery-parser-reporter.js';
import { ProblemDetail } from './problems/problem-enums.js';

export default class Scenery
{
    objects = {};
    signalBoxes = [];
    spawnPoints = [];
    bounds = { minX: Infinity, minZ: Infinity, maxX: -Infinity, maxZ: -Infinity };
    dynamicGradientBounds = {
        elevation: new DynamicGradientBoundsItem(),
        slope: new DynamicGradientBoundsItem(true),
        maxspeed: new DynamicGradientBoundsItem(true)
    };
    electrificationResolved = ElectrificationResolutionStatus.NOT_RESOLVED;
    flags = new SceneryFlags();
    problems = [];

    getName() {
        return this.objects.special?.SceneryInfo?.name || null;
    }

    getBounds () {
        return { ...this.bounds };
    }

    setProblems(problems) {
        this.problems = problems;
    }

    addSignalBox(signalBox) {
        this.signalBoxes.push(signalBox);
    }

    addSpawnPoint(trackObject) {
        this.spawnPoints.push(trackObject);
    }

    addObject(object) {
        const category = object.category || 'unk';
        if(!this.objects[category]) {
            this.objects[category] = {};
        }

        const id = object.category === 'special' ? object.type : object.id;
        const existingObject = this.objects[category][id];
        if (existingObject && category !== 'special') this._reportDuplicateId(object, existingObject);
        this.objects[category][id] = object;

        if(object.getRenderBounds) {
            this._updateBounds(object.getRenderBounds());
        }
        if (object.category === 'tracks') {
            this._updateDynamicGradientBounds(object);
        }
    }

    applyObjects() {
        const categories_order = [
            'switches', 'routes',   // switches and routes create tracks
            'tracks',
            'track-objects',        // track objects might refer to tracks
        ];

        categories_order.forEach((category) => this._applyCategory(category));

        // Remaining categories
        Object.keys(this.objects).forEach(category => {
            if (categories_order.includes(category)) return;
            this._applyCategory(category);
        });
    }

    getMainSignalBox() {
        if(this.signalBoxes.length === 0) return null;

        const mainSignalBoxName = this.objects.special?.SceneryInfo?.['main_signalbox'];
        if (!mainSignalBoxName) return this.signalBoxes[0];

        const mainSignalBox = this.signalBoxes.find(sb => sb.name === mainSignalBoxName);
        if (mainSignalBox) return mainSignalBox;

        const fallbackMainSignalBox = this.signalBoxes.find(sb => sb.name.split(/[\s_\-\[\]]+/).includes(mainSignalBoxName));
        if (fallbackMainSignalBox) return fallbackMainSignalBox;

        return this.signalBoxes[0];
    }

    _applyCategory(category) {
        if(!this.objects[category]) return;

        Object.values(this.objects[category]).forEach(object => {
            if (object.applyObject) {
                object.applyObject(this);
            }
        });
    }

    getObject(category, id) {
        if(!this.objects[category]) return null;
        return this.objects[category][id] ?? null;
    }

    _reportDuplicateId(object, existingObject) {
        SceneryParserReporter.warn('duplicateObjectId', `${object.type} ${object.id} has the same ID as the ${existingObject.type} at line ${existingObject.sourceLine}`, object.getProblemContext({
            [ProblemDetail.OBJECT_TYPE]: object.type,
            [ProblemDetail.OBJECT]: object.id,
            [ProblemDetail.OTHER_LINE]: existingObject.sourceLine,
        }));
    }

    _updateBounds(objBounds) {
        if(!objBounds || !Array.isArray(objBounds)) return;

        objBounds.forEach(point => {
            if (point.x < this.bounds.minX) this.bounds.minX = point.x;
            if (point.z < this.bounds.minZ) this.bounds.minZ = point.z;
            if (point.x > this.bounds.maxX) this.bounds.maxX = point.x;
            if (point.z > this.bounds.maxZ) this.bounds.maxZ = point.z;
        });
    }

    _updateDynamicGradientBounds(trackObject) {
        [trackObject.points.start, trackObject.points.end].forEach(point => {
            this.dynamicGradientBounds.elevation.update(point.y);
        })

        this.dynamicGradientBounds.maxspeed.update(trackObject.maxspeed);
        this.dynamicGradientBounds.slope.update(trackObject.start_slope);
        this.dynamicGradientBounds.slope.update(trackObject.end_slope);
    }
}
