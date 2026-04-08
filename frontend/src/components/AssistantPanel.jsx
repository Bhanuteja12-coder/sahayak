function AssistantPanel({ messages, input, onInputChange, onSubmit, loading, quickPrompts, onQuickPrompt }) {
  return (
    <section className="panel assistant-panel">
      <div className="panel__heading">
        <span className="panel__eyebrow">AI assistant</span>
        <h2>Ask about schemes in plain language</h2>
      </div>

      <div className="assistant-panel__chat">
        {messages.map((item, index) => (
          <div key={`${item.role}-${index}`} className={`chat-bubble chat-bubble--${item.role}`}>
            {item.text}
          </div>
        ))}
      </div>

      <div className="assistant-panel__prompts">
        {quickPrompts.map((prompt) => (
          <button key={prompt} className="chip chip--outline" type="button" onClick={() => onQuickPrompt(prompt)}>
            {prompt}
          </button>
        ))}
      </div>

      <form className="assistant-panel__form" onSubmit={onSubmit}>
        <input value={input} onChange={onInputChange} placeholder="Ask about eligibility, documents, or best schemes" />
        <button className="button button--primary" type="submit" disabled={loading}>
          {loading ? "Thinking..." : "Ask"}
        </button>
      </form>
    </section>
  );
}

export default AssistantPanel;