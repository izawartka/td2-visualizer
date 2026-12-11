import { useEffect } from 'react';

export function useElementHeightCssVariable(ref, variableName) {
    useEffect(() => {
        const element = ref.current;
        if (!element) return;

        const rootStyle = document.documentElement.style;
        const observer = new ResizeObserver(() => {
            rootStyle.setProperty(variableName, `${element.offsetHeight}px`);
        });
        observer.observe(element);

        return () => {
            observer.disconnect();
            rootStyle.removeProperty(variableName);
        };
    }, [ref, variableName]);
}
