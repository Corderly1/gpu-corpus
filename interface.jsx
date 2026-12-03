import React, {
  useState,
  useMemo,
  useEffect,
  useLayoutEffect,
  useRef,
} from "react";
import { createRoot } from "react-dom/client";
import Sources from "./Sources";
import {
  headingLabel,
  reportLabel,
  orderedReportList,
  rowRef,
  displayLimit,
  exportCSV,
  exportLimits,
} from "./report-utils";

const views = {
  compare: "Compare",
  library: "Report library",
  turnip: "Mesa Turnip",
  sources: "Sources",
};
const types = {
  all: "All",
  features: "Feature bits",
  extensions: "Extensions",
  behavior: "Driver behavior",
};
const format = (n) => n.toLocaleString("en-US");
const unique = (values) =>
  [...new Set(values)].sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true }),
  );
const letter = (i) => (i ? "B" : "A");
const coverage = (reports) =>
  format(reports.length) +
  " reports · " +
  unique(reports.map((r) => r.gpu)).length +
  " GPUs";
const readView = () =>
  Object.hasOwn(views, location.hash.slice(1))
    ? location.hash.slice(1)
    : "compare";

function choose(records, gpu, idA, idB) {
  const pool = orderedReportList(
    records.filter((r) => gpu === "*" || r.gpu === gpu),
  );
  const a = pool.find((r) => r.id === idA) || pool[0];
  const b =
    idB === undefined
      ? Atlas.pairFor(a, pool)
      : pool.find((r) => r.id === idB && r !== a);
  return { gpu, a, b };
}
function readSelection(records) {
  const q = new URLSearchParams(location.search);
  const a =
    records.find((r) => r.id === q.get("a")) ||
    records.find((r) => r.id === "gpuinfo-36037") ||
    records[0];
  const b = records.find((r) => r.id === q.get("b"));
  return choose(
    records,
    b && b.gpu !== a.gpu ? "*" : a.gpu,
    a.id,
    q.get("b") === "single"
      ? ""
      : (b?.id ?? (a.id === "gpuinfo-36037" ? "gpuinfo-21536" : undefined)),
  );
}
function ReportLink({ report }) {
  return report.source ? (
    <a href={report.source}>Device report</a>
  ) : (
    <span>Local JSON</span>
  );
}
function ReportSelector({ index, report, pool, onChange }) {
  const id = index ? "second" : "first";
  return (
    <div className={"report-card slot-" + letter(index)}>
      <label className="card-head" htmlFor={id}>
        <span className={"letter " + (index ? "blue" : "")}>
          {letter(index)}
        </span>
        {index ? "Comparison report" : "Primary report"}
      </label>
      <select
        id={id}
        value={report?.id || ""}
        onChange={(e) => onChange(e.target.value)}
        disabled={!pool.length}
      >
        {!!index && <option value="">Single report</option>}
        {pool.map((r) => (
          <option key={r.id} value={r.id}>
            {reportLabel(r)}
          </option>
        ))}
      </select>
      <div className="card-meta">
        {report ? (
          <>
            <strong>{report.model}</strong>
            <span>
              {[
                report.modelCode !== report.model && report.modelCode,
                "Vulkan " + report.api,
                report.os,
                report.date,
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
            <ReportLink report={report} />
          </>
        ) : (
          "Select a second report to compare."
        )}
      </div>
    </div>
  );
}
function HardwareNotes({ reports }) {
  return unique(reports.map((r) => r.modelCode).filter(Boolean)).map((code) => {
    const note = DEVICE_NOTES[code],
      varies = reports.some((r) => r.modelCode === code && r.modelGpuVaries);
    if (!note && !varies) return null;
    return (
      <details key={code} className="model-note">
        <summary>Model details · {code}</summary>
        {varies && <p>Reported GPUs vary for this model.</p>}
        {note && (
          <>
            <div className="spec-line">
              <span>
                {[note.market, note.soc, note.ram, note.storage]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
              <a href={note.source}>Hardware specs</a>
              {note.sources
                ?.filter((s) => s.url && s.url !== note.source)
                .map((s) => (
                  <a href={s.url} key={s.url}>
                    {s.label || "Additional source"}
                  </a>
                ))}
            </div>
            <p>{note.note}</p>
          </>
        )}
      </details>
    );
  });
}
function Paged({ items, size = 16, children, id }) {
  const [page, setPage] = useState(0);
  const last = Math.max(0, Math.ceil(items.length / size) - 1),
    current = Math.min(page, last),
    start = current * size;
  return (
    <>
      {children(items.slice(start, start + size))}
      <div className="pages" id={id}>
        <span role="status">
          {items.length
            ? start +
              1 +
              "–" +
              Math.min(start + size, items.length) +
              " of " +
              format(items.length)
            : "0 results"}
        </span>
        <div className="page-actions">
          {["Previous", "Next"].map((label, i) => (
            <button
              className="page-button"
              key={label}
              disabled={i ? current === last : !current}
              onClick={() => setPage(current + (i ? 1 : -1))}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
function Evidence({ row, reports, onClose }) {
  const dialog = useRef(null);
  useLayoutEffect(() => {
    const el = dialog.current;
    el.showModal();
    return () => el.close();
  }, []);
  const limit = row.type === "limits",
    meta = rowRef(row);
  return (
    <dialog
      ref={dialog}
      id="evidence"
      aria-labelledby="evidence-title"
      onClose={onClose}
      onClick={(e) => {
        const el = e.currentTarget,
          b = el.getBoundingClientRect();
        if (
          e.target === el &&
          (e.clientX < b.left ||
            e.clientX > b.right ||
            e.clientY < b.top ||
            e.clientY > b.bottom)
        )
          el.close();
      }}
    >
      <div className="dialog-top">
        <span>Sources</span>
        <button
          id="close-evidence"
          className="close"
          aria-label="Close sources"
          onClick={() => dialog.current.close()}
        >
          ×
        </button>
      </div>
      <div id="evidence-body">
        <h2 id="evidence-title">{row.title}</h2>
        <code>{row.key}</code>
        <ul>
          {reports.map((r, i) => {
            const result = limit ? null : Atlas.assess(r, row);
            return (
              <li key={r.id}>
                <strong>
                  {letter(i)} · {r.model} · {headingLabel(r)}
                </strong>
                <div>
                  {limit
                    ? displayLimit(r.limits?.[row.key])
                    : [
                        result.label,
                        row.type === "behavior"
                          ? "No device test."
                          : result.reference && result.basis,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                </div>
                <ReportLink report={r} />
                {result?.reference && (
                  <>
                    {" "}
                    · <a href={result.reference}>Vulkan rule</a>
                  </>
                )}
              </li>
            );
          })}
        </ul>
        {(limit || meta?.spec) && (
          <>
            <h3>Definition</h3>
            {limit ? (
              <a
                href={
                  "https://docs.vulkan.org/spec/latest/chapters/limits.html#limits-" +
                  row.key
                }
              >
                Khronos device limits
              </a>
            ) : (
              <p>
                <a href={meta.spec}>Khronos specification</a>
                {meta.structure && " · " + meta.structure}
                {meta.promotedTo &&
                  " · Promoted to " +
                    meta.promotedTo
                      .replace("VK_VERSION_", "Vulkan ")
                      .replaceAll("_", ".")}
              </p>
            )}
          </>
        )}
        {row.type === "extensions" && meta?.number && (
          <section className="registry-info">
            <h3>Registry details</h3>
            <p>
              Extension #{meta.number}
              {meta.revision && " · Specification revision " + meta.revision}
            </p>
            {meta.commands?.length > 0 && (
              <details>
                <summary>Commands ({meta.commands.length})</summary>
                <ul>
                  {meta.commands.map((command) => (
                    <li key={command}>
                      <a
                        href={
                          "https://docs.vulkan.org/refpages/latest/refpages/source/" +
                          command +
                          ".html"
                        }
                      >
                        <code>{command}</code>
                      </a>
                    </li>
                  ))}
                </ul>
              </details>
            )}
            <a href={GPU_REFERENCES.registry}>Khronos registry snapshot</a>
          </section>
        )}
        {meta?.mesa && (
          <>
            <h3>Turnip source</h3>
            <ul>
              {Object.entries(
                meta.mesaVersions || { [meta.mesa.version]: meta.mesa },
              ).map(([v, s]) => (
                <li key={v}>
                  <a href={s.url}>
                    Mesa {v} · line {s.line}
                  </a>
                  . {s.condition}
                </li>
              ))}
            </ul>
            <p>Results vary by hardware and driver build.</p>
          </>
        )}
      </div>
    </dialog>
  );
}
function Requirements({ reports }) {
  function grades(test) {
    return reports.map((r, i) => letter(i) + " " + test(r)).join(" · ");
  }
  function grade(value, min, sku = false) {
    const v = value == null ? null : Atlas.meets(value, min);
    return v === null
      ? "unknown"
      : (sku ? "listed SKU " : "") + (v ? "meets minimum" : "below minimum");
  }
  return (
    <>
      <p className="panel-note">
        Published minimums. Game performance requires testing.
      </p>
      {GPU_REFERENCES.requirements.map((rule) => {
        const ram = { Eden: 8, Azahar: 2 }[rule.name];
        return (
          <article key={rule.name} className="require-card">
            <h2>{rule.name}</h2>
            <ul>
              {rule.checks.map((c) => (
                <li key={c.label}>
                  {c.label} {c.minimum} or later ·{" "}
                  {grades((r) => grade(r[c.field], c.minimum))}
                </li>
              ))}
              {ram && (
                <li>
                  Published configuration RAM ≥ {ram} GB ·{" "}
                  {grades((r) =>
                    grade(DEVICE_NOTES[r.modelCode]?.ram, String(ram), true),
                  )}
                </li>
              )}
              {rule.name === "Kenji-NX" && (
                <li>
                  Swapchain extension ·{" "}
                  {grades((r) =>
                    Atlas.assess(r, {
                      type: "extensions",
                      key: "VK_KHR_swapchain",
                    }).label.toLowerCase(),
                  )}
                </li>
              )}
            </ul>
            <p>{rule.notes}</p>
            <a href={rule.source}>Published requirements</a>
            {rule.additionalSources?.map((s) => (
              <React.Fragment key={s.url}>
                {" "}
                · <a href={s.url}>{s.label}</a>
              </React.Fragment>
            ))}
          </article>
        );
      })}
    </>
  );
}
function Results({ limit = false, records, reports, onEvidence }) {
  const [query, setQuery] = useState(""),
    [type, setType] = useState("all"),
    [filter, setFilter] = useState("all");
  const input = useRef(null),
    paired = reports.length === 2;
  const all = useMemo(
    () =>
      limit
        ? unique(records.flatMap((r) => Object.keys(r.limits || {}))).map(
            (key) => ({
              key,
              type: "limits",
              title: Atlas.title(key, "limits"),
            }),
          )
        : Atlas.capabilities(records),
    [limit, records],
  );
  useEffect(() => {
    if (!paired && ["both", "different"].includes(filter)) setFilter("all");
  }, [paired, filter]);
  const [first, second] = reports;
  const differenceCount = useMemo(() => {
    if (!second || limit) return 0;
    return all.filter(
      (row) =>
        Atlas.assess(first, row).value !== Atlas.assess(second, row).value,
    ).length;
  }, [first, second, limit, all]);
  const words = Atlas.terms(query);
  const items = all.filter((row) => {
    if (
      (type !== "all" && type !== row.type) ||
      !Atlas.matches(row.key + " " + row.title, words)
    )
      return false;
    if (filter === "all") return true;
    if (limit)
      return (
        !paired ||
        JSON.stringify(reports[0].limits?.[row.key]) !==
          JSON.stringify(reports[1].limits?.[row.key])
      );
    const values = reports.map((r) => Atlas.assess(r, row));
    if (filter === "derived") return values.some((v) => v.reference);
    if (filter === "unknown") return values.some((v) => v.value === null);
    if (!paired) return true;
    return filter === "both"
      ? values.every((v) => v.value === true)
      : values[0].value !== values[1].value;
  });
  function clear() {
    setQuery("");
    setFilter("all");
    setType("all");
    input.current.focus();
  }
  const kind = limit ? "limits" : "matrix";
  return (
    <>
      {!limit && paired && (
        <div className="comparison-insight">
          <span>
            <strong>{format(differenceCount)}</strong> of {format(all.length)}{" "}
            capabilities have different results.
          </span>
          <meter
            className="difference-meter"
            min={0}
            max={all.length || 1}
            value={differenceCount}
            aria-label="Capabilities with different results"
          />
          <button
            className="link-button"
            onClick={() => {
              setQuery("");
              setType("all");
              setFilter("different");
              input.current.focus();
            }}
          >
            Show differences
          </button>
        </div>
      )}
      <div className="searchbar">
        <label className="search">
          <i aria-hidden="true" />
          <input
            ref={input}
            id={limit ? "limit-search" : "feature-search"}
            type="search"
            aria-label={limit ? "Search limits" : "Search capabilities"}
            placeholder={limit ? "Find a device limit" : "Find a capability"}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <button
          className="outline"
          id={limit ? "export-limits" : "export"}
          onClick={() =>
            limit
              ? exportLimits(
                  reports,
                  items.map((r) => r.key),
                )
              : exportCSV(reports, items)
          }
        >
          Export CSV
        </button>
      </div>
      {limit ? (
        <div className="limit-row">
          <label>
            <input
              id="limit-different"
              type="checkbox"
              checked={paired && filter === "different"}
              disabled={!paired}
              onChange={(e) =>
                setFilter(e.target.checked ? "different" : "all")
              }
            />{" "}
            Differences only
          </label>
        </div>
      ) : (
        <div className="filters">
          <div className="chips" role="group" aria-label="Capability type">
            {Object.entries(types).map(([key, label]) => (
              <button
                key={key}
                className={"chip " + (type === key ? "active" : "")}
                aria-pressed={type === key}
                onClick={() => setType(key)}
              >
                {label}
              </button>
            ))}
          </div>
          <select
            id="states"
            aria-label="Filter results"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            {Object.entries({
              all: "All results",
              different: "Differences",
              both: "Both supported",
              derived: "Vulkan rules",
              unknown: "Unknown or untested",
            }).map(([k, v]) => (
              <option
                key={k}
                value={k}
                disabled={!paired && ["both", "different"].includes(k)}
              >
                {v}
              </option>
            ))}
          </select>
        </div>
      )}
      <Paged
        id={kind + "-pages"}
        items={items}
        key={JSON.stringify([query, type, filter, ...reports.map((r) => r.id)])}
      >
        {(rows) => (
          <div className="table-scroll">
            <table
              className="matrix"
              aria-label={limit ? "Device limits" : "Driver capabilities"}
            >
              <thead>
                <tr>
                  <th>{limit ? "Device limit" : "Capability"}</th>
                  {reports.map((r, i) => (
                    <th key={r.id}>
                      <span className={"letter " + (i ? "blue" : "")}>
                        {letter(i)}
                      </span>
                      <span className="column-driver">{headingLabel(r)}</span>
                    </th>
                  ))}
                  <th>Sources</th>
                </tr>
              </thead>
              <tbody id={kind + "-body"}>
                {rows.map((row) => (
                  <tr key={row.type + row.key}>
                    <th scope="row">
                      <span className="row-title">{row.title}</span>
                      <span className="tech">{row.key}</span>
                    </th>
                    {reports.map((r) => {
                      if (limit)
                        return (
                          <td key={r.id}>
                            <code>{displayLimit(r.limits?.[row.key])}</code>
                          </td>
                        );
                      const v = Atlas.assess(r, row),
                        tone = v.reference
                          ? "derived"
                          : v.value === null
                            ? "unknown"
                            : v.value
                              ? "positive"
                              : "negative";
                      return (
                        <td key={r.id}>
                          <span
                            className={"status " + tone}
                            title={v.reference ? v.basis : undefined}
                          >
                            {v.label}
                          </span>
                        </td>
                      );
                    })}
                    <td>
                      <button
                        className="evidence-button"
                        aria-label={"Sources for " + row.title}
                        onClick={() => onEvidence(row)}
                      >
                        Sources
                      </button>
                    </td>
                  </tr>
                ))}
                {!rows.length && (
                  <tr>
                    <td colSpan={reports.length + 2} className="empty">
                      <p>No matching {limit ? "limits" : "capabilities"}.</p>
                      <button className="link-button" onClick={clear}>
                        Clear filters
                      </button>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Paged>
    </>
  );
}
function ImportReport({ onImport }) {
  const [open, setOpen] = useState(false),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const input = useRef(null);
  useEffect(() => {
    if (open) input.current.focus();
  }, [open]);
  async function read(e) {
    const file = e.target.files[0];
    if (!file) return;
    setBusy(true);
    setMessage("Reading capture…");
    try {
      if (file.size > 4 * 1024 * 1024)
        throw Error("Choose a converted JSON smaller than 4 MB.");
      const report = Atlas.validateImport(JSON.parse(await file.text()));
      onImport(report);
      setOpen(false);
      setMessage("");
    } catch (error) {
      setMessage(
        "Import failed. " +
          (error instanceof SyntaxError
            ? "Choose a converted JSON report."
            : error.message),
      );
    } finally {
      setBusy(false);
      input.current.value = "";
    }
  }
  return (
    <>
      <button
        className="solid-button"
        id="open-import"
        aria-expanded={open}
        aria-controls="import-box"
        onClick={() => setOpen(!open)}
      >
        Import report
      </button>
      <section className="import-box" id="import-box" hidden={!open}>
        <h2>Import a capture</h2>
        <p>Choose a GPU corpus JSON report up to 4 MB.</p>
        <label className="file-label">
          Choose JSON
          <input
            ref={input}
            disabled={busy}
            id="import"
            type="file"
            accept=".json,application/json"
            onChange={read}
          />
        </label>
        <p role="status">{message}</p>
      </section>
    </>
  );
}
function Library({ kind, records, openReport, onImport }) {
  const mesa = kind === "turnip";
  const searchInput = useRef(null);
  const [query, setQuery] = useState(""),
    [family, setFamily] = useState(""),
    [paired, setPaired] = useState(false);
  const pool = useMemo(
    () => orderedReportList(mesa ? records.filter(Atlas.isTurnip) : records),
    [records, mesa],
  );
  const words = Atlas.terms(query);
  const items = pool.filter((r) => {
    if (family && r.driverFamily !== family) return false;
    if (paired) {
      const peer = Atlas.pairFor(r, records);
      if (!peer || Atlas.isTurnip(peer)) return false;
    }
    return Atlas.matches(
      [
        r.model,
        r.modelCode,
        r.gpu,
        r.driver,
        r.driverFamily,
        r.driverInfo,
        r.os,
        r.date,
        r.id,
      ].join(" "),
      words,
    );
  });
  return (
    <>
      <header className={mesa ? "turnip-head" : "page-head"}>
        <div>
          <h1 tabIndex="-1">{views[kind]}</h1>
          <p>
            {mesa ? "Open-source Vulkan for Adreno GPUs. " : ""}
            {coverage(pool)}
          </p>
        </div>
        {mesa ? (
          <div className="board-photo" aria-hidden="true" />
        ) : (
          <ImportReport onImport={onImport} />
        )}
      </header>
      <div className="browse-panel">
        <div className="browse-filters">
          <label className="search">
            <i aria-hidden="true" />
            <input
              type="search"
              ref={searchInput}
              id={kind + "-search"}
              aria-label={"Search " + views[kind]}
              value={query}
              placeholder="Search devices or drivers"
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          {mesa ? (
            <label>
              <input
                id="turnip-paired"
                type="checkbox"
                checked={paired}
                onChange={(e) => setPaired(e.target.checked)}
              />{" "}
              With a non-Turnip comparison
            </label>
          ) : (
            <label className="inline-label">
              Driver family
              <select
                id="family"
                value={family}
                onChange={(e) => setFamily(e.target.value)}
              >
                <option value="">All families</option>
                {unique(records.map((r) => r.driverFamily)).map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            </label>
          )}
        </div>
        <Paged
          items={items}
          size={mesa ? 12 : 18}
          id={kind + "-pages"}
          key={JSON.stringify([query, family, paired])}
        >
          {(rows) =>
            rows.length ? (
              <div className="table-scroll">
                <table className="list-table" aria-label={views[kind]}>
                  <thead>
                    <tr>
                      {["Device", "GPU", "Driver", "Device API", "Report"].map(
                        (h) => (
                          <th key={h}>{h}</th>
                        ),
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.id}>
                        <th scope="row">
                          <strong>{r.model}</strong>
                          <span className="tech">{r.modelCode || "Local"}</span>
                        </th>
                        <td>{r.gpu}</td>
                        <td>
                          {headingLabel(r)}
                          <span className="tech">{r.driverInfo || r.os}</span>
                        </td>
                        <td>{r.api}</td>
                        <td>
                          <div className="row-actions">
                            <button
                              className="link-button"
                              aria-label={"Compare " + reportLabel(r)}
                              onClick={() => openReport(r)}
                            >
                              Compare
                            </button>
                            {r.source && (
                              <a href={r.source}>
                                {r.id.replace(/^gpuinfo-/, "Report #")}
                              </a>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty">
                <p>
                  No reports match {query ? "“" + query + "”" : "these filters"}
                  .
                </p>
                <button
                  className="link-button"
                  onClick={() => {
                    setQuery("");
                    setFamily("");
                    setPaired(false);
                    searchInput.current.focus();
                  }}
                >
                  Clear filters
                </button>
              </div>
            )
          }
        </Paged>
      </div>
      {mesa && (
        <details className="extra-block">
          <summary>Turnip source &amp; builds</summary>
          {GPU_REFERENCES.driverResources.map((s) => (
            <p key={s.url}>
              <a href={s.url}>{s.label}</a>
            </p>
          ))}
        </details>
      )}
    </>
  );
}
const savedPairsKey = "gpu-corpus.saved-pairs.v1";
function readPairs() {
  const data = JSON.parse(localStorage.getItem(savedPairsKey) || "[]");
  if (!Array.isArray(data)) return [];
  return data.filter(
    (p) =>
      Array.isArray(p) &&
      p.length === 2 &&
      p.every((id) => typeof id === "string"),
  );
}
function SavedPairs({ a, b, records, onOpen }) {
  const [pairs, setPairs] = useState(() => {
    try {
      return readPairs();
    } catch {
      return [];
    }
  });
  const [message, setMessage] = useState("");
  const index = useMemo(
    () => new Map(records.map((r) => [r.id, r])),
    [records],
  );
  useEffect(() => {
    const sync = (e) => {
      if (e.key === savedPairsKey || e.key === null) {
        try {
          setPairs(readPairs());
        } catch {
          setMessage("Saved comparisons could not be loaded.");
        }
      }
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  function update(pair, remove) {
    try {
      const next = readPairs().filter(
        ([x, y]) => x !== pair[0] || y !== pair[1],
      );
      if (!remove) next.unshift(pair);
      localStorage.setItem(savedPairsKey, JSON.stringify(next));
      setPairs(next);
      setMessage(
        remove ? "Comparison removed." : "Comparison saved in this browser.",
      );
    } catch {
      setMessage("This browser could not save the change.");
    }
  }
  const canSave = b && !a.local && !b.local;
  const saved = pairs.some(([x, y]) => x === a.id && y === b?.id);
  return (
    <details className="saved-pairs">
      <summary>Saved comparisons</summary>
      {canSave ? (
        <button
          className="outline"
          disabled={saved}
          onClick={() => update([a.id, b.id], false)}
        >
          {saved ? "Current pair saved" : "Save current pair"}
        </button>
      ) : (
        <p>Select two catalog reports to save a comparison.</p>
      )}
      <ul>
        {pairs
          .filter((p) => p.every((id) => index.has(id)))
          .map(([x, y]) => (
            <li key={JSON.stringify([x, y])}>
              <button
                className="link-button"
                onClick={() => onOpen(index.get(x), index.get(y))}
              >
                {reportLabel(index.get(x))} / {reportLabel(index.get(y))}
              </button>
              <button className="outline" onClick={() => update([x, y], true)}>
                Remove
              </button>
            </li>
          ))}
      </ul>
      <small role="status">{message}</small>
    </details>
  );
}
function App() {
  const [records, setRecords] = useState(GPU_REPORTS),
    [selection, setSelection] = useState(() => readSelection(GPU_REPORTS));
  const [view, setView] = useState(readView),
    [pane, setPane] = useState("matrix"),
    [evidence, setEvidence] = useState(null),
    [message, setMessage] = useState("");
  const { a, b, gpu } = selection,
    reports = b ? [a, b] : [a];
  const pool = useMemo(
    () =>
      orderedReportList(records.filter((r) => gpu === "*" || r.gpu === gpu)),
    [gpu, records],
  );
  const names = useMemo(() => unique(records.map((r) => r.gpu)), [records]);
  const main = useRef(null),
    focusTarget = useRef(null);
  const [open, setOpen] = useState(
    () => !matchMedia("(max-width:800px)").matches,
  );
  useEffect(() => {
    const media = matchMedia("(max-width:800px)");
    const change = () => setOpen(!media.matches);
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);
  useEffect(() => {
    function restore() {
      focusTarget.current = "h1";
      setView(readView());
      if (new URLSearchParams(location.search).has("a"))
        setSelection(readSelection(records));
    }
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [records]);
  useEffect(() => {
    if (location.protocol === "file:") return;
    const url = new URL(location.href);
    if (a.local || b?.local) {
      url.searchParams.delete("a");
      url.searchParams.delete("b");
    } else {
      url.searchParams.set("a", a.id);
      url.searchParams.set("b", b?.id || "single");
    }
    history.replaceState(null, "", url);
  }, [a, b]);
  useLayoutEffect(() => {
    document.title =
      "GPU corpus · " +
      (view === "compare" ? "Compare Vulkan drivers" : views[view]);
    if (focusTarget.current) {
      main.current
        .querySelector("#" + view + " " + focusTarget.current)
        ?.focus();
      focusTarget.current = null;
    }
  }, [view, selection]);
  function navigate(next, target = "h1") {
    if (location.hash !== "#" + next) history.pushState(null, "", "#" + next);
    if (next === view)
      main.current.querySelector("#" + next + " " + target)?.focus();
    else focusTarget.current = target;
    setView(next);
  }
  function select(gpu, first, second) {
    setMessage("");
    setSelection(choose(records, gpu, first, second));
  }
  function openReport(r, list = records) {
    setSelection(choose(list, r.gpu, r.id));
    setOpen(true);
    setPane("matrix");
    setMessage("");
    navigate("compare", "#first");
  }
  function addReport(report) {
    const r = { ...report, id: "import-" + crypto.randomUUID(), local: true };
    const list = [...records, r];
    setRecords(list);
    openReport(r, list);
    setMessage("Imported " + r.model + " for this tab.");
  }
  function navClick(e, key) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(key);
  }
  return (
    <>
      <a
        className="skip"
        href="#content"
        onClick={(e) => {
          e.preventDefault();
          main.current.querySelector("#" + view + " h1").focus();
        }}
      >
        Skip to content
      </a>
      <header className="mast">
        <div className="frame top">
          <a
            className="brand"
            href="#compare"
            onClick={(e) => navClick(e, "compare")}
          >
            <span className="logomark" aria-hidden="true" />
            GPU corpus
          </a>
          <nav aria-label="Primary">
            {Object.entries(views).map(([key, label]) => (
              <a
                key={key}
                href={"#" + key}
                data-view={key}
                className={key === view ? "selected" : ""}
                aria-current={key === view ? "page" : undefined}
                onClick={(e) => navClick(e, key)}
              >
                {label}
              </a>
            ))}
          </nav>
        </div>
      </header>
      <main id="content" className="frame" ref={main}>
        <section id="compare" hidden={view !== "compare"}>
          <header className="overview">
            <div>
              <h1 tabIndex="-1">Compare drivers</h1>
              <p>Vulkan features and limits on Samsung Galaxy devices.</p>
              <dl className="coverage">
                <div>
                  <dt>Device reports</dt>
                  <dd>{format(records.length)}</dd>
                </div>
                <div>
                  <dt>GPUs</dt>
                  <dd>{names.length}</dd>
                </div>
              </dl>
            </div>
            <a
              className="board-link"
              href="#turnip"
              onClick={(e) => navClick(e, "turnip")}
            >
              <span>Mesa Turnip reports</span>
            </a>
          </header>
          <div className="comparison-layout">
            <details
              className="setup"
              id="config-panel"
              open={open}
              onToggle={(e) => setOpen(e.currentTarget.open)}
            >
              <summary>
                <span className="setup-title">Report selection</span>
                <span className="selection-summary">
                  {open ? a.gpu : reports.map(headingLabel).join(" / ")}
                </span>
              </summary>
              <div className="selection-grid">
                <label className="gpu-field">
                  Graphics processor
                  <select
                    id="gpu"
                    value={gpu}
                    onChange={(e) => select(e.target.value)}
                  >
                    <option value="*">All GPUs</option>
                    {names.map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                </label>
                <ReportSelector
                  index={0}
                  report={a}
                  pool={pool}
                  onChange={(id) =>
                    select(gpu, id, b?.id !== id ? b?.id : undefined)
                  }
                />
                <ReportSelector
                  index={1}
                  report={b}
                  pool={pool.filter((r) => r !== a)}
                  onChange={(id) => select(gpu, a.id, id)}
                />
                <button
                  className="swap"
                  id="swap"
                  disabled={!b}
                  onClick={() => select(gpu, b.id, a.id)}
                >
                  Swap reports
                </button>
              </div>
              <HardwareNotes reports={reports} />
              <SavedPairs
                a={a}
                b={b}
                records={records}
                onOpen={(first, second) => {
                  select(
                    first.gpu === second.gpu ? first.gpu : "*",
                    first.id,
                    second.id,
                  );
                  setPane("matrix");
                }}
              />
            </details>
            <div className="workspace" id="results">
              <div
                className="work-nav"
                role="group"
                aria-label="Comparison tools"
              >
                {Object.entries({
                  matrix: "Capabilities",
                  limits: "Limits",
                  requirements: "Emulator requirements",
                }).map(([key, label]) => (
                  <button
                    key={key}
                    id={"show-" + key}
                    className={"sub " + (key === pane ? "active" : "")}
                    aria-pressed={key === pane}
                    aria-controls={key + "-pane"}
                    onClick={() => setPane(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <p role="status" className="import-status">
                {message}
              </p>
              {["matrix", "limits"].map((key) => (
                <div key={key} id={key + "-pane"} hidden={pane !== key}>
                  <Results
                    records={records}
                    reports={reports}
                    limit={key === "limits"}
                    onEvidence={setEvidence}
                  />
                </div>
              ))}
              <div id="requirements-pane" hidden={pane !== "requirements"}>
                <Requirements reports={reports} />
              </div>
            </div>
          </div>
        </section>
        {["library", "turnip"].map((kind) => (
          <section key={kind} id={kind} hidden={view !== kind}>
            <Library
              kind={kind}
              records={records}
              openReport={openReport}
              onImport={addReport}
            />
          </section>
        ))}
        <Sources active={view === "sources"} />
      </main>
      {evidence && (
        <Evidence
          row={evidence}
          reports={reports}
          onClose={() => setEvidence(null)}
        />
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
