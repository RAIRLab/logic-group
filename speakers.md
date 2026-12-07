---
title: Speakers
description: Speakers at the New York Capital Region Logic Group, with academic profiles and seminar talks.
permalink: /speakers/
script: /assets/portraits.js
---
<div class="inside speakers-directory">
  <div class="intro"><h1>Speakers</h1></div>
  <ul class="speaker-grid" aria-label="Logic Group speakers">
    {% assign fallback = '/robot.webp' | relative_url %}
    {% for speaker in site.data.speakers %}
      {% assign credits = site.data.talks | where_exp: 'talk', 'talk.speakers contains speaker.id' %}
      {% assign photo = fallback %}
      {% if speaker.photo %}
        {% if speaker.photo contains '://' %}{% assign photo = speaker.photo %}{% else %}{% assign photo = speaker.photo | relative_url %}{% endif %}
      {% endif %}
      <li id="{{ speaker.id }}" data-talk-count="{{ credits.size }}" data-role="{{ speaker.role | escape }}">
        <img class="speaker-photo" src="{{ photo | escape }}" data-fallback="{{ fallback }}" alt="" width="160" height="160" loading="lazy">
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
