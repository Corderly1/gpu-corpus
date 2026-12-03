const DEVICE_NOTES = (() => {
  const devices = Object.create(null);
  const fall = "https://www.commoncriteriaportal.org/nfs/ccpfiles/files/epfiles/st_vid11664-st.pdf#page=";
  const spring = "https://www.commoncriteriaportal.org/nfs/ccpfiles/files/epfiles/st_vid11711-st.pdf#page=";
  const knox = "https://docs.samsungknox.com/admin/knox-platform-for-enterprise/assets/Samsung_MDF_Admin_Guide_v7.2.pdf#page=";

  function variants(prefix, suffixes, model, soc, source, sources) {
    for (const suffix of suffixes.split(" ")) {
      const code = suffix === "-" ? prefix : prefix + suffix;
      const value = { model, soc, source };
      if (sources) value.sources = sources;
      devices[code] = value;
    }
  }

  variants("SM-S938", "W Q B N U1 U Z", "Galaxy S25 Ultra", "Snapdragon 8 Elite", fall + 10);
  variants("SM-S936", "W U1 U", "Galaxy S25+", "Snapdragon 8 Elite", fall + 10);
  variants("SM-S931", "W Q U1 U Z", "Galaxy S25", "Snapdragon 8 Elite", fall + 10);
  variants("SM-S928", "W B Q N U1 U", "Galaxy S24 Ultra", "Snapdragon 8 Gen 3", fall + 10);
  variants("SM-S926", "W U1 U", "Galaxy S24+", "Snapdragon 8 Gen 3", fall + 10);
  variants("SM-S926", "B N", "Galaxy S24+", "Exynos 2400", fall + 10);
  variants("SM-S921", "W Q U1 U", "Galaxy S24", "Snapdragon 8 Gen 3", fall + 10);
  variants("SM-S921", "B N", "Galaxy S24", "Exynos 2400", fall + 10);
  variants("SM-S918", "W B N U1 U", "Galaxy S23 Ultra", "Snapdragon 8 Gen 2", fall + 10);
  variants("SM-S916", "W B N U1 U", "Galaxy S23+", "Snapdragon 8 Gen 2", fall + 10);
  variants("SM-S911", "W B N U1 U", "Galaxy S23", "Snapdragon 8 Gen 2", fall + 10);
  variants("SM-S711", "W U1 U", "Galaxy S23 FE", "Snapdragon 8 Gen 1", fall + 10);
  variants("SM-S711", "B", "Galaxy S23 FE", "Exynos 2200", fall + 10);
  variants("SM-F966", "W B N U1 U Q Z", "Galaxy Z Fold7", "Snapdragon 8 Elite", fall + 10);
  variants("SM-F968", "B N U1", "Galaxy Z TriFold", "Snapdragon 8 Elite", fall + 10);
  variants("SM-F956", "W B N U1 U", "Galaxy Z Fold6", "Snapdragon 8 Gen 3", fall + 10);
  variants("SM-F958", "N", "Galaxy Z Fold Special Edition", "Snapdragon 8 Gen 3", fall + 10);

  variants("SM-F946", "W B N U1 U", "Galaxy Z Fold5", "Snapdragon 8 Gen 2", fall + 11);
  variants("SM-F936", "W B N U1 U", "Galaxy Z Fold4", "Snapdragon 8+ Gen 1", fall + 11);
  variants("SM-F926", "W B N U1 U", "Galaxy Z Fold3", "Snapdragon 888", fall + 11);
  variants("SM-F766", "W B N U1 U Q Z", "Galaxy Z Flip7", "Exynos 2500", fall + 11);
  variants("SM-F741", "W B N U1 U", "Galaxy Z Flip6", "Snapdragon 8 Gen 3", fall + 11);
  variants("SM-F731", "W B N U1 U", "Galaxy Z Flip5", "Snapdragon 8 Gen 2", fall + 11);
  variants("SM-F721", "W B C N U1 U", "Galaxy Z Flip4", "Snapdragon 8+ Gen 1", fall + 11);
  variants("SM-F711", "W B N U1 U", "Galaxy Z Flip3", "Snapdragon 888", fall + 11);
  variants("SM-X916", "B N", "Galaxy Tab S9 Ultra", "Snapdragon 8 Gen 2", fall + 11);
  variants("SM-X910", "-", "Galaxy Tab S9 Ultra", "Snapdragon 8 Gen 2", fall + 11);
  variants("SM-X818", "U", "Galaxy Tab S9+", "Snapdragon 8 Gen 2", fall + 11);
  variants("SM-X816", "B", "Galaxy Tab S9+", "Snapdragon 8 Gen 2", fall + 11);
  variants("SM-X810", "-", "Galaxy Tab S9+", "Snapdragon 8 Gen 2", fall + 11);
  variants("SM-X716", "B N", "Galaxy Tab S9", "Snapdragon 8 Gen 2", fall + 11);
  variants("SM-X710", "-", "Galaxy Tab S9", "Snapdragon 8 Gen 2", fall + 11);
  variants("SM-X900", "-", "Galaxy Tab S8 Ultra", "Snapdragon 8 Gen 1", fall + 11);
  variants("SM-X806", "B N E", "Galaxy Tab S8+", "Snapdragon 8 Gen 1", fall + 11);
  variants("SM-X800", "-", "Galaxy Tab S8+", "Snapdragon 8 Gen 1", fall + 11);
  variants("SM-X706", "B N", "Galaxy Tab S8", "Snapdragon 8 Gen 1", fall + 11);
  variants("SM-X700", "-", "Galaxy Tab S8", "Snapdragon 8 Gen 1", fall + 11);
  variants("SM-A566", "W B N E U1", "Galaxy A56 5G", "Exynos 1580", fall + 11);
  variants("SM-A366", "B N E U1 U", "Galaxy A36 5G", "Qualcomm SM6475", fall + 11);
  for (const [code, suffix, name] of [
    ["SM-X520", "-", "Galaxy Tab S10 FE"], ["SM-X526", "B", "Galaxy Tab S10 FE"],
    ["SM-X528", "U", "Galaxy Tab S10 FE"], ["SM-X620", "-", "Galaxy Tab S10 FE+"],
    ["SM-X626", "B", "Galaxy Tab S10 FE+"]
  ]) variants(code, suffix, name, "Exynos 1580", fall + 11);

  variants("SM-S948", "W B Q C Z N U1 U", "Galaxy S26 Ultra", "Snapdragon 8 Elite Gen 5", spring + 8);
  variants("SM-S947", "W Q C Z U1 U", "Galaxy S26+", "Snapdragon 8 Elite Gen 5", spring + 8);
  variants("SM-S947", "B N", "Galaxy S26+", "Exynos 2600", spring + 8);
  variants("SM-S942", "W Q C Z U1 U", "Galaxy S26", "Snapdragon 8 Elite Gen 5", spring + 8);
  variants("SM-S942", "B N", "Galaxy S26", "Exynos 2600", spring + 8);
  variants("SM-G766", "W B U1 U", "Galaxy XCover7 Pro", "Snapdragon 7s Gen 3", spring + 8);
  variants("SM-G736", "W B U1 U", "Galaxy XCover6 Pro", "Snapdragon 778G", spring + 8);
  variants("SM-A376", "W E B N U1 U", "Galaxy A37 5G", "Exynos 1480", spring + 8);
  variants("SM-A576", "W B J Q C Z N U1", "Galaxy A57 5G", "Exynos 1680", spring + 8);
  variants("SM-A536", "W E B N U1 V U", "Galaxy A53 5G", "Exynos 1280", spring + 8);
  variants("SM-X350", "-", "Galaxy Tab Active5 Pro", "Snapdragon 7s Gen 3", spring + 8);
  variants("SM-X356", "B N", "Galaxy Tab Active5 Pro", "Snapdragon 7s Gen 3", spring + 8);
  variants("SM-X358", "U", "Galaxy Tab Active5 Pro", "Snapdragon 7s Gen 3", spring + 8);
  variants("SM-X300", "-", "Galaxy Tab Active5", "Exynos 1380", spring + 8);
  variants("SM-X306", "B N", "Galaxy Tab Active5", "Exynos 1380", spring + 8);
  variants("SM-X308", "U B", "Galaxy Tab Active5", "Exynos 1380", spring + 8);

  variants("SM-G998", "B", "Galaxy S21 Ultra 5G", "Exynos 2100", knox + 8);
  variants("SM-G998", "U", "Galaxy S21 Ultra 5G", "Snapdragon 888", knox + 8);
  variants("SM-G986", "B", "Galaxy S20+ 5G", "Exynos 990", knox + 8);
  variants("SM-G986", "U", "Galaxy S20+ 5G", "Snapdragon 865", knox + 8);
  variants("SM-G970", "F", "Galaxy S10e", "Exynos 9820", knox + 8);
  variants("SM-G975", "U", "Galaxy S10+", "Snapdragon 855", knox + 8);
  variants("SM-N976", "B", "Galaxy Note10+ 5G", "Exynos 9825", knox + 8);
  variants("SM-T575", "-", "Galaxy Tab Active3", "Exynos 9810", knox + 8);
  variants("SM-G715", "FN", "Galaxy XCover Pro", "Exynos 9611", knox + 8);
  variants("SM-G781", "B N U U1 V W", "Galaxy S20 FE 5G", "Snapdragon 865", knox + 11,
    [{ label: "Samsung chipset equivalency table", url: knox + 9 }]);
  variants("SM-N975", "U U1", "Galaxy Note10+", "Snapdragon 855", knox + 12,
    [{ label: "Samsung chipset equivalency table", url: knox + 10 }]);
  variants("SM-N975", "F", "Galaxy Note10+", "Exynos 9825", knox + 12,
    [{ label: "Samsung chipset equivalency table", url: knox + 9 }]);
  devices["SM-N975U"].ram = "12 GB (US AT&T product specification)";
  devices["SM-N975U"].sources = [...devices["SM-N975U"].sources,
    { label: "Samsung US AT&T product sheet", url: "https://image-us.samsung.com/SamsungUS/samsungbusiness/pdfs/HHP-ATT-GALAXYNOTE10DSHT-SEP19T_Final_9-23-19.pdf#page=2" }];

  for (const [code, model, soc, ram, storage] of [
    ["SC-51E", "Galaxy S24", "Snapdragon 8 Gen 3 for Galaxy", "8 GB", "256 GB (published configuration)"],
    ["SC-52B", "Galaxy S21 Ultra 5G", "Snapdragon 888", "12 GB", "256 GB"],
    ["SC-53A", "Galaxy Note20 Ultra 5G", "Snapdragon 865+", "12 GB", "256 GB"],
    ["SC-03L", "Galaxy S10", "Snapdragon 855", "8 GB", "128 GB"],
    ["SC-04J", "Galaxy Feel", "Exynos 7870", "3 GB", "32 GB"],
    ["SC-02M", "Galaxy A20", "Exynos 7884B", "3 GB", "32 GB"],
  ]) {
    const slug = code.replace("-", "").toLowerCase();
    devices[code] = { model, market: "Japan · NTT Docomo", soc, ram, storage,
      source: "https://www.docomo.ne.jp/support/product/" + slug + "/spec.html" };
  }
  return devices;
})();
