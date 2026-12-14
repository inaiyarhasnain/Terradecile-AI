import React, { useState, useEffect, useRef } from "react";
import {
  ArrowRight,
  Plus,
  Sparkles,
  X,
  Send,
  Star,
  Check,
  MapPinned,
  UsersRound,
  FileChartColumn,
  Stethoscope,
  Pill,
  Route,
} from "lucide-react";
import demo from "./territories/sample.json";

export const faq = [
  [
    "What makes TerraDecile different from a generic CRM?",
    "TerraDecile connects healthcare professionals (HCPs) and organizations to sales territories. You can inspect ZIP assignments, compare prescription volume and prepare a call plan for a selected region.",
  ],
  [
    "How are doctors assigned to territories?",
    "A doctor normally follows the territory for their ZIP code. A manager can override that assignment for an individual account. Reps see only accounts in their territory.",
  ],
  [
    "How are TRx and NRx attributed to a rep?",
    "NRx counts new prescriptions. TRx combines new prescriptions and refills. Sales and prescription totals are stored by territory and month. The dashboard shows the current representative for that territory.",
  ],
  [
    "What happens when a rep changes territory?",
    "The new assignment takes effect when saved. The activity log records the change. Historical totals stay with the territory and the current roster appears on reports.",
  ],
  [
    "Can reps and doctors use the platform on a phone?",
    "Yes. A rep can request a visit from their assigned account list. The invited doctor can accept or decline it on their own screen. Visit requests do not include patient records.",
  ],
  [
    "Does TerraDecile automatically optimize routes?",
    "The interactive maps show coverage, vacancies and territory comparisons. Managers make alignment decisions. The arcs on the globe compare sales leaders and do not represent driving routes.",
  ],
  [
    "What data can I explore in the trial?",
    "The trial includes 50 US territories, 600 synthetic healthcare accounts and two years of monthly data. The trial does not connect to IQVIA, Symphony Health or other live prescription feeds.",
  ],
  [
    "How do I start or join a workspace?",
    "Start a trial to create your own administrator account. To join an existing team, use Join a team with the invited email and single-use code. Your administrator assigns your permissions.",
  ],
  [
    "What happens after the free trial?",
    "Your 14-day trial ends without an automatic charge. An administrator can select a paid plan under Account when billing is enabled. Starter is $49 per month for five users. Pro is $149 for 25.",
  ],
];
const steps = [
  [
    "doctors",
    "Doctors",
    Stethoscope,
    "Identify priority accounts",
    "Review physician potential by decile. Decile 10 represents the top tenth of accounts. Use a ZIP assignment or a direct override to put each account on the right roster.",
  ],
  [
    "prescriptions",
    "Prescriptions",
    Pill,
    "Read the prescription mix",
    "Compare new prescriptions and refills over the same period. Changes in new prescriptions can tell a different story from changes in total volume.",
  ],
  [
    "field-force",
    "Field Force",
    Route,
    "Turn a plan into visits",
    "Managers review the priority list before adding calls. Reps request visits and doctors respond. The call plan records which requests still need an answer.",
  ],
];
export function Workflow({ route }) {
  const [step, S] = useState(0),
    [state, P] = useState("Texas");
  useEffect(() => {
    let i = steps.findIndex((x) => x[0] === route);
    if (i >= 0) {
      S(i);
      document.getElementById("how-it-works")?.scrollIntoView();
    }
  }, [route]);
  const t = demo.find((x) => x.name === state);
  return (
    <>
      <section id="how-it-works" className="bound guideFlow reveal">
        <div className="eyebrow">How it works</div>
        <h2>
          Connecting doctors, prescriptions
          <br />
          and <i>field representatives.</i>
        </h2>
        <div className="flowgrid">
          <div>
            {steps.map(([id, label, Icon, title, text], i) => (
              <button
                key={id}
                aria-pressed={step === i}
                onClick={() => {
                  S(i);
                  location.hash = id;
                }}
              >
                <Icon />
                <span>
                  <b>{label}</b>
                  <small>{title}</small>
                </span>
                <ArrowRight />
              </button>
            ))}
          </div>
          <div className="flowcard">
            <div className="line">
              <span>2026 · Sample data</span>
              <select
                aria-label="Example territory"
                value={state}
                onChange={(e) => P(e.target.value)}
              >
                {[...demo]
                  .sort((a, b) => a.name.localeCompare(b.name))
                  .map((t) => (
                    <option key={t.name}>{t.name}</option>
                  ))}
              </select>
            </div>
            <div key={step + state}>
              <h3>{steps[step][3]}</h3>
              <p>{steps[step][4]}</p>
              <div className="facts">
                {[
                  [
                    ["Doctors", t.hcps],
                    ["ZIP code", t.zip],
                    ["Region", t.region],
                  ],
                  [
                    ["Total Rx", t.trx],
                    ["New Rx", t.nrx],
                    ["Refills", t.trx - t.nrx],
                  ],
                  [
                    ["Rep", t.rep],
                    ["Brand", t.brand],
                    ["Coverage", t.rep === "Unassigned" ? "Vacant" : "Staffed"],
                  ],
                ][step].map(([key, v]) => (
                  <div key={key}>
                    <small>{key}</small>
                    <strong>{v.toLocaleString("en-US")}</strong>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
      <section className="why" id="why-it-different">
        <div className="bound reveal">
          <div className="eyebrow">Why it’s different</div>
          <h2>
            Three challenges in <i>pharma sales.</i>
          </h2>
          <div className="reasons">
            {[
              [
                UsersRound,
                "Uneven physician workloads",
                "Compare HCP counts and spot vacant territories before assigning the next round of calls.",
              ],
              [
                MapPinned,
                "Fragmented territories",
                "Check ZIP coverage and direct account assignments together when geographic boundaries split a practice.",
              ],
              [
                FileChartColumn,
                "Gaps in sales reporting",
                "Review prescription trends alongside dated roster changes. Export the filtered report for your team.",
              ],
            ].map(([Icon, title, detail]) => (
              <div key={title}>
                <Icon />
                <h3>{title}</h3>
                <p>{detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
export function Questions({ feedback }) {
  const [rating, R] = useState(0),
    [status, S] = useState(""),
    [index, I] = useState(0);
  async function submit(e) {
    e.preventDefault();
    const el = e.currentTarget;
    if (!rating) return S("Choose a rating from 1 to 5.");
    S("Sending…");
    try {
      const data = Object.fromEntries(new FormData(el));
      data.message = data.message.trim();
      if (data.message.length < 10)
        return S("Please write at least 10 characters.");
      await feedback({ ...data, score: rating });
      S("saved");
      R(0);
      el.reset();
    } catch (e) {
      S(e.message);
    }
  }
  return (
    <>
      <section className="bound guideQA reveal" id="faq">
        <div>
          <div className="eyebrow">Q&A</div>
          <h2>
            Frequently asked
            <br />
            <i>questions.</i>
          </h2>
          <button
            className="link"
            onClick={() => window.dispatchEvent(new Event("open-guide"))}
          >
            <Sparkles />
            Ask Terra AI
          </button>
        </div>
        <div>
          {faq.map(([q, a], i) => (
            <div key={q} className="accordion">
              <button
                aria-expanded={index === i}
                onClick={() => I(i === index ? -1 : i)}
              >
                {q}
                <Plus
                  style={{ transform: index === i ? "rotate(45deg)" : "none" }}
                />
              </button>
              {index === i && <p>{a}</p>}
            </div>
          ))}
        </div>
      </section>
      <section id="feedback" className="why">
        <div className="bound guideQA reveal">
          <div>
            <div className="eyebrow">Feedback</div>
            <h2>
              How was your <i>experience?</i>
            </h2>
            <p>
              Tell us what worked or what got in your way. Please leave out
              patient details and account passwords.
            </p>
          </div>
          {status === "saved" ? (
            <div className="sheet">
              <Check />
              <h3>Thanks for sharing your feedback.</h3>
              <button className="link" onClick={() => S("")}>
                Send another response
              </button>
            </div>
          ) : (
            <form className="sheet feedback" onSubmit={submit}>
              <div className="line">
                <b>Rate your experience</b>
                <div>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      type="button"
                      key={n}
                      aria-label={n + " stars"}
                      aria-pressed={rating === n}
                      onClick={() => R(n)}
                    >
                      <Star fill={rating >= n ? "currentColor" : "none"} />
                    </button>
                  ))}
                </div>
              </div>
              <select name="category" aria-label="Feedback category">
                {["Suggestion", "Issue", "Question", "Experience"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
              <textarea
                aria-label="Feedback message"
                required
                minLength={10}
                maxLength={1500}
                name="message"
                placeholder="Share your feedback…"
                rows={4}
              />
              <input
                type="email"
                name="email"
                maxLength={100}
                placeholder="Reply email (optional)"
                aria-label="Reply email"
              />
              <button className="cta" disabled={status === "Sending…"}>
                Send feedback
                <ArrowRight />
              </button>
              <div role="status">{status}</div>
            </form>
          )}
        </div>
      </section>
    </>
  );
}
function answer(message, user) {
  const q = message.toLowerCase(),
    row = [...demo]
      .sort((a, b) => b.name.length - a.name.length)
      .find((t) => q.includes(t.name.toLowerCase()));
  if (row)
    return [
      "2026 sample · " +
        row.name +
        " has " +
        row.hcps +
        " doctors, " +
        row.trx.toLocaleString("en-US") +
        " total prescriptions and " +
        row.nrx.toLocaleString("en-US") +
        " new prescriptions. Representative — " +
        row.rep +
        ".",
      "#territories",
      "Explore territories",
    ];
  if (/contact|feedback|bug|problem|issue/.test(q))
    return [
      "Tell the team what happened using the feedback form. An email is optional.",
      "#feedback",
      "Send feedback",
    ];
  if (/sign in|signin|log in|login|password|google|gmail|github|phone/.test(q))
    return [
      user
        ? "You’re signed in as " +
          user.role +
          ". Open your account for team and access details."
        : "Use the email or registered phone number tied to your account and your TerraDecile password. Gmail works as an email address. Google and GitHub require a configured provider. Never share a password or code in chat.",
      user ? "#account" : "#signin",
      user ? "My account" : "Sign in",
    ];
  if (
    /price|pricing|cost|pay|subscription|plan(s)?$/.test(q) &&
    !q.includes("call")
  )
    return [faq[8][1], "#pricing", "Compare plans"];
  if (/join|invite|sign up|signup|register|create account/.test(q))
    return [
      faq[7][1],
      user ? "#account" : /join|invite/.test(q) ? "#join" : "#trial",
      "Continue",
    ];
  if (/trial|sample|data feed/.test(q))
    return [
      faq[6][1],
      user ? "#workspace" : "#trial",
      user ? "Open workspace" : "Start free trial",
    ];
  if (/visit|call|rep\b|mobile|field|doctor response/.test(q))
    return [
      faq[4][1],
      user ? "#workspace" : "#field-force",
      user ? "Open workspace" : "See field workflow",
    ];
  if (/best|rank|top|leader/.test(q))
    return [
      "2026 sample sales leaders — " +
        demo
          .slice(0, 3)
          .map((t) => t.name + " ($" + t.sales.toLocaleString("en-US") + ")")
          .join(", ") +
        ".",
      "#territories",
      "Explore the globe",
    ];
  if (/vacan|unassigned|gap/.test(q))
    return [
      "Sample territories without a rep — " +
        demo
          .filter((t) => t.rep === "Unassigned")
          .map((t) => t.name)
          .join(", ") +
        ".",
      "#territories",
      "Explore coverage",
    ];
  if (/rx|prescription|sales/.test(q))
    return [faq[2][1], "#prescriptions", "View an example"];
  if (/decile|target|priority/.test(q))
    return [steps[0][4], "#doctors", "See targeting"];
  if (/map|territor|zip|hcp|doctor|align/.test(q))
    return [faq[1][1], "#territories", "See territory map"];
  if (/how|what|terra|crm/.test(q))
    return [faq[0][1], "#how-it-works", "How it works"];
  return [
    "I can explain plans, sign-in, field visits and territory data. Try “Show Texas”, “Which territories have gaps?” or “How do I join?”",
    "#faq",
    "Browse Q&A",
  ];
}
export function Guide({ user, route }) {
  const [open, O] = useState(false),
    [hint, H] = useState(false),
    [messages, M] = useState([]),
    [query, Q] = useState("");
  const body = useRef();
  useEffect(() => {
    const launch = () => {
        O(true);
        H(false);
      },
      key = (e) => {
        if (e.key === "Escape") O(false);
      };
    window.addEventListener("open-guide", launch);
    window.addEventListener("keydown", key);
    const t = setTimeout(() => {
      if (
        !user &&
        route === "home" &&
        !sessionStorage.getItem("terra-greeted")
      ) {
        H(true);
        sessionStorage.setItem("terra-greeted", "yes");
      }
    }, 1600);
    const hide = setTimeout(() => H(false), 12500);
    return () => {
      clearTimeout(t);
      clearTimeout(hide);
      window.removeEventListener("open-guide", launch);
      window.removeEventListener("keydown", key);
    };
  }, []);
  useEffect(() => {
    O(false);
    H(false);
  }, [route]);
  useEffect(() => {
    if (body.current) body.current.scrollTop = body.current.scrollHeight;
  }, [messages, open]);
  function send(text) {
    if (!text.trim()) return;
    M((m) => [...m.slice(-18), { q: text }, { a: answer(text, user) }]);
    Q("");
  }
  return (
    <div className="guide">
      {open ? (
        <div className="chatbox" role="dialog" aria-label="Terra AI guide">
          <div className="chatTop">
            <Sparkles />
            <b>Terra AI</b>
            <small>Product guide</small>
            <button aria-label="Close chat" onClick={() => O(false)}>
              <X />
            </button>
          </div>
          <div className="chatbody" ref={body}>
            <div className="reply">
              Hi{user ? ", " + user.name.split(" ")[0] : ""}! I can help you
              explore TerraDecile, compare plans or find your way around.
            </div>
            {[
              "How does it work?",
              "Show Texas",
              "Compare plans",
              user ? "Field visits" : "How do I sign up?",
            ].map((t) => (
              <button className="quick" key={t} onClick={() => send(t)}>
                {t}
              </button>
            ))}
            {user && (
              <a className="quick" href="#workspace" onClick={() => O(false)}>
                My workspace →
              </a>
            )}
            <div aria-live="polite">
              {messages.map(({ q, a }, i) =>
                q ? (
                  <div key={i} className="mine">
                    {q}
                  </div>
                ) : (
                  <div key={i} className="reply">
                    {a[0]}
                    <a href={a[1]} onClick={() => O(false)}>
                      {a[2]} <ArrowRight />
                    </a>
                  </div>
                ),
              )}
            </div>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(query);
            }}
          >
            <input
              aria-label="Message Terra AI"
              value={query}
              onChange={(e) => Q(e.target.value)}
              placeholder="Ask about TerraDecile…"
              maxLength={400}
            />
            <button title="Send message" disabled={!query.trim()}>
              <Send />
            </button>
          </form>
          <small>Local guide · No patient details or passwords</small>
        </div>
      ) : (
        <>
          {hint && (
            <div className="hello">
              <button
                onClick={() => {
                  O(true);
                  H(false);
                }}
              >
                Hi! Want a tour of TerraDecile?
              </button>
              <button aria-label="Dismiss greeting" onClick={() => H(false)}>
                <X />
              </button>
            </div>
          )}
          <button
            className="floatBot"
            onClick={() => {
              O(true);
              H(false);
            }}
            aria-label="Ask Terra AI"
          >
            <Sparkles />
            <span>Ask Terra AI</span>
          </button>
        </>
      )}
    </div>
  );
}
