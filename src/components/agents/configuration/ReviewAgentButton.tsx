type Props = {
  onClick: () => void;
};

export function ReviewAgentButton({ onClick }: Props) {
  return (
    <div className="agent-review-fab-wrap">
      <button type="button" className="agent-review-fab" onClick={onClick}>
        <span aria-hidden>✦</span> Review agent
      </button>
    </div>
  );
}