(() => {
  "use strict";
  const latest = 10;
  const match = location.pathname.match(/version-v(\d+)(?:\.html)?\/?$/);
  const current = match ? Number(match[1]) : latest;
  const strip = document.querySelector(".demo-strip");
  if (!strip) return;
  const label = document.createElement("label");
  label.className = "prototype-version-switch";
  const title = document.createElement("span");
  title.textContent = "Версия прототипа";
  const select = document.createElement("select");
  select.setAttribute("aria-label", "Версия прототипа");
  for (let version = latest; version >= 1; version--) {
    const option = document.createElement("option");
    option.value = version === latest ? "index.html" : "version-v" + version + ".html";
    option.textContent = "v" + version + (version === latest ? " (на приемке)" : " (архив)");
    option.selected = current === version;
    select.append(option);
  }
  select.addEventListener("change", () => location.assign(select.value));
  label.append(title, select);
  strip.append(label);
})();
