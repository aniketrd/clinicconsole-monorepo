// End-to-end check of live updates against a real project, as the app would connect.
// Needs SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY, plus the seeded demo hospital.
// Usage: node scripts/realtime-check.mjs
const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) {
  console.error("Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY.");
  process.exit(2);
}

const PASSWORD = "Demo1234";
const STRANGER = "realtime-check@demo.arogyasetu.test";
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

async function signIn(email, password = PASSWORD) {
  const { status, json } = await api("/auth/v1/token?grant_type=password", { body: { email, password } });
  return status === 200 ? json.access_token : null;
}

// The stranger belongs to no hospital. Reused between runs, so only one login is ever added.
async function stranger() {
  const existing = await signIn(STRANGER);
  if (existing) return existing;
  const { json } = await api("/auth/v1/signup", { body: { email: STRANGER, password: PASSWORD } });
  return json.access_token;
}

function connect() {
  return new Promise((resolve, reject) => {
    const host = url.replace(/^http/, "ws");
    const socket = new WebSocket(`${host}/realtime/v1/websocket?apikey=${key}&vsn=1.0.0`);
    socket.onopen = () => resolve(socket);
    socket.onerror = () => reject(new Error("socket error"));
  });
}

let ref = 0;

// Resolves with the join reply; broadcasts on the topic land in messages.
async function join(topic, token) {
  const socket = await connect();
  const messages = [];
  const joinRef = String(++ref);
  const reply = new Promise((resolve) => {
    socket.onmessage = (event) => {
      const message = JSON.parse(event.data);
      if (message.event === "phx_reply" && message.ref === joinRef) resolve(message.payload);
      if (message.event === "phx_close" || message.event === "system") messages.system = message.payload;
      if (message.event === "broadcast") messages.push(message.payload);
    };
    setTimeout(() => resolve({ status: "timeout" }), 8000);
  });
  socket.send(JSON.stringify({
    topic: `realtime:${topic}`,
    event: "phx_join",
    ref: joinRef,
    join_ref: joinRef,
    payload: {
      config: { broadcast: { self: false }, presence: { enabled: false }, postgres_changes: [], private: true },
      ...(token ? { access_token: token } : {}),
    },
  }));
  const payload = await reply;
  return { socket, messages, ok: payload.status === "ok", payload };
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const staff = await signIn("staff@demo.arogyasetu.test");
const display = await signIn("display@demo.arogyasetu.test");
const outsider = await stranger();
check("demo logins sign in", Boolean(staff && display && outsider));

const hospital = (await api("/rest/v1/hospitals?select=id", { token: staff })).json[0].id;
const today = (await api("/rest/v1/rpc/today_summary", { token: staff, body: { p_hospital: hospital } })).json;
let session = today.find((item) => item.booked > 0)?.session_id;
// The seed only books the day it ran, so on a later day book one demo patient (reused on later runs).
if (!session) {
  const patient = (await api("/rest/v1/patients?select=id&limit=1", { token: staff })).json?.[0]?.id;
  for (const item of today) {
    if (!patient) break;
    const booked = await api("/rest/v1/rpc/book_appointment", {
      token: staff,
      body: { p_session: item.session_id, p_patient: patient, p_client_request_id: crypto.randomUUID() },
    });
    if (booked.status === 200) {
      session = item.session_id;
      break;
    }
  }
}
check("a session today has a booking to work with", Boolean(session));
if (!session) {
  console.log("No open session today to book into; run again during a session, or re-run the seed.");
  process.exit(1);
}
const appointment = (await api(`/rest/v1/appointments?select=id,token&session_id=eq.${session}&status=eq.booked&limit=1`, { token: staff })).json[0];

const todayTopic = `h:${hospital}:today`;
const sessionTopic = `h:${hospital}:session:${session}`;

const staffToday = await join(todayTopic, staff);
const staffSession = await join(sessionTopic, staff);
const displayToday = await join(todayTopic, display);
const displaySession = await join(sessionTopic, display);
const outsiderToday = await join(todayTopic, outsider);
const outsiderSession = await join(sessionTopic, outsider);
const anonToday = await join(todayTopic, null);

check("staff join the today channel", staffToday.ok, JSON.stringify(staffToday.payload));
check("staff join the session channel", staffSession.ok, JSON.stringify(staffSession.payload));
check("display joins the today channel", displayToday.ok, JSON.stringify(displayToday.payload));
check("display is refused the session channel", !displaySession.ok);
check("another user is refused the today channel", !outsiderToday.ok);
check("another user is refused the session channel", !outsiderSession.ok);
check("no login is refused", !anonToday.ok);

await wait(1500);
const checkIn = await api("/rest/v1/rpc/check_in", { token: staff, body: { p_appointment: appointment.id } });
check("check-in succeeds", checkIn.status === 200, JSON.stringify(checkIn.json));
await wait(2500);
const undo = await api("/rest/v1/rpc/undo_check_in", { token: staff, body: { p_appointment: appointment.id } });
check("undo restores the booking", undo.status === 200, JSON.stringify(undo.json));
await wait(2500);

const received = staffToday.messages.map((message) => message.payload);
const statuses = received.filter((payload) => payload.id === appointment.id).map((payload) => payload.status);
check("today channel receives both changes", statuses.includes("checked_in") && statuses.includes("booked"), JSON.stringify(statuses));
check("session channel receives them too", staffSession.messages.length >= 2, String(staffSession.messages.length));
check("display receives them on today", displayToday.messages.length >= 2, String(displayToday.messages.length));
check("refused sockets receive nothing", [displaySession, outsiderToday, outsiderSession, anonToday].every((socket) => socket.messages.length === 0));
const keys = [...new Set(received.flatMap((payload) => Object.keys(payload)))].sort().join(",");
check("payloads carry ids, status and token only", keys === "id,session_id,status,token", keys);

for (const socket of [staffToday, staffSession, displayToday, displaySession, outsiderToday, outsiderSession, anonToday]) {
  socket.socket.close();
}

console.log(failed ? "Live updates failed." : "Live updates passed.");
process.exit(failed ? 1 : 0);
