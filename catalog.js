"use strict";
const Atlas = (() => {
  const names = {
    shaderInt8: "8-bit integer arithmetic",
    shaderFloat16: "16-bit floating-point arithmetic",
    shaderInt16: "16-bit integer arithmetic",
    storageBuffer8BitAccess: "8-bit storage buffer access",
    storageBuffer16BitAccess: "16-bit storage buffer access",
    runtimeDescriptorArray: "Runtime descriptor arrays",
    descriptorBindingPartiallyBound: "Partially bound descriptors",
    bufferDeviceAddress: "Buffer device address",
    synchronization2: "Synchronization 2",
    dynamicRendering: "Dynamic rendering",
    timelineSemaphore: "Timeline semaphores",
    samplerAnisotropy: "Anisotropic filtering",
    textureCompressionASTC_LDR: "ASTC LDR texture compression",
    shaderInt64: "64-bit integer arithmetic",
    geometryShader: "Geometry shaders",
    tessellationShader: "Tessellation shaders",
    descriptorAliasing: "Descriptor aliasing",
    rayTracingPipeline: "Ray tracing pipelines",
    meshShader: "Mesh shaders",
  };
  const priority = Object.keys(names);
  function title(key, type) {
    if (names[key]) return names[key];
    const simple = key.split(".").at(-1);
    const words = (
      type === "extensions" ? simple.replace(/^VK_[A-Z0-9]+_/, "") : simple
    )
      .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
      .replace(/([A-Z])([A-Z][a-z])/g, "$1 $2")
      .replace(/_/g, " ");
    return words.charAt(0).toUpperCase() + words.slice(1);
  }
  function capabilities(reports) {
    const rows = [];
    for (const type of ["features", "extensions"]) {
      const keys = new Set();
      for (const record of reports)
        for (const key of Object.keys(record[type])) keys.add(key);
      for (const key of keys) rows.push({ type, key, title: title(key, type) });
    }
    rows.push({
      type: "behavior",
      key: "descriptorAliasing",
      title: names.descriptorAliasing,
    });
    const rank = (row) => {
      const pos = priority.indexOf(row.key);
      return pos < 0 ? (row.type === "extensions" ? 2000 : 1000) : pos;
    };
    return rows.sort((a, b) => rank(a) - rank(b) || a.key.localeCompare(b.key));
  }
  function measured(record, row) {
    if (row.type === "behavior") return null;
    const values = record[row.type];
    if (Object.hasOwn(values, row.key) && typeof values[row.key] === "boolean")
      return values[row.key];
    if (
      row.type === "extensions" &&
      record.extensionsComplete &&
      !Object.hasOwn(values, row.key)
    )
      return false;
    return null;
  }
  const spec = "https://docs.vulkan.org/spec/latest/chapters/features.html#features-requirements";
  const evidenceByCapture = new WeakMap();
  function captureEvidence(record) {
    if (!evidenceByCapture.has(record)) {
      const scoped = new Set(), observedPaths = new Set();
      for (const [field, val] of Object.entries(record.features)) {
        if (typeof val === "boolean" && field.includes("."))
          scoped.add(field.slice(field.lastIndexOf(".") + 1));
        const path = GPU_REFERENCES.capabilityRules[field]?.path;
        if (val === true && path) observedPaths.add(path.extension);
      }
      evidenceByCapture.set(record, { scoped, observedPaths });
    }
    return evidenceByCapture.get(record);
  }
  function assess(record, row) {
    const value = measured(record, row);
    if (value !== null) {
      const label = row.type === "extensions"
        ? (value ? "Listed" : "Absent")
        : (value ? "Supported" : "Unsupported");
      return { value, label, basis: "Device report" };
    }
    const open = { value: null, label: "Unknown", basis: "No determination" };
    if (row.type === "behavior") return { ...open, label: "Untested" };
    const rule = GPU_REFERENCES.capabilityRules[row.key];
    if (row.type !== "features" || !rule || captureEvidence(record).scoped.has(row.key))
      return open;
    if (record.local) return open;
    const version = /^1\.([0-4])(?:\.\d+)?$/.exec(record.api);
    const minor = version ? Number(version[1]) : null;
    const requiredByCore = rule.core && minor !== null && minor >= Number(rule.core.split(".")[1]);
    const requiredByExtension = rule.extension && record.extensions[rule.extension] === true;
    if (requiredByCore || requiredByExtension) {
      const basis = requiredByCore
        ? "The reported Vulkan " + record.api + " meets the Vulkan " + rule.core + " requirement."
        : "The driver lists " + rule.extension + ", which requires this feature.";
      return { value: true, label: "Required by spec", basis, reference: spec };
    }
    if ((row.key === "shaderInt8" || row.key === "shaderFloat16") &&
        record.extensions.VK_KHR_shader_float16_int8 === true) {
      const other = row.key === "shaderInt8" ? "shaderFloat16" : "shaderInt8";
      if (record.features[other] === false) {
        const basis = "VK_KHR_shader_float16_int8 requires at least one of the two arithmetic features. This capture explicitly reports " + other + " as false.";
        return { value: true, label: "Required by spec", basis, reference: spec };
      }
    }
    const path = rule.path;
    if (path && minor !== null && record.extensionsComplete &&
        !captureEvidence(record).observedPaths.has(path.extension) &&
        measured(record, { type: "extensions", key: path.extension }) === false &&
        (!path.core || minor < Number(path.core.split(".")[1]))) {
      const basis = "The complete extension list omits " + path.extension + ". " +
        (path.core ? "Its core interface starts at Vulkan " + path.core + ", above this capture’s Vulkan " + record.api + "."
          : "This extension interface has no Vulkan 1.0–1.4 core equivalent.");
      return { value: false, label: "API unavailable", basis, reference: GPU_REFERENCES.extensions[path.extension].spec };
    }
    return open;
  }
  function isTurnip(r) {
    return /turnip/i.test([r.driverFamily, r.driverInfo].join(" "));
  }
  function sameDevice(a, b) {
    return (
      a.gpu === b.gpu && (a.modelCode || a.model) === (b.modelCode || b.model)
    );
  }
  function pairFor(a, rows) {
    const peers = rows.filter((b) => a.id !== b.id && sameDevice(a, b));
    return (
      peers.find((b) => isTurnip(b) !== isTurnip(a)) ||
      peers.find((b) => b.driver !== a.driver) ||
      peers[0]
    );
  }
  function meets(actual, minimum) {
    const match = String(actual || "").match(/\d+(?:\.\d+)*/);
    if (!match) return null;
    const given = match[0].split(".").map(Number),
      needed = minimum.split(".").map(Number);
    for (let i = 0; i < Math.max(given.length, needed.length); i++) {
      const difference = (given[i] || 0) - (needed[i] || 0);
      if (difference !== 0) return difference > 0;
    }
    return true;
  }
  function terms(text) {
    return text.toLowerCase().trim().split(/\s+/).filter(Boolean);
  }
  function matches(text, words) {
    const hay = text.toLowerCase();
    return words.every((word) => hay.includes(word));
  }
  function validateImport(raw) {
    if (
      !["samsung-gpu-lookup/v1", "samsung-gpu-lookup/v2"].includes(raw?.format)
    )
      throw Error("Choose a converted device report.");
    const safe = Object.create(null);
    for (const key of ["model", "gpu", "driver", "driverFamily", "api"]) {
      if (
        typeof raw[key] !== "string" ||
        !raw[key].trim() ||
        raw[key].length > 250
      )
        throw Error("Invalid or missing " + key + ".");
      safe[key] = raw[key].trim();
    }
    for (const key of ["os", "modelCode", "driverInfo"])
      if (typeof raw[key] === "string" && raw[key].length <= 250)
        safe[key] = raw[key];
    for (const group of ["features", "extensions"]) {
      if (
        !raw[group] ||
        typeof raw[group] !== "object" ||
        Array.isArray(raw[group])
      )
        throw Error("Missing " + group + " map.");
      const entries = Object.entries(raw[group]);
      if (entries.length > 10000)
        throw Error("Too many " + group + " for a device report.");
      safe[group] = Object.create(null);
      for (const [key, val] of entries) {
        const syntax =
          group === "extensions"
            ? /^VK_[A-Za-z0-9_]+$/
            : /^[A-Za-z][A-Za-z0-9_.]*$/;
        if (
          key.length > 200 ||
          !syntax.test(key) ||
          ![true, false, null].includes(val)
        )
          throw Error("Invalid " + group + " field.");
        safe[group][key] = val;
      }
    }
    safe.limits = Object.create(null);
    if (raw.limits) {
      if (
        typeof raw.limits !== "object" ||
        Array.isArray(raw.limits) ||
        Object.keys(raw.limits).length > 1500
      )
        throw Error("Invalid limit map.");
      const scalar = (v) =>
        typeof v === "boolean" ||
        (typeof v === "number" && Number.isFinite(v)) ||
        (typeof v === "string" && v.length <= 128);
      for (const [key, v] of Object.entries(raw.limits)) {
        if (
          !/^[A-Za-z][A-Za-z0-9_]{0,150}$/.test(key) ||
          !(
            scalar(v) ||
            (Array.isArray(v) && v.length <= 64 && v.every(scalar))
          )
        )
          throw Error("Invalid device limit.");
        safe.limits[key] = v;
      }
    }
    safe.extensionsComplete =
      raw.format.endsWith("/v2") && raw.extensionsComplete === true;
    return safe;
  }
  return {
    title,
    capabilities,
    measured,
    assess,
    isTurnip,
    pairFor,
    sameDevice,
    meets,
    terms,
    matches,
    validateImport,
  };
})();
