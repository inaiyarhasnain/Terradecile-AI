import { roles as designations } from "./designations";
import Orbit from "./Orbit";
import { Network } from "./territories/Network";
import React, { useState, useEffect, useRef } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Play,
  MapPinned,
  UsersRound,
  ChartNoAxesCombined,
  Sparkles,
  ArrowLeft,
  X,
  Menu,
  ShieldCheck,
  CalendarCheck2,
  ChevronDown,
  Activity,
  Plus,
  Minus,
  TrendingUp,
} from "lucide-react";
import { Workflow, Questions } from "./Guide";
import { Theme } from "./Theme";
const features = [
  [
    MapPinned,
    "Territory alignment",
    "Match reps, ZIP codes and brands.",
    "Spot gaps before your next field cycle. Select a territory to review its representative, assigned product and geographic coverage.",
  ],
  [
    UsersRound,
    "HCP targeting",
    "Prioritize the right accounts.",
    "Rank accounts by potential, filter by decile and make direct assignments when geography alone misses an important relationship.",
  ],
  [
    ChartNoAxesCombined,
    "Sales analytics",
    "Compare sales and Rx trends.",
    "Compare the current period with the previous one. Track new prescriptions, refills and attainment by territory.",
  ],
  [
    Sparkles,
    "Terra AI",
    "Turn questions into call plans.",
    "Ask for coverage gaps or priority calls. Review the proposed accounts before adding them to the team’s queue.",
  ],
];
export const plans = [
  ["STARTER", "Starter", 49, 5],
  ["PRO", "Pro", 149, 25],
];
const roles = ["Administrators", "Managers", "Field reps", "Doctors"];
export function Logo() {
  return (
    <a className="td-logo" href="#home">
      <img src="/logo.svg?v=td2" alt="" />
      TerraDecile
    </a>
  );
}
export function Landing({ user, route, feedback }) {
  const [mobile, menu] = useState(false),
    [feature, set] = useState(0),
    [role, select] = useState(0),
    [tour, show] = useState(false);
  const dialog = useRef();
  useEffect(() => {
    menu(false);
    if (route === "home") window.scrollTo(0, 0);
    else document.getElementById(route)?.scrollIntoView();
  }, [route]);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) e.target.classList.add("shown");
        }),
      { threshold: 0.12 },
    );
    document.querySelectorAll(".reveal").forEach((x) => observer.observe(x));
    return () => observer.disconnect();
  }, []);
  const start = user ? "#workspace" : "#trial";
  return (
    <div className="market" id="home">
      <header className="mast">
        <div className="bound">
          <Logo />
          <nav
            aria-label="Main"
            className={"links " + (mobile ? "opened" : "")}
            onClick={() => menu(false)}
          >
            {Object.entries({
              "how-it-works": "How it works",
              territories: "Territories",
              pricing: "Pricing",
              faq: "FAQ",
            }).map(([id, label]) => (
              <a key={id} href={"#" + id}>
                {label}
              </a>
            ))}
            <a className="mobileLogin" href={user ? "#account" : "#signin"}>
              {user ? "Account" : "Sign in"}
            </a>
          </nav>
          <div className="actions">
            <Theme />
            <a className="login" href={user ? "#account" : "#signin"}>
              {user ? "Account" : "Sign in"}
            </a>
            <a className="cta" href={start}>
              {user ? "Workspace" : "Start free trial"}
              <ArrowUpRight />
            </a>
            <button
              className="hamburger"
              aria-label="Menu"
              onClick={() => menu(!mobile)}
            >
              {mobile ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <div className="hero cosmic">
        <div className="bound">
          <div className="copy">
            <div className="eyebrow">
              <span />
              Pharma territory intelligence
            </div>
            <h1>
              From territory
              <br />
              <i>to field visit.</i>
            </h1>
            <p>
              Map your sales territories, find coverage gaps and use
              prescription trends to plan which doctors to visit next.
            </p>
            <div className="heroActions">
              <a className="cta" href={start}>
                {user ? "Open workspace" : "Start free trial"}
                <ArrowRight />
              </a>
              <button
                className="watch"
                onClick={() => {
                  show(true);
                  dialog.current.showModal();
                }}
              >
                <Play fill="currentColor" />
                Watch demo
              </button>
            </div>
            {!user && (
              <div className="proof">
                <Check />
                14-day free trial
                <span /> <Check />
                No credit card required
              </div>
            )}
          </div>
          <Orbit />
        </div>
      </div>
      <div className="band">
        <div className="bound">
          {features.map(([Icon, name, desc], i) => (
            <a key={name} href="#platform" onClick={() => set(i)}>
              <span>
                <Icon />
              </span>
              <div>
                <b>{name}</b>
                <small>{desc}</small>
              </div>
            </a>
          ))}
        </div>
      </div>
      <Workflow route={route} />
      <section id="territories" className="bound territoryShow reveal">
        <div className="eyebrow">Territory network</div>
        <h2>
          Explore field <i>coverage.</i>
        </h2>
        <Network start={start} />
      </section>
      <section id="platform" className="bound split reveal">
        <div>
          <div className="eyebrow">The platform</div>
          <h2>
            From territory to <i>visit.</i>
          </h2>
          {features.map(([Icon, name, desc, info], i) => (
            <div className="accordion" key={name}>
              <button aria-expanded={i === feature} onClick={() => set(i)}>
                <Icon />
                {name}
                {i === feature ? <Minus /> : <Plus />}
              </button>
              {i === feature && <p>{info}</p>}
            </div>
          ))}
        </div>
        <div className="productShot">
          <Preview index={feature} />
        </div>
      </section>
      <section id="solutions" className="solution">
        <div className="bound reveal">
          <div className="eyebrow">Solutions</div>
          <h2>
            One team, four <i>perspectives.</i>
          </h2>
          <div className="roleTabs">
            {roles.map((r, i) => (
              <button
                key={r}
                aria-pressed={role === i}
                onClick={() => select(i)}
              >
                {r}
              </button>
            ))}
          </div>
          <div className="roleCopy" key={role}>
            <ShieldCheck />
            <div>
              <h3>
                {
                  [
                    "Control team access",
                    "Plan across territories",
                    "Manage field visits",
                    "Respond to visit requests",
                  ][role]
                }
              </h3>
              <p>
                {
                  [
                    "Invite members with a specific role, review activity, manage subscriptions and disable accounts.",
                    "Balance rep assignments, review sales trends and prepare a priority call list with Terra AI.",
                    "Review the accounts in your assigned territory, request visits and see how doctors respond.",
                    "See the representative and brand linked to your account. Accept or decline a proposed visit without sharing patient data.",
                  ][role]
                }
              </p>
              {!user && (
                <div className="roleLinks">
                  <a href={"#trial?role=" + Object.keys(designations)[role]}>
                    {role ? "Join with invitation" : "Start free trial"}{" "}
                    <ArrowRight />
                  </a>
                  <a href={"#signin?role=" + Object.keys(designations)[role]}>
                    Sign in
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
      <section id="pricing" className="bound pricing reveal">
        <div className="eyebrow">Pricing</div>
        <h2>
          Choose your <i>plan.</i>
        </h2>
        <p>
          Start with 14 days of Pro access. No automatic charge when your trial
          ends.
        </p>
        <div className="cards">
          {plans.map(([id, label, price, count]) => (
            <div key={id}>
              <h3>{label}</h3>
              <p>
                <strong>${price}</strong> USD / month
              </p>
              {[
                "Up to " + count + " team members",
                "Territory and HCP management",
                "Sales analytics and CSV exports",
                "Terra AI call planning",
                "Role-based permissions",
              ].map((x) => (
                <div className="benefit" key={x}>
                  <Check />
                  {x}
                </div>
              ))}
              <a
                href={user ? "#account" : "#trial"}
                className="cta"
                onClick={() => sessionStorage.setItem("plan", id)}
              >
                {user ? "Manage plan" : "Try " + label + " free"}
                <ArrowRight />
              </a>
            </div>
          ))}
        </div>
      </section>
      <Questions feedback={feedback} />
      <section id="about" className="about">
        <div className="bound split reveal">
          <div>
            <div className="eyebrow">About TerraDecile</div>
            <h2>
              Built for pharma
              <br />
              <i>field teams.</i>
            </h2>
          </div>
          <div>
            <p>
              TerraDecile connects commercial planning with the people who carry
              it out. Managers can see where coverage is missing, reps can
              organize visits and doctors can respond directly.
            </p>
            <a
              href="https://inaiyarhasnain.me"
              target="_blank"
              rel="noreferrer"
            >
              Created by Naiyar Hasnain <ArrowUpRight />
            </a>
          </div>
        </div>
      </section>
      <footer className="bound">
        <Logo />
        <span>© {new Date().getFullYear()} Naiyar Hasnain</span>
        <a href="#about">About</a>
        <a href="#feedback">Feedback</a>
        <a href="#join">Join a team</a>
      </footer>
      <dialog ref={dialog} onClose={() => show(false)}>
        <button
          className="close"
          aria-label="Close"
          onClick={() => dialog.current.close()}
        >
          <X />
        </button>
        {tour && <Tour start={start} close={() => dialog.current.close()} />}
      </dialog>
    </div>
  );
}
function Preview({ index }) {
  return (
    <div className="previewFrame" key={index}>
      <img
        src={"/tour" + index + ".webp?v=td2"}
        alt={features[index][1] + " example with sample data"}
      />
    </div>
  );
}
function Tour({ start, close }) {
  const [i, set] = useState(0),
    [run, play] = useState(true);
  useEffect(() => {
    if (!run || i === 3) return;
    const t = setTimeout(() => set(i + 1), 5200);
    return () => clearTimeout(t);
  }, [run, i]);
  return (
    <div className="tour">
      <div className="eyebrow">Product tour · 0{i + 1} / 04</div>
      <Preview index={i} />
      <h3>{features[i][1]}</h3>
      <p>{features[i][3]}</p>
      <div className="line">
        <button disabled={!i} onClick={() => set(i - 1)}>
          <ArrowLeft />
          Back
        </button>
        {i < 3 ? (
          <>
            <button onClick={() => play(!run)}>{run ? "Pause" : "Play"}</button>
            <button className="cta" onClick={() => set(i + 1)}>
              Next
              <ArrowRight />
            </button>
          </>
        ) : (
          <a className="cta" href={start} onClick={close}>
            Get started
            <ArrowRight />
          </a>
        )}
      </div>
    </div>
  );
}
