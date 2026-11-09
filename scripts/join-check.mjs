// End-to-end check of joining by invite (plan 09), as the app does it: the owner
// invites, the invite is checked signed out, the person signs up (or in), then accepts.
// Needs SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY, plus the seeded demo hospital.
// Uses one fixed test login, so runs add no new accounts after the first; it ends
// deactivated so the demo staff list is unchanged.
// Usage: node scripts/join-check.mjs
const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) {
  console.error("Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY.");
  process.exit(2);
}

const PASSWORD = "Demo1234";
const JOINER = "join-check@demo.arogyasetu.test";
let failed = false;

function check(name, passed, detail = "") {
  console.log(`${passed ? "ok" : "not ok"} - ${name}${passed || !detail ? "" : ` (${detail})`}`);
  if (!passed) failed = true;
}

async function api(path, { token, body, method } = {}) {
  const response = await fetch(url + path, {
    method: method ?? (body ? "POST" : "GET"),
    headers: {
      apikey: key,
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  return { status: response.status, json: text ? JSON.parse(text) : null };
}

const rpc = (name, body, token) => api(`/rest/v1/rpc/${name}`, { token, body });

async function signIn(email) {
  const { status, json } = await api("/auth/v1/token?grant_type=password", { body: { email, password: PASSWORD } });
  return status === 200 ? json.access_token : null;
}

const owner = await signIn("owner@demo.arogyasetu.test");
check("the demo owner signs in", Boolean(owner));
if (!owner) process.exit(1);

const hospital = (await api("/rest/v1/hospitals?select=id,code&name=eq.Sahyadri%20Demo%20Hospital", { token: owner })).json[0];
check("the demo hospital has a Hospital ID", /^[A-Z]{3}-[A-Z]{2}-\d{4}$/.test(hospital?.code ?? ""), hospital?.code);

// Start clean: the joiner is neither on staff nor invited.
const staff = (await rpc("staff_members", { p_hospital: hospital.id }, owner)).json;
check("staff_members lists emails for the owner", Array.isArray(staff) && staff.every((row) => row.email));
const existing = staff.find((row) => row.email === JOINER);
if (existing) await rpc("member_deactivate", { p_member: existing.member_id }, owner);
const pending = (await api(`/rest/v1/invites?select=id&status=eq.pending&email=eq.${encodeURIComponent(JOINER)}&hospital_id=eq.${hospital.id}`, { token: owner })).json;
for (const row of pending) await rpc("invite_revoke", { p_invite: row.id }, owner);

const created = await rpc("invite_create", { p_hospital: hospital.id, p_full_name: "Join Check", p_email: JOINER, p_role: "staff" }, owner);
check("the owner creates an invite", created.status === 200, JSON.stringify(created.json));
const code = created.json.code;
const dashed = `${code.slice(0, 4)}-${code.slice(4)}`.toLowerCase();

const wrong = await rpc("invite_check", { p_email: JOINER, p_hospital_code: hospital.code, p_code: "ZZZZZZZZ" });
check("a wrong code is refused signed out", wrong.json?.error === "invite_invalid", JSON.stringify(wrong.json));
const other = await rpc("invite_check", { p_email: "someone@demo.arogyasetu.test", p_hospital_code: hospital.code, p_code: code });
check("the right code with the wrong email is refused", other.json?.error === "invite_invalid", JSON.stringify(other.json));
const checked = await rpc("invite_check", { p_email: JOINER.toUpperCase(), p_hospital_code: hospital.code.toLowerCase(), p_code: dashed });
check("email, Hospital ID and code match while signed out, any case", checked.json?.ok === true, JSON.stringify(checked.json));
check("the check names the hospital, role and inviter", checked.json?.hospital_name === "Sahyadri Demo Hospital" && checked.json?.role === "staff" && Boolean(checked.json?.invited_by));
const keys = Object.keys(checked.json ?? {}).sort().join(",");
check("the check returns nothing else", keys === "email,expires_at,full_name,has_account,hospital_city,hospital_name,invited_by,ok,role", keys);

// 05b for a new person, 05b2 on later runs.
let joiner;
if (checked.json?.has_account) {
  joiner = await signIn(JOINER);
  check("an existing account signs in (05b2)", Boolean(joiner));
} else {
  const signedUp = await api("/auth/v1/signup", { body: { email: JOINER, password: PASSWORD, data: { full_name: "Join Check" } } });
  joiner = signedUp.json?.access_token;
  check("a new account signs up with a session (05b)", Boolean(joiner), JSON.stringify(signedUp.json?.msg ?? signedUp.json?.error_code ?? ""));
}
if (!joiner) process.exit(1);

const accepted = await rpc("invite_accept", { p_code: code }, joiner);
check("the invite is accepted", accepted.json?.ok === true && accepted.json?.hospital_id === hospital.id, JSON.stringify(accepted.json));
const memberships = (await rpc("my_memberships", {}, joiner)).json;
const membership = memberships.find((row) => row.hospital_id === hospital.id);
check("the joiner is active staff at the hospital", membership?.role === "staff" && membership?.member_status === "active", JSON.stringify(membership));
const again = await rpc("invite_check", { p_email: JOINER, p_hospital_code: hospital.code, p_code: code });
check("a used code no longer checks", again.json?.error === "invite_invalid");

// Leave the demo as it was.
const joined = (await rpc("staff_members", { p_hospital: hospital.id }, owner)).json.find((row) => row.email === JOINER);
const removed = joined ? await rpc("member_deactivate", { p_member: joined.member_id }, owner) : { status: 0 };
check("the owner deactivates the test login again", removed.status === 200, JSON.stringify(removed.json));

console.log(failed ? "Join check failed." : "Join check passed.");
process.exit(failed ? 1 : 0);
