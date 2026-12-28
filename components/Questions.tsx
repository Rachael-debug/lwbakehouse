import { questions } from '@/lib/menu';

export function Questions() {
  return (
    <section id="questions" className="scal">
      <h2>Quick questions</h2>
      <div id="faq">
        {questions.map(({ q, a }) => (
          <details name="q" key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
