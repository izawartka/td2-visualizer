import ProblemLocationButton from "./ProblemLocationButton";
import ProblemsConsts from "./ProblemsConsts";

export default function ProblemDetailsTable({ problem }) {
    const { location, details } = problem;

    return (
        <table className="problem-details-table">
            <tbody>
                {location && (
                    <ProblemDetailRow label={ProblemsConsts.locationLabel} value={location.toString()}>
                        <ProblemLocationButton location={location} />
                    </ProblemDetailRow>
                )}
                {Object.entries(details).map(([key, value]) => (
                    <ProblemDetailRow label={ProblemsConsts.details[key] ?? key} value={value} key={key} />
                ))}
            </tbody>
        </table>
    );
}

function ProblemDetailRow({ label, value, children }) {
    return (
        <tr>
            <td className="label">{label}</td>
            <td className="value">
                {value}
                {children}
            </td>
        </tr>
    );
}
