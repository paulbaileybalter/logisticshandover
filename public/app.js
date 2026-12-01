/**
 * BALTER BREWING — LOGISTICS DAILY HANDOVER
 * Application logic (no build step, no framework — plain JS)
 */
(function () {
  "use strict";

  /* ---------------------------------------------------------
     CONSTANTS
  --------------------------------------------------------- */
  var LS_PREFIX = "balterLogistics:";
  var LS_DAY = LS_PREFIX + "day:";
  var LS_INDEX = LS_PREFIX + "index";
  var LS_BASE_DAY = LS_PREFIX + "baseDay:";   // last copy of each day the SERVER is known to hold

  var LOCKUP_OPTIONS_LOGISTICS = ["Logistics", "Packaging", "Brewing", "Taproom", "Other"];

  var PLAN_STATUS_OPTIONS = ["Cleared", "Not cleared"];

  var STAFF_OPTIONS = ["Jules", "Jack", "Nigel", "Chris", "Reed", "Rick"];
  var ROSTER_TIME_OPTIONS = ["6am", "630am", "7am", "730am", "8am", "830am", "9am"];
  // The first three roster slots are the same every day: 6am, 7am, 8am.
  // Any extra rows added below them still use the dropdown above.
  var ROSTER_FIXED_TIMES = ["6am", "7am", "8am"];
  function rosterTime(r, i) { return i < ROSTER_FIXED_TIMES.length ? ROSTER_FIXED_TIMES[i] : (r.time || ""); }

  var DEFAULT_CHECKS = [
    "Daily forklift pre checks",
    "Double check product batches before picking",
    "Complete pick sheets before loading on trucks",
    "Drivers: empty keg pick ups whilst delivering (Cub kegs only)"
  ];

  // Safety messages sourced from the "Safety" tab of the original Excel
  // handover workbook, cleaned up (collapsed whitespace, straight quotes).
  // One is shown per day, rotating in order and looping back to the start —
  // deterministic by calendar date, so every device shows the same one.
  var SAFETY_MESSAGES = [
    "Forklift Awareness: DON'T RUSH. Stay alert and be aware of your surroundings. Look over both shoulders before reversing, and keep your eyes focused on the direction of travel. Be cautious of blind corners; sound the horn and check your surroundings before proceeding through roller doors or around corners.",
    "Forklift Operation: STAY FOCUSED. Never use your phone while operating a forklift. Keep both hands on the controls and your eyes on the path ahead. Distractions cause accidents, only check your picklist when safely parked in a designated area.",
    "Forklift Safety: KEEP SPEED UNDER CONTROL. Operate at a safe speed at all times, especially in high-traffic areas and around pedestrians. Slow down on corners, near doors, and when the floor surface is uneven or wet. Speed reduces reaction time and increases stopping distance.",
    "Forklift Stability: CARRY LOADS SAFELY. Always keep loads low and tilted back when travelling. Never lift or move unstable, damaged, or poorly wrapped pallets. If the load blocks your view, travel in reverse and ask for a spotter if required.",
    "Forklift Communication: SHARE THE SPACE. Make eye contact with pedestrians and other operators whenever possible. Use the horn to communicate your movement and follow site traffic rules and designated walkways. Never assume others have seen you.",
    "Ensure safe manual handling by checking the load and path for hazards, maintaining proper balance, and using correct lifting techniques. Bending your knees, keeping your back straight, and lifting with your legs.",
    "Stretching, staying hydrated, and checking in with teammates can help keep our minds and bodies strong. Take care of yourself so we can all keep moving forward together!",
    "If you're feeling overwhelmed, don't hesitate to ask for help. Likewise, if you see a teammate struggling, step in or check in. Supporting each other creates a positive environment where we all succeed together. A strong team isn't just about hard work; it's about having each other's backs.",
    "Encourage reporting of mistakes, near misses, or concerns without fear. Learning from issues strengthens compliance and prevents repeat incidents.",
    "With hotter days coming, hydration is just as important as PPE. Don't wait until you're thirsty, drink water regularly throughout the shift to stay ahead of dehydration. Keep a water bottle close by and refill it often, especially if you're working outside or doing physical tasks.",
    "Operate vehicles safely within the yard and expect the same from all drivers. Your behaviour directly influences the safety culture on site and sets the example.",
    "If you can't see, don't move. Whether it's due to a tall load, fogged windows, or blind corners, don't guess. Ask for a spotter if needed and never drive in reverse unless you have full vision.",
    "Rain means slower forklifts, cautious walking, and dry hands on gear. Let's stay off the phone while walking outside and keep eyes on the ground.",
    "We talk about physical safety all the time, but mental health matters just as much. If you notice someone's not themselves, quiet, flat, or off their game, check in. A quick 'you all good?' can go a long way."
  ];
  // Whole calendar-day number since the Unix epoch, computed in UTC so it's
  // stable regardless of the browser's local timezone/DST.
  function dayNumber(dateISO) {
    var p = dateISO.split("-").map(Number);
    return Math.floor(Date.UTC(p[0], p[1] - 1, p[2]) / 86400000);
  }
  function getSafetyMessageForDate(dateISO) {
    var n = SAFETY_MESSAGES.length;
    var idx = ((dayNumber(dateISO) % n) + n) % n;
    return SAFETY_MESSAGES[idx];
  }

  var LOGO_DATA_URI = "data:image/png;base64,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";

  var uidCounter = 0;
  function uid() { uidCounter += 1; return "r" + Date.now().toString(36) + uidCounter; }

  /* ---------------------------------------------------------
     DATE HELPERS
  --------------------------------------------------------- */
  function todayISO() { return toISO(new Date()); }
  function toISO(d) {
    var y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, "0"), day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }
  function parseISO(iso) {
    var parts = iso.split("-").map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }
  function addDays(iso, n) {
    var d = parseISO(iso);
    d.setDate(d.getDate() + n);
    return toISO(d);
  }
  function formatPretty(iso) {
    if (!iso) return "";
    var d = parseISO(iso);
    return d.toLocaleDateString("en-AU", { day: "2-digit", month: "2-digit", year: "numeric" });
  }
  function formatBanner(iso) {
    if (!iso) return "";
    var d = parseISO(iso);
    var weekday = d.toLocaleDateString("en-AU", { weekday: "long" });
    var dd = String(d.getDate()).padStart(2, "0");
    var mm = String(d.getMonth() + 1).padStart(2, "0");
    var yy = String(d.getFullYear()).slice(-2);
    return weekday + ", " + dd + "/" + mm + "/" + yy;
  }

  /* ---------------------------------------------------------
     STATE FACTORIES
  --------------------------------------------------------- */
  function newDailyState(dateISO) {
    return {
      date: dateISO,
      wrapUp: [""],
      amPriorities: [""],
      additionalTasks: [newAdditionalTask()],
      lockups: { logistics: "", cr1: "" },
      outbounds: [newOutbound()],
      inbounds: [newInbound()],
      deliveries: [newDelivery()],
      packagingPlan: { cases: [newPlanRow(), newPlanRow()], kegs: [newPlanRow(), newPlanRow()] },
      checks: DEFAULT_CHECKS.map(function (t) { return { id: uid(), text: t, done: false }; }),
      roster: [newRoster(), newRoster(), newRoster()],
      whoOff: "",
      safety: getSafetyMessageForDate(dateISO),
      weather: { temp: "", uv: "", humidity: "", rain: "", source: "" },
      updatedAt: Date.now()
    };
  }
  function newOutbound() { return { id: uid(), destination: "", note: "", qty: "" }; }
  function newInbound() { return { id: uid(), item: "", qty: "" }; }
  function newDelivery() { return { id: uid(), name: "", note: "" }; }
  function newPlanRow() { return { id: uid(), sku: "", location: "", status: "" }; }
  function newRoster() { return { id: uid(), time: "", name: "" }; }
  function newCheck() { return { id: uid(), text: "", done: false }; }
  function newAdditionalTask() { return { id: uid(), text: "", assignee: "" }; }

  /* ---------------------------------------------------------
     SANITIZERS — repair/migrate any saved record (local or
     cloud) that predates a data-model change.
  --------------------------------------------------------- */
  function sanitizeStrList(arr) {
    var out = (Array.isArray(arr) ? arr : []).filter(function (v) { return typeof v === "string"; });
    return out.length ? out : [""];
  }
  function sanitizeOutbound(r) { r = r || {}; return { id: r.id || uid(), destination: r.destination || "", note: r.note || "", qty: r.qty != null ? r.qty : "" }; }
  function sanitizeInbound(r) { r = r || {}; return { id: r.id || uid(), item: r.item || "", qty: r.qty != null ? r.qty : "" }; }
  function sanitizeDelivery(r) { r = r || {}; return { id: r.id || uid(), name: r.name || "", note: r.note || "" }; }
  function sanitizePlanRow(r) { r = r || {}; return { id: r.id || uid(), sku: r.sku || "", location: r.location || "", status: r.status || "" }; }
  function sanitizeRoster(r) { r = r || {}; return { id: r.id || uid(), time: r.time || "", name: r.name || "" }; }
  function sanitizeCheck(r) { r = r || {}; return { id: r.id || uid(), text: typeof r.text === "string" ? r.text : "", done: r.done === true }; }
  function sanitizeAdditionalTask(r) { r = r || {}; return { id: r.id || uid(), text: r.text || "", assignee: r.assignee || "" }; }

  function sanitizeDaily(d, dateISO) {
    var out = newDailyState(dateISO);
    if (!d || typeof d !== "object") return out;

    out.wrapUp = sanitizeStrList(d.wrapUp);
    out.amPriorities = sanitizeStrList(d.amPriorities);
    out.additionalTasks = (Array.isArray(d.additionalTasks) && d.additionalTasks.length) ? d.additionalTasks.map(sanitizeAdditionalTask) : out.additionalTasks;
    if (d.lockups) {
      out.lockups.logistics = typeof d.lockups.logistics === "string" ? d.lockups.logistics : "";
      out.lockups.cr1 = typeof d.lockups.cr1 === "string" ? d.lockups.cr1 : "";
    }
    out.outbounds = (Array.isArray(d.outbounds) && d.outbounds.length) ? d.outbounds.map(sanitizeOutbound) : out.outbounds;
    out.inbounds = (Array.isArray(d.inbounds) && d.inbounds.length) ? d.inbounds.map(sanitizeInbound) : out.inbounds;
    out.deliveries = (Array.isArray(d.deliveries) && d.deliveries.length) ? d.deliveries.map(sanitizeDelivery) : out.deliveries;

    if (d.packagingPlan) {
      out.packagingPlan.cases = (Array.isArray(d.packagingPlan.cases) && d.packagingPlan.cases.length) ? d.packagingPlan.cases.map(sanitizePlanRow) : out.packagingPlan.cases;
      out.packagingPlan.kegs = (Array.isArray(d.packagingPlan.kegs) && d.packagingPlan.kegs.length) ? d.packagingPlan.kegs.map(sanitizePlanRow) : out.packagingPlan.kegs;
    }

    out.checks = (Array.isArray(d.checks) && d.checks.length) ? d.checks.map(sanitizeCheck) : out.checks;
    out.roster = (Array.isArray(d.roster) && d.roster.length) ? d.roster.map(sanitizeRoster) : out.roster;
    out.whoOff = typeof d.whoOff === "string" ? d.whoOff : "";
    out.safety = typeof d.safety === "string" ? d.safety : out.safety;

    if (d.weather) {
      out.weather.temp = d.weather.temp != null ? d.weather.temp : "";
      out.weather.uv = d.weather.uv != null ? d.weather.uv : "";
      out.weather.humidity = d.weather.humidity != null ? d.weather.humidity : "";
      out.weather.rain = d.weather.rain != null ? d.weather.rain : "";
      out.weather.source = typeof d.weather.source === "string" ? d.weather.source : "";
    }

    out.updatedAt = typeof d.updatedAt === "number" ? d.updatedAt : Date.now();
    if (typeof d.rev === "string") out.rev = d.rev;
    return out;
  }

  /* ---------------------------------------------------------
     LOCAL STORAGE
  --------------------------------------------------------- */
  function lsGet(key) {
    try { var raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
  }
  function lsSet(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* storage full / unavailable */ }
  }
  function addToIndex(dateISO) {
    var idx = lsGet(LS_INDEX) || [];
    if (idx.indexOf(dateISO) === -1) { idx.push(dateISO); idx.sort().reverse(); lsSet(LS_INDEX, idx); }
  }

  /* ---------------------------------------------------------
     APP STATE
  --------------------------------------------------------- */
  var App = {
    date: todayISO(),
    daily: null,
    saveTimer: null,
    pollTimer: null,
    dirty: false,
    // "Baseline" = the last copy of the day that the SERVER is known to hold
    // (what we last read from it, or last successfully wrote to it). It is
    // persisted per date so it survives reloads and outages. Three-way
    // merging compares local edits against it to tell "I changed this
    // section" from "someone else changed it".
    baseline: null,
    // For a day this browser has never touched: the untouched default it
    // started from. Lets a brand-new browser merge in the server copy
    // (untouched sections take the server's version) instead of ignoring it.
    pristineBase: null
  };

  /* ---------------------------------------------------------
     LOAD / SWITCH DAY
  --------------------------------------------------------- */
  function loadDay(dateISO, skipWeatherAutofill) {
    App.date = dateISO;
    var raw = lsGet(LS_DAY + dateISO);
    var daily;
    if (!raw) {
      daily = newDailyState(dateISO);
      // This is a brand-new, never-saved-locally sheet — mark it as having
      // no real age at all (rather than "now") so that ANY genuine remote
      // data for this date, however old, is treated as more authoritative
      // than an empty placeholder the moment the first cloud sync runs.
      // Without this, a device opening the sheet for the first time that
      // day would stamp its blank state with the current time, which is
      // later than colleagues' earlier real saves — so the sync check
      // would wrongly conclude the blank sheet was "newer" and never pull
      // their data in.
      daily.updatedAt = 0;
      // Carry the previous day's wrap-up over as a starting point for today,
      // since it doubles as "yesterday's handover notes" at the top of the sheet.
      var idx = lsGet(LS_INDEX) || [];
      var prevDate = idx.filter(function (d) { return d !== dateISO; })[0];
      if (prevDate) {
        var prevRaw = lsGet(LS_DAY + prevDate);
        if (prevRaw) {
          var prevClean = sanitizeDaily(prevRaw, prevDate);
          daily.wrapUp = JSON.parse(JSON.stringify(prevClean.wrapUp));
        }
      }
    } else {
      daily = sanitizeDaily(raw, dateISO);
    }
    App.daily = daily;
    var rawBaseDay = lsGet(LS_BASE_DAY + dateISO);
    App.baseline = rawBaseDay ? sanitizeDaily(rawBaseDay, dateISO) : null;
    App.pristineBase = (!raw && !App.baseline) ? deepCopy(daily) : null;
    addToIndex(dateISO);
    renderAll();
    document.getElementById("sheetDate").value = dateISO;
    // On the very first page load, this is skipped here and run once,
    // deliberately, after the initial cloud sync below has settled — see
    // the comment there for why. On a manual date switch mid-session,
    // there's no competing initial-sync race, so it's safe to run inline.
    if (!skipWeatherAutofill) autoFillWeatherIfBlank();
  }

  function saveNow(toastMsg) {
    if (!App.daily) return;
    App.daily.updatedAt = Date.now();
    lsSet(LS_DAY + App.date, App.daily);
    addToIndex(App.date);
    App.dirty = false;
    // With sync on, the status stays "Saving…" until the push finishes (or
    // fails) — it must not claim "Synced" before that.
    if (cloudOff()) setSyncStatus("saved");
    if (toastMsg) showToast(toastMsg);
    pushToCloud();
  }

  function scheduleSave() {
    App.dirty = true;
    setSyncStatus("saving");
    clearTimeout(App.saveTimer);
    App.saveTimer = setTimeout(function () { saveNow(false); }, 600);
  }

  /* ---------------------------------------------------------
     CLOUD SYNC — proxied server-side through this site's own Worker
     at /api/sync, which stores the shared record in Cloudflare KV.
     Nothing secret ever reaches the browser. Whether sync is switched on
     is discovered at runtime (the Worker answers 501 if the KV storage
     isn't attached), rather than read from a config value.

     How it stays correct (see README "How sync works"):
       - BASELINE = the last copy of the day that the SERVER is known to
         hold. It is only ever set from what the server returned, or from
         exactly what we sent after a verified write. Never from local
         state. It is kept in localStorage so reloads/outages don't lose it.
       - A day this browser has never edited keeps a "pristine base", so a
         brand-new browser merges with the server instead of ignoring it.
       - Each saved record carries a random `rev` id, compared for EQUALITY
         only. Timestamps are never compared between computers.
       - Merge per top-level section: changed here since baseline -> ours
         wins; otherwise the server's version wins.
       - Reads are strict: a failed read is an error, never "empty".
       - One sync operation at a time; edits made meanwhile are coalesced.
       - After writing, we read back; if another computer's save landed
         after ours, we merge it in and send again (max 3 tries).
  --------------------------------------------------------- */
  var cloudCfg = (window.HANDOVER_CONFIG && window.HANDOVER_CONFIG.cloudSync) || {};
  var cloudState = "unknown"; // "unknown" | "available" | "unavailable"

  function cloudReady() { return cloudState === "available"; }
  function cloudOff() { return cloudState === "unavailable"; }

  /* ---- small helpers ------------------------------------------------ */
  function deepCopy(o) { return JSON.parse(JSON.stringify(o)); }

  // JSON.stringify with sorted keys, so two records that are the same but
  // were built with keys in a different order still compare equal.
  function stable(v) {
    return JSON.stringify(v, function (k, val) {
      if (val && typeof val === "object" && !Array.isArray(val)) {
        var out = {};
        Object.keys(val).sort().forEach(function (kk) { out[kk] = val[kk]; });
        return out;
      }
      return val;
    });
  }
  function newRev() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  // A record's revision id. Records saved before revisions existed fall back
  // to their timestamp. Compared for EQUALITY only (never "newer than"), so
  // it doesn't matter if two computers' clocks disagree.
  function revOf(r) { return r ? (r.rev || ("t" + r.updatedAt)) : null; }
  function delay(ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); }

  var KEEP_DAYS = 21;                       // older days are dropped from the shared store
  var MAX_PUSH_ATTEMPTS = 3;
  var VERIFY_DELAY_MS = (typeof cloudCfg.verifyDelayMs === "number") ? cloudCfg.verifyDelayMs : 400;

  // Fields on a day's record that reflect genuine section content, as
  // opposed to bookkeeping (date / updatedAt / rev). EVERY content key in
  // newDailyState() must be listed here — a missed key silently loses
  // conflict protection. (A test checks this list against newDailyState.)
  var DAY_MERGE_FIELDS = [
    "wrapUp", "amPriorities", "additionalTasks", "lockups", "outbounds", "inbounds",
    "deliveries", "packagingPlan", "checks", "roster", "whoOff",
    "safety", "weather"
  ];

  function daySections(d) {
    var o = {};
    DAY_MERGE_FIELDS.forEach(function (k) { o[k] = d[k]; });
    return o;
  }

  // Three-way merge. For each section of the day: if THIS device changed it
  // since the baseline, our version wins; otherwise whatever the server
  // currently has wins (another device's edit we haven't seen yet).
  function mergeDayThreeWay(baseline, local, remote) {
    var merged = {};
    DAY_MERGE_FIELDS.forEach(function (key) {
      var localChanged = stable(local[key]) !== stable(baseline[key]);
      merged[key] = localChanged ? local[key] : (key in remote ? remote[key] : local[key]);
    });
    merged.date = local.date;
    merged.updatedAt = Date.now();
    return merged;
  }

  /* ---- reconcile: fold the server's copy into what's on screen ------- */

  function setDayBaseline(remote) {
    App.baseline = deepCopy(remote);
    App.pristineBase = null;
    lsSet(LS_BASE_DAY + App.date, App.baseline);
  }

  // Returns true if what's on screen changed.
  function reconcileDay(remoteRaw) {
    if (!remoteRaw) return false;
    var remote = sanitizeDaily(remoteRaw, App.date);
    if (App.baseline && revOf(remote) === revOf(App.baseline)) return false;   // server unchanged since we last synced
    var base = App.baseline || App.pristineBase;
    var before = stable(daySections(App.daily));
    if (base) {
      App.daily = mergeDayThreeWay(base, App.daily, remote);
    } else if (remote.updatedAt > App.daily.updatedAt) {
      App.daily = remote;                       // old local copy from before baselines existed
    } else {
      return false;                             // local is newer and unbaselined: it will simply be pushed
    }
    setDayBaseline(remote);
    return stable(daySections(App.daily)) !== before;
  }

  // Does this device hold edits the server hasn't got yet?
  function hasUnsyncedLocal() {
    var dayBase = App.baseline || App.pristineBase;
    return dayBase ? stable(daySections(App.daily)) !== stable(daySections(dayBase)) : true;
  }

  function persistLocal() {
    lsSet(LS_DAY + App.date, App.daily);
  }

  /* ---- talking to /api/sync ------------------------------------------ */

  // Turn a failed response into an Error carrying a readable explanation.
  function httpError(res) {
    if (res.status === 401) {
      var e401 = new Error("signed out");
      e401.detail = "Signed out \u2014 refresh the page and sign in again.";
      return Promise.resolve(e401);
    }
    return res.json().catch(function () { return {}; }).then(function (j) {
      var e = new Error("HTTP " + res.status);
      e.detail = "Sync failed (HTTP " + res.status + (j && j.status ? ", storage " + j.status : "") + ")" + (j && j.detail ? ": " + j.detail : "");
      return e;
    });
  }

  // Rejects on ANY failure. A failed read must never be mistaken for "the
  // shared store is empty" — that used to make the next save wipe it. The
  // only way this resolves to null is the Worker explicitly answering
  // { record: null } (nothing has ever been saved).
  function fetchCloud() {
    return fetch("/api/sync").then(function (res) {
      if (res.status === 501) {
        cloudState = "unavailable";
        var off = new Error("sync not configured");
        off.notConfigured = true;
        throw off;
      }
      if (!res.ok) return httpError(res).then(function (e) { throw e; });
      return res.json();
    }).then(function (json) {
      if (!json || typeof json !== "object" || !("record" in json)) {
        var bad = new Error("unexpected response");
        bad.detail = "Sync failed: the server sent an unexpected reply.";
        throw bad;
      }
      cloudState = "available";
      return json.record;
    });
  }

  // Keep the shared store small: every save and every check moves the whole
  // record, so old days are dropped (this device keeps its own copies).
  function pruneRemote(remote) {
    var d = new Date();
    d.setDate(d.getDate() - KEEP_DAYS);
    var cutoffDay = toISO(d);
    Object.keys(remote.days).forEach(function (k) { if (k < cutoffDay && k !== App.date) delete remote.days[k]; });
  }

  // One sync operation at a time. Edits made while one is running are
  // picked up by a follow-up run, so requests can never overlap or land
  // out of order.
  var syncState = { busy: false, pushAgain: false, lastPullAt: 0, pullFails: 0 };

  function pushToCloud() {
    if (cloudOff()) return;
    if (syncState.busy) { syncState.pushAgain = true; return; }
    syncState.busy = true;
    doPush(1).catch(function (err) {
      if (err && err.notConfigured) { setSyncStatus("saved"); return; }
      setSyncStatus("error", err);
    }).then(function () {
      syncState.busy = false;
      if (syncState.pushAgain) { syncState.pushAgain = false; pushToCloud(); }
    });
  }

  function commitBaseline(sent) {
    if (App.date === sent.date) {
      App.baseline = deepCopy(sent.day); App.pristineBase = null;
      lsSet(LS_BASE_DAY + sent.date, App.baseline);
    }
  }

  function doPush(attempt) {
    var dateAtStart = App.date;
    return fetchCloud().then(function (remote) {
      if (App.date !== dateAtStart) return null;       // user switched day mid-flight; next save handles it
      remote = remote || {};
      remote.days = remote.days || {};

      // Fold in anything another device saved since we last synced.
      var changed = reconcileDay(remote.days[App.date]);
      if (changed) { persistLocal(); renderAll(); }

      var now = Date.now(), rev = newRev();
      App.daily.updatedAt = now; App.daily.rev = rev;
      var sent = { date: App.date, day: deepCopy(App.daily) };

      remote.days[sent.date] = sent.day;
      pruneRemote(remote);
      remote.savedAt = now;
      return fetch("/api/sync", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(remote)
      }).then(function (res) {
        if (!res.ok) return httpError(res).then(function (e) { throw e; });
        return sent;
      });
    }).then(function (sent) {
      if (!sent) return;
      // Read it back: if another device's save landed after ours (they read
      // the store before our write, so theirs doesn't include our edits),
      // merge theirs in and send again rather than silently losing ours.
      return delay(VERIFY_DELAY_MS).then(function () { return fetchCloud(); }).then(function (check) {
        check = check || {};
        var rd = check.days && check.days[sent.date];
        var ours = rd && revOf(rd) === sent.day.rev;
        if (ours) { commitBaseline(sent); return; }
        if (attempt < MAX_PUSH_ATTEMPTS) return doPush(attempt + 1);
        // Gave up for now: leave the baseline alone, so these edits still
        // count as unsynced and the next background check sends them again.
      }, function () {
        commitBaseline(sent);                           // couldn't verify; assume our write stuck
      });
    }).then(function () {
      persistLocal();
      setSyncStatus("saved");
    });
  }

  // Returns a promise that settles when this check is finished (it also
  // resolves straight away if a check isn't needed right now). Start-up
  // waits on it before running the weather auto-fill.
  function pullFromCloud(isBackground) {
    if (cloudOff() || syncState.busy) return Promise.resolve();
    if (isBackground && Date.now() - syncState.lastPullAt < 4000) return Promise.resolve();   // focus + visibility fire together
    syncState.lastPullAt = Date.now();
    syncState.busy = true;
    if (!isBackground) setSyncStatus("saving");
    return fetchCloud().then(function (remote) {
      remote = remote || {};
      var changed = reconcileDay(remote.days && remote.days[App.date]);
      if (changed) { persistLocal(); renderAll(); showToast("Updated from another device"); }
      syncState.pullFails = 0;
      setSyncStatus("saved");
    }).catch(function (err) {
      if (err && err.notConfigured) { setSyncStatus("saved"); return; }
      syncState.pullFails++;
      // One missed background check is normal; say something after two.
      if (!isBackground || syncState.pullFails >= 2) setSyncStatus("error", err);
    }).then(function () {
      syncState.busy = false;
      // Anything that couldn't be sent earlier (an outage) goes out now.
      if (syncState.pushAgain || (syncState.pullFails === 0 && !cloudOff() && hasUnsyncedLocal())) {
        syncState.pushAgain = false;
        pushToCloud();
      }
    });
  }

  function setSyncStatus(state, err) {
    var dot = document.getElementById("syncDot");
    var text = document.getElementById("syncText");
    var pill = document.getElementById("syncStatus");
    dot.className = "sync-dot";
    if (pill) pill.title = "Save status";
    if (state === "checking") { dot.classList.add("is-saving"); text.textContent = "Checking sync…"; }
    else if (state === "saving") { dot.classList.add("is-saving"); text.textContent = "Saving…"; }
    else if (state === "error") {
      dot.classList.add("is-error");
      text.textContent = cloudOff() ? "Saved to this device" : "Sync error — saved locally";
      var detail = (err && err.detail) || (err ? "Network problem — will retry automatically." : "");
      if (detail) {
        if (pill) pill.title = detail + " (your changes are saved on this device and will sync automatically once this clears)";
        if (window.console && console.warn) console.warn("[sync]", detail);
      }
    }
    else {
      dot.classList.add("is-saved");
      text.textContent = cloudReady() ? "Synced across devices" : "Saved to this device";
    }
  }

  /* ---------------------------------------------------------
     WEATHER AUTO-FILL (optional — Open-Meteo, configured in config.js)
  --------------------------------------------------------- */
  var weatherCfg = (window.HANDOVER_CONFIG && window.HANDOVER_CONFIG.weather) || { enabled: false };

  function weatherReady() { return !!(weatherCfg.enabled && weatherCfg.latitude != null && weatherCfg.longitude != null); }

  function weatherIsBlank(w) { return !w.temp && !w.uv && !w.humidity && !w.rain; }

  // Fetches day-aggregate forecast/observed values for the given date from
  // Open-Meteo's free, no-key API (CORS-enabled, safe to call directly from
  // the browser). Works for the current day, a few months of recent past,
  // and up to 16 days ahead, so it covers normal handover use whichever
  // date is open on the sheet.
  function fetchWeatherForDate(dateISO) {
    if (!weatherReady()) return Promise.resolve(null);
    var params = [
      "latitude=" + encodeURIComponent(weatherCfg.latitude),
      "longitude=" + encodeURIComponent(weatherCfg.longitude),
      "start_date=" + dateISO,
      "end_date=" + dateISO,
      "daily=temperature_2m_max,relative_humidity_2m_mean,uv_index_max,precipitation_sum",
      "timezone=" + encodeURIComponent(weatherCfg.timezone || "auto")
    ];
    var url = "https://api.open-meteo.com/v1/forecast?" + params.join("&");
    return fetch(url).then(function (res) { return res.ok ? res.json() : null; })
      .then(function (json) {
        if (!json || !json.daily || !Array.isArray(json.daily.time) || !json.daily.time.length) return null;
        var d = json.daily;
        var temp = d.temperature_2m_max ? d.temperature_2m_max[0] : null;
        var humidity = d.relative_humidity_2m_mean ? d.relative_humidity_2m_mean[0] : null;
        var uv = d.uv_index_max ? d.uv_index_max[0] : null;
        var rain = d.precipitation_sum ? d.precipitation_sum[0] : null;
        return {
          temp: (temp != null) ? String(Math.round(temp)) : "",
          humidity: (humidity != null) ? String(Math.round(humidity)) + "%" : "",
          uv: (uv != null) ? String(Math.round(uv * 10) / 10) : "",
          rain: (rain != null) ? (rain > 0 ? (Math.round(rain * 10) / 10) + " mm" : "-") : ""
        };
      }).catch(function () { return null; });
  }

  // Auto-fills weather for the day after the sheet date currently open
  // (i.e. tomorrow's forecast), but only when every field is still blank —
  // never overwrites something someone typed in.
  function autoFillWeatherIfBlank() {
    if (!weatherReady() || !App.daily) return;
    if (!weatherIsBlank(App.daily.weather)) return;
    var forDate = addDays(App.date, 1);
    fetchWeatherForDate(forDate).then(function (result) {
      if (!result || forDate !== addDays(App.date, 1)) return; // sheet may have moved on while this was in flight
      if (!weatherIsBlank(App.daily.weather)) return; // someone typed in the meantime
      App.daily.weather.temp = result.temp;
      App.daily.weather.humidity = result.humidity;
      App.daily.weather.uv = result.uv;
      App.daily.weather.rain = result.rain;
      App.daily.weather.source = "auto";
      scheduleSave();
      renderRosterForecast();
    });
  }

  // Manual "refresh weather" — always overwrites, used by the button in
  // the Tomorrow's Forecast panel.
  function refreshWeatherNow() {
    if (!weatherReady()) return;
    var forDate = addDays(App.date, 1);
    setWeatherStatus("loading");
    fetchWeatherForDate(forDate).then(function (result) {
      if (forDate !== addDays(App.date, 1)) return;
      if (!result) { setWeatherStatus("error"); return; }
      App.daily.weather.temp = result.temp;
      App.daily.weather.humidity = result.humidity;
      App.daily.weather.uv = result.uv;
      App.daily.weather.rain = result.rain;
      App.daily.weather.source = "auto";
      scheduleSave();
      renderRosterForecast();
    });
  }

  function setWeatherStatus(state) {
    var el = document.getElementById("weatherStatus");
    if (!el) return;
    if (state === "loading") el.textContent = "Fetching forecast…";
    else if (state === "error") el.textContent = "Couldn't fetch weather — enter manually.";
    else el.textContent = "";
  }

  /* ---------------------------------------------------------
     GENERIC ROW BINDING
  --------------------------------------------------------- */
  function bindRowInputs(el, collection, rerender) {
    el.querySelectorAll("[data-row] [data-f]").forEach(function (field) {
      var evt = (field.tagName === "SELECT" || field.type === "checkbox") ? "change" : "input";
      field.addEventListener(evt, function () {
        var wrap = field.closest("[data-row]");
        var row = collection.filter(function (r) { return r.id === wrap.dataset.row; })[0];
        if (!row) return;
        row[field.dataset.f] = field.type === "checkbox" ? field.checked : field.value;
        scheduleSave();
        if (field.type === "checkbox") rerender();
      });
    });
    el.querySelectorAll("[data-del]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var i = collection.findIndex(function (r) { return r.id === btn.dataset.del; });
        if (i > -1) collection.splice(i, 1);
        if (collection.length === 0) collection.push(newCheck());
        scheduleSave(); rerender();
      });
    });
  }

  function esc(v) {
    if (v === undefined || v === null) return "";
    return String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  /* ---------------------------------------------------------
     RENDER: ALL
  --------------------------------------------------------- */
  // Re-rendering rebuilds every input, which would normally drop the
  // cursor out of whatever field someone is typing in. Remember which
  // field has focus (and where the caret is) and put it back afterwards.
  // Fields are found again by their data-* attributes (plus their row, if
  // they're in one) or, for the few plain fields, by id.
  function captureFocus() {
    var a = document.activeElement;
    if (!a || !a.closest || !a.dataset) return null;
    var section = a.closest("section[id]");
    if (!section) return null;
    var attrs = {};
    Object.keys(a.dataset).forEach(function (k) { attrs[k] = a.dataset[k]; });
    var id = a.id || null;
    if (!Object.keys(attrs).length && !id) return null;
    var row = a.closest("tr[data-row]") || a.closest("[data-row]");
    var sig = { sectionId: section.id, tag: String(a.tagName || "").toLowerCase(), attrs: attrs, id: id, row: row ? row.dataset.row : null, selStart: null, selEnd: null };
    try { if (typeof a.selectionStart === "number") { sig.selStart = a.selectionStart; sig.selEnd = a.selectionEnd; } } catch (e) { /* e.g. number inputs */ }
    return sig;
  }
  function restoreFocus(sig) {
    if (!sig) return;
    var target = null;
    if (!Object.keys(sig.attrs).length) {
      target = sig.id ? document.getElementById(sig.id) : null;
    } else {
      var section = document.getElementById(sig.sectionId);
      if (!section) return;
      var sel = sig.tag;
      Object.keys(sig.attrs).forEach(function (k) {
        sel += "[data-" + k.replace(/[A-Z]/g, function (m) { return "-" + m.toLowerCase(); }) + '="' + String(sig.attrs[k]).replace(/"/g, '\\"') + '"]';
      });
      var scope = section;
      if (sig.row) {
        scope = section.querySelector('tr[data-row="' + sig.row + '"]') || section.querySelector('[data-row="' + sig.row + '"]');
        if (!scope) return;
      }
      target = scope.querySelector(sel);
    }
    if (!target) return;
    target.focus();
    try { if (sig.selStart !== null && target.setSelectionRange) target.setSelectionRange(sig.selStart, sig.selEnd); } catch (e) { /* ignore */ }
  }
  function renderAll() {
    var focus = captureFocus();
    document.getElementById("dateBanner").innerHTML =
      '<span>' + esc(formatBanner(App.date)) + '</span><span class="date-banner__sub">Logistics team handover</span>';
    renderWrap();
    renderOutboundsInbounds();
    renderDeliveries();
    renderPackagingPlan();
    renderSafetyChecks();
    renderRosterForecast();
    restoreFocus(focus);
  }

  /* ---------------------------------------------------------
     RENDER: WRAP UP + AM PRIORITIES + LOCK UPS
  --------------------------------------------------------- */
  function renderWrap() {
    var el = document.getElementById("wrapSection");
    var d = App.daily;

    el.innerHTML =
      '<div class="card__head"><div class="card__head-left"><span class="tab" data-color="mint">01</span><div><h2 class="card__title">Today\u2019s wrap up</h2>' +
      '<p class="card-hint">What\u2019s done, ready for the next shift · ' + formatPretty(App.date) + '</p></div></div></div>' +
      '<div class="card__body wrap-grid">' +
        '<div>' +
          '<div class="wrap-list" id="wrapList">' + lineListHtml("wrapUp", "What got done…") + '</div>' +
          '<button class="add-row-btn" type="button" id="addWrapRow">+ Add line</button>' +
          '<p class="plan-sub" style="margin-top:18px;">AM Priorities</p>' +
          '<div class="wrap-list" id="amList">' + lineListHtml("amPriorities", "What needs doing first…") + '</div>' +
          '<button class="add-row-btn" type="button" id="addAmRow">+ Add line</button>' +
          '<p class="plan-sub" style="margin-top:18px;">Additional Tasks</p>' +
          '<div id="taskRows">' + d.additionalTasks.map(taskRow).join("") + '</div>' +
          '<button class="add-row-btn" type="button" id="addTaskRow">+ Add task</button>' +
        '</div>' +
        '<div class="lockup-col">' +
          lockupTile("logistics", "Logistics lock up", LOCKUP_OPTIONS_LOGISTICS) +
          lockupTile("cr1", "CR1 lock up", LOCKUP_OPTIONS_LOGISTICS) +
        '</div>' +
      '</div>';

    function taskRow(t) {
      return '<div class="task-row" data-row="' + t.id + '">' +
        '<input type="text" class="task-text" data-f="text" value="' + esc(t.text) + '" placeholder="Task">' +
        '<select class="task-assignee" data-f="assignee"><option value="">Assign to…</option>' +
        STAFF_OPTIONS.map(function (s) { return '<option value="' + esc(s) + '"' + (s === t.assignee ? " selected" : "") + '>' + esc(s) + '</option>'; }).join("") +
        '</select>' +
        '<button class="icon-btn" type="button" data-del="' + t.id + '" title="Remove">✕</button>' +
      '</div>';
    }

    function lineListHtml(field, placeholder) {
      return d[field].map(function (text, i) {
        return '<div class="wrap-row" data-idx="' + i + '"><span class="wrap-row__dot"></span>' +
          '<input type="text" placeholder="' + placeholder + '" value="' + esc(text) + '" data-line-field="' + field + '" data-line-idx="' + i + '">' +
          '<button class="icon-btn" type="button" data-line-del="' + field + '|' + i + '" title="Remove line">✕</button></div>';
      }).join("");
    }
    function lockupTile(key, label, options) {
      var val = d.lockups[key];
      return '<div class="lockup-tile"><div class="lockup-tile__label">' + label + '</div>' +
        '<select data-lockup="' + key + '"><option value="">— Select —</option>' +
        options.map(function (o) { return '<option value="' + esc(o) + '"' + (o === val ? " selected" : "") + '>' + esc(o) + '</option>'; }).join("") +
        '</select></div>';
    }

    el.querySelectorAll("[data-line-field]").forEach(function (input) {
      input.addEventListener("input", function () {
        d[input.dataset.lineField][Number(input.dataset.lineIdx)] = input.value;
        scheduleSave();
      });
    });
    el.querySelectorAll("[data-line-del]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var parts = btn.dataset.lineDel.split("|");
        var field = parts[0], idx = Number(parts[1]);
        d[field].splice(idx, 1);
        if (d[field].length === 0) d[field].push("");
        scheduleSave(); renderWrap();
      });
    });
    document.getElementById("addWrapRow").addEventListener("click", function () {
      d.wrapUp.push("");
      scheduleSave(); renderWrap();
    });
    document.getElementById("addAmRow").addEventListener("click", function () {
      d.amPriorities.push("");
      scheduleSave(); renderWrap();
    });
    bindRowInputsSafe(document.getElementById("taskRows"), d.additionalTasks, renderWrap, newAdditionalTask);
    document.getElementById("addTaskRow").addEventListener("click", function () {
      d.additionalTasks.push(newAdditionalTask());
      scheduleSave(); renderWrap();
    });
    el.querySelectorAll("[data-lockup]").forEach(function (select) {
      select.addEventListener("change", function () {
        d.lockups[select.dataset.lockup] = select.value;
        scheduleSave();
      });
    });
  }

  /* ---------------------------------------------------------
     RENDER: OUTBOUNDS + INBOUNDS
  --------------------------------------------------------- */
  function renderOutboundsInbounds() {
    var el = document.getElementById("odSection");
    var d = App.daily;
    var outQty = d.outbounds.reduce(function (s, r) { var v = parseFloat(r.qty); return s + (isNaN(v) ? 0 : v); }, 0);
    var inQty = d.inbounds.reduce(function (s, r) { var v = parseFloat(r.qty); return s + (isNaN(v) ? 0 : v); }, 0);

    el.innerHTML =
      '<div class="card__head"><div class="card__head-left"><span class="tab" data-color="purple">02</span><div><h2 class="card__title">Outbound &amp; inbound</h2>' +
      '<p class="card-hint">Trucks, transfers, and stock movements for ' + formatPretty(addDays(App.date, 1)) + '</p></div></div></div>' +
      '<div class="card__body od-grid">' +
        '<div class="od-pane">' +
          '<div class="od-pane__head"><span class="od-pane__title">Outbound</span><span class="od-pane__count">Qty ' + fmtNum(outQty) + '</span></div>' +
          '<div class="table-scroll"><table class="dtable"><thead><tr><th class="col-dest">Destination</th><th class="col-qty">Qty</th><th class="col-narrow"></th></tr></thead>' +
          '<tbody>' + d.outbounds.map(outRow).join("") + '</tbody></table></div>' +
          '<button class="add-row-btn" type="button" id="addOutbound">+ Add outbound</button>' +
        '</div>' +
        '<div class="od-pane">' +
          '<div class="od-pane__head"><span class="od-pane__title">Inbound</span><span class="od-pane__count">Qty ' + fmtNum(inQty) + '</span></div>' +
          '<div class="table-scroll"><table class="dtable"><thead><tr><th>Suppliers</th><th class="col-qty">Qty</th><th class="col-narrow"></th></tr></thead>' +
          '<tbody>' + d.inbounds.map(inRow).join("") + '</tbody></table></div>' +
          '<button class="add-row-btn" type="button" id="addInbound">+ Add inbound</button>' +
        '</div>' +
      '</div>';

    function outRow(r) {
      return '<tr data-row="' + r.id + '">' +
        '<td><input class="cell-input cell-input--strong cell-input--lg" data-f="destination" value="' + esc(r.destination) + '" placeholder="e.g. VW Melb (MUVE) — ready"></td>' +
        '<td><input class="cell-input cell-input--num" data-f="qty" value="' + esc(r.qty) + '"></td>' +
        '<td class="row-actions"><button class="icon-btn" type="button" data-del="' + r.id + '" title="Remove row">✕</button></td>' +
      '</tr>';
    }
    function inRow(r) {
      return '<tr data-row="' + r.id + '">' +
        '<td><input class="cell-input cell-input--strong" data-f="item" value="' + esc(r.item) + '" placeholder="e.g. Westrock"></td>' +
        '<td><input class="cell-input cell-input--num" data-f="qty" value="' + esc(r.qty) + '" placeholder="e.g. 1 pallet"></td>' +
        '<td class="row-actions"><button class="icon-btn" type="button" data-del="' + r.id + '" title="Remove row">✕</button></td>' +
      '</tr>';
    }

    bindRowInputsSafe(el.querySelector(".od-pane:nth-child(1)"), d.outbounds, renderOutboundsInbounds, sanitizeOutbound);
    bindRowInputsSafe(el.querySelector(".od-pane:nth-child(2)"), d.inbounds, renderOutboundsInbounds, sanitizeInbound);

    document.getElementById("addOutbound").addEventListener("click", function () { d.outbounds.push(newOutbound()); scheduleSave(); renderOutboundsInbounds(); });
    document.getElementById("addInbound").addEventListener("click", function () { d.inbounds.push(newInbound()); scheduleSave(); renderOutboundsInbounds(); });
  }
  // Like bindRowInputs, but re-fills a deleted-to-empty collection with a
  // fresh typed row (outbound/inbound) instead of an untyped {} placeholder.
  function bindRowInputsSafe(el, collection, rerender, freshFactory) {
    el.querySelectorAll("[data-row] [data-f]").forEach(function (field) {
      var evt = field.tagName === "SELECT" ? "change" : "input";
      field.addEventListener(evt, function () {
        var wrap = field.closest("[data-row]");
        var row = collection.filter(function (r) { return r.id === wrap.dataset.row; })[0];
        if (!row) return;
        row[field.dataset.f] = field.value;
        scheduleSave();
      });
    });
    el.querySelectorAll("[data-del]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var i = collection.findIndex(function (r) { return r.id === btn.dataset.del; });
        if (i > -1) collection.splice(i, 1);
        if (collection.length === 0) collection.push(sanitizeGeneric(freshFactory));
        scheduleSave(); rerender();
      });
    });
  }
  function sanitizeGeneric(factory) { return factory ? factory() : {}; }

  /* ---------------------------------------------------------
     RENDER: DELIVERIES
  --------------------------------------------------------- */
  function renderDeliveries() {
    var el = document.getElementById("deliveriesSection");
    var d = App.daily;

    el.innerHTML =
      '<div class="card__head"><div class="card__head-left"><span class="tab" data-color="orange">03</span><div><h2 class="card__title">Deliveries</h2>' +
      '<p class="card-hint">Who\u2019s dropping off today</p></div></div></div>' +
      '<div class="card__body">' +
        '<div id="deliveryRows">' + d.deliveries.map(deliveryRow).join("") + '</div>' +
        '<button class="add-row-btn" type="button" id="addDelivery">+ Add delivery</button>' +
      '</div>';

    function deliveryRow(r) {
      return '<div class="delivery-row" data-row="' + r.id + '">' +
        '<input type="text" class="delivery-name" data-f="name" value="' + esc(r.name) + '" placeholder="Who">' +
        '<input type="text" class="delivery-note" data-f="note" value="' + esc(r.note) + '" placeholder="Delivery detail — e.g. GC">' +
        '<button class="icon-btn" type="button" data-del="' + r.id + '" title="Remove">✕</button>' +
      '</div>';
    }

    bindRowInputsSafe(document.getElementById("deliveryRows"), d.deliveries, renderDeliveries, newDelivery);
    document.getElementById("addDelivery").addEventListener("click", function () { d.deliveries.push(newDelivery()); scheduleSave(); renderDeliveries(); });
  }

  /* ---------------------------------------------------------
     RENDER: PACKAGING PLAN
  --------------------------------------------------------- */
  function renderPackagingPlan() {
    var el = document.getElementById("packagingPlanSection");
    var d = App.daily;

    el.innerHTML =
      '<div class="card__head"><div class="card__head-left"><span class="tab" data-color="pale">04</span><div><h2 class="card__title">Packaging plan</h2>' +
      '<p class="card-hint">Where today\u2019s cases &amp; kegs are going, and whether the spot is cleared</p></div></div></div>' +
      '<div class="card__body plan-cols">' +
        planCol("cases", "Cases", "mint") +
        planCol("kegs", "Kegs", "sky") +
      '</div>';

    function planCol(key, label, tagColor) {
      var rows = d.packagingPlan[key];
      return '<div class="plan-col">' +
        '<div class="plan-col-head"><span class="tag tag--' + tagColor + '">' + label + '</span></div>' +
        '<div class="table-scroll"><table class="dtable"><thead><tr><th class="col-med">SKU</th><th class="col-location">Location</th><th class="col-med">Status</th><th class="col-narrow"></th></tr></thead>' +
        '<tbody id="planBody-' + key + '">' + rows.map(function (r) { return planRow(r); }).join("") + '</tbody></table></div>' +
        '<button class="add-row-btn" type="button" data-add-plan="' + key + '">+ Add row</button>' +
      '</div>';
    }
    function planRow(r) {
      return '<tr data-row="' + r.id + '">' +
        '<td><input class="cell-input cell-input--strong" data-f="sku" value="' + esc(r.sku) + '"></td>' +
        '<td><input class="cell-input cell-input--lg" data-f="location" value="' + esc(r.location) + '" placeholder="e.g. C05"></td>' +
        '<td><select class="cell-select" data-f="status">' + optionList(PLAN_STATUS_OPTIONS, r.status, "Status") + '</select></td>' +
        '<td class="row-actions"><button class="icon-btn" type="button" data-del="' + r.id + '" title="Remove row">✕</button></td>' +
      '</tr>';
    }
    function optionList(list, selected, placeholder) {
      var html = '<option value="">' + placeholder + '</option>';
      html += list.map(function (v) { return '<option value="' + esc(v) + '"' + (v === selected ? " selected" : "") + '>' + esc(v) + '</option>'; }).join("");
      return html;
    }

    ["cases", "kegs"].forEach(function (key) {
      var body = document.getElementById("planBody-" + key);
      bindRowInputsSafe(body, d.packagingPlan[key], renderPackagingPlan, newPlanRow);
    });
    el.querySelectorAll("[data-add-plan]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        d.packagingPlan[btn.dataset.addPlan].push(newPlanRow());
        scheduleSave(); renderPackagingPlan();
      });
    });
  }

  /* ---------------------------------------------------------
  /* ---------------------------------------------------------
     RENDER: SAFETY + DAILY CHECKS
  --------------------------------------------------------- */
  function renderSafetyChecks() {
    var el = document.getElementById("safetyChecksSection");
    var d = App.daily;

    el.innerHTML =
      '<div class="card__head"><div class="card__head-left"><span class="tab" data-color="gold">05</span><div><h2 class="card__title">Safety &amp; daily checks</h2>' +
      '<p class="card-hint">A quick reminder, and today\u2019s must-dos</p></div></div></div>' +
      '<div class="card__body safety-grid">' +
        '<div class="safety-box"><div class="safety-box__label">Safety</div>' +
        '<textarea id="safetyText" placeholder="Safety reminder…">' + esc(d.safety) + '</textarea>' +
        '<div class="safety-box__foot">' +
          '<span class="card-hint" style="margin:0;">Rotates daily from Balter\u2019s safety tips</span>' +
          '<button type="button" class="icon-btn" id="safetyResetBtn" title="Reset to today\u2019s scheduled tip">' +
            '<svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M10 4a6 6 0 0 1 5.2 3H13a1 1 0 1 0 0 2h4.5a1 1 0 0 0 1-1V3.5a1 1 0 1 0-2 0v1.6A8 8 0 1 0 18 10a1 1 0 1 0-2 0 6 6 0 1 1-6-6Z"/></svg>' +
          '</button>' +
        '</div></div>' +
        '<div>' +
          '<p class="plan-sub">Daily checks</p>' +
          '<div id="checkRows">' + d.checks.map(checkRow).join("") + '</div>' +
          '<button class="add-row-btn" type="button" id="addCheck">+ Add check</button>' +
        '</div>' +
      '</div>';

    function checkRow(c) {
      return '<div class="check-row" data-row="' + c.id + '">' +
        '<input type="text" data-f="text" value="' + esc(c.text) + '" placeholder="Check item">' +
        '<button class="icon-btn" type="button" data-del="' + c.id + '" title="Remove">✕</button>' +
      '</div>';
    }

    document.getElementById("safetyText").addEventListener("input", function (e) { d.safety = e.target.value; scheduleSave(); });
    document.getElementById("safetyResetBtn").addEventListener("click", function () {
      d.safety = getSafetyMessageForDate(App.date);
      scheduleSave();
      renderSafetyChecks();
      showToast("Reset to today's safety tip");
    });
    bindRowInputs(document.getElementById("checkRows"), d.checks, renderSafetyChecks);
    document.getElementById("addCheck").addEventListener("click", function () { d.checks.push(newCheck()); scheduleSave(); renderSafetyChecks(); });
  }

  /* ---------------------------------------------------------
     RENDER: ROSTER + TOMORROW'S FORECAST
  --------------------------------------------------------- */
  function renderRosterForecast() {
    var el = document.getElementById("rosterForecastSection");
    while (App.daily.roster.length < ROSTER_FIXED_TIMES.length) App.daily.roster.push(newRoster());
    var d = App.daily;
    var w = d.weather;

    el.innerHTML =
      '<div class="card__head"><div class="card__head-left"><span class="tab" data-color="sky">06</span><div><h2 class="card__title">Roster &amp; tomorrow\u2019s forecast</h2>' +
      '<p class="card-hint">Who\u2019s on shift, and the outlook for tomorrow</p></div></div></div>' +
      '<div class="card__body safety-grid">' +
        '<div>' +
          '<div id="rosterRows">' + d.roster.map(rosterRow).join("") + '</div>' +
          '<datalist id="staffNamesList">' + STAFF_OPTIONS.map(function (s) { return '<option value="' + esc(s) + '">'; }).join("") + '</datalist>' +
          '<button class="add-row-btn" type="button" id="addRoster">+ Add rostered time</button>' +
          '<div class="lockup-tile" style="margin-top:12px;"><div class="lockup-tile__label">Absent staff</div>' +
          '<input type="text" id="whoOffInput" style="width:100%;border:1.5px solid var(--line);border-radius:8px;padding:8px 10px;font-size:13px;" value="' + esc(d.whoOff) + '" placeholder="Names"></div>' +
        '</div>' +
        '<div>' +
          '<div class="weather-head">' +
            '<span class="plan-sub" style="margin:0;">Tomorrow\u2019s forecast' + (weatherReady() ? ' · ' + esc(weatherCfg.label || "") : '') + '</span>' +
            (weatherReady() ?
              '<button type="button" class="icon-btn" id="weatherRefreshBtn" title="Fetch latest forecast">' +
                '<svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M10 4a6 6 0 0 1 5.2 3H13a1 1 0 1 0 0 2h4.5a1 1 0 0 0 1-1V3.5a1 1 0 1 0-2 0v1.6A8 8 0 1 0 18 10a1 1 0 1 0-2 0 6 6 0 1 1-6-6Z"/></svg>' +
              '</button>' : '') +
          '</div>' +
          '<table class="weather-table">' +
            weatherRow("temp", "Temp (°C)", w.temp) +
            weatherRow("uv", "UV index", w.uv) +
            weatherRow("humidity", "Humidity", w.humidity) +
            weatherRow("rain", "Rain", w.rain) +
          '</table>' +
          (weatherReady() ?
            '<div class="weather-foot">' +
              (w.source === "auto" ? '<span class="tag tag--sky">Auto-filled</span>' : '<span class="card-hint" style="margin:0;">Editing overrides auto-fill</span>') +
              '<span class="weather-status" id="weatherStatus"></span>' +
            '</div>' : '') +
        '</div>' +
      '</div>';

    function rosterRow(r, i) {
      var fixed = i < ROSTER_FIXED_TIMES.length;
      return '<div class="roster-row" data-row="' + r.id + '">' +
        (fixed
          ? '<span class="roster-time roster-time--fixed">' + esc(ROSTER_FIXED_TIMES[i]) + '</span>'
          : '<select class="roster-time" data-f="time">' + timeOptions(r.time) + '</select>') +
        '<input type="text" class="roster-name" list="staffNamesList" data-f="name" value="' + esc(r.name) + '" placeholder="Name">' +
        (fixed
          ? '<span class="icon-btn-spacer" aria-hidden="true"></span>'
          : '<button class="icon-btn" type="button" data-del="' + r.id + '" title="Remove">✕</button>') +
      '</div>';
    }
    function timeOptions(selected) {
      var html = '<option value="">Time</option>';
      html += ROSTER_TIME_OPTIONS.map(function (t) { return '<option value="' + esc(t) + '"' + (t === selected ? " selected" : "") + '>' + esc(t) + '</option>'; }).join("");
      return html;
    }
    function weatherRow(key, label, val) {
      return '<tr><td>' + label + '</td><td><input data-weather="' + key + '" value="' + esc(val) + '" placeholder="—"></td></tr>';
    }

    bindRowInputsSafe(document.getElementById("rosterRows"), d.roster, renderRosterForecast, newRoster);
    document.getElementById("addRoster").addEventListener("click", function () { d.roster.push(newRoster()); scheduleSave(); renderRosterForecast(); });
    document.getElementById("whoOffInput").addEventListener("input", function (e) { d.whoOff = e.target.value; scheduleSave(); });

    el.querySelectorAll("[data-weather]").forEach(function (input) {
      input.addEventListener("input", function () { w[input.dataset.weather] = input.value; w.source = "manual"; scheduleSave(); });
    });
    var refreshBtn = document.getElementById("weatherRefreshBtn");
    if (refreshBtn) {
      refreshBtn.addEventListener("click", function () {
        refreshBtn.classList.add("is-spinning");
        refreshWeatherNow();
        setTimeout(function () { refreshBtn.classList.remove("is-spinning"); }, 650);
      });
    }
  }

  function fmtNum(n) { if (!n) return "0"; var r = Math.round(n * 100) / 100; return String(r); }

  /* ---------------------------------------------------------
     EMAIL BUILDER
  --------------------------------------------------------- */
  var EM_FONT = "font-family:'Lexend','Segoe UI',Helvetica,Arial,sans-serif;";
  var EM = {
    mint:    { tint: "#47D7AC", ink: "#1E9C78" },
    apricot: { tint: "#FDAA63", ink: "#D9701C" },
    purple:  { tint: "#7566A0", ink: "#7566A0" },
    sky:     { tint: "#99D6EA", ink: "#3F9DBD" },
    gold:    { tint: "#FFD637", ink: "#9A7B00" },
    pale:    { tint: "#F1EB9C", ink: "#8A7E12" }
  };
  // Blend a hex colour onto white (a = how much colour). Email apps don't reliably support rgba().
  function emMix(hex, a) {
    var r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    function m(c) { return Math.round(c * a + 255 * (1 - a)); }
    return "#" + [m(r), m(g), m(b)].map(function (x) { return (x < 16 ? "0" : "") + x.toString(16); }).join("");
  }
  function emLabel(t) {
    return '<div style="' + EM_FONT + 'font-size:10px;letter-spacing:1.4px;text-transform:uppercase;color:#6B685D;font-weight:600;line-height:1.3;">' + t + '</div>';
  }
  function emSub(t) {
    return '<div style="' + EM_FONT + 'font-size:10px;letter-spacing:1.4px;text-transform:uppercase;color:#6B685D;font-weight:600;line-height:1.3;padding:18px 0 4px 0;">' + esc(t) + '</div>';
  }
  function emChip(t) {
    return '<span style="' + EM_FONT + 'display:inline-block;font-size:12.5px;font-weight:600;color:#000000;background:#F3F1EA;border-radius:999px;padding:5px 12px;white-space:nowrap;">' + esc(t) + '</span>';
  }
  function emSolidBar(c) {
    return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;"><tr><td height="4" bgcolor="' + c + '" style="height:4px;line-height:4px;font-size:0;background:' + c + ';">&nbsp;</td></tr></table>';
  }
  function emCard(bar, inner) {
    return '<tr><td style="padding:0 0 16px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:separate;border-spacing:0;border:1px solid #E7E5DE;border-radius:14px;background:#ffffff;">' +
      '<tr><td style="padding:0;font-size:0;line-height:0;border-radius:14px 14px 0 0;overflow:hidden;">' + bar + '</td></tr>' + inner + '</table></td></tr>';
  }
  // A section card: rounded number tile + small-caps hint + title + optional count chip, then the body.
  function emSection(key, tile, kicker, title, chip, body) {
    var c = EM[key];
    var head = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;"><tr>' +
      '<td width="48" valign="middle" style="width:48px;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>' +
        '<td width="36" height="36" align="center" valign="middle" bgcolor="' + emMix(c.tint, .25) + '" style="width:36px;height:36px;background:' + emMix(c.tint, .25) + ';border-radius:12px;' + EM_FONT + 'font-size:13px;font-weight:700;color:' + c.ink + ';">' + esc(tile) + '</td>' +
      '</tr></table></td>' +
      '<td valign="middle"><div style="' + EM_FONT + 'font-size:10.5px;letter-spacing:1.2px;text-transform:uppercase;color:#6B685D;font-weight:500;line-height:1.3;">' + esc(kicker) + '</div>' +
      '<div style="' + EM_FONT + 'font-size:17px;font-weight:700;color:#000000;line-height:1.25;">' + esc(title) + '</div></td>' +
      (chip ? '<td align="right" valign="middle">' + emChip(chip) + '</td>' : '') +
      '</tr></table>';
    var inner = '<tr><td style="padding:16px 22px 4px 22px;">' + head + '</td></tr>' +
      '<tr><td style="padding:10px 22px 20px 22px;">' + body + '</td></tr>';
    return emCard(emSolidBar(c.tint), inner);
  }
  // Table with a small-caps header row, hairline row dividers and a muted dash when empty.
  // cols: [{label, width, bold}]   rows: [[html, html, ...]]
  function emTable(cols, rows) {
    var ch = EM_FONT + 'font-size:10px;letter-spacing:1.4px;text-transform:uppercase;color:#6B685D;font-weight:600;padding:4px 12px 8px 0;border-bottom:1.5px solid #E7E5DE;';
    var h = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;"><tr>';
    cols.forEach(function (c) { h += '<td' + (c.width ? ' width="' + c.width + '"' : '') + ' style="' + (c.width ? 'width:' + c.width + 'px;' : '') + ch + '">' + esc(c.label) + '</td>'; });
    h += '</tr>';
    if (!rows.length) rows = [["__dash__"]];
    rows.forEach(function (r, i) {
      var bt = i === 0 ? '' : 'border-top:1px solid #E7E5DE;';
      if (r[0] === "__dash__") {
        h += '<tr><td colspan="' + cols.length + '" style="' + EM_FONT + 'padding:12px 0 4px 0;font-size:14px;color:#B1AE9F;">&mdash;</td></tr>';
        return;
      }
      h += '<tr>';
      cols.forEach(function (c, ci) {
        h += '<td valign="top" style="' + EM_FONT + 'padding:12px 12px 12px 0;' + bt + 'font-size:14px;line-height:1.45;color:#000000;' + (c.bold ? 'font-weight:600;' : '') + '">' + r[ci] + '</td>';
      });
      h += '</tr>';
    });
    return h + '</table>';
  }
  // Bulleted lines (wrap up, AM priorities, daily checks).
  function emList(items, bulletColor) {
    var h = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">';
    if (!items.length) h += '<tr><td style="' + EM_FONT + 'padding:12px 0 4px 0;font-size:14px;color:#B1AE9F;">&mdash;</td></tr>';
    items.forEach(function (t, i) {
      var bt = 'border-top:1px solid #E7E5DE;';
      h += '<tr><td width="18" valign="top" style="width:18px;padding:12px 0;' + bt + EM_FONT + 'font-size:14px;line-height:1.45;color:' + bulletColor + ';font-weight:700;">&bull;</td>' +
        '<td valign="top" style="' + EM_FONT + 'padding:12px 0;' + bt + 'font-size:14px;line-height:1.45;color:#000000;">' + esc(t) + '</td></tr>';
    });
    return h + '</table>';
  }
  // Soft grey panel of label/value cells (same look as the date panel in the header).
  function emPanel(cells, marginTop) {
    var w = Math.floor(100 / cells.length);
    var h = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:separate;background:#FAFAF7;border:1px solid #E7E5DE;border-radius:12px;margin-top:' + (marginTop == null ? 14 : marginTop) + 'px;"><tr>';
    cells.forEach(function (c) {
      h += '<td width="' + w + '%" valign="top" style="width:' + w + '%;padding:12px 16px;">' + emLabel(esc(c[0])) +
        '<div style="' + EM_FONT + 'font-size:15px;font-weight:600;color:#000000;padding-top:3px;line-height:1.35;">' + (c[1] ? esc(c[1]) : '<span style="color:#B1AE9F;">&mdash;</span>') + '</div></td>';
    });
    return h + '</tr></table>';
  }
  function emStatus(status) {
    if (!status) return '<span style="color:#B1AE9F;">&mdash;</span>';
    var bg = status === "Cleared" ? "#47D7AC" : status === "Not cleared" ? "#FEE3C8" : "#F3F1EA";
    return '<span style="' + EM_FONT + 'display:inline-block;font-size:12px;font-weight:600;color:#000000;background:' + bg + ';border-radius:999px;padding:4px 11px;white-space:nowrap;">' + esc(status) + '</span>';
  }
  function emCount(n, one, many) { return n + " " + (n === 1 ? one : many); }
  function emDash(s) { return s ? esc(s) : '<span style="color:#B1AE9F;">&mdash;</span>'; }

  function buildEmailHtml() {
    var d = App.daily;
    var h = '';
    var filled = function (arr) { return arr.filter(function (t) { return t && t.trim(); }); };
    var wrapItems = filled(d.wrapUp), amItems = filled(d.amPriorities);
    var tasks = d.additionalTasks.filter(function (t) { return t.text || t.assignee; });
    var outs = d.outbounds.filter(function (r) { return r.destination || r.qty; });
    var ins = d.inbounds.filter(function (r) { return r.item || r.qty; });
    var dels = d.deliveries.filter(function (r) { return r.name || r.note; });
    var cases = d.packagingPlan.cases.filter(function (r) { return r.sku || r.location || r.status; });
    var kegs = d.packagingPlan.kegs.filter(function (r) { return r.sku || r.location || r.status; });
    var checks = d.checks.filter(function (c) { return c.text; });
    var rost = [];
    d.roster.forEach(function (r, i) { var t = rosterTime(r, i); if (t || r.name) rost.push({ t: t, name: r.name }); });
    var tomorrowPretty = formatPretty(addDays(d.date, 1));

    h += '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;background:#ffffff;"><tr><td align="center" style="padding:0;">';
    h += '<table role="presentation" width="680" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:680px;border-collapse:collapse;' + EM_FONT + 'color:#000000;">';

    /* ---- Header card: colour stripe, logo + title, date panel ---- */
    var stripe = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;"><tr>' +
      ['#47D7AC', '#FDAA63', '#7566A0', '#99D6EA'].map(function (c) {
        return '<td width="25%" height="5" bgcolor="' + c + '" style="width:25%;height:5px;line-height:5px;font-size:0;background:' + c + ';">&nbsp;</td>';
      }).join('') + '</tr></table>';
    var head = '<tr><td style="padding:18px 22px 4px 22px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>' +
      '<td width="52" valign="middle" style="width:52px;"><img src="' + LOGO_DATA_URI + '" width="48" height="48" alt="Balter Brewing" style="display:block;border:0;width:48px;height:48px;"></td>' +
      '<td valign="middle" style="padding-left:12px;"><div style="' + EM_FONT + 'font-size:10.5px;letter-spacing:2px;text-transform:uppercase;color:#7566A0;font-weight:600;line-height:1.2;">Balter Brewing</div>' +
      '<div style="' + EM_FONT + 'font-size:21px;font-weight:700;color:#000000;line-height:1.2;padding-top:3px;">Logistics Daily Handover</div></td>' +
      '</tr></table></td></tr>' +
      '<tr><td style="padding:12px 22px 20px 22px;">' + emPanel([["Date", formatBanner(d.date)]], 0) + '</td></tr>';
    h += emCard(stripe, head);

    /* ---- 01 Today's wrap up, with the lock ups directly underneath ---- */
    h += emSection("mint", "01", "What’s done, ready for the next shift", "Today’s wrap up", emCount(wrapItems.length, "item", "items"),
      emList(wrapItems, EM.mint.ink) +
      emPanel([["Logistics lock up", d.lockups.logistics], ["CR1 lock up", d.lockups.cr1]], 16));

    /* ---- Tomorrow's date heading (left-aligned), then AM priorities + additional tasks ---- */
    h += '<tr><td align="left" style="' + EM_FONT + 'padding:6px 0 12px 2px;font-size:16px;font-weight:700;color:#000000;text-align:left;">' + esc(formatBanner(addDays(d.date, 1))) + '</td></tr>';
    h += emSection("mint", "AM", "What needs doing first", "AM Priorities", emCount(amItems.length, "item", "items"),
      emList(amItems, EM.mint.ink) +
      emSub("Additional tasks") +
      emTable([{ label: "Task" }, { label: "Assigned to", width: 170, bold: true }],
        tasks.map(function (t) { return [emDash(t.text), emDash(t.assignee)]; })));

    /* ---- 02 Outbound & inbound ---- */
    h += emSection("purple", "02", "Trucks, transfers and stock movements for " + tomorrowPretty, "Outbound & inbound", outs.length + " out · " + ins.length + " in",
      emSub("Outbound").replace("padding:18px 0 4px 0", "padding:0 0 4px 0") +
      emTable([{ label: "Destination", bold: true }, { label: "Qty", width: 90 }],
        outs.map(function (r) { return [emDash(r.destination), emDash(r.qty)]; })) +
      emSub("Inbound") +
      emTable([{ label: "Suppliers", bold: true }, { label: "Qty", width: 90 }],
        ins.map(function (r) { return [emDash(r.item), emDash(r.qty)]; })));

    /* ---- 03 Deliveries ---- */
    h += emSection("apricot", "03", "Who’s dropping off today", "Deliveries", emCount(dels.length, "delivery", "deliveries"),
      emTable([{ label: "Who", width: 200, bold: true }, { label: "Detail" }],
        dels.map(function (r) { return [emDash(r.name), emDash(r.note)]; })));

    /* ---- 04 Packaging plan ---- */
    var planRows = function (rows) { return rows.map(function (r) { return [emDash(r.sku), emDash(r.location), emStatus(r.status)]; }); };
    var planCols = [{ label: "SKU", width: 150, bold: true }, { label: "Location" }, { label: "Status", width: 120 }];
    var allPlan = cases.concat(kegs);
    var clearedN = allPlan.filter(function (r) { return r.status === "Cleared"; }).length;
    h += emSection("pale", "04", "Where today’s cases & kegs are going", "Packaging plan", allPlan.length ? clearedN + " of " + allPlan.length + " cleared" : "",
      emSub("Cases").replace("padding:18px 0 4px 0", "padding:0 0 4px 0") + emTable(planCols, planRows(cases)) +
      emSub("Kegs") + emTable(planCols, planRows(kegs)));

    /* ---- 05 Safety & daily checks ---- */
    var safetyBox = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:separate;background:#F1EFFA;border:1px solid #D9D4EA;border-radius:12px;"><tr>' +
      '<td align="center" style="' + EM_FONT + 'padding:16px 18px;font-size:14px;font-weight:600;line-height:1.55;color:#000000;text-align:center;">' +
      (d.safety && d.safety.trim() ? esc(d.safety).replace(/\n/g, "<br>") : '<span style="color:#B1AE9F;">&mdash;</span>') + '</td></tr></table>';
    h += emSection("gold", "05", "A quick reminder, and today’s must-dos", "Safety & daily checks", "",
      '<div style="' + EM_FONT + 'font-size:10px;letter-spacing:1.4px;text-transform:uppercase;color:#7566A0;font-weight:600;padding:0 0 6px 0;">Safety</div>' + safetyBox +
      emSub("Daily checks") + emList(checks.map(function (c) { return c.text; }), EM.gold.ink));

    /* ---- 06 Roster & tomorrow's forecast ---- */
    var rosterBody = emTable([{ label: "Time", width: 90, bold: true }, { label: "Name" }],
      rost.map(function (r) { return [emDash(r.t), emDash(r.name)]; }));
    if (d.whoOff && d.whoOff.trim()) rosterBody += emPanel([["Absent staff", d.whoOff]], 14);
    var w = d.weather || {};
    h += emSection("sky", "06", "Who’s on shift, and the outlook for tomorrow", "Roster & tomorrow’s forecast", emCount(rost.filter(function (r) { return r.name; }).length, "rostered", "rostered"),
      rosterBody +
      emSub("Tomorrow’s forecast") +
      emPanel([["Temp (°C)", w.temp], ["UV index", w.uv], ["Humidity", w.humidity], ["Rain", w.rain]], 6));

    /* ---- Footer ---- */
    var now = new Date();
    var gen = now.toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" }) + ", " + now.toLocaleTimeString("en-AU", { hour: "numeric", minute: "2-digit" });
    h += '<tr><td align="center" style="' + EM_FONT + 'padding:4px 0 8px 0;font-size:11.5px;color:#6B685D;line-height:1.6;"><b style="color:#000000;font-weight:600;">Balter Brewing</b> &middot; Logistics Daily Handover<br>Generated ' + esc(gen) + '</td></tr>';
    h += '</table></td></tr></table>';
    return h;
  }

  function buildEmailPlain() {
    var d = App.daily;
    var lines = [];
    lines.push("LOGISTICS DAILY HANDOVER — BALTER BREWING");
    lines.push(formatBanner(d.date));
    lines.push("");
    lines.push("TODAY'S WRAP UP");
    d.wrapUp.filter(function (t) { return t && t.trim(); }).forEach(function (t) { lines.push("  - " + t); });
    lines.push("  Logistics lock up: " + (d.lockups.logistics || "–"));
    lines.push("  CR1 lock up: " + (d.lockups.cr1 || "–"));
    lines.push("");
    lines.push("AM PRIORITIES — " + formatBanner(addDays(d.date, 1)));
    d.amPriorities.filter(function (t) { return t && t.trim(); }).forEach(function (t) { lines.push("  - " + t); });
    lines.push("");
    lines.push("ADDITIONAL TASKS");
    d.additionalTasks.forEach(function (t) { if (!t.text && !t.assignee) return; lines.push("  " + (t.text || "–") + " — " + (t.assignee || "Unassigned")); });
    lines.push("");
    lines.push("OUTBOUND");
    d.outbounds.forEach(function (r) { if (!r.destination && !r.qty) return; lines.push("  " + (r.destination || "–") + " (Qty " + (r.qty || "–") + ")"); });
    lines.push("");
    lines.push("INBOUND");
    d.inbounds.forEach(function (r) { if (!r.item && !r.qty) return; lines.push("  " + (r.item || "–") + " — " + (r.qty || "–")); });
    lines.push("");
    lines.push("DELIVERIES");
    d.deliveries.forEach(function (r) { if (!r.name && !r.note) return; lines.push("  " + (r.name || "–") + " — " + (r.note || "–")); });
    lines.push("");
    lines.push("PACKAGING PLAN — CASES");
    d.packagingPlan.cases.forEach(function (r) { if (!r.sku && !r.location && !r.status) return; lines.push("  " + (r.sku || "–") + " → " + (r.location || "–") + (r.status ? " [" + r.status + "]" : "")); });
    lines.push("PACKAGING PLAN — KEGS");
    d.packagingPlan.kegs.forEach(function (r) { if (!r.sku && !r.location && !r.status) return; lines.push("  " + (r.sku || "–") + " → " + (r.location || "–") + (r.status ? " [" + r.status + "]" : "")); });
    lines.push("");
    lines.push("");
    lines.push("SAFETY");
    lines.push("  " + (d.safety || "–"));
    lines.push("");
    lines.push("DAILY CHECKS");
    d.checks.forEach(function (c) { if (!c.text) return; lines.push("  - " + c.text); });
    lines.push("");
    lines.push("WHO IS ROSTERED");
    d.roster.forEach(function (r, i) { var t = rosterTime(r, i); if (!t && !r.name) return; lines.push("  " + (t || "–") + " " + (r.name || "–")); });
    if (d.whoOff && d.whoOff.trim()) lines.push("  Absent staff: " + d.whoOff);
    lines.push("");
    lines.push("TOMORROW'S FORECAST");
    lines.push("  Temp " + (d.weather.temp || "–") + " | UV " + (d.weather.uv || "–") + " | Humidity " + (d.weather.humidity || "–") + " | Rain " + (d.weather.rain || "–"));
    return lines.join("\n");
  }

  /* ---------------------------------------------------------
     EMAIL PREVIEW MODAL
  --------------------------------------------------------- */
  var overlay, preview, copyStatus, currentHTML = "", currentPlain = "";

  function openEmailModal() {
    currentHTML = buildEmailHtml();
    currentPlain = buildEmailPlain();
    preview.innerHTML = currentHTML;
    copyStatus.textContent = "";
    overlay.classList.add("open");
    document.body.style.overflow = "hidden";
  }
  function closeEmailModal() {
    overlay.classList.remove("open");
    document.body.style.overflow = "";
  }
  function copyRich() {
    if (navigator.clipboard && window.ClipboardItem) {
      try {
        var blobHtml = new Blob([currentHTML], { type: "text/html" });
        var blobText = new Blob([currentPlain], { type: "text/plain" });
        return navigator.clipboard.write([ new ClipboardItem({ "text/html": blobHtml, "text/plain": blobText }) ]);
      } catch (e) { /* fall through to selection-based copy */ }
    }
    return new Promise(function (resolve, reject) {
      try {
        var range = document.createRange();
        range.selectNodeContents(preview);
        var sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        var ok = document.execCommand("copy");
        sel.removeAllRanges();
        ok ? resolve() : reject();
      } catch (e) { reject(e); }
    });
  }

  /* ---------------------------------------------------------
     UTIL
  --------------------------------------------------------- */
  var toastTimer = null;
  function showToast(msg) {
    var t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 2400);
  }

  /* ---------------------------------------------------------
     INIT
  --------------------------------------------------------- */
  document.addEventListener("DOMContentLoaded", function () {
    try { initApp(); } catch (err) { showFatalError(err); }
  });

  function initApp() {
    // Weather auto-fill is deliberately skipped here (see the pullFromCloud
    // callback below for why) and run once, explicitly, after the initial
    // cloud sync has settled instead.
    loadDay(todayISO(), true);

    document.getElementById("sheetDate").addEventListener("change", function (e) {
      if (App.dirty) saveNow(false);
      loadDay(e.target.value || todayISO());
    });
    document.getElementById("logoutBtn").addEventListener("click", function () {
      if (App.dirty) saveNow(false);
      fetch("/logout", { method: "POST" })
        .then(function () { window.location.href = "/login"; })
        .catch(function () { window.location.href = "/login"; });
    });
    document.getElementById("clearBtn").addEventListener("click", function () {
      var ok = window.confirm("Clear all fields on " + formatPretty(App.date) + "'s sheet?\n\nThis resets wrap-up, AM priorities, additional tasks, lock ups, outbound/inbound, deliveries, packaging plan, checks, roster, safety, and weather for this day. This can't be undone.");
      if (!ok) return;
      App.daily = newDailyState(App.date);
      saveNow(false);
      renderAll();
      showToast("Sheet cleared");
    });
    document.getElementById("printBtn").addEventListener("click", function () { window.print(); });

    overlay = document.getElementById("modalOverlay");
    preview = document.getElementById("emailPreview");
    copyStatus = document.getElementById("copyStatus");

    document.getElementById("copyEmailBtn").addEventListener("click", openEmailModal);
    document.getElementById("modalClose").addEventListener("click", closeEmailModal);
    overlay.addEventListener("click", function (e) { if (e.target === overlay) closeEmailModal(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && overlay.classList.contains("open")) closeEmailModal(); });

    document.getElementById("copyRichBtn").addEventListener("click", function () {
      copyRich().then(function () { copyStatus.textContent = "Copied — paste it into your email."; })
        .catch(function () { copyStatus.textContent = "Couldn't copy automatically — select the preview and copy manually."; });
    });
    document.getElementById("copyPlainBtn").addEventListener("click", function () {
      (navigator.clipboard ? navigator.clipboard.writeText(currentPlain) : Promise.reject())
        .then(function () { copyStatus.textContent = "Plain text copied."; })
        .catch(function () { copyStatus.textContent = "Couldn't copy automatically — select the preview and copy manually."; });
    });
    document.getElementById("downloadImgBtn").addEventListener("click", function () {
      if (!window.html2canvas) { copyStatus.textContent = "Image tool unavailable offline."; return; }
      copyStatus.textContent = "Rendering image…";
      html2canvas(preview, { backgroundColor: "#ffffff", scale: 2 }).then(function (canvas) {
        var link = document.createElement("a");
        link.download = "balter-logistics-handover-" + (App.date || "draft") + ".png";
        link.href = canvas.toDataURL("image/png");
        link.click();
        copyStatus.textContent = "Image downloaded.";
      }).catch(function () { copyStatus.textContent = "Couldn't render image."; });
    });

    window.addEventListener("beforeunload", function () { if (App.dirty) saveNow(false); });

    var syncNowBtn = document.getElementById("syncNowBtn");
    syncNowBtn.addEventListener("click", function () {
      if (App.dirty) saveNow(false);
      syncNowBtn.classList.add("is-spinning");
      setTimeout(function () { syncNowBtn.classList.remove("is-spinning"); }, 650);
      pullFromCloud(false);
    });
    // Coming back to the tab (or clicking into the window) triggers a check.
    // The two events often fire together; pullFromCloud ignores the repeat.
    document.addEventListener("visibilitychange", function () { if (!document.hidden && !App.dirty && !cloudOff()) pullFromCloud(true); });
    window.addEventListener("focus", function () { if (!App.dirty && !cloudOff()) pullFromCloud(true); });

    // Discover whether the Worker has cloud storage attached, then adapt
    // the UI accordingly — cloudState is unknown until this first call
    // resolves.
    //
    // Weather auto-fill is deliberately deferred until AFTER this resolves,
    // rather than firing immediately in loadDay() on page load. Auto-fill
    // ends in its own save (scheduleSave -> pushToCloud) once the weather
    // API responds — and if that save fired before this initial pull had
    // merged in colleagues' real data, it would overwrite their entire
    // saved sheet with the still-blank local placeholder (plus just the
    // weather). Waiting for this pull to settle first — whether it finds
    // real data, finds nothing, or sync isn't configured at all — means
    // App.daily is guaranteed to reflect the authoritative state before
    // anything is allowed to save over it.
    setSyncStatus("checking");
    pullFromCloud(true).then(function () {
      autoFillWeatherIfBlank();
      if (cloudState === "unavailable") {
        syncNowBtn.style.display = "none";
        setSyncStatus("saved");
      } else {
        if (cloudState === "unknown") {
          // The very first read failed for a reason other than "not set up".
          // Say so (the pill's hover text explains) — polling below keeps trying.
          setSyncStatus("error", { detail: "Couldn't reach the sync service just now \u2014 will keep retrying." });
        }
        // Check every 45 seconds, but only while the tab is actually visible:
        // tabs left open all night used to burn through the request allowance.
        App.pollTimer = setInterval(function () { if (!App.dirty && !document.hidden && !cloudOff()) pullFromCloud(true); }, Math.max(15, cloudCfg.pollSeconds || 45) * 1000);
      }
    });
  }

  function showFatalError(err) {
    try { console.error(err); } catch (e) {}
    var box = document.createElement("div");
    box.style.cssText = "max-width:1180px;margin:20px auto;padding:16px 20px;background:#fdeceb;border:1.5px solid #e56659;border-radius:12px;font-family:monospace;font-size:13px;color:#7a221a;white-space:pre-wrap;";
    box.textContent = "Something went wrong loading the sheet:\n\n" + (err && err.message ? err.message : String(err)) +
      "\n\nTry a hard refresh (Ctrl/Cmd+Shift+R). If that doesn't fix it, redeploy the site fresh — this usually means an old cached file is out of sync with a new one.";
    var main = document.getElementById("sheet");
    if (main && main.parentNode) main.parentNode.insertBefore(box, main);
    else document.body.appendChild(box);
  }
})();
