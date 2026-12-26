import { LEVELS } from './gray-task';
import './GrayTaskSlider.css';

// GrayTaskBench: severity as an axis. A native range input (drag, tap, arrow keys) over a track that thickens with severity.
// `all` = every level is shown at once, so there's no single point on the axis. `stacked` = full width, so the stops sit above four columns.
export default function Severity({ value, onChange, all = false, stacked = false }: { value: number; onChange: (level: number) => void; all?: boolean; stacked?: boolean }) {
    return (
        <div className="gs" data-all={all} data-stacked={stacked}>
            <span className="gs-name" aria-hidden="true">Severity</span>
            <div className="gs-main">
                <div className="gs-rail">
                    <span className="gs-wedge"><i style={{ width: all ? '100%' : `${12.5 + 25 * value}%` }} /></span>
                    {LEVELS.map((l, i) => <i key={l} className="gs-stop" data-on={all || i <= value} style={{ left: `${12.5 + 25 * i}%` }} />)}
                    <input type="range" min={0} max={3} step={1} value={value} aria-label="Severity level" aria-valuetext={all ? 'All levels' : `${value + 1}, ${LEVELS[value]}`}
                        onChange={(e) => onChange(+e.target.value)} onClick={(e) => all && onChange(+e.currentTarget.value)} />
                </div>
                <div className="gs-labels">
                    {LEVELS.map((l, i) => <button key={l} type="button" tabIndex={-1} data-on={all || i === value} onClick={() => onChange(i)}><span>{i + 1}. </span>{l}</button>)}
                </div>
            </div>
        </div>
    );
}
