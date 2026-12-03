import React from "react";
export default function Sources({ active }) {
  return (
    <section
      id="sources"
      className="view"
      hidden={!active}
      aria-labelledby="sources-title"
    >
      <div className="page-head">
        <div>
          <h1 id="sources-title" tabIndex="-1">
            Sources
          </h1>
          <p>
            Trace each result to its device report, Vulkan specification, or
            driver source.
          </p>
        </div>
      </div>
      <div className="sources-layout">
        <div className="source-index">
          <article>
            <h2>Device reports</h2>
            <div>
              <p>
                Samsung submissions from Sascha Willems’ Vulkan Hardware
                Database, adapted under CC BY 4.0.
              </p>
              <a href="https://vulkan.gpuinfo.org/">Hardware database</a> ·
              <a href="https://creativecommons.org/licenses/by/4.0/">
                Data license
              </a>
            </div>
          </article>
          <article>
            <h2>Vulkan &amp; Mesa</h2>
            <div>
              <p>
                Khronos defines each feature. Mesa links identify the Turnip
                source revision. Android builds can differ.
              </p>
              <a href="https://docs.vulkan.org/guide/latest/extensions/shader_features.html">
                Khronos shader guide
              </a>
              ·
              <a id="mesa-source" href={GPU_REFERENCES.mesa.url}>
                Mesa source
              </a>
            </div>
          </article>
          <details className="extra-block">
            <summary>Processor &amp; GPU pairs</summary>
            <p>Multiple processors can share a GPU.</p>
            <ul>
              {GPU_REFERENCES.silicon.map((s) => (
                <li key={s.soc + s.gpu}>
                  <a href={s.url}>{s.soc}</a> · {s.gpu} · {s.vendor}
                </li>
              ))}
            </ul>
          </details>
          <p>
            <a href={GPU_REFERENCES.registry}>Khronos registry snapshot</a> ·{" "}
            <a href="https://storage.googleapis.com/play_public/supported_devices.csv">
              Google Play supported device names
            </a>
          </p>
        </div>
        <aside className="reading-key">
          <h2>Reading the results</h2>
          <dl>
            <dt>
              <span className="status positive">Supported</span>
              <span className="status negative">Unsupported</span>
            </dt>
            <dd>The capture reports the feature as true or false.</dd>
            <dt>
              <span className="status positive">Listed</span>
              <span className="status negative">Absent</span>
            </dt>
            <dd>Whether the driver lists the extension.</dd>
            <dt>
              <span className="status derived">Required by spec</span>
            </dt>
            <dd>
              The reported Vulkan version or a listed extension requires the
              feature.
            </dd>
            <dt>
              <span className="status derived">API unavailable</span>
            </dt>
            <dd>Neither the extension nor its core path is available.</dd>
            <dt>
              <span className="status unknown">Unknown</span>
            </dt>
            <dd>The capture and rules leave the result open.</dd>
            <dt>
              <span className="status unknown">Untested</span>
            </dt>
            <dd>
              Driver behavior such as descriptor aliasing needs a device test.
            </dd>
          </dl>
          <a href="https://docs.vulkan.org/guide/latest/enabling_extensions.html">
            Core promotion rules
          </a>
        </aside>
      </div>
    </section>
  );
}
