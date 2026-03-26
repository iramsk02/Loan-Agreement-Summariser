"use client"
import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";

export default function Home() {
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState("");
  const [agreementText, setAgreementText] = useState("");

  const [templates, setTemplates] = useState([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState("");

  // Fetch templates on load
  useEffect(() => {
    fetch("http://127.0.0.1:8000/mifos/templates")
      .then(res => res.json())
    .then(data => {setTemplates(data);console.log(data)});
      console.log(templates);
  }, []);

  // When a template is selected, we could fetch its content
  const handleTemplateSelect = async (id: string) => {
    setSelectedTemplateId(id);
    // For the MVP, let's pretend choosing a template fills the box with a sample
    if (id) {
      setAgreementText("This is a fetched template from Mifos for ID " + id + ". [Insert real legal text here...]");
    }
  };


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreementText) return;

    setLoading(true);
    setSummary("");
    try {
      const response = await fetch("http://127.0.0.1:8000/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ raw_agreement_text: agreementText })
      });
      const data = await response.json();
      setSummary(data.response || "No summary generated.");
    } catch (error) {
      console.error(error);
      setSummary("Error: Could not connect to the AI engine.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen  bg-black text-white selection:bg-white selection:text-black">
      <div className="mx-auto w-full px-6 py-16">
        {/* Header */}
        <header className="mb-16 flex flex-col items-start border-b border-white/10 pb-12">
         
          <h1 className="text-5xl font-light tracking-tighter">
            Mifos X <span className="font-bold">Summarizer</span>
          </h1>
          <p className="mt-4 text-xs uppercase tracking-[0.3em] text-neutral-500 font-light">
            Simplifying Financial Agreements Through AI
          </p>
        </header>


        <main className="grid gap-16 lg:grid-cols-2 mt-8">
         {/* <div className="space-y-2">
            <label className="text-[10px] uppercase tracking-widest text-neutral-500 font-bold">Select Mifos Template</label>
            <select
              className="w-full border border-neutral-800 bg-neutral-900/30 p-4 text-xs focus:border-white focus:outline-none"
              onChange={(e) => handleTemplateSelect(e.target.value)}
            >
              <option value="">-- Or Select a Mifos Template --</option>
              {templates.map((t: any) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>
          */}

          {/* Form Section */}
          <section>
            <form onSubmit={handleSubmit} className="space-y-8">
              <div className="space-y-6">
                <div className="space-y-2 pt-4">
                  <label className="text-[10px] uppercase tracking-widest text-neutral-500 font-bold">Paste Loan Agreement</label>
                  <textarea
                    required
                    placeholder="Paste the full legal text here. The AI will extract the client name and loan details automatically..."
                    rows={15}
                    value={agreementText}
                    onChange={(e) => setAgreementText(e.target.value)}
                    className="w-full border border-neutral-800 bg-neutral-900/30 p-6 text-sm leading-relaxed focus:border-white focus:outline-none transition-all placeholder:text-neutral-700 rounded-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !agreementText}
                className="group relative w-full border border-white bg-transparent py-5 text-[10px] font-bold uppercase tracking-[0.3em] text-white transition-all hover:bg-white hover:text-black disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-white"
              >
                {loading ? "Analyzing Document..." : "Generate Summary"}
              </button>
            </form>
          </section>

          {/* Result Section (Markdown Support) */}
          <section className="relative">
            <div className="sticky top-12 min-h-[500px] border border-white/5 bg-neutral-900/20 p-10 ring-1 ring-white/5 shadow-2xl rounded-sm">
              <div className="mb-10 flex items-center justify-between border-b border-white/5 pb-4">
                <h2 className="text-[10px] uppercase tracking-[0.2em] text-neutral-500 font-bold">Simplification Result</h2>
                {loading && <div className="h-0.5 w-20 bg-neutral-800 overflow-hidden"><div className="h-full bg-white animate-[loading_1.5s_infinite]"></div></div>}
              </div>

              {summary ? (
                <div className="animate-in fade-in slide-in-from-bottom-4 duration-1000">
                  <article className="prose prose-invert prose-sm max-w-none prose-headings:font-bold prose-headings:tracking-tighter prose-p:leading-relaxed prose-li:my-1 prose-strong:text-white text-neutral-300">
                    <ReactMarkdown>{summary}</ReactMarkdown>
                  </article>

                  {/* <div className="mt-16 flex gap-8 pt-8 border-t border-white/5">
                    <button
                      onClick={() => navigator.clipboard.writeText(summary)}
                      className="text-[10px] uppercase tracking-widest text-neutral-500 hover:text-white transition-colors"
                    >
                      Copy to Clipboard
                    </button>
                    <button className="text-[10px] uppercase tracking-widest text-neutral-500 hover:text-white transition-colors">
                      Share as SMS
                    </button>
                  </div> */}
                </div>
              ) : (
                <div className="flex absolute inset-0 items-center justify-center text-center p-16">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-neutral-700 font-light leading-loose">
                    System Ready.<br />Please provide the agreement text for processing.
                  </p>
                </div>
              )}
            </div>
          </section>
        </main>
      </div>

      <style jsx>{`
        @keyframes loading {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
      `}</style>
    </div>
  );
}
