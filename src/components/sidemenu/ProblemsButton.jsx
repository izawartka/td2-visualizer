import { useContext } from "react";
import SceneryContext from "../../contexts/SceneryContext";
import ProblemsPanelContext from "../../contexts/ProblemsPanelContext";
import SideMenuContext from "../../contexts/SideMenuContext";
import ScreenHelper from "../../helpers/screenHelper";

export default function ProblemsButton() {
    const { scenery } = useContext(SceneryContext);
    const { problemsPanelOpen, toggleProblemsPanel } = useContext(ProblemsPanelContext);
    const { setSideMenuOpen } = useContext(SideMenuContext);

    const problemCount = scenery?.problems?.length ?? 0;

    const onButtonClick = () => {
        toggleProblemsPanel();
        if (ScreenHelper.isSmallScreen()) setSideMenuOpen(false);
    };

    return (
        <div className="problems-button">
            <button
                onClick={onButtonClick}
                disabled={!scenery}
                aria-expanded={problemsPanelOpen}
            >
                Problems
                {problemCount > 0 && <span className="problems-count"> ({problemCount})</span>}
            </button>
        </div>
    );
}
