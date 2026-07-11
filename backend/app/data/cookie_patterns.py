import re

COOKIE_PATTERNS: tuple[tuple[str, re.Pattern[str]], ...] = (
    ("analytics", re.compile(r"^_ga(_.*)?$")),
    ("analytics", re.compile(r"^_gid$")),
    ("analytics", re.compile(r"^_gat")),
    ("analytics", re.compile(r"^_hj")),
    ("analytics", re.compile(r"^_clck$")),
    ("analytics", re.compile(r"^_clsk$")),
    ("analytics", re.compile(r"^amplitude_")),
    ("analytics", re.compile(r"^mp_")),
    ("advertising", re.compile(r"^_fbp$")),
    ("advertising", re.compile(r"^_fbc$")),
    ("advertising", re.compile(r"^fr$")),
    ("advertising", re.compile(r"^ide$", re.I)),
    ("advertising", re.compile(r"^_gcl_")),
    ("advertising", re.compile(r"^muid$", re.I)),
    ("advertising", re.compile(r"^ttp$")),
    ("advertising", re.compile(r"^_ttp$")),
    ("advertising", re.compile(r"^_uetsid$")),
    ("advertising", re.compile(r"^_uetvid$")),
    ("preferences", re.compile(r"^cookie_?consent", re.I)),
    ("preferences", re.compile(r"^locale$", re.I)),
    ("preferences", re.compile(r"^lang(uage)?$", re.I)),
    ("preferences", re.compile(r"^theme$", re.I)),
    ("preferences", re.compile(r"^currency$", re.I)),
    ("essential", re.compile(r"^sessionid$", re.I)),
    ("essential", re.compile(r"^csrftoken$", re.I)),
    ("essential", re.compile(r"^xsrf-token$", re.I)),
    ("essential", re.compile(r"^__Secure-")),
    ("essential", re.compile(r"^__Host-")),
    ("essential", re.compile(r"^connect\.sid$", re.I)),
    ("essential", re.compile(r"^jsessionid$", re.I)),
    ("essential", re.compile(r"^auth_token$", re.I)),
    ("essential", re.compile(r"^access_token$", re.I)),
    ("essential", re.compile(r"^refresh_token$", re.I)),
    ("essential", re.compile(r"session", re.I)),
    ("essential", re.compile(r"csrf", re.I)),
    ("essential", re.compile(r"auth", re.I)),
    ("essential", re.compile(r"token", re.I)),
)


def classify_cookie_name(name: str) -> str:
    for category, pattern in COOKIE_PATTERNS:
        if pattern.search(name):
            return category
    return "unknown"
