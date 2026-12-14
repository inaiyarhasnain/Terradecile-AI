import React, { useState } from "react";
import {
  ArrowRight,
  Mail,
  Smartphone,
  Eye,
  EyeOff,
  ShieldCheck,
  Check,
} from "lucide-react";
import { roles } from "./designations";
export function AccessForm({
  route,
  session,
  api,
  run,
  busy,
  error,
  finish,
  params,
}) {
  const requested = params.get("role");
  const signup = route === "trial" || route === "join";
  const [role, selectRole] = useState(
    Object.hasOwn(roles, requested)
      ? requested
      : route === "trial"
        ? "ADMIN"
        : "",
  );
  const trial = signup && role === "ADMIN",
    join = signup && !trial,
    reset = route === "reset" && session.verification;
  const social = signup && params.has("provider") && session.pending;
  const link = params.has("link") && session.pending && !signup && !reset;
  const [phone, P] = useState(false),
    [visible, V] = useState(false),
    [note, N] = useState(""),
    [sent, T] = useState({}),
    [warn, W] = useState("");
  const sms = session.phoneMode === "sms",
    enabled = session.phoneMode !== "disabled";
  const clean = (s) => s.replace(/[\s()-]/g, "");
  const normalize = (s) => s.trim().toLowerCase();
  async function code(e, method) {
    const field = e.currentTarget.form.elements[method];
    if (!field.reportValidity()) return;
    const value = field.value;
    run(async () => {
      await api(
        method === "email" ? "code" : "sms",
        session.token,
        method === "email"
          ? { email: normalize(value), purpose: reset ? "reset" : "register" }
          : { phone: clean(value) },
      );
      T((s) => ({ ...s, [method]: true }));
    });
  }
  function submit(e) {
    e.preventDefault();
    W("");
    N("");
    const f = Object.fromEntries(new FormData(e.currentTarget));
    if (f.email) f.email = normalize(f.email);
    if (f.phone) f.phone = clean(f.phone);
    if ((reset || signup) && new TextEncoder().encode(f.password).length > 72)
      return W("Use a password no longer than 72 UTF-8 bytes.");
    if (f.name) {
      f.name = f.name.trim();
      if (f.name.length < 2) return W("Enter your full name.");
    }
    if (trial && (!f.organization.trim() || !f.jobTitle.trim()))
      return W("Add your organization and job title.");
    if (f.code) f.code = f.code.trim();
    if (signup && role) f.designation = role;
    if (social) f.social = true;
    run(async () => {
      const fresh = session;
      if (fresh.user) return finish(fresh);
      if (reset) await api("reset", fresh.token, f);
      if (signup) await api("register?start=true", fresh.token, f);
      else
        await api("login", fresh.token, {
          designation: reset ? "" : role,
          username: phone ? f.phone : f.email,
          password: f.password,
        });
      const signed = await api("session");
      if (!signed.user)
        throw Error(
          "Your browser did not retain the session. Allow site cookies, then sign in again.",
        );
      if (link && signed.user.email === link.email)
        await api("connect", signed.token, {});
      finish(signed);
    });
  }
  const title = reset
    ? "Reset password"
    : join
      ? "Join your team"
      : trial
        ? "Create your account"
        : role
          ? roles[role][0] + " sign in"
          : "Welcome back";
  return (
    <div className="auth">
      <div className="authLayout">
        <div className="authIntro">
          <div className="eyebrow">
            <ShieldCheck />
            TerraDecile workspace
          </div>
          <h1>
            One place for your <i>field team.</i>
          </h1>
          <p>
            Plan coverage, follow prescription trends and coordinate visits
            across your territories.
          </p>
          <div>
            <Check />
            Individual accounts with role-based access
          </div>
          <div>
            <Check />
            14-day trial with sample data
          </div>
          <a href="#how-it-works">
            Explore the platform <ArrowRight />
          </a>
        </div>
        <form className="sheet accessForm" onSubmit={submit}>
          <h2>{title}</h2>
          <p>
            {reset
              ? "Verify your email and choose a new password."
              : join
                ? "Use the email and code from your administrator. Your role must match the invitation."
                : trial
                  ? "Create a 14-day workspace or select your invited role below."
                  : "Sign in to your TerraDecile workspace."}
          </p>
          {!reset && !link && (
            <fieldset className="designations" disabled={busy}>
              <legend>Designation</legend>
              <div>
                {Object.entries(roles).map(([id, [name, Icon]]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={role === id}
                    onClick={() => {
                      selectRole(id);
                      W("");
                      N("");
                    }}
                  >
                    <Icon />
                    {name}
                    {role === id && <Check />}
                  </button>
                ))}
              </div>
              <p aria-live="polite">
                {role
                  ? roles[role][2]
                  : join
                    ? "Your invitation sets your designation."
                    : "Use automatic detection or choose your assigned role."}
                {role && !signup && (
                  <>
                    {" "}
                    <button type="button" onClick={() => selectRole("")}>
                      Detect automatically
                    </button>
                  </>
                )}
              </p>
            </fieldset>
          )}
          {params.has("error") && (
            <p role="alert">
              Provider sign-in failed. Check that your primary email is verified
              or use your password.
            </p>
          )}
          {social && (
            <p className="notice">
              Verified with {social.provider}. Complete your profile and set a
              backup password.
            </p>
          )}
          {link && (
            <p className="notice">
              Sign in with your existing password to connect {link.provider} to{" "}
              {link.email}.
            </p>
          )}
          {!reset && !link && !social && (
            <>
              {(!role && !signup) || trial ? (
                <>
                  {" "}
                  <div className="providers">
                    {["google", "github"].map((id, i) => {
                      const configured = session.providers?.includes(id);
                      const name = i ? "GitHub" : "Google";
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() =>
                            configured
                              ? location.assign("/oauth2/authorization/" + id)
                              : N(
                                  name +
                                    " sign-in needs provider credentials on this installation. Use your email or registered phone below.",
                                )
                          }
                        >
                          <img src={"/" + id + ".svg"} alt="" />
                          {name}
                          {!configured && <small>Off</small>}
                        </button>
                      );
                    })}
                  </div>
                  {note && (
                    <p className="notice" role="status">
                      {note}
                    </p>
                  )}
                  <div className="authOr">or continue with</div>
                </>
              ) : null}
              <div className="methods">
                {[false, true].map((x) => (
                  <button
                    key={String(x)}
                    type="button"
                    aria-pressed={phone === x}
                    onClick={() => {
                      if (x && !enabled)
                        return N(
                          "SMS verification is unavailable. Use your email to create an account.",
                        );
                      P(x);
                      N("");
                      W("");
                    }}
                  >
                    {x ? <Smartphone /> : <Mail />}
                    {x ? "Phone" : "Email"}
                  </button>
                ))}
              </div>
            </>
          )}
          {signup && (
            <>
              <label>
                Full name
                <input
                  name="name"
                  defaultValue={social?.name || ""}
                  autoComplete="name"
                  required
                  minLength={2}
                  maxLength={60}
                />
              </label>
              {trial && (
                <div className="profileFields">
                  <label>
                    Organization
                    <input
                      name="organization"
                      autoComplete="organization"
                      required
                      maxLength={100}
                      placeholder="Company or practice"
                    />
                  </label>
                  <label>
                    Job title
                    <input
                      name="jobTitle"
                      autoComplete="organization-title"
                      required
                      maxLength={80}
                      placeholder="e.g. Area manager"
                    />
                  </label>
                </div>
              )}
            </>
          )}
          {phone && (
            <>
              <label>
                Phone number
                <input
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  pattern="[+][1-9][0-9]{7,14}"
                  placeholder="+14155550123"
                  title="Include + and the country code, digits only"
                  maxLength={16}
                  required
                />
              </label>
              <small>
                {signup
                  ? sms
                    ? "Verify this number by SMS."
                    : "Local demo · Phone numbers are unverified. Use a test number."
                  : "Use the number you registered, including the country code."}
              </small>
              {signup && sms && (
                <>
                  <button
                    className="sendCode"
                    type="button"
                    disabled={busy}
                    onClick={(e) => code(e, "phone")}
                  >
                    {sent.phone ? "SMS sent · Resend" : "Send SMS code"}
                  </button>
                  <label>
                    SMS code
                    <input
                      name="smsCode"
                      required
                      inputMode="numeric"
                      pattern="[0-9]{4,10}"
                      autoComplete="one-time-code"
                    />
                  </label>
                </>
              )}
            </>
          )}
          {(!phone || signup) && (
            <label>
              {phone ? "Recovery email" : "Email address"}
              <input
                type="email"
                autoComplete="username"
                name="email"
                required
                maxLength={100}
                readOnly={!!social || !!link}
                defaultValue={social?.email || link?.email || ""}
                placeholder="you@example.com"
              />
            </label>
          )}
          {(signup || reset) && session.verification && !social && (
            <>
              <button
                className="sendCode"
                type="button"
                disabled={busy}
                onClick={(e) => code(e, "email")}
              >
                {sent.email
                  ? "Code sent · Resend after 60 seconds"
                  : "Send verification code"}
              </button>
              <label>
                Email verification code
                <input
                  name="verification"
                  required
                  maxLength={32}
                  autoComplete="one-time-code"
                />
              </label>
            </>
          )}
          {join && (
            <label>
              Invitation code
              <input required name="code" maxLength={100} />
            </label>
          )}
          <label htmlFor="pass">{reset ? "New password" : "Password"}</label>
          <div className="pass">
            <input
              id="pass"
              name="password"
              type={visible ? "text" : "password"}
              autoComplete={
                signup || reset ? "new-password" : "current-password"
              }
              minLength={signup || reset ? 12 : 1}
              maxLength={72}
              placeholder={
                signup || reset
                  ? "At least 12 characters"
                  : "Enter your password"
              }
              required
            />
            <button
              aria-label={visible ? "Hide password" : "Show password"}
              type="button"
              onClick={() => V(!visible)}
            >
              {visible ? <EyeOff /> : <Eye />}
            </button>
          </div>
          {session.verification && !signup && !reset && (
            <a className="sendCode" href="#reset">
              Forgot password?
            </a>
          )}
          {(warn || error) && <p role="alert">{warn || error}</p>}
          <button className="cta" disabled={busy}>
            {busy
              ? "Please wait…"
              : reset
                ? "Reset and sign in"
                : trial
                  ? "Create trial workspace"
                  : join
                    ? "Join workspace"
                    : link
                      ? "Sign in and connect"
                      : "Sign in"}
            <ArrowRight />
          </button>
          <div className="switch">
            {!signup && (
              <a href={role ? "#trial?role=" + role : "#trial"}>Sign up free</a>
            )}
            {!join && !social && <a href="#join">Join a team</a>}
            {(signup || reset || link) && (
              <a href={role ? "#signin?role=" + role : "#signin"}>Sign in</a>
            )}
            {social && <a href="#join?provider=1">Use invitation</a>}
          </div>
        </form>
      </div>
    </div>
  );
}
