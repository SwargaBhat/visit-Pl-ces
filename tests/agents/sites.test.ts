import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { SitesGuide, buildSitesPrompt } from "@/lib/agents/sites";
import { SAMPLE_TRIPS } from "./samples";

const site = {
  name: "Amber Fort",
  city: "Jaipur",
  why: "The grandest fort near Jaipur",
  interest: "forts",
  hoursNeeded: 3,
  bestTime: "Early morning, before the heat and crowds",
  access: "Long steep ramp; jeeps go most of the way up.",
};

const guide: SitesGuide = {
  sites: [site, site, site, { ...site, interest: null }],
  etiquette: ["Cover shoulders and knees in temples."],
  phrases: [{ phrase: "Namaste", meaning: "Hello" }],
  confidence: "high",
};

describe("sites expert", () => {
  it("accepts a well-formed guide", () => {
    assert.equal(SitesGuide.safeParse(guide).success, true);
  });

  it("needs 4 to 12 sites", () => {
    assert.equal(
      SitesGuide.safeParse({ ...guide, sites: [site, site, site] }).success,
      false,
    );
    assert.equal(
      SitesGuide.safeParse({ ...guide, sites: Array(13).fill(site) }).success,
      false,
    );
  });

  it("needs a positive time and an access note for each site", () => {
    const instant = {
      ...guide,
      sites: [{ ...site, hoursNeeded: 0 }, site, site, site],
    };
    assert.equal(SitesGuide.safeParse(instant).success, false);
    const { access: _access, ...noAccess } = site;
    void _access;
    const missing = { ...guide, sites: [noAccess, site, site, site] };
    assert.equal(SitesGuide.safeParse(missing).success, false);
  });

  it("tells the model the interests and who is travelling", () => {
    const prompt = buildSitesPrompt(SAMPLE_TRIPS["rajasthan-dec"]);
    for (const part of [
      "forts, food",
      "1 senior who walks slowly",
      "Rajasthan",
    ]) {
      assert.ok(prompt.includes(part), `missing ${part}`);
    }
  });
});
