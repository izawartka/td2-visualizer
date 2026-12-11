import {useContext} from 'react';
import './SideMenu.css';
import LayersMenu from './LayersMenu';
import SceneryInfoButton from './SceneryInfoButton';
import DistanceMeterButton from './DistanceMeterButton';
import InfoFooter from './InfoFooter';
import LayerOptionsMenu from './LayerOptionsMenu';
import SideMenuContext from '../../contexts/SideMenuContext';
import ExportViewButton from './ExportViewButton';
import ProblemsButton from './ProblemsButton';

export default function SideMenu() {
    const { sideMenuOpen } = useContext(SideMenuContext);

    const sideMenuClass = sideMenuOpen ? 'side-menu' : 'side-menu closed';

    return (
        <div className='side-menu-wrapper'>
            <aside className={sideMenuClass} inert={!sideMenuOpen}>
                <SceneryInfoButton />
                <DistanceMeterButton />
                <ExportViewButton />
                <ProblemsButton />
                <LayersMenu />
                <LayerOptionsMenu />
                <InfoFooter />
            </aside>
        </div>
    );
}