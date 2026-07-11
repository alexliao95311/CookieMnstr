from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel

_model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class CookieExplainRequest(BaseModel):
    model_config = _model_config

    name: str
    domain: str | None = None


class CookieExplainResponse(BaseModel):
    model_config = _model_config

    name: str
    purpose: str
    cached: bool
