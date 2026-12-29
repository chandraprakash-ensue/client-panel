type Props = {
  value: string;
  onChange: (value: string) => void;
  onTranslations: () => void;
};

export function GreetingEditor({ value, onChange, onTranslations }: Props) {
  return (
    <section className="agent-doc-block agent-doc-block--greeting">
      <div className="agent-doc-section-head">
        <p className="agent-doc-kicker">Greeting</p>
        <button type="button" className="agent-text-btn" onClick={onTranslations}>
          Translations
        </button>
      </div>
      <textarea
        required
        rows={2}
        className="agent-inline-field agent-inline-field--inset"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Hi, this is {{company_name}} calling for {{customer_name}}…"
        aria-label="Greeting"
      />
    </section>
  );
}