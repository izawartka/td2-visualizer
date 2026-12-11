export const PinIcon = ({color = 'currentColor', strokeWidth = 2}) => (
    <svg version="1.1" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <g stroke={color} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth={strokeWidth}>
            <path d="m12 21s-7-7.5-7-12.5a7 7 0 0 1 14 0c0 5-7 12.5-7 12.5z"/>
            <circle cx="12" cy="8.5" r="2.5"/>
        </g>
    </svg>
);
