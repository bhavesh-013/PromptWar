export default function ReferenceSolutionTable({ solution }) {
  if (!solution) return null;

  return (
    <div className="lm-solution-card" aria-label="Reference Solution">
      <div className="lm-solution-header">
        <div>
          <span className="lm-pill lm-pill-plum">Worked Reference Solution</span>
          <h3 className="lm-card-title lm-mt-sm">Binary Search Trace for Target 31</h3>
        </div>
        <div className="lm-solution-metrics">
          <span>
            <strong>Index:</strong> {solution.finalIndex}
          </span>
          <span>
            <strong>Inspected elements:</strong> {solution.inspectedElements}
          </span>
          <span>
            <strong>Mid sequence:</strong> {solution.midSequence.join(', ')}
          </span>
        </div>
      </div>

      <div className="lm-table-wrap">
        <table className="lm-table">
          <thead>
            <tr>
              <th>Iteration</th>
              <th>low</th>
              <th>high</th>
              <th>mid</th>
              <th>arr[mid]</th>
              <th>Comparison &amp; Update</th>
            </tr>
          </thead>
          <tbody>
            {solution.iterations.map((row) => (
              <tr key={row.iteration}>
                <td>Iteration {row.iteration}</td>
                <td className="lm-mono">{row.low}</td>
                <td className="lm-mono">{row.high}</td>
                <td className="lm-mono">{row.mid}</td>
                <td className="lm-mono">{row.arrMid}</td>
                <td>
                  <span className="lm-table-comparison">{row.comparison}</span>
                  <span className="lm-table-action">{row.action}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
