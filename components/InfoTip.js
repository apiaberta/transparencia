export default function InfoTip({ text }) {
    if (!text) {
        return null;
    }
    return (
        <span className="info-tip" title={text} aria-label={text}>
            ⓘ
        </span>
    );
}
