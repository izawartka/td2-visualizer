import { useContext, useMemo, useRef } from 'react';
import './LocList.css';
import SceneryContext from '../../contexts/SceneryContext';
import ClickableLocation from './ClickableLocation';
import { useElementHeightCssVariable } from '../../hooks/useElementHeightCssVariable';

export default function LocList(props) {
    const { scenery } = useContext(SceneryContext);
    const locListRef = useRef(null);
    useElementHeightCssVariable(locListRef, '--loclist-height');

    const signalBoxes = useMemo(() => {
        if (!scenery?.signalBoxes) return null;
        return scenery.signalBoxes.map(signalBox => {
            const pos = signalBox.pos.toSVGCoords();
            const rot = -signalBox.getFinalRotation();
            const name = signalBox.getPrintableSignalBoxName();
            return (
                <ClickableLocation name={name} pos={pos} rot={rot} key={signalBox.id} />
            );
        });
    }, [scenery?.signalBoxes]);

    const spawnPoints = useMemo(() => {
        if (!scenery?.spawnPoints) return null;
        return scenery.spawnPoints.map(trackObject => {
            const pos = trackObject.pos.toSVGCoords();
            const isSignal = trackObject.type === 'Signal';
            const name = trackObject.spawn_info?.getPrintableName() || (isSignal ? trackObject.getPrintableSignalName() : trackObject.getPrintableSpawnPointName());
            return (
                <ClickableLocation name={name} pos={pos} key={trackObject.id} />
            )
        });
    }, [scenery?.spawnPoints]);

    return (
        <div className="loclist" ref={locListRef}>
            <div className="loclist-section">
                { signalBoxes }
            </div>
            <div className="loclist-section">
                { spawnPoints }
            </div>
        </div>
    );
}