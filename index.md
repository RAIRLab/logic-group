---
title: About
description: Weekly logic seminars and reading group at Rensselaer Polytechnic Institute in Troy, New York.
permalink: /
---
<div class="home-grid">
  <div>
    <div class="intro">
      <h1>{{ site.title }}</h1>
      <p>We meet at Rensselaer Polytechnic Institute to discuss logic. Each week, a speaker presents original research or leads a discussion of a paper.</p>
    </div>
    <section class="topics">
      <h2>What we discuss</h2>
      <ul>
        <li>Computational and philosophical logic</li>
        <li>Automated and interactive theorem proving</li>
        <li>Logic-based AI and ethics</li>
        <li>Automated planning</li>
      </ul>
    </section>
  </div>
  <aside class="meeting" aria-labelledby="meeting-title">
    <h2 id="meeting-title">Fall 2026 seminar</h2>
    <p class="meeting-time">Wednesdays at 2:30 p.m.</p>
    <p>Troy, New York · Eastern time</p>
    <p>To attend or listen in, contact James Oswald at <a href="mailto:oswalj@rpi.edu">oswalj@rpi.edu</a> to confirm the next meeting.</p>
  </aside>
</div>
<section class="recent" aria-labelledby="recent-title">
  <div class="section-heading"><h2 id="recent-title">Recent talks</h2><a href="{{ '/talks/' | relative_url }}">All talks <span aria-hidden="true">→</span></a></div>
  {% assign recent_talks = site.data.talks | sort: "date" | reverse %}
  {% for talk in recent_talks limit:3 %}
  <article class="recent-row">
    <time datetime="{{ talk.date }}">{{ talk.date | date: "%b %-d, %Y" }}</time>
    <div><h3><a href="{{ '/talks/' | relative_url }}#talk-{{ talk.date }}-{{ talk.speakers | first }}">{{ talk.title | escape }}</a></h3><p>{% include byline.html ids=talk.speakers %}</p></div>
  </article>
  {% endfor %}
</section>
