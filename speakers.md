---
title: Speakers
description: Speakers at the New York Capital Region Logic Group, with academic profiles and seminar talks.
permalink: /speakers/
script: /assets/portraits.js
network: true
timeline: true
---
<div class="inside speakers-directory">
  <div class="intro"><h1>Speakers</h1></div>
  <div class="speaker-view-switch" hidden aria-label="Speaker display mode">
    <button type="button" data-view="timeline" aria-pressed="true">Timeline</button>
    <button type="button" data-view="graph" aria-pressed="false">Network</button>
    <button type="button" data-view="grid" aria-pressed="false">Grid</button>
  </div>
  <section class="speaker-timeline" id="speaker-timeline" hidden aria-label="Speaker timeline">
    <div class="timeline-header">
      <div><h2>Five years of Logic Group</h2><p>Everyone enters at their first recorded seminar talk. Each dot is a subsequent talk, not a research affiliation.</p></div>
      <div class="timeline-stats" id="timeline-stats" aria-label="Archive statistics"></div>
    </div>
    <div class="timeline-toolbar">
      <span><i class="timeline-legend-portrait"></i> First recorded talk <i class="timeline-legend-dot"></i> Later talk</span>
      <label><input type="checkbox" id="timeline-show-talks" checked> Show subsequent talks</label>
    </div>
    <nav class="timeline-cohorts" id="timeline-cohorts" aria-label="First-talk cohorts"></nav>
    <div class="timeline-scroll" tabindex="0" aria-label="Scrollable chronological chart">
      <div id="timeline-chart" class="timeline-chart"></div>
    </div>
    <p class="timeline-note">Dates are drawn from the seminar archive, not from a person's actual date of joining the group. Portrait diameter reflects total recorded talks.</p>
  </section>
  <script type="application/json" id="timeline-talks">{{ site.data.talks | jsonify }}</script>
  <section class="speaker-network" id="speaker-network" hidden aria-label="Speaker coauthorship network">
    <div class="network-legend">
      <span><i class="network-legend-dot"></i> Portrait size: number of talks</span>
      <span><i class="network-legend-line"></i> Verified coauthorship (selected papers)</span>
      <span><i class="network-legend-line network-legend-history"></i> Shared current or previous institution</span>
      <label class="affiliation-toggle"><input id="network-affiliations" type="checkbox" checked> Institutional links</label>
      <button id="network-reset" type="button" disabled>Show all</button>
    </div>
    <div class="network-scroll" tabindex="0" aria-label="Scrollable speaker network">
      <svg id="network-svg" role="group" aria-label="Speaker network. Select a speaker to see their profile and coauthors."></svg>
    </div>
    <div id="network-detail" class="network-detail" aria-live="polite">
      <p>Select a portrait to see shared papers and institutional connections. Shared institutions do not imply that speakers were there at the same time.</p>
    </div>
  </section>
  <script type="application/json" id="affiliation-history">{{ site.data.affiliation_history | jsonify }}</script>
  <script type="application/json" id="coauthor-papers">{{ site.data.coauthor_papers | jsonify }}</script>
  <ul class="speaker-grid" aria-label="Logic Group speakers">
    {% assign fallback = '/robot.webp' | relative_url %}
    {% for speaker in site.data.speakers %}
      {% assign credits = site.data.talks | where_exp: 'talk', 'talk.speakers contains speaker.id' %}
      {% assign photo = fallback %}
      {% if speaker.photo %}
        {% if speaker.photo contains '://' %}{% assign photo = speaker.photo %}{% else %}{% assign photo = speaker.photo | relative_url %}{% endif %}
      {% endif %}
      <li id="{{ speaker.id }}" data-talk-count="{{ credits.size }}" data-role="{{ speaker.role | escape }}" data-affiliation="{{ speaker.affiliation | escape }}">
        <img class="speaker-photo" src="{{ photo | escape }}" data-fallback="{{ fallback }}" alt="" width="160" height="160" loading="lazy">
        <h2>{{ speaker.name | escape }}</h2>
        <p class="speaker-position"><span>{{ speaker.role | escape }}</span><span>{{ speaker.affiliation | escape }}</span></p>
        <a class="speaker-talks" href="{{ '/talks/' | relative_url }}?speaker={{ speaker.id }}" aria-label="View talks by {{ speaker.name | escape }}">View talks</a>
        <div class="profiles">
          {% assign profile_keys = 'linkedin,website,scholar' | split: ',' %}
          {% for platform_key in profile_keys %}
            {% assign link = speaker.links[platform_key] %}
            {% if link %}
              {% assign platform = site.data.platforms[platform_key] %}
              <a href="{{ link | escape }}" aria-label="{{ speaker.name | escape }} · {{ platform.label }}">
                <svg class="platform-icon" aria-hidden="true" viewBox="0 0 24 24"><use href="{{ '/assets/platforms.svg' | relative_url }}#{{ platform.icon }}"></use></svg>{{ platform.label }}
              </a>
            {% endif %}
          {% endfor %}
        </div>
      </li>
    {% endfor %}
  </ul>
</div>
