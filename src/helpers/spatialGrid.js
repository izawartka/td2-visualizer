export default class SpatialGrid {
    _cellSize;
    _cells = new Map();

    constructor(cellSize) {
        this._cellSize = cellSize;
    }

    add(pos, item) {
        const key = this._getCellKey(this._getCellIndex(pos.x), this._getCellIndex(pos.z));
        if (!this._cells.has(key)) this._cells.set(key, []);
        this._cells.get(key).push(item);
    }

    /**
     * Returns items from the cell containing `pos` and its 8 neighbours,
     * which include all items closer than the cell size on the XZ plane
     */
    getNearby(pos) {
        const cellX = this._getCellIndex(pos.x);
        const cellZ = this._getCellIndex(pos.z);
        const items = [];

        for (let offsetX = -1; offsetX <= 1; offsetX++) {
            for (let offsetZ = -1; offsetZ <= 1; offsetZ++) {
                const cell = this._cells.get(this._getCellKey(cellX + offsetX, cellZ + offsetZ));
                if (cell) items.push(...cell);
            }
        }

        return items;
    }

    _getCellIndex(value) {
        return Math.floor(value / this._cellSize);
    }

    _getCellKey(cellX, cellZ) {
        return `${cellX};${cellZ}`;
    }
}
