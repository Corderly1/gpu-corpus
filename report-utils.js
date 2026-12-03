function headingLabel(r) {
  return [r.driverFamily, r.driver].filter(Boolean).join(" ");
}
function reportLabel(r) {
  const id = r.id.replace(/^gpuinfo-/, "#");
  return [headingLabel(r), r.model, r.modelCode !== r.model && r.modelCode, id]
    .filter(Boolean)
    .join(" · ");
}
function orderedReportList(rows) {
  return [...rows].sort(
    (a, b) =>
      (b.date || "").localeCompare(a.date || "") ||
      a.model.localeCompare(b.model),
  );
}
function rowRef(row) {
  const catalog = GPU_REFERENCES[row.type],
    member = row.key.split(".").at(-1);
  return catalog?.[row.key] || catalog?.[member];
}
function displayLimit(value) {
  if (value == null) return "Unknown";
  if (Array.isArray(value)) return "[" + value.join(", ") + "]";
  return String(value);
}
function exportCSV(chosen, visibleRows) {
  const lines = [
    [
      "Type",
      "Field",
      "Primary device",
      "Primary driver",
      "Primary value",
      "Primary source",
      "Primary source basis",
      "Primary rule URL",
      "Comparison device",
      "Comparison driver",
      "Comparison value",
      "Comparison source",
      "Comparison source basis",
      "Comparison rule URL",
      "Specification",
    ],
  ];
  for (const row of visibleRows) {
    const line = [row.type, row.key];
    for (let i = 0; i < 2; i++) {
      const r = chosen[i];
      const result = r && Atlas.assess(r, row);
      line.push(
        ...(r
          ? [
              r.model,
              headingLabel(r),
              result.label,
              r.source || "Local JSON",
              result.basis,
              result.reference || "",
            ]
          : ["", "", "", "", "", ""]),
      );
    }
    line.push(rowRef(row)?.spec || "");
    lines.push(line);
  }
  downloadCSV(lines, "galaxy-gpu-comparison.csv");
}
function downloadCSV(lines, filename) {
  const quote = (value) => {
    const s = String(value);
    return '"' + (/^[=+@-]/.test(s) ? "'" : "") + s.replaceAll('"', '""') + '"';
  };
  const url = URL.createObjectURL(
    new Blob([lines.map((line) => line.map(quote).join(",")).join("\r\n")], {
      type: "text/csv;charset=utf-8",
    }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function exportLimits(chosen, visibleLimits) {
  const lines = [
    [
      "Limit",
      "Primary device",
      "Primary driver",
      "Primary value",
      "Primary source",
      "Comparison device",
      "Comparison driver",
      "Comparison value",
      "Comparison source",
    ],
  ];
  for (const key of visibleLimits) {
    const line = [key];
    for (let i = 0; i < 2; i++) {
      const r = chosen[i];
      line.push(
        ...(r
          ? [
              r.model,
              headingLabel(r),
              displayLimit(r.limits?.[key]),
              r.source || "Local JSON",
            ]
          : ["", "", "", ""]),
      );
    }
    lines.push(line);
  }
  downloadCSV(lines, "galaxy-gpu-device-limits.csv");
}

export {
  headingLabel,
  reportLabel,
  orderedReportList,
  rowRef,
  displayLimit,
  exportCSV,
  exportLimits,
};
