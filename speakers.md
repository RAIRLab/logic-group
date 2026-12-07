---
title: Speakers
description: Speakers at the New York Capital Region Logic Group, with academic profiles and seminar talks.
permalink: /speakers/
script: /assets/portraits.js
network: true
---
<div class="inside speakers-directory">
  <div class="intro"><h1>Speakers</h1></div>
  <div class="speaker-view-switch" hidden aria-label="Speaker display mode">
    <button type="button" data-view="graph" aria-pressed="true">Network</button>
    <button type="button" data-view="grid" aria-pressed="false">Grid</button>
  </div>
  <section class="speaker-network" id="speaker-network" hidden aria-label="Speaker coauthorship network">
    <div class="network-legend">
      <span><i class="network-legend-dot"></i> Portrait size: number of talks</span>
      <span><i class="network-legend-line"></i> Coauthorship · heavier line = more shared papers</span>
      <span><i class="network-legend-line network-legend-curated"></i> Additional connection</span>
      <span><i class="network-legend-line network-legend-history"></i> Shared institution (optional)</span>
      <label class="affiliation-toggle"><input id="network-affiliations" type="checkbox"> Institutional links</label>
      <label><input id="network-motion" type="checkbox" checked> Motion</label>
      <button id="network-reset" type="button" disabled>Clear selection</button>
    </div>
    <div class="network-workspace">
      <div class="network-canvas" aria-label="Interactive speaker network">
        <svg id="network-svg" role="group" aria-label="Speaker network. Select or drag a portrait."></svg>
        <p class="network-tip">Drag a portrait to rearrange · Select for details</p>
      </div>
      <aside class="network-sidebar" aria-label="Speaker details">
        <div class="network-sidebar-bar"><span>Speaker details</span><button type="button" id="network-close" aria-label="Close speaker details" hidden>×</button></div>
        <div id="network-detail" class="network-detail" aria-live="polite">
          <p>Select a portrait to see academic profiles and related papers.</p>
        </div>
      </aside>
    </div>
  </section>
  <script type="application/json" id="affiliation-history">{{ site.data.affiliation_history | jsonify }}</script>
  <script type="application/json" id="speaker-connections">{{ site.data.speaker_connections | jsonify }}</script>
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
