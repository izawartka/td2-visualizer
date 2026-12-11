import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import SceneryContext from './SceneryContext';

const ProblemsPanelContext = createContext();
export default ProblemsPanelContext;

export const ProblemsPanelContextProvider = ({children}) => {
    const [problemsPanelOpen, setProblemsPanelOpen] = useState(false);
    const [problemsPanelCollapsed, setProblemsPanelCollapsed] = useState(false);
    const { scenery } = useContext(SceneryContext);

    const closeProblemsPanel = useCallback(() => {
        setProblemsPanelOpen(false);
    }, []);

    const toggleProblemsPanel = useCallback(() => {
        setProblemsPanelCollapsed(false);
        setProblemsPanelOpen(isOpen => !isOpen);
    }, []);

    useEffect(() => {
        if (!scenery) closeProblemsPanel();
    }, [scenery, closeProblemsPanel]);

    return (
        <ProblemsPanelContext.Provider value={{
            problemsPanelOpen,
            problemsPanelCollapsed, setProblemsPanelCollapsed,
            toggleProblemsPanel, closeProblemsPanel
        }}>
            { children }
        </ProblemsPanelContext.Provider>
    );
}
