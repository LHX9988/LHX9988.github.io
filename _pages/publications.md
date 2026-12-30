---
layout: null
permalink: /publications/
sitemap: false
---
{% if site.data.luo_visibility.show_publications == true %}{% assign destination = "/#publications" %}{% else %}{% assign destination = "/" %}{% endif %}
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Redirecting to Haoxiang Luo</title>
  <meta name="robots" content="noindex">
  <link rel="canonical" href="{{ destination | absolute_url | escape }}">
  <meta http-equiv="refresh" content="0; url={{ destination | relative_url | escape }}">
</head>
<body>
  <p><a href="{{ destination | relative_url | escape }}">Continue to the homepage</a></p>
</body>
</html>
