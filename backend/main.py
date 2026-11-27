from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from config import APP_ENV, FRONTEND_ORIGINS
from routers import auth, chat, documents, quiz, reports, topics
from security import SecurityHeadersMiddleware, limiter
from seed_demo import create_demo_user


@asynccontextmanager
async def lifespan(app: FastAPI):
    create_demo_user()
    yield


is_prod = APP_ENV == "production"
app = FastAPI(title="GapFinder AI", lifespan=lifespan,
              docs_url=None if is_prod else "/docs", redoc_url=None, openapi_url=None if is_prod else "/openapi.json")

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(
    CORSMiddleware, allow_origins=FRONTEND_ORIGINS, allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE"], allow_headers=["Authorization", "Content-Type"])

for module in (auth, documents, topics, quiz, reports, chat):
    app.include_router(module.router)


@app.exception_handler(Exception)
async def unhandled(request: Request, exc: Exception):
    print(f"[error] {request.method} {request.url.path}: {exc!r}")
    return JSONResponse(status_code=500, content={"detail": "Something went wrong on our side"})


@app.get("/api/health")
def health():
    return {"status": "ok"}
