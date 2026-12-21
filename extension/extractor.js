// Injected into the job page when you open the popup. Reads the job title,
// company and description from the page. The last expression is the result.
(() => {
  const clean = (s) => (s || "").replace(/\u00a0/g, " ").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  const text = (sel) => {
    for (const s of [].concat(sel)) {
      const el = document.querySelector(s);
      if (el && el.innerText && el.innerText.trim()) return clean(el.innerText);
    }
    return "";
  };
  const meta = (name) => {
    const el = document.querySelector(`meta[property="${name}"], meta[name="${name}"]`);
    return el ? clean(el.getAttribute("content")) : "";
  };
  const htmlToText = (html) => {
    const div = document.createElement("div");
    div.innerHTML = html || "";
    div.querySelectorAll("br").forEach((b) => b.replaceWith("\n"));
    div.querySelectorAll("p,li,div,h1,h2,h3,h4").forEach((b) => b.append("\n"));
    return clean(div.textContent);
  };

  const host = location.hostname;
  let url = location.href;
  let site = "generic";
  let title = "", company = "", description = "";

  // 1. Structured data (schema.org JobPosting): used by many career sites
  for (const s of document.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      const data = JSON.parse(s.textContent);
      const items = [].concat(data["@graph"] || data);
      const job = items.find((x) => x && [].concat(x["@type"]).includes("JobPosting"));
      if (job) {
        title = clean(job.title);
        const org = job.hiringOrganization;
        company = clean(typeof org === "string" ? org : org && org.name);
        description = htmlToText(job.description);
        site = "jsonld";
        break;
      }
    } catch (e) { /* ignore bad JSON */ }
  }

  // 2. Site-specific selectors (these pages often lack structured data)
  if (host.includes("linkedin.com")) {
    site = "linkedin";
    title = text([".job-details-jobs-unified-top-card__job-title", ".jobs-unified-top-card__job-title", ".top-card-layout__title", "h1"]) || title;
    company = text([".job-details-jobs-unified-top-card__company-name", ".jobs-unified-top-card__company-name", ".topcard__org-name-link", ".top-card-layout__second-subline a"]) || company;
    description = text(["#job-details", ".jobs-description__content", ".jobs-description-content__text", ".show-more-less-html__markup", ".description__text"]) || description;
    const id = new URLSearchParams(location.search).get("currentJobId") || (location.pathname.match(/\/jobs\/view\/(?:[^/]*-)?(\d+)/) || [])[1];
    if (id) url = `https://www.linkedin.com/jobs/view/${id}`;
  } else if (host.includes("greenhouse.io")) {
    site = "greenhouse";
    title = title || text([".app-title", "h1.section-header", ".job__title h1", "h1"]);
    company = company || text([".company-name"]).replace(/^at\s+/i, "") || meta("og:site_name");
    description = description || text(["#content", ".job__description", "#app_body"]);
  } else if (host.includes("lever.co")) {
    site = "lever";
    title = title || text([".posting-headline h2", "h2"]);
    company = company || (document.title.split(" - ")[0] || "").trim();
    description = description || text(['[data-qa="job-description"]', ".posting-page .section-wrapper:not(.page-full-width)", ".content"]);
  } else if (host.includes("myworkdayjobs.com") || host.includes("workday")) {
    site = "workday";
    title = title || text(['[data-automation-id="jobPostingHeader"]', "h2"]);
    description = description || text(['[data-automation-id="jobPostingDescription"]']);
    company = company || meta("og:site_name");
  } else if (host.includes("ashbyhq.com")) {
    site = "ashby";
    title = title || text(["h1"]);
    description = description || text(['[class*="descriptionText"]', "main"]);
    company = company || meta("og:site_name");
  }

  // 3. Generic fallbacks
  title = title || meta("og:title") || text(["h1"]) || document.title;
  company = company || meta("og:site_name");

  // Text you highlighted on the page wins: handy for unusual pages
  const selection = clean(String(window.getSelection ? window.getSelection() : ""));
  if (selection.length > 200) {
    description = selection;
    site = site + "+selection";
  }
  if (!description) {
    description = text(["main", "article", '[role="main"]']) || clean(document.body.innerText).slice(0, 15000);
    site = site + "+fallback";
  }

  return {
    title: title.slice(0, 200),
    company: company.slice(0, 200),
    description: description.slice(0, 20000),
    url,
    site,
  };
})();
