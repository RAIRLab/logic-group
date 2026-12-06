---
title: Speakers
description: Speakers at the New York Capital Region Logic Group, with academic profiles and seminar talks.
permalink: /speakers/
script: /assets/portraits.js
---
<div class="inside">
  <div class="intro"><h1>Speakers</h1></div>
  <table class="member-table" aria-label="Logic Group speakers">
    <colgroup><col class="photo-column"><col class="name-column"><col></colgroup>
    <thead><tr><th scope="col">Photo</th><th scope="col">Speaker</th><th scope="col">Links</th></tr></thead>
    <tbody>
    {% for speaker in site.data.speakers %}
      {% assign given_talks = site.data.talks | where_exp: "talk", "talk.speakers contains speaker.id" %}
      <tr id="{{ speaker.id }}">
        <td>
          {% if speaker.photo %}
            {% if speaker.photo contains '://' %}{% assign photo = speaker.photo %}{% else %}{% assign photo = speaker.photo | relative_url %}{% endif %}
            <img class="member-photo" src="{{ photo | escape }}" alt="" width="80" height="80" loading="lazy">
          {% endif %}
        </td>
        <th scope="row">{{ speaker.name | escape }}
          <span class="member-role"><a href="{{ '/talks/' | relative_url }}?speaker={{ speaker.id }}">{{ given_talks.size }} {% if given_talks.size == 1 %}talk{% else %}talks{% endif %}</a></span>
        </th>
        <td><div class="profiles">
          {% for profile in speaker.links %}
            {% assign platform_key = profile[0] %}
            {% assign platform = site.data.platforms[platform_key] %}
            <a href="{{ profile[1] | escape }}" aria-label="{{ speaker.name | escape }} · {{ platform.label }}">
              <svg class="platform-icon" aria-hidden="true" viewBox="0 0 24 24"><use href="{{ '/assets/platforms.svg' | relative_url }}#{{ platform.icon }}"></use></svg>{{ platform.label }}
            </a>
          {% endfor %}
        </div></td>
      </tr>
    {% endfor %}
    </tbody>
  </table>
</div>
