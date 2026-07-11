DEMO_DOMAINS = {
    "transparent-demo.com",
    "questionable-demo.com",
    "news-demo.com",
    "finance-demo.com",
    "productivity-demo.com",
}


def is_demo_domain(domain: str) -> bool:
    return domain in DEMO_DOMAINS
