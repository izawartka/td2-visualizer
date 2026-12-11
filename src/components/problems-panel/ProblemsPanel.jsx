import { useContext } from "react";
import SceneryContext from "../../contexts/SceneryContext";
import ProblemsPanelContext from "../../contexts/ProblemsPanelContext";
import ProblemsList from "./ProblemsList";
import './ProblemsPanel.css';

export default function ProblemsPanel() {
    const { scenery } = useContext(SceneryContext);
    const {
        problemsPanelOpen,
        problemsPanelCollapsed, setProblemsPanelCollapsed,
        closeProblemsPanel
    } = useContext(ProblemsPanelContext);

    if (!problemsPanelOpen || !scenery) return null;

    const onCollapseClick = () => {
        setProblemsPanelCollapsed(isCollapsed => !isCollapsed);
    };

    return (
        <div className="problems-panel-wrapper">
            <section className={problemsPanelCollapsed ? 'problems-panel collapsed' : 'problems-panel'}>
                <header className="problems-panel-header">
                    <h3>Problems ({scenery.problems.length})</h3>
                    <div className="problems-panel-header-buttons">
                        <button onClick={onCollapseClick} aria-expanded={!problemsPanelCollapsed}>
                            {problemsPanelCollapsed ? 'Expand' : 'Collapse'}
                        </button>
                        <button onClick={closeProblemsPanel}>
                            Close
                        </button>
                    </div>
                </header>
                <ProblemsList problems={scenery.problems} />
            </section>
        </div>
    );
}
