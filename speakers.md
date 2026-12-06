---
title: Speakers
description: Speakers at the New York Capital Region Logic Group, with academic profiles and seminar talks.
permalink: /speakers/
script: /assets/portraits.js
---
<div class="inside">
  <div class="intro"><h1>Speakers</h1></div>
  <ul class="speaker-grid" aria-label="Logic Group speakers">
    {% assign fallback = '/robot.webp' | relative_url %}
    {% comment %}Sort by descending talk count, then by the directory's surname order. Padded keys sort numerically in Liquid.{% endcomment %}
    {% assign total = site.data.talks.size %}
    {% assign width = total | append: '' | size %}
    {% assign roster_width = site.data.speakers.size | append: '' | size %}
    {% assign rank_start = 0 | minus: width %}
    {% assign tie_start = 0 | minus: roster_width %}
    {% capture ranking -%}
    {%- for speaker in site.data.speakers -%}
      {%- assign credits = site.data.talks | where_exp: 'talk', 'talk.speakers contains speaker.id' -%}
      {%- assign rank = total | minus: credits.size | prepend: '00000000' | slice: rank_start, width -%}
      {%- assign tie = forloop.index0 | prepend: '00000000' | slice: tie_start, roster_width -%}
      {{- rank -}}:{{- tie -}}:{{- speaker.id -}}|
    {%- endfor -%}
    {%- endcapture %}
    {% assign ranked = ranking | split: '|' | sort %}
    {% for key in ranked %}
      {% assign speaker_id = key | split: ':' | last %}
      {% assign speaker = site.data.speakers | where: 'id', speaker_id | first %}
      {% assign photo = fallback %}
      {% if speaker.photo %}
        {% if speaker.photo contains '://' %}{% assign photo = speaker.photo %}{% else %}{% assign photo = speaker.photo | relative_url %}{% endif %}
      {% endif %}
      <li id="{{ speaker.id }}">
        <img class="speaker-photo" src="{{ photo | escape }}" data-fallback="{{ fallback }}" alt="" width="250" height="250" loading="lazy">
        <h2>{{ speaker.name | escape }}</h2>
        <p class="speaker-position"><span>{{ speaker.role | escape }}</span><span>{{ speaker.affiliation | escape }}</span></p>
        <a class="speaker-talks" href="{{ '/talks/' | relative_url }}?speaker={{ speaker.id }}" aria-label="View talks by {{ speaker.name | escape }}">View talks</a>
        <div class="profiles">
          {% for profile in speaker.links %}
            {% assign platform_key = profile[0] %}
            {% assign platform = site.data.platforms[platform_key] %}
            <a href="{{ profile[1] | escape }}" aria-label="{{ speaker.name | escape }} · {{ platform.label }}">
              <svg class="platform-icon" aria-hidden="true" viewBox="0 0 24 24"><use href="{{ '/assets/platforms.svg' | relative_url }}#{{ platform.icon }}"></use></svg>{{ platform.label }}
            </a>
          {% endfor %}
        </div>
      </li>
    {% endfor %}
  </ul>
</div>
