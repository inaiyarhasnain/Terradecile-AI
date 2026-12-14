import React, { useState, useEffect } from "react";
import { Guide } from "./Guide";
import { AccessForm } from "./AccessForm";
import { Theme } from "./Theme";
import { Landing, Logo, plans } from "./Landing";
import {
  ArrowRight,
  ArrowLeft,
  LogOut,
  ShieldCheck,
  UsersRound,
  Copy,
  Check,
} from "lucide-react";

async function api(path, token, body) {
  const login = path === "login";
  const r = await fetch(
    "/api/" + path,
    body
      ? {
          method: "POST",
          headers: {
            "X-CSRF-TOKEN": token,
            "Content-Type": login
              ? "application/x-www-form-urlencoded"
              : "application/json",
          },
          body: login ? new URLSearchParams(body) : JSON.stringify(body),
        }
      : {},
  );
  if (!r.ok) {
    if (r.status === 401 && path !== "login") {
      location.hash = "signin";
      location.reload();
    }
    throw Error(
      {
        400:
          path === "feedback"
            ? "Check your feedback and email."
            : "Check your details, designation and any invitation or verification codes.",
        401: "Check your email or phone, password and selected designation.",
        402: "Your access period has ended.",
        403: "Access denied or session expired. Reload and try again.",
        409: path.startsWith("register")
          ? "Email or phone already registered, or no team seats available. Try signing in."
          : "Account already exists, an invitation is pending, or this plan has too few seats.",
        429: "Too many attempts. Please wait a minute.",
        503: "This service has not been configured.",
      }[r.status] || "Unable to complete this request. Try again shortly.",
    );
  }
  const text = await r.text();
  return text && JSON.parse(text);
}
export function Portal({ Dashboard }) {
  const [hash, set] = useState(location.hash.slice(1) || "home"),
    [session, S] = useState(null),
    [error, E] = useState(""),
    [busy, B] = useState(false);
  const [raw, search] = hash.split("?"),
    params = new URLSearchParams(search);
  const route = { signup: "trial", login: "signin" }[raw] || raw;
  async function refresh() {
    const s = await api("session");
    S(s);
    return s;
  }
  useEffect(() => {
    refresh().catch((e) => E(e.message));
    const change = () => {
      E("");

      set(location.hash.slice(1) || "home");
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  useEffect(() => {
    if (route === "paid") {
      refresh().catch((e) => E(e.message));
      const id = setTimeout(() => refresh().catch((e) => E(e.message)), 3000);
      return () => clearTimeout(id);
    }
  }, [route]);
  if (
    ![
      "reset",
      "signin",
      "trial",
      "join",
      "account",
      "workspace",
      "paid",
    ].includes(route)
  )
    return (
      <>
        <Landing user={session?.user} route={route} feedback={feedback} />
        <Guide user={session?.user} route={route} />
      </>
    );
  if (!session)
    return <div className="center">{error || "Loading TerraDecile…"}</div>;
  const { token, user, billing } = session;
  async function run(task) {
    if (busy) return;
    B(true);
    E("");
    try {
      await task();
    } catch (e) {
      E(e.message);
    } finally {
      B(false);
    }
  }
  async function logout() {
    try {
      await api("logout", token, {});
      history.replaceState(null, "", "/");
      location.reload();
    } catch (e) {
      E(e.message);
    }
  }
  function finish(signed) {
    history.replaceState(null, "", "#workspace");
    S(signed);
    set("workspace");
    window.scrollTo(0, 0);
  }
  async function feedback(data) {
    const fresh = session || (await api("session"));
    return api("feedback", fresh.token, data);
  }
  if (
    user?.active &&
    route === "workspace" &&
    ["MANAGER", "ADMIN"].includes(user.role)
  )
    return <Dashboard user={user} />;
  const tools = { user, token, billing, busy, run, error };
  return (
    <div className="portal">
      <Guide user={user} route={route} />
      <div className="bar bound">
        <Logo />
        <Theme />
        {user && (
          <>
            <a href="#account">Account</a>
            <button onClick={logout}>
              <LogOut />
              Sign out
            </button>
          </>
        )}
      </div>
      {!user ? (
        <AccessForm
          key={hash}
          {...{ route, session, api, run, busy, error, finish, params }}
        />
      ) : (
        <div className="bound account">
          <div className="line">
            <div>
              <div className="eyebrow">{user.role}</div>
              <h2>{user.name}</h2>
              <p>{user.email}</p>
              <small>
                {[
                  session.profile?.job_title,
                  session.profile?.organization,
                  session.profile?.phone,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </small>
            </div>
            {user.active && route !== "workspace" && (
              <a className="cta" href="#workspace">
                Workspace <ArrowRight />
              </a>
            )}
          </div>
          {route === "paid" && (
            <p>
              Checkout returned. Access updates after Stripe verifies your
              subscription. Refresh if verification is still pending.
            </p>
          )}
          {error && <p role="alert">{error}</p>}
          {user.active && route === "workspace" ? (
            <Visits {...tools} />
          ) : (
            <>
              <div className="sheet">
                <h3>
                  {user.tier} ·{" "}
                  {user.active ? "Access through" : "Access ended"}{" "}
                  {new Date(user.until * 1000).toLocaleDateString()}
                </h3>
                {user.role === "ADMIN" ? (
                  <Billing {...tools} />
                ) : (
                  <p>
                    Contact your administrator for subscription or permission
                    changes.
                  </p>
                )}
              </div>
              {user.active && user.role === "ADMIN" && <Team {...tools} />}
            </>
          )}
        </div>
      )}
    </div>
  );
}
function Billing({ user, billing, run, busy, token }) {
  const [plan, P] = useState(sessionStorage.getItem("plan") || "PRO");
  return (
    <>
      <p>
        {user.seats} seats ·{" "}
        {user.tier === "TRIAL"
          ? "No automatic charge"
          : "Subscription managed by Stripe"}
      </p>
      <div className="manage">
        {user.tier === "TRIAL" && (
          <select
            aria-label="Plan"
            value={plan}
            onChange={(e) => P(e.target.value)}
          >
            {plans.map(([id, label, price, count]) => (
              <option value={id} key={id}>
                {label} · ${price}/month · {count} seats
              </option>
            ))}
          </select>
        )}
        <button
          className="cta"
          disabled={!billing || busy}
          onClick={() =>
            run(async () => {
              const { url } = await api("billing/checkout", token, { plan });
              if (!/^https:\/\/(checkout|billing)\.stripe\.com\//.test(url))
                throw Error("Unable to verify checkout address.");
              location.assign(url);
            })
          }
        >
          {user.tier === "TRIAL"
            ? "Checkout with Stripe"
            : "Manage subscription"}
          <ArrowRight />
        </button>
      </div>
      {!billing && (
        <p>
          Payments are disabled in this installation. No card details are
          collected.
        </p>
      )}
    </>
  );
}
function Team({ run, token, busy }) {
  const [team, T] = useState([]),
    [role, R] = useState("MANAGER"),
    [scope, S] = useState(null),
    [code, C] = useState("");
  const refresh = async () => T(await api("team/list"));
  useEffect(() => {
    run(refresh);
  }, []);
  useEffect(() => {
    if (role === "MANAGER") return;
    let current = true;
    run(async () => {
      const items = await api("team/assignments?role=" + role);
      if (current) S(items);
    });
    return () => {
      current = false;
    };
  }, [role]);
  return (
    <div className="sheet">
      <h3>Team access</h3>
      <p>
        Share each single-use code privately with its recipient. It expires in
        48 hours.
      </p>
      <form
        className="manage"
        onSubmit={(e) => {
          e.preventDefault();
          const values = Object.fromEntries(new FormData(e.currentTarget));
          C("");
          run(async () => C((await api("team/invite", token, values)).code));
        }}
      >
        <input
          aria-label="Member email"
          placeholder="Member email"
          type="email"
          name="email"
          maxLength={100}
          required
        />
        <select
          aria-label="Member role"
          name="role"
          value={role}
          disabled={busy}
          onChange={(e) => {
            S(null);
            R(e.target.value);
          }}
        >
          <option value="MANAGER">Manager</option>
          <option value="REP">Field rep</option>
          <option value="DOCTOR">Doctor</option>
        </select>
        {role !== "MANAGER" && (
          <select
            name="scope"
            key={role}
            aria-label="Assignment"
            required
            defaultValue=""
          >
            <option value="" disabled>
              {role === "REP" ? "Select territory" : "Select doctor account"}
            </option>
            {scope?.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name} · {x.id}
              </option>
            ))}
          </select>
        )}
        <button className="cta" disabled={busy}>
          Create invitation
        </button>
      </form>
      {code && (
        <div className="invite">
          Join at <a href="#join">{location.origin}/#join</a> with code{" "}
          <code>{code}</code>
        </div>
      )}
      {team.map((x) => (
        <div className="member" key={x.email}>
          <b>{x.display_name}</b> {x.email} · {x.access_role} {x.scope_id}{" "}
          {x.access_role !== "ADMIN" &&
            (x.enabled ? (
              <button
                disabled={busy}
                onClick={() => {
                  if (confirm("Disable " + x.email + "?"))
                    run(async () => {
                      await api("team/revoke", token, { email: x.email });
                      await refresh();
                    });
                }}
              >
                Disable access
              </button>
            ) : (
              "Disabled"
            ))}
        </div>
      ))}
    </div>
  );
}
function Visits({ user, run, token, busy }) {
  const doc = user.role === "DOCTOR",
    path = doc ? "doctor/visits" : "field/visits";
  const [items, I] = useState([]);
  const reload = async () => I(await api(path));
  useEffect(() => {
    run(reload);
  }, []);
  const change = (body) =>
    run(async () => {
      await api(path, token, body);
      await reload();
    });
  return (
    <div className="sheet">
      <h3>
        {doc ? "My visit requests" : "My territory"} ·{" "}
        {items[0]?.territory || "Unassigned"}
      </h3>
      <p>
        {doc
          ? "Review field representative visit requests for your account."
          : "Request visits and track responses from assigned accounts."}
      </p>
      {items.map((x) => (
        <div className="member" key={x.id || x.name}>
          <b>{x.name}</b>
          {doc ? x.rep : x.kind + " · " + x.zip} · {x.brand}
          <strong>{x.planned ? x.response : "No open request"}</strong>
          {doc ? (
            x.planned &&
            ["ACCEPTED", "DECLINED"].map((response) => (
              <button
                key={response}
                disabled={busy || response === x.response}
                onClick={() => change({ response })}
              >
                {response === "ACCEPTED" ? "Accept" : "Decline"}
              </button>
            ))
          ) : (
            <button
              disabled={busy}
              onClick={() => change({ id: x.id, planned: !x.planned })}
            >
              {x.planned ? "Close request" : "Request visit"}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
